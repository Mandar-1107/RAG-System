# RAG System: Intelligent Document Q&A Platform

A full-stack AI-powered application that allows users to upload documents and ask intelligent questions about their content using Retrieval-Augmented Generation (RAG) technology.

## Features

- **Multi-format Document Support**: Upload PDF, TXT, DOC, and DOCX files
- **Intelligent Chat Interface**: Ask questions about your documents with source attribution
- **Real-time Processing**: Live progress tracking for document uploads and processing
- **Knowledge Base Management**: View statistics and manage your document collection
- **Configurable AI Settings**: Adjust model parameters, chunk sizes, and search settings
- **Modern UI**: Responsive design with dark/light mode support
- **Health Monitoring**: Real-time backend status and connection monitoring

## Architecture

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: FastAPI, Python, LangChain
- **AI/ML**: Google Gemini 2.0, Google Text Embeddings
- **Database**: AstraDB (Vector Database)
- **Deployment**: Docker, Docker Compose

## Prerequisites

- Node.js 18+ and npm/yarn
- Python 3.11+
- Docker and Docker Compose (optional)
- Google AI Studio account
- DataStax Astra account

## Getting API Keys and Tokens

### 1. Google Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Copy the generated API key (starts with `AIzaSy...`)
5. Save this as your `GEMINI_API_KEY`

### 2. AstraDB Setup

