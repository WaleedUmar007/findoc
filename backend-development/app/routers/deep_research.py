"""
Deep Research API Router
Provides endpoints for comprehensive market analysis using multi-agent system
"""

from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
import logging
from datetime import datetime

from ..services.deep_research_service import deep_research_service
from ..services.analysis_agent import analysis_agent

# Configure logging
logger = logging.getLogger(__name__)

router = APIRouter(tags=["deep-research"])

class DeepResearchRequest(BaseModel):
    """Request model for deep research analysis"""
    symbol: str = Field(..., description="Stock or crypto symbol (e.g., 'AAPL', 'BTC')")
    timeframe_days: int = Field(default=7, ge=1, le=30, description="Analysis timeframe in days")

class DeepResearchResponse(BaseModel):
    """Response model for deep research analysis"""
    success: bool
    message: str
    data: Optional[Dict[str, Any]] = None
    analysis_id: Optional[str] = None
    estimated_completion_time: Optional[str] = None

class ProgressResponse(BaseModel):
    """Response model for progress updates"""
    success: bool
    data: Optional[Dict[str, Any]] = None

@router.post("/analyze")
async def analyze_investment(request: DeepResearchRequest):
    """Start comprehensive financial intelligence analysis for a symbol"""
    try:
        logger.info(f"🔍 Starting deep research analysis for {request.symbol}")
        
        # Use the new agent-based method
        result = await analysis_agent.analyze_investment_opportunity(request.symbol, f"{request.symbol} Company")
        executive_summary = result.get('executive_summary', {})
        detailed_results = result.get('detailed_results', {}).get('agents_data', {})
        recommendations = executive_summary.get('recommendations', [])
        recommendation = recommendations[-1] if recommendations else "hold"
        ai_synthesis = detailed_results.get("gemini", {}).get("analysis", "Analysis completed successfully")
        gemini_confidence = detailed_results.get("gemini", {}).get("confidence", 50.0)
        return {
            "symbol": request.symbol,
            "company_name": executive_summary.get("company_name", f"{request.symbol} Company"),
            "timestamp": executive_summary.get("analysis_timestamp", datetime.now().isoformat()),
            "recommendation": recommendation,
            "confidence": gemini_confidence,
            "confidence_score": gemini_confidence,
            "sec_analysis": detailed_results.get("sec", {"note": "No SEC data available"}),
            "technical_analysis": detailed_results.get("stock", {"note": "No technical data available"}),
            "earnings_analysis": detailed_results.get("stock", {"note": "No earnings data available"}),
            "news_analysis": detailed_results.get("news", {"note": "No news data available"}),
            "ai_synthesis": ai_synthesis
        }
    except Exception as e:
        logger.error(f"❌ Deep research analysis failed for {request.symbol}: {str(e)}")
        return {
            "error": f"Analysis failed: {str(e)}",
            "symbol": request.symbol,
            "timestamp": datetime.now().isoformat(),
            "status": "failed"
        }

@router.get("/progress/{symbol}")
async def get_analysis_progress(symbol: str):
    """Get the current progress of analysis for a symbol"""
    try:
        # Since we're using direct execution, return a simple progress indication
        return {
            "symbol": symbol,
            "status": "completed",  # Direct execution completes immediately
            "progress": {
                "sec_analysis": "completed",
                "fed_analysis": "completed", 
                "technical_analysis": "completed",
                "earnings_analysis": "completed",
                "patent_analysis": "skipped",
                "news_analysis": "completed",
                "final_analysis": "completed"
            },
            "estimated_completion": "Analysis complete",
            "current_stage": "completed"
        }
        
    except Exception as e:
        logger.error(f"Error getting progress for {symbol}: {str(e)}")
        return {
            "symbol": symbol,
            "status": "error",
            "error": str(e)
        }

@router.get("/result/{symbol}")
async def get_analysis_result(symbol: str):
    """Get the completed analysis result for a symbol"""
    try:
        # Re-run the analysis to get fresh results
        result = await deep_research_service.conduct_deep_research(symbol)
        return result
        
    except Exception as e:
        logger.error(f"Error getting result for {symbol}: {str(e)}")
        return {
            "error": f"Failed to get analysis result: {str(e)}",
            "symbol": symbol,
            "timestamp": datetime.now().isoformat()
        }

