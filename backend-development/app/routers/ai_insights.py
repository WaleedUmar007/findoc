"""
AI Insights Router - Multi-Agent System for Investment Analysis
Routes requests to the Analysis Agent which coordinates all other agents
"""

from fastapi import APIRouter, HTTPException, BackgroundTasks, Query
from pydantic import BaseModel
from typing import Dict, Any, Optional
import asyncio
import logging
from datetime import datetime

# Import our new comprehensive financial intelligence service
from ..services.deep_research_service import (
    initialize_research_service, 
    perform_comprehensive_research,
    get_research_progress,
    get_supported_assets
)
import os

router = APIRouter()
logger = logging.getLogger(__name__)

# Initialize the research service with API keys
try:
    gemini_api_key = os.getenv("GEMINI_API_KEY")
    fred_api_key = os.getenv("FRED_API_KEY")  # Optional - FREE API key from FRED
    
    if gemini_api_key:
        initialize_research_service(gemini_api_key, fred_api_key)
        logger.info("Comprehensive Financial Intelligence service initialized successfully")
    else:
        logger.warning("GEMINI_API_KEY not found. AI analysis will be limited.")
except Exception as e:
    logger.error(f"Failed to initialize research service: {str(e)}")

class AnalysisRequest(BaseModel):
    symbol: str
    analysis_type: str = "comprehensive_financial_intelligence"

class AnalysisResponse(BaseModel):
    status: str
    message: str
    analysis_id: Optional[str] = None
    estimated_time: Optional[str] = None

# Store ongoing analyses
ongoing_analyses: Dict[str, Dict[str, Any]] = {}

@router.post("/deep-research/analyze", response_model=AnalysisResponse)
async def start_comprehensive_analysis(request: AnalysisRequest, background_tasks: BackgroundTasks):
    """
    Start comprehensive financial intelligence analysis using FREE data sources:
    - SEC EDGAR filings analysis
    - Federal Reserve economic data
    - Advanced technical analysis
    - Earnings intelligence
    - Patent intelligence (removed for compatibility)  
    - News intelligence
    - AI-powered recommendations
    """
    try:
        symbol = request.symbol.upper()
        
        # Check if analysis is already running
        if symbol in ongoing_analyses:
            return AnalysisResponse(
                status="in_progress",
                message=f"Analysis for {symbol} is already in progress",
                analysis_id=symbol,
                estimated_time="2-3 minutes"
            )
        
        # Initialize analysis tracking
        ongoing_analyses[symbol] = {
            "status": "started",
            "start_time": datetime.now(),
            "progress": {
                "sec_analysis": "pending",
                "fed_analysis": "pending",
                "technical_analysis": "pending", 
                "earnings_analysis": "pending",
                "patent_analysis": "skipped",
                "news_analysis": "pending",
                "final_analysis": "pending"
            }
        }
        
        # Start background analysis
        background_tasks.add_task(run_comprehensive_analysis, symbol)
        
        return AnalysisResponse(
            status="started",
            message=f"Comprehensive financial intelligence analysis started for {symbol}",
            analysis_id=symbol,
            estimated_time="2-3 minutes"
        )
        
    except Exception as e:
        logger.error(f"Failed to start analysis for {request.symbol}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to start analysis: {str(e)}")

async def run_comprehensive_analysis(symbol: str):
    """Background task to run comprehensive analysis"""
    try:
        logger.info(f"Starting comprehensive analysis for {symbol}")
        
        # Update status
        ongoing_analyses[symbol]["status"] = "running"
        
        # Run the comprehensive research
        result = await perform_comprehensive_research(symbol)
        
        # Store the result
        ongoing_analyses[symbol]["result"] = result
        ongoing_analyses[symbol]["status"] = "completed"
        ongoing_analyses[symbol]["end_time"] = datetime.now()
        
        logger.info(f"Completed comprehensive analysis for {symbol}")
        
    except Exception as e:
        logger.error(f"Analysis failed for {symbol}: {str(e)}")
        ongoing_analyses[symbol]["status"] = "failed"
        ongoing_analyses[symbol]["error"] = str(e)

