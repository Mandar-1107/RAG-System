from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class ChatMessage(BaseModel):
    role: str
    content: str
    timestamp: datetime
    sources: Optional[List[str]] = None

class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = "default"

class ChatResponse(BaseModel):
    response: str
    sources: List[str] = []
    conversation_id: str

class StreamChatResponse(BaseModel):
    chunk: str
    sources: List[str] = []
    conversation_id: str
    finished: bool = False

class StreamChunk(BaseModel):
    content: str
    is_complete: bool = False
    sources: List[str] = []