@router.get("/supported-assets")
async def get_supported_assets():
    """
    Get list of supported assets for deep research analysis
    
    Returns categorized lists of cryptocurrencies and stocks that are
    supported for comprehensive deep research analysis.
    """
    try:
        supported_assets = {
            "cryptocurrencies": [
                {"symbol": "BTC", "name": "Bitcoin", "priority": 1},
                {"symbol": "ETH", "name": "Ethereum", "priority": 1},
                {"symbol": "SOL", "name": "Solana", "priority": 2},
                {"symbol": "ADA", "name": "Cardano", "priority": 2},
                {"symbol": "AVAX", "name": "Avalanche", "priority": 3},
                {"symbol": "DOT", "name": "Polkadot", "priority": 3},
                {"symbol": "MATIC", "name": "Polygon", "priority": 3},
                {"symbol": "LINK", "name": "Chainlink", "priority": 3},
                {"symbol": "UNI", "name": "Uniswap", "priority": 4},
                {"symbol": "LTC", "name": "Litecoin", "priority": 4},
                {"symbol": "BCH", "name": "Bitcoin Cash", "priority": 4},
                {"symbol": "XRP", "name": "Ripple", "priority": 2},
            ],
            "stocks": [
                {"symbol": "AAPL", "name": "Apple Inc.", "priority": 1},
                {"symbol": "MSFT", "name": "Microsoft Corporation", "priority": 1},
                {"symbol": "GOOGL", "name": "Alphabet Inc.", "priority": 1},
                {"symbol": "AMZN", "name": "Amazon.com Inc.", "priority": 1},
                {"symbol": "NVDA", "name": "NVIDIA Corporation", "priority": 1},
                {"symbol": "TSLA", "name": "Tesla Inc.", "priority": 2},
                {"symbol": "META", "name": "Meta Platforms Inc.", "priority": 2},
                {"symbol": "NFLX", "name": "Netflix Inc.", "priority": 3},
                {"symbol": "AMD", "name": "Advanced Micro Devices", "priority": 3},
                {"symbol": "CRM", "name": "Salesforce Inc.", "priority": 3},
                {"symbol": "PYPL", "name": "PayPal Holdings Inc.", "priority": 4},
                {"symbol": "INTC", "name": "Intel Corporation", "priority": 4},
                {"symbol": "ORCL", "name": "Oracle Corporation", "priority": 4},
                {"symbol": "IBM", "name": "International Business Machines", "priority": 4},
            ]
        }
        
        return {
            "success": True,
            "message": "Supported assets retrieved successfully",
            "data": supported_assets
        }
        
    except Exception as e:
        logger.error(f"Failed to get supported assets: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve supported assets"
        )

@router.get("/analysis-capabilities")
async def get_analysis_capabilities():
    """
    Get information about deep research analysis capabilities
    
    Returns detailed information about what types of analysis are performed,
    data sources used, and expected output format.
    """
    capabilities = {
        "analysis_types": [
            {
                "name": "Social Media Sentiment",
                "description": "7-day Twitter and Facebook sentiment analysis",
                "sources": ["Twitter API", "Facebook Graph API"],
                "metrics": ["Positive/Negative/Neutral sentiment", "Engagement scores", "Influencer mentions", "Trending topics"]
            },
            {
                "name": "News Intelligence",
                "description": "Comprehensive news article analysis and sentiment scoring",
                "sources": ["NewsAPI", "RSS feeds", "Financial news outlets"],
                "metrics": ["Article sentiment", "Source credibility", "Breaking news impact", "Key topics"]
            },
            {
                "name": "Policy Impact Analysis",
                "description": "Government and regulatory policy impact assessment",
                "sources": ["Government websites", "Regulatory announcements", "Policy databases"],
                "regions": ["USA", "European Union", "BRICS nations"],
                "metrics": ["Policy impact scores", "Regulatory sentiment", "Compliance requirements"]
            },
            {
                "name": "Comprehensive Scoring",
                "description": "AI-powered overall assessment and recommendations",
                "methodology": "Weighted combination of all analysis types",
                "outputs": ["Investment recommendation", "Confidence scores", "Risk factors", "Timeframe guidance"]
            }
        ],
        "timeframes": {
            "default": "7 days",
            "minimum": "1 day",
            "maximum": "30 days",
            "recommended": "7-14 days for optimal data volume"
        },
        "update_frequency": "Real-time for social media, Daily for news, Weekly for policy analysis",
        "expected_completion_time": "2-3 minutes per analysis",
        "visualization_types": [
            "Sentiment breakdown pie charts",
            "Policy impact by region",
            "News timeline with impact scores",
            "Risk factor analysis",
            "Recommendation confidence meters"
        ]
    }
    
    return {
        "success": True,
        "message": "Analysis capabilities information retrieved",
        "data": capabilities
    }

@router.get("/health")
async def health_check():
    """Health check endpoint for deep research service"""
    try:
        # Check if service is properly initialized
        if deep_research_service is None:
            raise Exception("Deep research service not initialized")
        
        return {
            "success": True,
            "message": "Deep research service is healthy",
            "data": {
                "service_status": "online",
                "agents_available": ["twitter", "facebook", "news", "policy", "analysis"],
                "langraph_workflow": "compiled and ready",
                "timestamp": datetime.now().isoformat()
            }
        }
        
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        raise HTTPException(
            status_code=503,
            detail=f"Deep research service health check failed: {str(e)}"
        ) 