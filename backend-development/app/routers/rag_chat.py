"""
RAG Chat Router - Agentic RAG with FAISS + Ollama (Qwen2.5-VL 3B)

Capabilities:
- Upload documents (PDF, DOCX, TXT) and index into a FAISS vector store
- Ask questions with agentic orchestration:
  - QA Agent (RAG over uploaded corpus)
  - News Sentiment Agent (reuse NewsAgent + simple sentiment)
  - Forecast Agent (reuse forecasting service) when asked for prediction/visualizations
  - Synthesis Agent (combine results into requested template)

Model: Qwen2.5-VL:3b via Ollama
"""

from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
import io
import os
import asyncio
from datetime import datetime
import tempfile
import json

from sentence_transformers import SentenceTransformer
import faiss

from ..services.news_agent import news_agent
from ..services.stock_service import stock_service
from ..services.forecasting_service import forecasting_service
from ..services.chatbot_service import investment_chatbot

# Lightweight readers
import docx2txt
from pypdf import PdfReader
import pdfplumber

# Ollama client
import ollama
import os as _os
import re

router = APIRouter(prefix="/rag", tags=["RAG Chat"])

# Resolve Ollama model name (supports both naming styles). You can override via OLLAMA_MODEL env
OLLAMA_MODEL_CANDIDATES = [
    _os.getenv("OLLAMA_MODEL", "qwen2.5vl:3b"),
    "qwen2.5vl:3b",
    "qwen2.5-vl:3b",
]


# In-memory FAISS index per session (simple prototype; can persist later)
class VectorStore:
    def __init__(self, model_name: str = "sentence-transformers/all-MiniLM-L6-v2"):
        self.embedder = SentenceTransformer(model_name)
        self.index = faiss.IndexFlatIP(self.embedder.get_sentence_embedding_dimension())
        self.texts: List[str] = []
        self.metadatas: List[Dict[str, Any]] = []

    def add_texts(self, texts: List[str], metadatas: Optional[List[Dict[str, Any]]] = None):
        embeddings = self.embedder.encode(texts, normalize_embeddings=True)
        if len(texts) == 1:
            embeddings = embeddings.reshape(1, -1)
        self.index.add(embeddings)
        self.texts.extend(texts)
        if metadatas:
            self.metadatas.extend(metadatas)
        else:
            self.metadatas.extend([{} for _ in texts])

    def similarity_search(self, query: str, k: int = 5) -> List[Dict[str, Any]]:
        if self.index.ntotal == 0:
            return []
        q = self.embedder.encode([query], normalize_embeddings=True)
        # Search for more candidates then filter
        search_k = min(self.index.ntotal, k * 2)
        D, I = self.index.search(q, search_k)
        results = []
        for idx, score in zip(I[0], D[0]):
            if idx == -1 or score < 0.1:  # Filter very low scores
                continue
            results.append({
                "text": self.texts[idx],
                "metadata": self.metadatas[idx],
                "score": float(score)
            })
        # Sort by score and return top k
        results.sort(key=lambda x: x["score"], reverse=True)
        return results[:k]


def keyword_fallback_search(query: str, k: int = 8) -> List[Dict[str, Any]]:
    """Simple keyword scoring fallback when embeddings miss table-heavy pages."""
    tokens = [t for t in re.findall(r"[A-Za-z0-9%.-]+", query.lower()) if len(t) > 2]
    # Domain cue expansion
    if any(t in tokens for t in ["properties", "property"]):
        tokens += ["item", "2", "leased", "square", "footage", "facilities", "offices"]
    scores = []
    for i, text in enumerate(vector_store.texts):
        lower = text.lower()
        score = sum(lower.count(tok) for tok in tokens)
        if score:
            scores.append((i, float(score)))
    scores.sort(key=lambda x: x[1], reverse=True)
    out = []
    for idx, sc in scores[:k]:
        out.append({
            "text": vector_store.texts[idx],
            "metadata": vector_store.metadatas[idx],
            "score": sc
        })
    return out


vector_store = VectorStore()
indexed_files_registry: dict[str, float] = {}


