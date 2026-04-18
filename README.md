# EduBot — Akademi Gemilang (Demo)

WhatsApp-style AI chatbot demo for a fictional Malaysian tuition centre. Bilingual (English / Bahasa Malaysia), grounded on local Markdown knowledge base via RAG.

## Stack
- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** FastAPI (Python)
- **RAG:** LlamaIndex + ChromaDB (persistent local)
- **LLM:** OpenAI `gpt-4o-mini`
- **Embeddings:** OpenAI `text-embedding-3-small`

## Run

### 1. Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # paste your OPENAI_API_KEY
uvicorn main:app --reload --port 8000
```
First run ingests all `data/*.md` into `chroma_db/`. Delete that folder to reindex after editing knowledge base files.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 — Vite proxies `/chat` → backend at `:8000`.

## Behaviour
- Detects EN vs MS and mirrors the language in every reply.
- Only answers from `backend/data/*.md`; otherwise returns the bilingual fallback.
- Fees are authoritative from `data/fees.md`.
