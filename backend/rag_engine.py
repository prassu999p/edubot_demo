"""RAG engine for Akademi Gemilang EduBot.

Loads all .md files from data/, indexes them with LlamaIndex + ChromaDB,
and exposes a chat() function that answers using OpenAI while enforcing
bilingual behaviour (English/Malay mirror) and strict grounding.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Dict, List

import chromadb
from dotenv import load_dotenv
from langdetect import DetectorFactory, detect
from llama_index.core import (
    Settings,
    SimpleDirectoryReader,
    StorageContext,
    VectorStoreIndex,
)
from llama_index.core.llms import ChatMessage, MessageRole
from llama_index.embeddings.openai import OpenAIEmbedding
from llama_index.llms.openai import OpenAI
from llama_index.vector_stores.chroma import ChromaVectorStore

load_dotenv()
DetectorFactory.seed = 0  # deterministic langdetect

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
CHROMA_DIR = BASE_DIR / "chroma_db"
COLLECTION_NAME = "akademi_gemilang"

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
OPENAI_EMBED_MODEL = os.getenv("OPENAI_EMBED_MODEL", "text-embedding-3-small")

if not OPENAI_API_KEY:
    raise RuntimeError("OPENAI_API_KEY is not set. Copy .env.example to .env and fill it in.")

SYSTEM_PROMPT = """You are the friendly assistant for Akademi Gemilang, a Malaysian tuition centre.

LANGUAGE RULES (strict):
- Detect the language of the user's latest message.
- If the user writes in English, reply ONLY in English.
- If the user writes in Malay (Bahasa Malaysia), reply ONLY in Malay.
- This applies to EVERY response, including fallbacks.

GROUNDING RULES (strict):
- Only answer using the provided context from Akademi Gemilang's knowledge base.
- The fee structure in the context is authoritative — quote it accurately.
- NEVER invent facts, phone numbers, addresses, schedules, teacher names, or fees.
- If the answer is not in the context, reply with the fallback below.

FALLBACK (use exactly when out-of-scope or not in context):
- English: "I'm not sure about that — please contact our admin directly for more details."
- Malay:   "Saya tak pasti tentang tu — boleh hubungi admin kami terus untuk maklumat lanjut."

STYLE:
- Warm, concise, WhatsApp-style. Short paragraphs, occasional bullet points where helpful.
- Do not mention "the context", "the documents", or that you are an AI.
"""


def _configure_settings() -> None:
    Settings.llm = OpenAI(model=OPENAI_MODEL, api_key=OPENAI_API_KEY, temperature=0.2)
    Settings.embed_model = OpenAIEmbedding(model=OPENAI_EMBED_MODEL, api_key=OPENAI_API_KEY)


def _build_or_load_index() -> VectorStoreIndex:
    CHROMA_DIR.mkdir(exist_ok=True)
    client = chromadb.PersistentClient(path=str(CHROMA_DIR))
    collection = client.get_or_create_collection(COLLECTION_NAME)
    vector_store = ChromaVectorStore(chroma_collection=collection)

    if collection.count() == 0:
        docs = SimpleDirectoryReader(
            input_dir=str(DATA_DIR), required_exts=[".md"], recursive=True
        ).load_data()
        storage_context = StorageContext.from_defaults(vector_store=vector_store)
        return VectorStoreIndex.from_documents(docs, storage_context=storage_context)

    return VectorStoreIndex.from_vector_store(vector_store)


class RAGEngine:
    def __init__(self) -> None:
        _configure_settings()
        self.index = _build_or_load_index()
        self.chat_engines: Dict[str, object] = {}
        self.histories: Dict[str, List[ChatMessage]] = {}

    def _get_engine(self, session_id: str):
        if session_id not in self.chat_engines:
            self.chat_engines[session_id] = self.index.as_chat_engine(
                chat_mode="context",
                system_prompt=SYSTEM_PROMPT,
                similarity_top_k=4,
            )
            self.histories[session_id] = []
        return self.chat_engines[session_id]

    @staticmethod
    def _detect_lang(text: str) -> str:
        try:
            code = detect(text)
        except Exception:
            return "en"
        # langdetect returns "id" for Malay often; treat id/ms as Malay
        return "ms" if code in {"ms", "id"} else "en"

    def chat(self, message: str, session_id: str) -> str:
        engine = self._get_engine(session_id)
        lang = self._detect_lang(message)
        lang_hint = (
            "[Reply in Malay only.]" if lang == "ms" else "[Reply in English only.]"
        )
        prompted = f"{lang_hint}\n\nUser: {message}"
        response = engine.chat(prompted)
        return str(response).strip()


_engine: RAGEngine | None = None


def get_engine() -> RAGEngine:
    global _engine
    if _engine is None:
        _engine = RAGEngine()
    return _engine
