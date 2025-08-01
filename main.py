from fastapi import FastAPI, HTTPException, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from contextlib import asynccontextmanager
import asyncio
import json
import logging
import os
from typing import List, Optional, Dict, Any
import uvicorn
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from models.chat_models import ChatRequest, ChatResponse, StreamChatResponse
from models.document_models import DocumentUploadResponse, DocumentListResponse, DocumentStats, DocumentInfo
from models.config_models import SystemConfig, ConfigUpdateRequest
from services.rag_service import RAGService
from services.document_service import DocumentService
from services.config_service import ConfigService
from utils.logger import setup_logging

# Setup logging
setup_logging()
logger = logging.getLogger(__name__)

# Global services
rag_service: Optional[RAGService] = None
document_service: Optional[DocumentService] = None
config_service: Optional[ConfigService] = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    global rag_service, document_service, config_service
    
    logger.info("Starting RAG System API...")
    
    try:
        # Initialize services
        config_service = ConfigService()
        rag_service = RAGService()
        document_service = DocumentService(rag_service) # Pass rag_service to document_service
        
        # Initialize connections
        await rag_service.initialize()
        await document_service.initialize()
        
        logger.info("RAG System API started successfully")
        yield
        
    except Exception as e:
        logger.error(f"Failed to start RAG System API: {e}")
        # Optionally re-raise or handle gracefully
        raise
    finally:
        logger.info("Shutting down RAG System API...")
        if rag_service:
            await rag_service.cleanup()
        if document_service:
            await document_service.cleanup()