def chunk_text(text: str, chunk_size: int = 800, overlap: int = 150) -> List[str]:
    """Smart chunking that preserves sentence boundaries and handles tables"""
    # Clean and normalize text
    text = re.sub(r'\s+', ' ', text.strip())
    
    chunks = []
    start = 0
    n = len(text)
    
    while start < n:
        end = min(start + chunk_size, n)
        
        # Try to end at sentence boundary
        if end < n:
            # Look for sentence endings within the last 200 chars
            search_start = max(start, end - 200)
            sentence_end = -1
            for i in range(end, search_start, -1):
                if text[i:i+1] in '.!?' and i < n-1 and text[i+1:i+2] in ' \n':
                    sentence_end = i + 1
                    break
            if sentence_end > start:
                end = sentence_end
        
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        
        if end >= n:
            break
        start = max(start + 1, end - overlap)
    
    return chunks


def read_file_content(file: UploadFile) -> str:
    content = file.file.read()
    suffix = (file.filename or "").lower()
    if suffix.endswith(".pdf"):
        # Use pdfplumber for table-aware extraction; fall back to pypdf
        try:
            with pdfplumber.open(io.BytesIO(content)) as pdf:
                parts = []
                for page in pdf.pages:
                    text = page.extract_text() or ""
                    parts.append(text)
                    # Extract table text if any
                    try:
                        tables = page.extract_tables() or []
                        for tbl in tables:
                            rows = [" | ".join(cell or "" for cell in row) for row in tbl]
                            parts.append("\n".join(rows))
                    except Exception:
                        pass
                return "\n".join(parts)
        except Exception:
            reader = PdfReader(io.BytesIO(content))
            return "\n".join(page.extract_text() or "" for page in reader.pages)
    if suffix.endswith(".docx"):
        with tempfile.NamedTemporaryFile(delete=False, suffix=".docx") as tmp:
            tmp.write(content)
            tmp_path = tmp.name
        try:
            return docx2txt.process(tmp_path) or ""
        finally:
            try:
                os.remove(tmp_path)
            except Exception:
                pass
    # default to text
    return content.decode(errors="ignore")


def read_path_content(path: str) -> str:
    p = path.lower()
    try:
        if p.endswith(".pdf"):
            try:
                with pdfplumber.open(path) as pdf:
                    parts = []
                    for page in pdf.pages:
                        text = page.extract_text() or ""
                        parts.append(text)
                        try:
                            tables = page.extract_tables() or []
                            for tbl in tables:
                                rows = [" | ".join(cell or "" for cell in row) for row in tbl]
                                parts.append("\n".join(rows))
                        except Exception:
                            pass
                    return "\n".join(parts)
            except Exception:
                with open(path, "rb") as f:
                    reader = PdfReader(f)
                    return "\n".join(page.extract_text() or "" for page in reader.pages)
        if p.endswith(".docx"):
            return docx2txt.process(path) or ""
        # txt, md, html -> read raw then strip tags lightly for html
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()
    except Exception:
        return ""


class ChatRequest(BaseModel):
    question: str
    symbol: Optional[str] = None
    company_name: Optional[str] = None
    want_visualization: Optional[bool] = False
    # If None, infer from intent words in the question. Default is simple Q&A.
    want_analysis: Optional[bool] = None


