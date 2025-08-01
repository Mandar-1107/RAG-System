#!/usr/bin/env python3
"""
Setup script for RAG System Backend
"""

import os
import sys
import subprocess
from pathlib import Path

def install_dependencies():
    """Install Python dependencies"""
    try:
        print("📦 Installing Python dependencies...")
        result = subprocess.run([
            sys.executable, "-m", "pip", "install", "-r", "requirements.txt"
        ], check=True, capture_output=True, text=True)
        print("   ✅ Dependencies installed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"   ❌ Failed to install dependencies: {e}")
        print(f"   Error output: {e.stderr}")
        return False

def create_directories():
    """Create necessary directories"""
    directories = [
        "uploads",
        "logs", 
        "data"
    ]
    
    print("📁 Creating directories...")
    for directory in directories:
        Path(directory).mkdir(exist_ok=True)
        print(f"   ✅ Created: {directory}")

def create_env_file():
    """Create .env file from template if it doesn't exist"""
    env_file = Path(".env")
    env_example = Path(".env.example")
    
    print("⚙️  Setting up environment file...")
    if not env_file.exists() and env_example.exists():
        env_file.write_text(env_example.read_text())
        print("   ✅ Created .env file from template")
        print("   ⚠️  Please edit .env file with your actual API keys")
    elif env_file.exists():
        print("   ✅ .env file already exists")
    else:
        print("   ❌ No .env.example file found")

def main():
    """Main setup function"""
    print("🚀 Setting up RAG System Backend...")
    print("=" * 50)
    
    # Create directories
    create_directories()
    
    # Install dependencies
    if not install_dependencies():
        sys.exit(1)
    
    # Create .env file
    create_env_file()
    
    print("\n✅ Setup completed!")
    print("\n📝 Next steps:")
    print("1. Edit the .env file with your API keys:")
    print("   - GEMINI_API_KEY (from Google AI Studio)")
    print("   - ASTRA_DB_APPLICATION_TOKEN (from DataStax)")
    print("   - ASTRA_DB_API_ENDPOINT (from DataStax)")
    print("\n2. Test connections: python scripts/test_connection.py")
    print("3. Start server: python main.py")
    print("4. Visit: http://localhost:8000/docs for API documentation")

if __name__ == "__main__":
    main()
