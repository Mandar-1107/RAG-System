#!/usr/bin/env python3
"""
Test script to verify AstraDB and Gemini API connections
"""

import os
import asyncio
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_astradb import AstraDBVectorStore
from langchain_core.documents import Document

# Load environment variables
load_dotenv()

async def test_connections():
    """Test all connections"""
    print("🧪 Testing RAG System Connections...")
    print("=" * 50)
    
    # Check environment variables
    required_vars = [
        "GEMINI_API_KEY",
        "ASTRA_DB_APPLICATION_TOKEN", 
        "ASTRA_DB_API_ENDPOINT"
    ]
    
    print("1. Checking environment variables...")
    missing_vars = []
    for var in required_vars:
        if os.getenv(var):
            print(f"   ✅ {var}: Set")
        else:
            print(f"   ❌ {var}: Missing")
            missing_vars.append(var)
    
    if missing_vars:
        print(f"\n❌ Missing required variables: {missing_vars}")
        print("Please set these in your .env file")
        return False
    
    try:
        # Test Gemini API
        print("\n2. Testing Gemini API connection...")
        embeddings = GoogleGenerativeAIEmbeddings(
            model="models/text-embedding-004",
            google_api_key=os.getenv("GEMINI_API_KEY")
        )
        
        llm = ChatGoogleGenerativeAI(
            model="gemini-2.0-flash",
            temperature=0.7,
            google_api_key=os.getenv("GEMINI_API_KEY")
        )
        
        # Test embedding
        test_embedding = await embeddings.aembed_query("test")
        print(f"   ✅ Embeddings working (dimension: {len(test_embedding)})")
        
        # Test LLM
        response = await llm.ainvoke("Hello, respond with 'Connection successful'")
        print(f"   ✅ LLM working: {response.content[:50]}...")
        
        # Test AstraDB
        print("\n3. Testing AstraDB connection...")
        vector_store = AstraDBVectorStore(
            embedding=embeddings,
            collection_name=os.getenv("ASTRA_DB_COLLECTION", "aviation"),
            token=os.getenv("ASTRA_DB_APPLICATION_TOKEN"),
            api_endpoint=os.getenv("ASTRA_DB_API_ENDPOINT"),
            namespace=os.getenv("ASTRA_DB_KEYSPACE", "default_keyspace")
        )
        
        # Test search (this will create the collection if it doesn't exist)
        results = await asyncio.to_thread(
            vector_store.similarity_search,
            "test query",
            k=1
        )
        print(f"   ✅ AstraDB connection successful (found {len(results)} documents)")
        
        # Test adding a document
        print("\n4. Testing document addition...")
        test_doc = Document(
            page_content="This is a test document for connection verification.",
            metadata={"source": "connection_test", "test": True}
        )
        
        await asyncio.to_thread(vector_store.add_documents, [test_doc])
        print("   ✅ Document addition successful")
        
        # Verify the document was added
        search_results = await asyncio.to_thread(
            vector_store.similarity_search,
            "test document connection verification",
            k=1
        )
        
        if search_results and "test document" in search_results[0].page_content:
            print("   ✅ Document retrieval successful")
        else:
            print("   ⚠️  Document retrieval unclear")
        
        print("\n🎉 All connections successful!")
        print("\nYou can now start the server with: python main.py")
        return True
        
    except Exception as e:
        print(f"\n❌ Connection test failed: {e}")
        return False

if __name__ == "__main__":
    asyncio.run(test_connections())