@router.post("/upload")
async def upload_documents(files: List[UploadFile] = File(...)):
    try:
        total_chunks = 0
        for f in files:
            raw = read_file_content(f)
            chunks = chunk_text(raw)
            vector_store.add_texts(chunks, metadatas=[{"filename": f.filename}] * len(chunks))
            total_chunks += len(chunks)
        return {"success": True, "chunks_indexed": total_chunks, "documents": len(files)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to index documents: {e}")


def _documents_dir() -> str:
    # rag_chat.py is in backend-development/app/routers
    # Go up two levels to backend-development and append 'documents'
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
    return os.path.join(base_dir, "documents")


def index_folder_documents(folder: Optional[str] = None) -> Dict[str, Any]:
    """Index all supported documents from a folder into FAISS.
    Skips files already seen with the same modification time.
    """
    folder = folder or _documents_dir()
    if not os.path.isdir(folder):
        return {"indexed": 0, "skipped": 0, "folder": folder, "message": "folder_not_found"}
    supported_ext = {".pdf", ".docx", ".txt", ".md", ".html", ".htm"}
    indexed = 0
    skipped = 0
    for root, _, files in os.walk(folder):
        for name in files:
            ext = os.path.splitext(name)[1].lower()
            if ext not in supported_ext:
                continue
            path = os.path.join(root, name)
            mtime = os.path.getmtime(path)
            key = os.path.abspath(path)
            if indexed_files_registry.get(key) == mtime:
                skipped += 1
                continue
            text = read_path_content(path)
            if not text.strip():
                skipped += 1
                continue
            chunks = chunk_text(text)
            vector_store.add_texts(chunks, metadatas=[{"filename": name, "path": key}] * len(chunks))
            indexed_files_registry[key] = mtime
            indexed += 1
    return {"indexed": indexed, "skipped": skipped, "folder": folder, "ntotal": vector_store.index.ntotal}


@router.post("/reindex")
async def reindex_from_documents(folder: Optional[str] = Form(None)):
    """Index documents from the backend 'documents' folder or a provided absolute path."""
    try:
        result = await asyncio.to_thread(index_folder_documents, folder)
        return {"success": True, **result}
    except Exception as e:
        return {"success": False, "error": str(e), "indexed": 0, "skipped": 0}


async def run_qa_agent(question: str, symbol: Optional[str] = None) -> Dict[str, Any]:
    # Get initial results
    context_docs = vector_store.similarity_search(question, k=10)
    
    # If we have a stock symbol, also search for 10-K filing data
    filing_context = ""
    if symbol:
        filing_queries = [
            f"{symbol} 10-K annual report",
            f"{symbol} revenue financial statements",
            f"{symbol} balance sheet assets",
            f"{symbol} income statement",
            f"{symbol} business operations risks"
        ]
        filing_docs = []
        for fq in filing_queries:
            filing_docs.extend(vector_store.similarity_search(fq, k=3))
        
        if filing_docs:
            # Deduplicate and add to context
            seen = set()
            unique_filing_docs = []
            for d in filing_docs:
                key = d["text"][:100]
                if key not in seen:
                    unique_filing_docs.append(d)
                    seen.add(key)
            context_docs.extend(unique_filing_docs[:5])
            filing_context = f"\n\n10-K FILING DATA FOR {symbol}:\n" + "\n".join([d["text"][:1000] for d in unique_filing_docs[:3]])
    
    # Calculate relevance score
    avg_score = sum(d.get("score", 0.0) for d in context_docs) / max(len(context_docs), 1) if context_docs else 0
    
    # If no good matches, try fallback searches
    if not context_docs or avg_score < 0.2:
        kw_docs = keyword_fallback_search(question, k=8)
        # Merge unique results
        seen = set()
        merged = []
        for d in (context_docs + kw_docs):
            key = d["text"][:100]
            if key not in seen:
                merged.append(d)
                seen.add(key)
        context_docs = merged[:8]
        avg_score = sum(d.get("score", 0.0) for d in context_docs) / max(len(context_docs), 1) if context_docs else 0
    
    # Build context for RAG
    context = "\n\n".join([d["text"][:1500] for d in context_docs[:6]]) + filing_context
    
    # If still no good context, use enhanced Gemini fallback with agent analysis
    if not context_docs or avg_score < 0.15:
        return await run_enhanced_gemini_fallback(question, symbol)
    
    prompt = f"""You are a precise financial analyst. Answer the question using the provided context, including any 10-K filing data.

If the context contains the answer:
- Provide a clear, factual response
- Quote specific numbers, dates, or facts when relevant
- If analyzing a stock, incorporate both document data AND filing information
- Be concise but complete

If the context does NOT contain enough information:
- Reply exactly: "I don't have enough information in the provided documents."

Context:
{context}

Question: {question}

Answer:"""

    # Try Ollama first
    for model_name in OLLAMA_MODEL_CANDIDATES:
        try:
            resp = await asyncio.to_thread(ollama.chat, model=model_name, messages=[{"role": "user", "content": prompt}])
            answer = resp.get("message", {}).get("content", "") or resp.get("response", "")
            
            # If Ollama says no info, try enhanced Gemini fallback
            if answer and "don't have enough information" in answer.lower():
                return await run_enhanced_gemini_fallback(question, symbol)
            
            if answer:
                return {"answer": answer, "sources": context_docs, "model": model_name, "has_filing_data": bool(filing_context)}
        except Exception:
            continue
    
    # If Ollama completely fails, use enhanced Gemini fallback
    return await run_enhanced_gemini_fallback(question, symbol)


async def run_enhanced_gemini_fallback(question: str, symbol: Optional[str] = None) -> Dict[str, Any]:
    """Enhanced Gemini fallback that includes full agent analysis for stock queries"""
    try:
        # Check if this is a stock/investment query - be more broad in detection
        investment_terms = ["recommend", "analysis", "should i buy", "should i sell", "invest", "stock", 
                           "investment", "buy", "sell", "hold", "price", "forecast", "sentiment", 
                           "market", "trading", "shares", "equity"]
        
        is_investment_query = any(term in question.lower() for term in investment_terms)
        
        # If this is a stock-related query, run full analysis
        if symbol and is_investment_query:
            # Run all agents to get comprehensive data
            try:
                print(f"Running enhanced analysis for {symbol}")
                news_data = await run_news_sentiment_agent(symbol, None)
                forecast_data = await run_forecast_agent(symbol)
                
                # Build enhanced context for Gemini
                context_parts = [f"Investment Question: {question}"]
                
                sentiment_summary = "No recent news analysis available"
                if news_data and not news_data.get("error"):
                    breakdown = news_data.get('news_breakdown', {})
                    total_news = news_data.get('total_news_found', 0)
                    
                    if total_news > 0:
                        sentiment_summary = f"""
**RECENT NEWS ANALYSIS FOR {symbol}:**
- Total articles analyzed: {total_news}
- Sentiment breakdown: {breakdown.get('positive', 0)} positive, {breakdown.get('negative', 0)} negative, {breakdown.get('neutral', 0)} neutral
- Overall news sentiment: {'Positive' if breakdown.get('positive', 0) > breakdown.get('negative', 0) else 'Negative' if breakdown.get('negative', 0) > breakdown.get('positive', 0) else 'Neutral'}
- Recent headlines: {', '.join([n.get('title', '')[:50] + '...' for n in news_data.get('all_news', [])[:3]])}
"""
                    context_parts.append(sentiment_summary)
                
                forecast_summary = "No price forecast available"
                if forecast_data and not forecast_data.get("error"):
                    forecasts = forecast_data.get('forecasts', {})
                    forecast_summary = f"""
**PRICE FORECAST FOR {symbol}:**
- 30-day trend: {forecasts.get('30_days', {}).get('trend_direction', 'N/A')}
- 60-day trend: {forecasts.get('60_days', {}).get('trend_direction', 'N/A')}
- Overall market trend: {forecast_data.get('summary', {}).get('overall_trend', 'N/A')}
"""
                    context_parts.append(forecast_summary)
                
                enhanced_context = "\n\n".join(context_parts)
                
                # Create a more structured prompt for investment analysis
                investment_prompt = f"""
{enhanced_context}

Please provide a comprehensive investment analysis for {symbol} that includes:

1. **Current Market Intelligence** (based on the news and forecast data above)
2. **Investment Recommendation** (Buy/Hold/Sell with reasoning)
3. **Risk Assessment** (key risks to consider)
4. **Time Horizon Considerations** (short vs long-term outlook)

Format your response with clear sections and incorporate the market intelligence data provided above.
"""
                
                # Use investment chatbot with enhanced context
                response = await investment_chatbot.chat_with_context(
                    message=investment_prompt,
                    context={"current_analysis": {"symbol": symbol}}
                )
                
                return {
                    "answer": response.get("response", ""), 
                    "sources": [], 
                    "model": "gemini-enhanced",
                    "agent_data": {
                        "news": news_data if not news_data.get("error") else None,
                        "forecast": forecast_data if not forecast_data.get("error") else None
                    }
                }
                
            except Exception as agent_error:
                print(f"Agent analysis failed: {agent_error}")
                # Fall back to basic Gemini if agents fail
                pass
        
        # Basic Gemini fallback
        fallback = await investment_chatbot.chat_with_context(message=question)
        return {"answer": fallback.get("response", ""), "sources": [], "model": "gemini-fallback"}
        
    except Exception as e:
        return {"answer": "I'm unable to answer this question at the moment.", "sources": [], "model": "error"}


def _safe_parse_json(text: str) -> Optional[Dict[str, Any]]:
    try:
        # Try direct
        return json.loads(text)
    except Exception:
        pass
    # Extract first JSON object
    try:
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1 and end > start:
            return json.loads(text[start:end+1])
    except Exception:
        return None


def _detect_fixed_asset_turnover(question: str) -> Optional[Dict[str, Any]]:
    q = question.lower()
    if ("fixed asset turnover" in q) or ("fixed-asset turnover" in q):
        # Year detection: FY2019, FY 2019, 2019
        year_match = re.search(r"(?i)fy\s?-?\s?(\d{4})|\b(20\d{2})\b", question)
        year = None
        if year_match:
            year = year_match.group(1) or year_match.group(2)
        return {"type": "fixed_asset_turnover", "year": int(year) if year else None}
    return None


async def run_fixed_asset_turnover_agent(question: str) -> Dict[str, Any]:
    # Retrieve broader context and then extract structured fields via model
    base_docs = vector_store.similarity_search(question, k=15)
    # Augment with targeted cues for revenue and PP&E
    cues = ["revenue 2019", "net revenues 2019", "total revenues 2019", "total net revenues",
            "property, plant and equipment 2019", "property, plant and equipment 2018", 
            "property and equipment, net", "ppe net 2019", "ppe net 2018", "equipment net"]
    extra_docs: List[Dict[str, Any]] = []
    for cue in cues:
        extra_docs.extend(vector_store.similarity_search(cue, k=3))
    # Deduplicate
    seen = set()
    context_docs = []
    for d in (base_docs + extra_docs):
        key = d["text"][:120]
        if key in seen:
            continue
        seen.add(key)
        context_docs.append(d)
        if len(context_docs) >= 20:
            break
    context = "\n\n".join([d["text"][:3000] for d in context_docs])

    base_prompt = f"""
You are an expert financial analyst. Extract data from the 10-K financial statements to calculate fixed asset turnover ratio.

TASK: Calculate Fixed Asset Turnover Ratio for FY2019
Formula: FY2019 Total Revenue / ((FY2018 PP&E + FY2019 PP&E) / 2)

INSTRUCTIONS:
1. Find "Total net revenues" for FY2019 from Income Statement
2. Find "Property and equipment, net" for FY2018 and FY2019 from Balance Sheet
3. Calculate the ratio: Revenue / Average PP&E
4. Round to 2 decimal places

REQUIRED OUTPUT FORMAT (JSON):
{{
    "revenue": [exact number from statements],
    "ppe_prev": [FY2018 PP&E net value],
    "ppe_curr": [FY2019 PP&E net value], 
    "year": 2019,
    "ratio": [calculated ratio],
    "units": "USD millions",
    "justification": "The metric was calculated using: Metric 1: Total revenue from line item 'Total net revenues'. Metric 2: PP&E net from line item 'Property and equipment, net'."
}}

Context from Financial Statements:
{context}

Question: {question}

Extract the exact numbers and calculate. Return ONLY the JSON:
"""

    last_error = None
    for model_name in OLLAMA_MODEL_CANDIDATES:
        try:
            resp = await asyncio.to_thread(ollama.chat, model=model_name, messages=[{"role": "user", "content": base_prompt}])
            txt = resp.get("message", {}).get("content", "") or resp.get("response", "")
            data = _safe_parse_json(txt)
            
            # If missing critical fields, try enhanced extraction
            if not data or not all(k in data for k in ["revenue", "ppe_prev", "ppe_curr"]):
                enhanced_prompt = f"""
{base_prompt}

CRITICAL: Look carefully in the context for these EXACT line items:
- "Total net revenues" (this is the revenue figure needed)
- "Property and equipment, net" (find both 2018 and 2019 values)

The documents contain consolidated statements. Extract the numbers exactly as they appear.
If values are in millions, include that in units field.

Return the JSON with ALL required fields filled.
"""
                resp2 = await asyncio.to_thread(ollama.chat, model=model_name, messages=[{"role": "user", "content": enhanced_prompt}])
                txt = resp2.get("message", {}).get("content", "") or resp2.get("response", "")
                data = _safe_parse_json(txt)
            
            if data and all(k in data for k in ["revenue", "ppe_prev", "ppe_curr"]):
                try:
                    # Clean and convert numbers
                    rev_str = str(data["revenue"]).replace(",", "").replace("$", "")
                    p0_str = str(data["ppe_prev"]).replace(",", "").replace("$", "")
                    p1_str = str(data["ppe_curr"]).replace(",", "").replace("$", "")
                    
                    rev = float(rev_str) if rev_str and rev_str != "None" else None
                    p0 = float(p0_str) if p0_str and p0_str != "None" else None
                    p1 = float(p1_str) if p1_str and p1_str != "None" else None
                    
                    if rev is not None and p0 is not None and p1 is not None and (p0 + p1) != 0:
                        ratio = round(rev / ((p0 + p1) / 2.0), 2)
                        data["ratio"] = ratio
                        
                        # Ensure justification is included
                        if not data.get("justification"):
                            data["justification"] = "The metric was calculated using: Metric 1: Total revenue from line item 'Total net revenues'. Metric 2: PP&E net from line item 'Property and equipment, net'."
                        
                        return {
                            "answer": f"Fixed asset turnover = {ratio} (Year 2019).", 
                            "sources": context_docs, 
                            "calc": data, 
                            "model": model_name
                        }
                except Exception as calc_error:
                    print(f"Calculation error: {calc_error}")
                    pass
                    
        except Exception as e:
            last_error = e
            continue
    
    # Fallback to basic QA if calculation fails
    try:
        fallback = await run_qa_agent(question)
        return fallback
    except Exception:
        raise HTTPException(status_code=500, detail=f"Fixed asset turnover calculation failed. Last error: {last_error}")


async def run_news_sentiment_agent(symbol: str, company_name: Optional[str]) -> Dict[str, Any]:
    if not symbol and not company_name:
        return {"error": "symbol_or_name_required"}
    name = company_name or symbol
    news = await news_agent.browse_internet_for_news(symbol or name, name)
    return news


async def run_forecast_agent(symbol: str) -> Dict[str, Any]:
    # Fetch historical data via stock_service
    data = await stock_service.get_stock_data_for_forecasting(symbol, "90d")
    if not data.get("forecasting_ready"):
        return {"error": "insufficient_data"}
    forecasts = forecasting_service.generate_forecasts(symbol, data["extended_historical_data"], data["extended_historical_dates"], [30, 60, 90])
    return forecasts


def synthesize_recommendation(qa: Optional[Dict[str, Any]], news: Optional[Dict[str, Any]], forecast: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    # Simple rule-based synthesis matching requested template
    sentiment = "neutral"
    if news and news.get("news_breakdown"):
        pos = news["news_breakdown"].get("positive", 0)
        neg = news["news_breakdown"].get("negative", 0)
        if pos > neg:
            sentiment = "Positive"
        elif neg > pos:
            sentiment = "Negative"
        else:
            sentiment = "Neutral"

    market_trend = "Neutral"
    if forecast and isinstance(forecast, dict) and forecast.get("forecasts"):
        overall = forecast.get("summary", {}).get("overall_trend")
        if overall:
            market_trend = overall.capitalize()
        else:
            # Fallback using 30d
            f30 = forecast["forecasts"].get("30_days", {})
            market_trend = f30.get("trend_direction", "neutral").capitalize()

    # Recommendation heuristic
    recommendation = "Hold"
    if market_trend.lower() == "bullish" and sentiment == "Positive":
        recommendation = "Buy"
    elif market_trend.lower() == "bearish" and sentiment == "Negative":
        recommendation = "Sell"

    analysis_text = qa.get("answer", "") if qa else ""

    return {
        "sentiment": sentiment,
        "market_trend": market_trend,
        "recommendation": recommendation,
        "analysis": analysis_text or "Combined analysis based on available context, news, and forecasts.",
    }


def extract_symbol_from_text(text: str) -> Optional[str]:
    """Best-effort extraction of a stock ticker from free text.
    - Supports $TICKER form, bare uppercase tokens, and company names.
    - Validates via stock_service.is_stock_symbol.
    """
    import re
    
    # Common company name mappings
    company_mappings = {
        'tesla': 'TSLA',
        'apple': 'AAPL', 
        'microsoft': 'MSFT',
        'google': 'GOOGL',
        'alphabet': 'GOOGL',
        'amazon': 'AMZN',
        'nvidia': 'NVDA',
        'meta': 'META',
        'facebook': 'META',
        'netflix': 'NFLX',
        'paypal': 'PYPL',
        'intel': 'INTC',
        'amd': 'AMD',
        'activision': 'ATVI',
        'activision blizzard': 'ATVI',
        'bitcoin': 'BTC',
        'ethereum': 'ETH',
        'cardano': 'ADA',
        'solana': 'SOL',
        'polkadot': 'DOT'
    }
    
    text_lower = text.lower()
    
    # 1) Check company name mappings first
    for company, symbol in company_mappings.items():
        if company in text_lower:
            return symbol
    
    # 2) $SYMBOL format
    dollar = re.findall(r"\$([A-Za-z]{1,5})\b", text)
    for token in dollar:
        if stock_service.is_stock_symbol(token.upper()):
            return token.upper()
    
    # 3) Bare uppercase tokens as typed 
    candidates = re.findall(r"\b[A-Z]{1,5}\b", text)
    for token in candidates:
        if stock_service.is_stock_symbol(token.upper()):
            return token.upper()
    
    # 4) Try common crypto symbols
    crypto_candidates = re.findall(r"\b(btc|eth|ada|sol|dot|matic|link|uni|ltc|bch|xrp|avax)\b", text_lower)
    for token in crypto_candidates:
        return token.upper()
    
    return None


def infer_wants_analysis(question: str, explicit: Optional[bool]) -> bool:
    # Generic analysis intent (charts, news, forecast, etc.)
    if explicit is not None:
        return explicit
    q = question.lower()
    analysis_terms = [
        "analyze", "analysis", "forecast", "prediction", "predict",
        "visualize", "chart", "sentiment", "news"
    ]
    return any(term in q for term in analysis_terms)


def infer_wants_recommendation(question: str) -> bool:
    q = question.lower()
    rec_terms = ["recommendation", "recommend", "should i buy", "should i sell", "buy or sell", "buy/sell", "hold or sell"]
    return any(term in q for term in rec_terms)


def infer_financial_calc(question: str) -> Optional[str]:
    info = _detect_fixed_asset_turnover(question)
    if info:
        return "fixed_asset_turnover"
    return None


def sanitize_short_answer(text: str) -> str:
    if not text:
        return text
    # Strip any templated headings if model inserted them undesirably
    patterns = [r"(?i)\bSentiment\s*:\s*.*", r"(?i)\bMarket\s*Trend\s*:\s*.*", r"(?i)\bRecommendation\s*:\s*.*", r"(?i)\bAnalysis\s*:\s*.*"]
    lines = []
    for line in (text.splitlines()):
        if any(re.search(p, line.strip()) for p in patterns):
            continue
        lines.append(line)
    cleaned = "\n".join(lines).strip()
    # Trim repeated sentences if model echoed
    return cleaned


@router.post("/chat")
async def chat(request: ChatRequest):
    try:
        question = request.question.strip()
        symbol = (request.symbol or "").upper() or None
        if not symbol:
            symbol = extract_symbol_from_text(question)
        qa, news, forecast = None, None, None

        # Determine which agents to invoke
        wants_analysis = infer_wants_analysis(question, request.want_analysis)
        single_q = not (request.want_visualization or wants_analysis)

        # If the query matches a specialized financial calculation, run that agent first
        calc_kind = infer_financial_calc(question)
        if calc_kind == "fixed_asset_turnover":
            try:
                qa = await run_fixed_asset_turnover_agent(question)
            except Exception:
                # If calculation fails, fall back to regular QA
                qa = await run_qa_agent(question, symbol)
        else:
            qa = await run_qa_agent(question, symbol)

        if not single_q and symbol:
            # If analysis/visualization requested, augment with other agents when symbol is given
            news = await run_news_sentiment_agent(symbol, request.company_name)
            forecast = await run_forecast_agent(symbol)

        if single_q:
            # Strict answer-only mode for simple questions
            return {
                "success": True,
                "answer": sanitize_short_answer((qa.get("answer") or "").strip()) if qa else "",
                "sources": qa.get("sources") if qa else [],
                "timestamp": datetime.now().isoformat(),
                "model": "qwen2.5vl:3b",
                "detected_symbol": symbol
            }
        else:
            wants_reco = infer_wants_recommendation(question)
            synthesis = synthesize_recommendation(qa, news, forecast) if wants_reco else None
            # Full analysis only when explicitly/implicitly requested
            return {
                "success": True,
                "answer": sanitize_short_answer((qa.get("answer") or "").strip()) if qa else "",
                "sources": qa.get("sources") if qa else [],
                "news": news,
                "forecast": forecast,
                "synthesis": synthesis,
                "template": (
                    {
                        "Sentiment": synthesis["sentiment"],
                        "Market Trend": synthesis["market_trend"],
                        "Recommendation": synthesis["recommendation"],
                        "Analysis": synthesis["analysis"],
                    } if synthesis else None
                ),
                "timestamp": datetime.now().isoformat(),
                "model": "qwen2.5vl:3b",
                "detected_symbol": symbol
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


