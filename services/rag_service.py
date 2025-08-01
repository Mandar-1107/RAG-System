import os
import uuid
from typing import List, Dict, Any, AsyncGenerator
from datetime import datetime
import asyncio
import logging

from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_astradb import AstraDBVectorStore
from langchain_text_splitters import CharacterTextSplitter
from langchain_core.documents import Document
from langchain.chains import RetrievalQA
from langchain.prompts import PromptTemplate

from models.chat_models import StreamChunk # Import StreamChunk

logger = logging.getLogger(__name__)

class RAGService:
    def __init__(self):
        self.llm = None
        self.embeddings = None
        self.vector_store = None
        self.qa_chain = None
        self.text_splitter = None
        self.initialized = False
        
    async def initialize(self):
        """Initialize the RAG service components"""
        try:
            logger.info("Initializing RAG service...")
            
            # Check required environment variables
            required_vars = [
                "GEMINI_API_KEY",
                "ASTRA_DB_APPLICATION_TOKEN", 
                "ASTRA_DB_API_ENDPOINT"
            ]
            
            missing_vars = [var for var in required_vars if not os.getenv(var)]
            if missing_vars:
                raise ValueError(f"Missing required environment variables: {missing_vars}")
            
            # Initialize embeddings
            logger.info("Initializing embeddings...")
            self.embeddings = GoogleGenerativeAIEmbeddings(
                model="models/text-embedding-004",
                google_api_key=os.getenv("GEMINI_API_KEY")
            )
            
            # Initialize LLM
            logger.info("Initializing LLM...")
            self.llm = ChatGoogleGenerativeAI(
                model="gemini-2.0-flash",
                temperature=0.7,
                google_api_key=os.getenv("GEMINI_API_KEY")
            )
            
            # Initialize vector store with AstraDB
            logger.info("Connecting to AstraDB...")
            self.vector_store = AstraDBVectorStore(
                embedding=self.embeddings,
                collection_name=os.getenv("ASTRA_DB_COLLECTION", "aviation"),
                token=os.getenv("ASTRA_DB_APPLICATION_TOKEN"),
                api_endpoint=os.getenv("ASTRA_DB_API_ENDPOINT"),
                namespace=os.getenv("ASTRA_DB_KEYSPACE", "default_keyspace")
            )
            
            # Test the connection
            logger.info("Testing AstraDB connection...")
            # Perform a small search to ensure connection is active and collection exists/is created
            try:
                test_docs = await asyncio.to_thread(
                    self.vector_store.similarity_search,
                    "test connection query",
                    k=1
                )
                logger.info(f"AstraDB connection successful. Found {len(test_docs)} test documents.")
            except Exception as e:
                logger.warning(f"AstraDB initial search failed, but connection might be okay: {e}")
                logger.warning("Collection might be empty or not yet created. It will be created on first document upload.")

            # Initialize text splitter
            self.text_splitter = CharacterTextSplitter(
                chunk_size=500,
                chunk_overlap=100,
                separator="\n"
            )
            
            # Create QA chain
            prompt_template = """Use the following pieces of context to answer the question at the end. If you don't know the answer, just say that you don't know, don't try to make up an answer.

{context}

Question: {question}
Answer: """
            
            prompt = PromptTemplate(
                template=prompt_template,
                input_variables=["context", "question"]
            )
            
            self.qa_chain = RetrievalQA.from_chain_type(
                llm=self.llm,
                chain_type="stuff",
                retriever=self.vector_store.as_retriever(search_kwargs={"k": 5}),
                chain_type_kwargs={"prompt": prompt},
                return_source_documents=True
            )
            
            self.initialized = True
            logger.info("RAG service initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize RAG service: {e}")
            self.initialized = False
            raise
    
    async def check_health(self) -> bool:
        """Check if the RAG service is healthy"""
        try:
            if not self.initialized or not all([self.llm, self.embeddings, self.vector_store]):
                return False
            
            # Test vector store connection
            await asyncio.to_thread(
                self.vector_store.similarity_search,
                "health check",
                k=1
            )
            
            # Test LLM
            test_response = await self.llm.ainvoke("Hello")
            if not test_response:
                return False
                
            return True
            
        except Exception as e:
            logger.error(f"Health check failed: {e}")
            return False
    
    async def process_query(self, query: str, conversation_id: str = "default") -> Dict[str, Any]:
        """Process a query and return response with sources"""
        try:
            if not self.initialized:
                raise ValueError("RAG service not initialized")
                
            logger.info(f"Processing query: {query[:100]}...")
            
            # Run the QA chain
            result = await asyncio.to_thread(
                self.qa_chain.invoke,
                {"query": query}
            )
            
            # Extract sources
            sources = []
            if "source_documents" in result:
                sources = [
                    doc.metadata.get("source", "Unknown")
                    for doc in result["source_documents"]
                ]
                # Remove duplicates while preserving order
                sources = list(dict.fromkeys(sources))
            
            logger.info(f"Query processed successfully. Found {len(sources)} sources.")
            
            return {
                "answer": result["result"],
                "sources": sources,
                "conversation_id": conversation_id
            }
            
        except Exception as e:
            logger.error(f"Query processing error: {e}")
            raise
    
    async def stream_query(self, query: str, conversation_id: str = "default") -> AsyncGenerator[StreamChunk, None]:
        """Stream query response"""
        try:
            if not self.initialized:
                raise ValueError("RAG service not initialized")
                
            # Perform retrieval first to get sources
            retrieved_docs = await asyncio.to_thread(
                self.vector_store.as_retriever(search_kwargs={"k": 5}).get_relevant_documents,
                query
            )
            context = "\n".join([doc.page_content for doc in retrieved_docs])
            sources = list(dict.fromkeys([doc.metadata.get("source", "Unknown") for doc in retrieved_docs]))

            prompt_template = """Use the following pieces of context to answer the question at the end. If you don't know the answer, just say that you don't know, don't try to make up an answer.

{context}

Question: {question}
Answer: """
            
            prompt = PromptTemplate(
                template=prompt_template,
                input_variables=["context", "question"]
            )
            
            full_prompt = prompt.format(context=context, question=query)

            # Stream LLM response
            first_chunk = True
            async for chunk in self.llm.astream(full_prompt):
                if first_chunk:
                    yield StreamChunk(content=chunk.content, is_complete=False, sources=sources)
                    first_chunk = False
                else:
                    yield StreamChunk(content=chunk.content, is_complete=False, sources=[]) # Only send sources with first chunk
            
            # Send completion signal
            yield StreamChunk(content="", is_complete=True, sources=[])
            
        except Exception as e:
            logger.error(f"Streaming error: {e}")
            yield StreamChunk(content=f"Error: {str(e)}", is_complete=True, sources=[])
    
    async def search_documents(self, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        """Search documents in the vector store"""
        try:
            if not self.initialized:
                raise ValueError("RAG service not initialized")
                
            docs = await asyncio.to_thread(
                self.vector_store.similarity_search,
                query,
                k=limit
            )
            
            return [
                {
                    "content": doc.page_content[:200] + "..." if len(doc.page_content) > 200 else doc.page_content,
                    "metadata": doc.metadata,
                    "score": getattr(doc, "score", 0.0)
                }
                for doc in docs
            ]
            
        except Exception as e:
            logger.error(f"Document search error: {e}")
            raise
    
    async def add_documents(self, documents: List[Document]) -> int:
        """Add documents to the vector store"""
        try:
            if not self.initialized:
                raise ValueError("RAG service not initialized")
                
            logger.info(f"Adding {len(documents)} documents to vector store...")
            
            # Split documents into chunks
            chunks = []
            for doc in documents:
                doc_chunks = self.text_splitter.split_documents([doc])
                chunks.extend(doc_chunks)
            
            # Add to vector store
            await asyncio.to_thread(
                self.vector_store.add_documents,
                chunks
            )
            
            logger.info(f"Successfully added {len(chunks)} document chunks to vector store")
            return len(chunks)
            
        except Exception as e:
            logger.error(f"Document addition error: {e}")
            raise
    
    async def delete_documents(self, document_ids: List[str]):
        """Delete documents from vector store"""
        try:
            if not self.initialized:
                raise ValueError("RAG service not initialized")
                
            # Note: AstraDB doesn't have a direct delete by metadata method
            # This is a limitation we need to work around.
            # For a real application, you'd manage document IDs in your own DB
            # and delete by ID if your vector store supports it, or re-index.
            logger.warning(f"Attempting to delete documents with IDs: {document_ids}. Note: AstraDB does not support direct deletion by metadata. This is a placeholder.")
            
        except Exception as e:
            logger.error(f"Document deletion error: {e}")
            raise
    
    async def update_config(self, config):
        """Update RAG service configuration"""
        try:
            if not self.initialized:
                return
                
            # Update LLM parameters
            if hasattr(self.llm, 'temperature'):
                self.llm.temperature = config.temperature
            
            # Update text splitter
            self.text_splitter = CharacterTextSplitter(
                chunk_size=config.chunk_size,
                chunk_overlap=config.chunk_overlap,
                separator="\n"
            )
            
            # Update retriever
            if self.vector_store:
                self.qa_chain.retriever = self.vector_store.as_retriever(
                    search_kwargs={"k": config.search_results}
                )
            
            logger.info("RAG service configuration updated")
            
        except Exception as e:
            logger.error(f"Config update error: {e}")
            raise
    
    async def cleanup(self):
        """Cleanup resources"""
        logger.info("Cleaning up RAG service...")
        self.initialized = False
