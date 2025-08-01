import os
import uuid
import asyncio
from typing import List, Optional
from datetime import datetime
import tempfile
import aiofiles
from pathlib import Path
from fastapi import UploadFile
from langchain_community.document_loaders import PyPDFLoader, UnstructuredWordDocumentLoader, TextLoader
from langchain.schema import Document
import logging

from models.document_models import DocumentUploadResponse, DocumentStatus, DocumentInfo, DocumentStats
from services.rag_service import RAGService

logger = logging.getLogger(__name__)

class DocumentService:
    def __init__(self, rag_service: RAGService):
        self.supported_extensions = {'.pdf', '.docx', '.txt', '.doc'}
        self.upload_dir = Path("uploads")
        self.upload_dir.mkdir(exist_ok=True)
        self.documents_db: Dict[str, DocumentInfo] = {}  # In-memory storage for demo
        self.rag_service = rag_service # RAGService instance passed in
        
    async def initialize(self):
        """Initialize document service"""
        logger.info("Document Service initialized")
        # In a real app, you might load document info from a persistent DB here

    async def check_health(self) -> bool:
        """Check if document service is healthy"""
        try:
            # Check if upload directory exists and is writable
            if not self.upload_dir.exists() or not os.access(self.upload_dir, os.W_OK):
                logger.error(f"Upload directory {self.upload_dir} does not exist or is not writable.")
                return False
            
            # Check if RAG service is initialized and healthy
            if not self.rag_service or not await self.rag_service.check_health():
                logger.warning("RAG service is not initialized or not healthy, document processing might fail.")
                # We might still consider doc service healthy if it can save files, but processing won't work
                return False # For now, require RAG service to be healthy
            
            return True
        except Exception as e:
            logger.error(f"Document service health check failed: {e}")
            return False

    def is_supported_file(self, filename: str) -> bool:
        """Check if file type is supported"""
        if not filename:
            return False
        
        extension = os.path.splitext(filename.lower())[1]
        return extension in self.supported_extensions

    async def process_document(self, file: UploadFile, collection_name: Optional[str] = None) -> DocumentUploadResponse:
        """Process uploaded document"""
        try:
            if not self.is_supported_file(file.filename):
                return DocumentUploadResponse(
                    filename=file.filename,
                    status=DocumentStatus.ERROR,
                    message=f"Unsupported file type: {file.filename}"
                )
            
            document_id = str(uuid.uuid4())
            logger.info(f"Processing document: {file.filename} (ID: {document_id})")
            
            # Save file temporarily
            with tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(file.filename)[1]) as temp_file:
                content = await file.read()
                temp_file.write(content)
                temp_file_path = temp_file.name

            try:
                # Load document based on file type
                documents = await self._load_document(temp_file_path, file.filename)
                logger.info(f"Loaded {len(documents)} document sections from {file.filename}")
                
                # Add metadata
                for doc in documents:
                    doc.metadata.update({
                        "document_id": document_id,
                        "filename": file.filename,
                        "collection": collection_name or "default",
                        "upload_date": datetime.now().isoformat()
                    })
                
                # Add to vector store via RAG service
                chunks_created = 0
                if self.rag_service and self.rag_service.initialized:
                    chunks_created = await self.rag_service.add_documents(documents)
                    logger.info(f"Added {chunks_created} chunks to vector store")
                else:
                    logger.warning("RAG service not available - documents not added to vector store")
                    raise Exception("RAG service not ready to process documents.")
                
                # Store document info
                doc_info = DocumentInfo(
                    id=document_id,
                    filename=file.filename,
                    size=len(content),
                    upload_date=datetime.now(),
                    status="completed",
                    collection=collection_name
                )
                
                self.documents_db[document_id] = doc_info
                
                return DocumentUploadResponse(
                    filename=file.filename,
                    status=DocumentStatus.COMPLETED,
                    document_id=document_id,
                    chunks_created=chunks_created,
                    message=f"Successfully processed {file.filename} with {chunks_created} chunks"
                )
                
            finally:
                # Clean up temp file
                os.unlink(temp_file_path)
                
        except Exception as e:
            logger.error(f"Document processing error for {file.filename}: {e}")
            return DocumentUploadResponse(
                filename=file.filename,
                status=DocumentStatus.ERROR,
                message=str(e)
            )

    async def _load_document(self, file_path: str, filename: str) -> List[Document]:
        """Load document using appropriate loader"""
        extension = os.path.splitext(filename.lower())[1]
        
        try:
            if extension == '.pdf':
                loader = PyPDFLoader(file_path)
            elif extension in ['.docx', '.doc']:
                loader = UnstructuredWordDocumentLoader(file_path)
            elif extension == '.txt':
                loader = TextLoader(file_path, encoding='utf-8')
            else:
                raise ValueError(f"Unsupported file type: {extension}")
            
            # Load documents in thread pool
            documents = await asyncio.to_thread(loader.load)
            
            # Add basic metadata
            for doc in documents:
                doc.metadata.update({
                    "source": filename,
                    "file_type": extension,
                    "load_date": datetime.now().isoformat()
                })
            
            return documents
            
        except Exception as e:
            logger.error(f"Error loading document {filename}: {e}")
            raise

    async def list_documents(self) -> List[DocumentInfo]:
        """List all processed documents"""
        return list(self.documents_db.values())

    async def delete_document(self, document_id: str):
        """Delete a document"""
        try:
            if document_id not in self.documents_db:
                raise ValueError(f"Document not found: {document_id}")
            
            doc_info = self.documents_db[document_id]
            
            # Delete from vector store (if possible)
            if self.rag_service and self.rag_service.initialized:
                await self.rag_service.delete_documents([document_id])
            
            # Remove from database
            del self.documents_db[document_id]
            
            logger.info(f"Deleted document: {document_id} ({doc_info.filename})")
            
        except Exception as e:
            logger.error(f"Document deletion error: {e}")
            raise

    async def get_stats(self) -> DocumentStats:
        """Get document statistics"""
        try:
            documents = list(self.documents_db.values())
            total_size = sum(doc.size for doc in documents)
            collections = set(doc.collection for doc in documents if doc.collection)
            
            # Estimate embeddings (rough calculation)
            # In a real system, you'd query the vector store for actual chunk count
            total_embeddings = sum(doc.chunks_created for doc in self.documents_db.values() if hasattr(doc, 'chunks_created') and doc.chunks_created is not None)
            if total_embeddings == 0: # Fallback if chunks_created not available
                total_embeddings = len(documents) * 10 # Rough estimate if no chunk info
            
            return DocumentStats(
                total_documents=len(documents),
                total_embeddings=total_embeddings,
                collections=len(collections),
                storage_used=f"{total_size / (1024 * 1024):.2f} MB"
            )
            
        except Exception as e:
            logger.error(f"Stats calculation error: {e}")
            raise

    async def cleanup(self):
        """Cleanup resources"""
        logger.info("Cleaning up Document Service...")