1. Go to [DataStax Astra](https://astra.datastax.com/)
2. Sign up for a free account
3. Click **"Create Database"**
4. Choose:
   - **Database name**: `rag-system` (or any name you prefer)
   - **Keyspace**: `default_keyspace`
   - **Cloud Provider**: Any (AWS recommended)
   - **Region**: Choose closest to your location
5. Wait for database creation (2-3 minutes)
6. Once created, click **"Connect"**
7. Go to **"Generate Token"** tab
8. Select role: **"Database Administrator"**
9. Click **"Generate Token"**
10. Copy the generated token (starts with `AstraCS:...`)
11. Go back to database overview and copy the **API Endpoint** (looks like `https://xxx-xxx.apps.astra.datastax.com`)

## Installation & Setup

### Option 1: Manual Setup

#### Backend Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd rag-system
   ```

2. **Set up Python environment**
   ```bash
   python -m venv venv
   
   # On Windows
   venv\\Scripts\\activate
   
   # On macOS/Linux
   source venv/bin/activate
   ```

3. **Install Python dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Create environment file**
   ```bash
   cp .env.example .env
   ```

5. **Edit .env file with your credentials**
   ```env
   # Google Generative AI
   GEMINI_API_KEY=AIzaSyC26tJP0Lbj-HIEjPouBYeUopmXtaDN1lA
   
   # AstraDB Configuration
   ASTRA_DB_APPLICATION_TOKEN=AstraCS:your-token-here
   ASTRA_DB_API_ENDPOINT=https://your-database-id-region.apps.astra.datastax.com
   ASTRA_DB_KEYSPACE=default_keyspace
   ASTRA_DB_COLLECTION=aviation
   
   # LLM Configuration
   LLM_MODEL=gemini-2.0-flash
   LLM_TEMPERATURE=0.7
   LLM_MAX_TOKENS=1000
   
   # Document Processing
   CHUNK_SIZE=500
   CHUNK_OVERLAP=100
   SEARCH_RESULTS=5
   ENABLE_RERANKING=true
   ```

6. **Test the connection**
   ```bash
   python scripts/test_connection.py
   ```

7. **Start the backend server**
   ```bash
   python main.py
   ```

   The backend will be available at `http://localhost:8000`

#### Frontend Setup

1. **Open a new terminal and navigate to frontend directory**
   ```bash
   # If you're using the v0 generated code, the frontend is in the same directory
   # If you have a separate frontend folder, navigate to it
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Create environment file**
   ```bash
   echo "FASTAPI_URL=http://localhost:8000" > .env.local
   ```

4. **Start the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

   The frontend will be available at `http://localhost:3000`

### Option 2: Docker Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd rag-system
   ```

2. **Create environment file**
   ```bash
   cp .env.example .env
   ```

3. **Edit .env file with your credentials** (same as manual setup)

4. **Start with Docker Compose**
   ```bash
   docker-compose up --build
   ```

   - Backend: `http://localhost:8000`
   - Frontend: `http://localhost:3000`

## Project Structure

```
rag-system/
├── app/                        # Next.js app directory (Frontend)
│   ├── api/                   # Next.js API routes
│   │   ├── chat/
│   │   │   └── route.ts       # Chat API proxy
│   │   ├── health/
│   │   │   └── route.ts       # Health check proxy
│   │   └── knowledge-base/
│   │       └── stats/
│   │           └── route.ts   # Stats API proxy
│   ├── globals.css            # Global styles
│   ├── layout.tsx             # Root layout
│   └── page.tsx               # Main dashboard page
├── components/                 # React components
│   ├── ui/                    # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   └── ...
│   ├── chat-interface.tsx     # Chat component
│   ├── document-upload.tsx    # File upload component
│   ├── knowledge-base-stats-card.tsx
│   ├── system-status.tsx      # System status display
│   ├── config-panel.tsx       # Configuration panel
│   ├── backend-status.tsx     # Backend connection status
│   └── setup-guide.tsx        # Setup instructions
├── hooks/                     # Custom React hooks
│   ├── use-mobile.ts
│   └── use-toast.ts
├── lib/                       # Utility libraries
│   └── utils.ts               # Utility functions
├── models/                    # Python Pydantic models (Backend)
│   ├── chat_models.py         # Chat request/response models
│   ├── document_models.py     # Document models
│   └── config_models.py       # Configuration models
├── services/                  # Backend services
│   ├── rag_service.py         # RAG pipeline implementation
│   ├── document_service.py    # Document processing service
│   └── config_service.py      # Configuration management
├── scripts/                   # Utility scripts
│   ├── setup.py              # Setup automation
│   └── test_connection.py     # Connection testing
├── utils/                     # Backend utilities
│   └── logger.py             # Logging configuration
├── main.py                    # FastAPI application entry point
├── contextual.py              # Context management
├── requirements.txt           # Python dependencies
├── package.json               # Node.js dependencies
├── .env.example              # Environment template
├── Dockerfile                # Docker configuration
├── docker-compose.yml        # Docker Compose configuration
├── tailwind.config.ts        # Tailwind CSS configuration
├── tsconfig.json             # TypeScript configuration
├── next.config.mjs           # Next.js configuration
└── README.md                 # This file
```

## Configuration Options

### Backend Configuration (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `GEMINI_API_KEY` | Google Gemini API key | Required |
| `ASTRA_DB_APPLICATION_TOKEN` | AstraDB access token | Required |
| `ASTRA_DB_API_ENDPOINT` | AstraDB API endpoint | Required |
| `ASTRA_DB_KEYSPACE` | Database keyspace | `default_keyspace` |
| `ASTRA_DB_COLLECTION` | Collection name | `aviation` |
| `LLM_MODEL` | Gemini model to use | `gemini-2.0-flash` |
| `LLM_TEMPERATURE` | Response creativity (0-2) | `0.7` |
| `CHUNK_SIZE` | Document chunk size | `500` |
| `CHUNK_OVERLAP` | Chunk overlap size | `100` |
| `SEARCH_RESULTS` | Number of results to retrieve | `5` |

### Frontend Configuration (.env.local)

| Variable | Description | Default |
|----------|-------------|---------|
| `FASTAPI_URL` | Backend API URL | `http://localhost:8000` |

## Usage Examples

### 1. Research Assistant
1. Upload research papers (PDFs)
2. Ask: "What are the main findings in the uploaded papers?"
3. Ask: "Compare the methodologies used in different studies"

### 2. Document Analysis
1. Upload business documents or reports
2. Ask: "What are the key recommendations?"
3. Ask: "Summarize the financial projections"

### 3. Personal Knowledge Base
1. Upload your notes, articles, or books
2. Ask: "What did I learn about machine learning?"
3. Ask: "Find information about project management best practices"

## API Endpoints

### Backend Endpoints (FastAPI)

- `GET /` - Root endpoint
- `GET /health` - Health check
- `POST /api/chat` - Chat with documents
- `POST /api/chat/stream` - Streaming chat
- `POST /api/documents/upload` - Upload documents
- `GET /api/documents` - List documents
- `DELETE /api/documents/{id}` - Delete document
- `GET /api/knowledge-base/search` - Search knowledge base
- `GET /api/knowledge-base/stats` - Get statistics
- `GET /api/config` - Get configuration
- `PUT /api/config` - Update configuration

### Frontend API Routes (Next.js)

- `GET /api/health` - Proxy to backend health check
- `POST /api/chat` - Proxy to backend chat
- `GET /api/knowledge-base/stats` - Proxy to backend stats

## Acknowledgments
- [Google AI](https://ai.google/) for Gemini LLM and embeddings
- [DataStax Astra](https://astra.datastax.com/) for vector database
- [FastAPI](https://fastapi.tiangolo.com/) for the backend framework
- [Next.js](https://nextjs.org/) for the frontend framework
- [shadcn/ui](https://ui.shadcn.com/) for UI components