# Create FastAPI app
app = FastAPI(
    title="RAG System API",
    description="Backend API for Retrieval-Augmented Generation System",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "RAG System API is running",
        "status": "healthy",
        "version": "1.0.0",
        "docs": "/docs"
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        # Check all services
        rag_health = await rag_service.check_health() if rag_service else False
        doc_health = await document_service.check_health() if document_service else False
        
        # Check environment variables
        required_env_vars = [
            "GEMINI_API_KEY",
            "ASTRA_DB_APPLICATION_TOKEN", 
            "ASTRA_DB_API_ENDPOINT"
        ]
        
        missing_vars = [var for var in required_env_vars if not os.getenv(var)]
        
        if missing_vars:
            logger.warning(f"Missing environment variables: {missing_vars}")
        
        return {
            "status": "healthy" if rag_health and doc_health and not missing_vars else "degraded",
            "services": {
                "rag_service": "healthy" if rag_health else "unhealthy",
                "document_service": "healthy" if doc_health else "unhealthy",
                "vector_store": "connected" if rag_health else "disconnected",
                "embeddings": "active" if rag_health else "inactive",
                "llm": "ready" if rag_health else "not ready"
            },
            "environment": {
                "missing_vars": missing_vars,
                "astra_endpoint": os.getenv("ASTRA_DB_API_ENDPOINT", "not set")[:50] + "..." if os.getenv("ASTRA_DB_API_ENDPOINT") else "not set"
            },
            "version": "1.0.0"
        }
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return {
            "status": "unhealthy",
            "error": str(e),
            "version": "1.0.0"
        }

@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Process chat message and return response"""
    try:
        logger.info(f"Processing chat request: {request.message[:100]}...")
        
        if not rag_service or not rag_service.initialized:
            raise HTTPException(status_code=503, detail="RAG service not initialized or not ready. Please check backend status.")
        
        response = await rag_service.process_query(
            query=request.message,
            conversation_id=request.conversation_id
        )
        
        return ChatResponse(
            response=response["answer"],
            sources=response.get("sources", []),
            conversation_id=request.conversation_id
        )
        
    except Exception as e:
        logger.error(f"Chat processing error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/chat/stream")
async def chat_stream(request: ChatRequest):
    """Stream chat response"""
    try:
        logger.info(f"Processing streaming chat request: {request.message[:100]}...")
        
        if not rag_service or not rag_service.initialized:
            raise HTTPException(status_code=503, detail="RAG service not initialized or not ready. Please check backend status.")
        
        async def generate_stream():
            try:
                async for chunk in rag_service.stream_query(
                    query=request.message,
                    conversation_id=request.conversation_id
                ):
                    yield f"data: {json.dumps(chunk.dict())}\n\n" # Ensure chunk is dict
                yield "data: [DONE]\n\n"
            except Exception as e:
                logger.error(f"Streaming error: {e}")
                yield f"data: {json.dumps({'error': str(e)})}\n\n"
        
        return StreamingResponse(
            generate_stream(),
            media_type="text/event-stream", # Correct media type for SSE
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "Content-Type": "text/event-stream"
            }
        )
        
    except Exception as e:
        logger.error(f"Streaming chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/documents/upload", response_model=Dict[str, Any]) # Changed to Dict[str, Any] for flexibility
async def upload_documents(
    files: List[UploadFile] = File(...),
    collection_name: Optional[str] = Form(None)
):
    """Upload and process documents"""
    try:
        logger.info(f"Uploading {len(files)} documents")
        
        if not document_service or not document_service.rag_service or not document_service.rag_service.initialized:
            raise HTTPException(status_code=503, detail="Document or RAG service not initialized. Please check backend status and ensure AstraDB is connected.")
        
        results: List[DocumentUploadResponse] = []
        for file in files:
            try:
                result = await document_service.process_document(file, collection_name)
                results.append(result)
            except Exception as e:
                logger.error(f"Error processing file {file.filename}: {e}")
                results.append(DocumentUploadResponse(
                    filename=file.filename,
                    status="error",
                    message=str(e)
                ))
        
        return {
            "message": f"Processed {len(files)} documents",
            "files": [r.dict() for r in results] # Convert Pydantic models to dicts
        }
        
    except Exception as e:
        logger.error(f"Document upload error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/documents", response_model=DocumentListResponse)
async def list_documents():
    """List all documents"""
    try:
        if not document_service:
            raise HTTPException(status_code=503, detail="Document service not initialized")
            
        documents = await document_service.list_documents()
        return DocumentListResponse(documents=documents)
        
    except Exception as e:
        logger.error(f"Document listing error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/documents/{document_id}")
async def delete_document(document_id: str):
    """Delete a document"""
    try:
        if not document_service:
            raise HTTPException(status_code=503, detail="Document service not initialized")
            
        await document_service.delete_document(document_id)
        return {"message": "Document deleted successfully"}
        
    except Exception as e:
        logger.error(f"Document deletion error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/knowledge-base/search")
async def search_knowledge_base(q: str, limit: int = 5):
    """Search knowledge base"""
    try:
        if not rag_service or not rag_service.initialized:
            raise HTTPException(status_code=503, detail="RAG service not initialized or not ready.")
            
        results = await rag_service.search_documents(query=q, limit=limit)
        return {"results": results}
        
    except Exception as e:
        logger.error(f"Knowledge base search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/knowledge-base/stats", response_model=DocumentStats)
async def get_knowledge_base_stats():
    """Get knowledge base statistics"""
    try:
        if not document_service:
            raise HTTPException(status_code=503, detail="Document service not initialized")
            
        stats = await document_service.get_stats()
        return stats
        
    except Exception as e:
        logger.error(f"Stats retrieval error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/config", response_model=SystemConfig)
async def get_config():
    """Get system configuration"""
    try:
        if not config_service:
            raise HTTPException(status_code=503, detail="Config service not initialized")
            
        config = await config_service.get_config()
        return config
        
    except Exception as e:
        logger.error(f"Config retrieval error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/config", response_model=Dict[str, Any]) # Changed to Dict[str, Any] for flexibility
async def update_config(request: ConfigUpdateRequest):
    """Update system configuration"""
    try:
        if not config_service:
            raise HTTPException(status_code=503, detail="Config service not initialized")
            
        config = await config_service.update_config(request)
        
        # Reinitialize RAG service with new config if needed
        if rag_service:
            await rag_service.update_config(config)
        
        return {"message": "Configuration updated successfully", "config": config.dict()} # Convert to dict
        
    except Exception as e:
        logger.error(f"Config update error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    # Check required environment variables
    required_vars = ["GEMINI_API_KEY", "ASTRA_DB_APPLICATION_TOKEN", "ASTRA_DB_API_ENDPOINT"]
    missing_vars = [var for var in required_vars if not os.getenv(var)]
    
    if missing_vars:
        logger.error(f"Missing required environment variables: {missing_vars}")
        logger.error("Please set these variables in your .env file")
        exit(1)
    
    logger.info("Starting RAG System API server...")
    uvicorn.run(
        "main:app",
        host="localhost",
        port=8000,
        reload=True,
        log_level="info"
    )
