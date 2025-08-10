from fastapi import APIRouter, HTTPException
from typing import Dict, Any
from app.core.config import settings
from app.services.stock_service import stock_service
from app.services.gemini_service import gemini_service
from loguru import logger
import asyncio
from datetime import datetime

router = APIRouter()

@router.get("/")
async def health_check():
    """
    Basic health check endpoint
    
    Returns:
        API health status
    """
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": "1.0.0",
        "message": "CryptoAI Backend API is running successfully"
    }

@router.get("/health/detailed")
async def detailed_health_check():
    """
    Detailed health check including all services and dependencies
    
    Returns:
        Comprehensive health status of all components
    """
    try:
        logger.info("🔍 Running detailed health check")
        
        health_status = {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "version": "1.0.0",
            "services": {},
            "configuration": {},
            "dependencies": {}
        }
        
        # Check API configuration
        health_status["configuration"] = {
            "debug": settings.DEBUG,
            "environment": "development" if settings.DEBUG else "production",
            "corsEnabled": len(settings.ALLOWED_ORIGINS) > 0,
            "logLevel": settings.LOG_LEVEL
        }
        
        # Check Stock Service
        try:
            # Test stock service with a simple validation
            is_valid = stock_service.is_stock_symbol("AAPL")
            health_status["services"]["stockService"] = {
                "status": "operational" if is_valid else "warning",
                "message": "Stock service is operational",
                "capabilities": ["yfinance integration", "symbol validation", "multi-stock support"]
            }
        except Exception as e:
            health_status["services"]["stockService"] = {
                "status": "error",
                "message": f"Stock service error: {str(e)}"
            }
        
        # Check Gemini AI Service
        health_status["services"]["geminiService"] = {
            "status": "operational" if gemini_service.is_configured else "limited",
            "message": "Gemini AI service is operational" if gemini_service.is_configured else "Gemini API key not configured",
            "capabilities": ["Market sentiment analysis", "Investment recommendations", "News correlation analysis"] if gemini_service.is_configured else ["Limited AI features"]
        }
        
        # Check dependencies
        health_status["dependencies"] = {
            "yfinance": {
                "status": "available",
                "purpose": "Stock data fetching"
            },
            "geminiAI": {
                "status": "configured" if settings.GOOGLE_API_KEY else "not_configured",
                "purpose": "AI analysis and recommendations"
            },
            "newsAPI": {
                "status": "configured" if settings.NEWS_API_KEY else "not_configured",
                "purpose": "News sentiment analysis"
            }
        }
        
        # Determine overall health
        service_statuses = [service["status"] for service in health_status["services"].values()]
        if "error" in service_statuses:
            health_status["status"] = "degraded"
        elif "warning" in service_statuses or "limited" in service_statuses:
            health_status["status"] = "warning"
        else:
            health_status["status"] = "healthy"
        
        return health_status
        
    except Exception as e:
        logger.error(f"❌ Health check failed: {str(e)}")
        return {
            "status": "error",
            "timestamp": datetime.now().isoformat(),
            "message": f"Health check failed: {str(e)}"
        }

@router.get("/health/services/stock")
async def stock_service_health():
    """
    Health check specifically for stock service
    
    Returns:
        Stock service health status
    """
    try:
        # Test stock service with a real API call
        test_result = await stock_service.get_stock_info("AAPL")
        
        return {
            "status": "healthy",
            "service": "stock_service",
            "message": "Stock service is operational",
            "test_result": {
                "symbol": test_result.get("symbol"),
                "name": test_result.get("name"),
                "current_price": test_result.get("currentPrice"),
                "last_updated": test_result.get("lastUpdated")
            },
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"❌ Stock service health check failed: {str(e)}")
        return {
            "status": "error",
            "service": "stock_service",
            "message": f"Stock service error: {str(e)}",
            "timestamp": datetime.now().isoformat()
        }

@router.get("/health/services/ai")
async def ai_service_health():
    """
    Health check specifically for AI services
    
    Returns:
        AI service health status
    """
    try:
        if not gemini_service.is_configured:
            return {
                "status": "warning",
                "service": "ai_service",
                "message": "Gemini AI service is not configured. Limited AI features available.",
                "configured": False,
                "timestamp": datetime.now().isoformat()
            }
        
        # Test AI service with a simple analysis
        test_sentiment = await gemini_service.analyze_market_sentiment(
            "AAPL", "stock", [], {"currentPrice": 150, "priceChange24h": 2.5}
        )
        
        return {
            "status": "healthy",
            "service": "ai_service",
            "message": "AI service is operational",
            "configured": True,
            "test_result": {
                "sentiment": test_sentiment.get("overall"),
                "confidence": test_sentiment.get("confidence")
            },
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"❌ AI service health check failed: {str(e)}")
        return {
            "status": "error",
            "service": "ai_service",
            "message": f"AI service error: {str(e)}",
            "timestamp": datetime.now().isoformat()
        } 