from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from enum import Enum

class DocumentStatus(str, Enum):
    UPLOADING = "uploading"
    PROCESSING = "processing"
    COMPLETED = "completed"
    ERROR = "error"

class DocumentUploadResponse(BaseModel):
    filename: str
    status: DocumentStatus
    message: Optional[str] = None
    document_id: Optional[str] = None
    chunks_created: Optional[int] = None # Added to track actual chunks

class DocumentInfo(BaseModel):
    id: str
    filename: str
    size: int
    upload_date: datetime
    status: str
    collection: Optional[str] = None
    chunks_created: Optional[int] = None # Added to store chunks count

class DocumentListResponse(BaseModel):
    documents: List[DocumentInfo]

class DocumentStats(BaseModel):
    total_documents: int
    total_embeddings: int
    collections: int
    storage_used: str
