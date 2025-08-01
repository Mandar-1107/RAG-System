from contextlib import asynccontextmanager
from typing import AsyncGenerator
import asyncio

class ContextManager:
    def __init__(self):
        self.services = {}
        self.initialized = False

    async def initialize(self):
        """Initialize all services"""
        if not self.initialized:
            # Initialize services here
            self.initialized = True

    async def cleanup(self):
        """Cleanup all services"""
        if self.initialized:
            # Cleanup services here
            self.initialized = False

# Global context manager
_context_manager = ContextManager()

def get_context_manager() -> ContextManager:
    return _context_manager

@asynccontextmanager
async def lifespan_context() -> AsyncGenerator[None, None]:
    """Application lifespan context"""
    await _context_manager.initialize()
    try:
        yield
    finally:
        await _context_manager.cleanup()
