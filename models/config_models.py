from pydantic import BaseModel
from typing import Optional

class SystemConfig(BaseModel):
    model: str = "gemini-2.0-flash"
    temperature: float = 0.7
    max_tokens: int = 1000
    chunk_size: int = 500
    chunk_overlap: int = 100
    search_results: int = 5
    enable_reranking: bool = True
    api_key: str = "••••••••••••••••"

class ConfigUpdateRequest(BaseModel):
    model: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    chunk_size: Optional[int] = None
    chunk_overlap: Optional[int] = None
    search_results: Optional[int] = None
    enable_reranking: Optional[bool] = None
    api_key: Optional[str] = None