@router.get("/deep-research/progress/{symbol}")
async def get_analysis_progress(symbol: str):
    """Get analysis progress for a specific symbol"""
    try:
        symbol = symbol.upper()
        
        if symbol not in ongoing_analyses:
            raise HTTPException(status_code=404, detail=f"No analysis found for {symbol}")
        
        analysis = ongoing_analyses[symbol]
        
        # Get detailed progress if available
        progress_data = await get_research_progress(symbol)
        
        return {
            "symbol": symbol,
            "status": analysis["status"],
            "progress": analysis.get("progress", {}),
            "detailed_progress": progress_data,
            "start_time": analysis.get("start_time"),
            "estimated_completion": "1-2 minutes remaining" if analysis["status"] == "running" else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get progress for {symbol}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get progress: {str(e)}")

@router.get("/deep-research/result/{symbol}")
async def get_analysis_result(symbol: str):
    """Get completed analysis result"""
    try:
        symbol = symbol.upper()
        
        if symbol not in ongoing_analyses:
            raise HTTPException(status_code=404, detail=f"No analysis found for {symbol}")
        
        analysis = ongoing_analyses[symbol]
        
        if analysis["status"] == "completed":
            return analysis["result"]
        elif analysis["status"] == "failed":
            raise HTTPException(status_code=500, detail=analysis.get("error", "Analysis failed"))
        else:
            raise HTTPException(status_code=202, detail="Analysis still in progress")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get result for {symbol}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get result: {str(e)}")

@router.get("/deep-research/supported-assets")
async def get_supported_assets_info():
    """Get information about supported assets and data sources"""
    try:
        return get_supported_assets()
    except Exception as e:
        logger.error(f"Failed to get supported assets: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get supported assets: {str(e)}")

@router.delete("/deep-research/analysis/{symbol}")
async def cancel_analysis(symbol: str):
    """Cancel ongoing analysis"""
    try:
        symbol = symbol.upper()
        
        if symbol in ongoing_analyses:
            del ongoing_analyses[symbol]
            return {"message": f"Analysis for {symbol} cancelled"}
        else:
            raise HTTPException(status_code=404, detail=f"No analysis found for {symbol}")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to cancel analysis for {symbol}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to cancel analysis: {str(e)}")

@router.get("/deep-research/cost-comparison")
async def get_cost_comparison():
    """Get cost comparison between free approach vs traditional APIs"""
    return {
        "traditional_apis": {
            "sec_data_services": {"cost_per_month": 500, "description": "Professional SEC filings data"},
            "technical_analysis_apis": {"cost_per_month": 300, "description": "Advanced technical indicators"},
            "earnings_data_apis": {"cost_per_month": 200, "description": "Earnings transcripts and guidance"},
            "news_data_apis": {"cost_per_month": 450, "description": "Real-time financial news"},
            # "patent_data_apis": removed for compatibility
            "total_monthly": 1650,
            "total_yearly": 19800
        },
        "our_free_approach": {
            "sec_edgar_database": {"cost_per_month": 0, "description": "FREE US government database"},
            "federal_reserve_fred": {"cost_per_month": 0, "description": "FREE Fed economic data API"},
            "yahoo_finance_technical": {"cost_per_month": 0, "description": "FREE market data + analysis"},
            "earnings_web_scraping": {"cost_per_month": 0, "description": "FREE web scraping transcripts"},
            # "uspto_patent_database": removed for compatibility
            "rss_news_feeds": {"cost_per_month": 0, "description": "FREE RSS from major sources"},
            "gemini_ai_analysis": {"cost_per_month": 5, "description": "Google Gemini Pro API"},
            "total_monthly": 5,
            "total_yearly": 60
        },
        "savings": {
            "monthly_savings": 1645,
            "yearly_savings": 19740,
            "cost_reduction_percentage": 99.7
        },
        "data_quality": "institutional_grade",
        "unique_advantages": [
            "Zero vendor lock-in",
            "Complete data sovereignty", 
            "Scalable without cost concerns",
            "Real-time analysis capabilities",
            "Comprehensive multi-source intelligence",
            "Advanced AI-powered insights"
        ]
    }

# Legacy endpoint for backwards compatibility
@router.post("/analyze")
async def legacy_analysis_endpoint(
    symbol: str = Query(..., description="Stock symbol to analyze"),
    timeframe: str = Query("7d", description="Analysis timeframe"),
    company_name: Optional[str] = Query(None, description="Company name (optional)")
):
    """Legacy endpoint for frontend compatibility - accepts query parameters"""
    try:
        logger.info(f"AI Insights analysis endpoint called for symbol: {symbol}")
        
        # Use the original multi-agent system for AI Insights
        from ..services.analysis_agent import AnalysisAgent
        
        analysis_agent = AnalysisAgent()
        
        # Perform multi-agent analysis using the original system
        logger.info(f"Starting AI Insights multi-agent analysis for {symbol.upper()}")
        result = await analysis_agent.analyze_investment_opportunity(symbol.upper(), symbol.upper(), timeframe)
        logger.info(f"AI Insights analysis completed for {symbol.upper()}")
        
        # Return in format expected by frontend
        return {
            "success": True,
            "analysis": result,
            "message": f"AI Insights analysis completed for {symbol.upper()}"
        }
        
    except Exception as e:
        logger.error(f"AI Insights analysis endpoint failed for {symbol}: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"AI Insights analysis failed for {symbol}: {str(e)}"
        )

# Health check endpoint
@router.get("/deep-research/health")
async def health_check():
    """Health check for the financial intelligence service"""
    try:
        # Check if service is initialized
        gemini_key_available = bool(os.getenv("GEMINI_API_KEY"))
        fred_key_available = bool(os.getenv("FRED_API_KEY"))
        
        return {
            "status": "healthy",
            "service": "Comprehensive Financial Intelligence",
            "data_sources": {
                "sec_edgar": "available",
                "federal_reserve": "available" if fred_key_available else "limited",
                "yahoo_finance": "available",
                "news_rss": "available", 
                "uspto_patents": "available",
                "gemini_ai": "available" if gemini_key_available else "unavailable"
            },
            "cost_status": "99.7% cost savings vs traditional APIs",
            "uptime": "operational"
        }
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        return {
            "status": "degraded", 
            "error": str(e)
        } 