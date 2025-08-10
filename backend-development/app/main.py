"""
FastAPI Main Application - Multi-Agent Investment Analysis System
Enhanced with Gemini 2.5 Pro reasoning capabilities
"""

# Import patches first to fix Python 3.13 compatibility
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

# Load environment variables
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env'))
print(f"✅ Environment variables loaded from: {os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env')}")
try:
    import cgi_patch
    # Monkey patch cgi into sys.modules to fix feedparser and other imports
    sys.modules['cgi'] = cgi_patch
    print("✅ CGI patch loaded successfully for Python 3.13+ compatibility")
except ImportError:
    print("⚠️ CGI patch not found, continuing anyway...")

try:
    import ta_patch
    print("✅ TA patch loaded successfully - technical analysis available")
except ImportError:
    print("⚠️ TA patch not found, continuing anyway...")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging
from contextlib import asynccontextmanager

from .core.config import settings
from .routers import health, stocks, ai_insights, chatbot, forecasting, crypto, market_insights, deep_research
from .routers import rag_chat as rag_chat_module

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events"""
    # Startup
    logger.info("🚀 Starting Multi-Agent Investment Analysis System")
    logger.info(f"📊 Using Gemini model: {settings.GEMINI_MODEL}")
    logger.info(f"🧠 Reasoning enabled: {settings.ENABLE_REASONING}")
    logger.info(f"🤖 Max news articles: {settings.MAX_NEWS_ARTICLES}")
    
    # Validate Gemini configuration
    if settings.is_gemini_configured:
        logger.info("✅ Google Gemini AI configured and ready")
    else:
        logger.warning("⚠️  Google Gemini AI not configured - AI features limited")
    
    yield
    
    # Shutdown
    logger.info("🛑 Shutting down Multi-Agent Investment Analysis System")

# Create FastAPI app with lifespan
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="""
    ## 🤖 Multi-Agent Investment Analysis System
    
    A sophisticated AI-powered investment analysis platform that uses **4 specialized agents** to provide comprehensive stock analysis:
    
    ### 🌐 **News Agent**
    - Browses the internet for company news
    - Analyzes sentiment from multiple sources
    - Provides real-time news monitoring
    
    ### 📈 **Stock Data Agent** 
    - Fetches real-time stock data from Yahoo Finance
    - Analyzes price movements and trends
    - Calculates technical indicators
    
    ### 🔗 **Correlation Agent**
    - Analyzes correlation between news and stock performance
    - Identifies patterns and trends
    - Provides confidence scoring
    
    ### 🎯 **Analysis Agent**
    - Master coordinator that combines all agent data
    - Uses **Gemini 2.5 Pro** with advanced reasoning
    - Provides comprehensive investment recommendations
    
    ### 🚀 **Key Features**
    - **Advanced AI Reasoning**: Powered by Gemini 2.5 Pro
    - **Real-time Analysis**: Live news and stock data
    - **Multi-source Intelligence**: Combines news, technical, and AI analysis
    - **Comprehensive Reports**: Executive summaries with detailed reasoning
    - **Risk Assessment**: Professional-grade risk analysis
    - **Actionable Insights**: Clear buy/hold/sell recommendations
    """,
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(
    health.router,
    prefix="/health",
    tags=["Health Monitoring"]
)

app.include_router(
    stocks.router,
    prefix="/stocks",
    tags=["Stock Data"]
)

app.include_router(
    ai_insights.router,
    prefix="/ai-insights",
    tags=["AI Multi-Agent Analysis"]
)

app.include_router(
    chatbot.router,
    prefix="/chatbot",
    tags=["Investment Chatbot"]
)

app.include_router(
    forecasting.router,
    prefix="/forecasting",
    tags=["Stock Price Forecasting"]
)

app.include_router(
    crypto.router,
    prefix="/api/v1",
    tags=["Cryptocurrency Data"]
)

app.include_router(
    market_insights.router,
    tags=["Market Insights"]
)

app.include_router(
    deep_research.router,
    prefix="/api/deep-research",
    tags=["Deep Research Analysis"]
)

# RAG Chat endpoints (Agentic RAG with FAISS + Ollama Qwen2.5-VL)
try:
    app.include_router(
        rag_chat_module.router,
        prefix="/api",
        tags=["RAG Chat"]
    )
except Exception as e:
    logger.warning(f"RAG Chat router not loaded: {e}")

@app.get("/")
async def root():
    """Root endpoint with system information"""
    return {
        "message": "🤖 Multi-Agent Investment Analysis System",
        "version": "2.0.0",
        "description": "AI-powered investment analysis with 4 specialized agents",
        "features": {
            "news_agent": "Internet news browsing and sentiment analysis",
            "stock_agent": "Real-time stock data from Yahoo Finance", 
            "correlation_agent": "News-price correlation analysis",
            "analysis_agent": "Gemini 2.5 Pro AI analysis with reasoning"
        },
        "ai_model": settings.GEMINI_MODEL,
        "reasoning_enabled": settings.ENABLE_REASONING,
        "gemini_configured": settings.is_gemini_configured,
        "endpoints": {
            "health": "/health",
            "stocks": "/stocks",
            "ai_analysis": "/ai-insights/analyze",
            "agents_status": "/ai-insights/agents/status",
            "documentation": "/docs"
        }
    }

@app.get("/system-info")
async def system_info():
    """Detailed system information"""
    return {
        "system": {
            "name": settings.PROJECT_NAME,
            "version": "2.0.0",
            "host": settings.HOST,
            "port": settings.PORT,
            "debug": settings.DEBUG
        },
        "ai_configuration": {
            "model": settings.GEMINI_MODEL,
            "reasoning_enabled": settings.ENABLE_REASONING,
            "configured": settings.is_gemini_configured,
            "max_news_articles": settings.MAX_NEWS_ARTICLES
        },
        "agent_timeouts": {
            "news_agent": settings.NEWS_AGENT_TIMEOUT,
            "stock_agent": settings.STOCK_AGENT_TIMEOUT,
            "correlation_agent": settings.CORRELATION_AGENT_TIMEOUT,
            "analysis_agent": settings.ANALYSIS_AGENT_TIMEOUT
        },
        "capabilities": [
            "Real-time news browsing",
            "Stock data analysis",
            "Sentiment correlation",
            "AI-powered recommendations",
            "Risk assessment",
            "Multi-agent coordination"
        ]
    }

# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """Global exception handler"""
    logger.error(f"Global exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "message": "An unexpected error occurred. Please try again later.",
            "type": type(exc).__name__
        }
    )

if __name__ == "__main__":
    import uvicorn
    
    print("🚀 Starting Multi-Agent Investment Analysis System...")
    print(f"📊 AI Model: {settings.GEMINI_MODEL}")
    print(f"🧠 Reasoning: {'Enabled' if settings.ENABLE_REASONING else 'Disabled'}")
    print(f"🔗 Server: http://{settings.HOST}:{settings.PORT}")
    print(f"📚 Docs: http://{settings.HOST}:{settings.PORT}/docs")
    
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
        log_level="info"
    ) 