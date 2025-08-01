import os
from typing import Optional
from models.config_models import SystemConfig, ConfigUpdateRequest
import logging

logger = logging.getLogger(__name__)

class ConfigService:
    def __init__(self):
        self.config = SystemConfig()
        self._load_from_env()
    
    def _load_from_env(self):
        """Load configuration from environment variables"""
        self.config.model = os.getenv("LLM_MODEL", "gemini-2.0-flash")
        self.config.temperature = float(os.getenv("LLM_TEMPERATURE", "0.7"))
        self.config.max_tokens = int(os.getenv("LLM_MAX_TOKENS", "1000"))
        self.config.chunk_size = int(os.getenv("CHUNK_SIZE", "500"))
        self.config.chunk_overlap = int(os.getenv("CHUNK_OVERLAP", "100"))
        self.config.search_results = int(os.getenv("SEARCH_RESULTS", "5"))
        self.config.enable_reranking = os.getenv("ENABLE_RERANKING", "true").lower() == "true"
        
        # Mask API key for security
        api_key = os.getenv("GEMINI_API_KEY", "")
        self.config.api_key = "••••••••••••••••" if api_key else ""
    
    async def get_config(self) -> SystemConfig:
        """Get current system configuration"""
        return self.config
    
    async def update_config(self, request: ConfigUpdateRequest) -> SystemConfig:
        """Update system configuration"""
        try:
            # Update only provided fields
            if request.model is not None:
                self.config.model = request.model
            if request.temperature is not None:
                self.config.temperature = request.temperature
            if request.max_tokens is not None:
                self.config.max_tokens = request.max_tokens
            if request.chunk_size is not None:
                self.config.chunk_size = request.chunk_size
            if request.chunk_overlap is not None:
                self.config.chunk_overlap = request.chunk_overlap
            if request.search_results is not None:
                self.config.search_results = request.search_results
            if request.enable_reranking is not None:
                self.config.enable_reranking = request.enable_reranking
            if request.api_key is not None and request.api_key != "••••••••••••••••":
                # Update environment variable for API key
                os.environ["GEMINI_API_KEY"] = request.api_key
                self.config.api_key = "••••••••••••••••"
            
            logger.info("Configuration updated successfully")
            return self.config
            
        except Exception as e:
            logger.error(f"Configuration update error: {e}")
            raise
