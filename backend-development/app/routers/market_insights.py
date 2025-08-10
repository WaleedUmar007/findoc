"""
Market Insights API Router - Provides dynamic market analysis data
"""

from fastapi import APIRouter, HTTPException, BackgroundTasks, Query
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from loguru import logger

from ..services.market_insights_service import market_insights_service
from ..services.stock_service import stock_service
from ..services.crypto_service import CryptoService

router = APIRouter(prefix="/market-insights", tags=["Market Insights"])
crypto_service = CryptoService()

@router.get("/current")
async def get_current_market_insights(
    force_refresh: bool = Query(False, description="Force refresh even if cache is valid")
) -> Dict[str, Any]:
    """
    Get current market insights with sentiment analysis and AI recommendations
    
    Args:
        force_refresh: Force refresh insights even if cache is still valid
        
    Returns:
        Market insights data including sentiment, recommendations, and analysis
    """
    try:
        logger.info(f"Getting market insights (force_refresh={force_refresh})")
        
        insights = await market_insights_service.get_market_insights(force_refresh=force_refresh)
        
        return {
            "success": True,
            "data": insights,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Error getting market insights: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get market insights: {str(e)}")

@router.post("/refresh")
async def refresh_market_insights() -> Dict[str, Any]:
    """
    Force refresh market insights by analyzing current market conditions
    
    Returns:
        Refreshed market insights data
    """
    try:
        logger.info("Force refreshing market insights...")
        
        insights = await market_insights_service.get_market_insights(force_refresh=True)
        
        return {
            "success": True,
            "message": "Market insights refreshed successfully",
            "data": insights,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Error refreshing market insights: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to refresh market insights: {str(e)}")

@router.post("/analyze-custom")
async def analyze_custom_assets(request: Dict[str, Any]) -> Dict[str, Any]:
    """
    Analyze user-selected custom assets (3 cryptos + 3 stocks)
    
    Request body should contain:
    {
        "crypto_symbols": ["BTC", "ETH", "SOL"],
        "stock_symbols": ["AAPL", "NVDA", "TSLA"]
    }
    
    Returns:
        Market insights data for the selected assets
    """
    try:
        crypto_symbols = request.get("crypto_symbols", [])
        stock_symbols = request.get("stock_symbols", [])
        
        # Validate input
        if not crypto_symbols or not stock_symbols:
            raise HTTPException(status_code=400, detail="Both crypto_symbols and stock_symbols are required")
        
        if len(crypto_symbols) > 5 or len(stock_symbols) > 5:
            raise HTTPException(status_code=400, detail="Maximum 5 assets allowed per type")
        
        logger.info(f"Analyzing custom assets - Crypto: {crypto_symbols}, Stocks: {stock_symbols}")
        
        # Create custom asset list
        custom_assets = []
        
        # Add crypto assets
        for symbol in crypto_symbols:
            crypto_asset = market_insights_service._find_asset_in_pool(symbol, "crypto")
            if crypto_asset:
                custom_assets.append(crypto_asset)
            else:
                # Add unknown crypto with basic info
                custom_assets.append({
                    "symbol": symbol.upper(),
                    "name": f"{symbol.upper()} Token",
                    "type": "crypto",
                    "priority": 3
                })
        
        # Add stock assets  
        for symbol in stock_symbols:
            stock_asset = market_insights_service._find_asset_in_pool(symbol, "stock")
            if stock_asset:
                custom_assets.append(stock_asset)
            else:
                # Add unknown stock with basic info
                custom_assets.append({
                    "symbol": symbol.upper(),
                    "name": f"{symbol.upper()} Corporation",
                    "type": "stock", 
                    "priority": 3
                })
        
        # Generate insights for custom assets
        insights = await market_insights_service.analyze_custom_assets(custom_assets)
        
        return {
            "success": True,
            "message": "Custom asset analysis completed",
            "data": insights,
            "analyzed_assets": {
                "crypto": crypto_symbols,
                "stocks": stock_symbols,
                "total": len(custom_assets)
            },
            "timestamp": datetime.now().isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error analyzing custom assets: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to analyze custom assets: {str(e)}")

@router.get("/status")
async def get_insights_status() -> Dict[str, Any]:
    """
    Get status information about market insights cache and last update
    
    Returns:
        Status information including cache status, last update time, and analysis progress
    """
    try:
        # Check if we have cached insights
        has_cache = market_insights_service.insights_cache is not None
        last_update = market_insights_service.last_update
        
        # Calculate next update time
        next_update = None
        if last_update:
            next_update = (last_update + market_insights_service.cache_duration).isoformat()
        
        return {
            "success": True,
            "data": {
                "has_cache": has_cache,
                "last_update": last_update.isoformat() if last_update else None,
                "next_update": next_update,
                "cache_duration_hours": market_insights_service.cache_duration.total_seconds() / 3600,
                "cache_file_exists": market_insights_service.cache_file.exists(),
                "currently_selected_assets": [f"{asset['symbol']} ({asset['type']})" for asset in market_insights_service.popular_assets],
                "total_crypto_pool": len(market_insights_service.crypto_pool),
                "total_stock_pool": len(market_insights_service.stock_pool),
                "analysis_in_progress": market_insights_service.analysis_in_progress,
                "analysis_status": market_insights_service.current_analysis_status
            },
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Error getting insights status: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get insights status: {str(e)}")

@router.get("/assets")
async def get_asset_pools() -> Dict[str, Any]:
    """
    Get information about asset pools and current selection
    
    Returns:
        Complete asset pools and current selection details
    """
    try:
        # Calculate next rotation time
        current_time = datetime.now()
        current_6h_period = current_time.hour // 6
        next_rotation = current_time.replace(
            hour=(current_6h_period + 1) * 6 % 24,
            minute=0,
            second=0,
            microsecond=0
        )
        if next_rotation <= current_time:
            next_rotation = next_rotation + timedelta(days=1)
        
        return {
            "success": True,
            "data": {
                "currently_selected": {
                    "assets": market_insights_service.popular_assets,
                    "crypto_count": len([a for a in market_insights_service.popular_assets if a['type'] == 'crypto']),
                    "stock_count": len([a for a in market_insights_service.popular_assets if a['type'] == 'stock']),
                    "symbols": [a['symbol'] for a in market_insights_service.popular_assets]
                },
                "asset_pools": {
                    "crypto_pool": {
                        "assets": market_insights_service.crypto_pool,
                        "count": len(market_insights_service.crypto_pool),
                        "by_priority": {
                            f"priority_{i}": [a for a in market_insights_service.crypto_pool if a.get('priority') == i]
                            for i in range(1, 5)
                        }
                    },
                    "stock_pool": {
                        "assets": market_insights_service.stock_pool,
                        "count": len(market_insights_service.stock_pool),
                        "by_priority": {
                            f"priority_{i}": [a for a in market_insights_service.stock_pool if a.get('priority') == i]
                            for i in range(1, 5)
                        }
                    }
                },
                "rotation_info": {
                    "next_rotation": next_rotation.isoformat(),
                    "rotation_frequency": "Every 6 hours",
                    "selection_strategy": "Weighted random based on priority levels"
                }
            },
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Error getting asset pools: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get asset pools: {str(e)}")

@router.get("/health")
async def market_insights_health() -> Dict[str, Any]:
    """
    Health check for market insights service
    
    Returns:
        Health status of the market insights system
    """
    try:
        # Basic health check - try to get fallback insights
        fallback_insights = await market_insights_service._get_fallback_insights()
        
        return {
            "success": True,
            "status": "healthy",
            "message": "Market insights service is operational",
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Market insights health check failed: {e}")
        return {
            "success": False,
            "status": "unhealthy",
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        } 

@router.post("/validate-symbol")
async def validate_symbol(symbol: str = Query(..., description="Symbol to validate")):
    """
    Validate a symbol and determine if it's a cryptocurrency or stock
    
    Args:
        symbol: The symbol to validate (e.g., 'BTC', 'AAPL', 'PEPSI')
    
    Returns:
        Validation result with asset type and basic info
    """
    try:
        logger.info(f"🔍 Validating symbol: {symbol}")
        
        # Clean the symbol
        symbol_clean = symbol.strip().upper()
        
        # Try to validate as crypto first (usually faster)
        crypto_result = None
        stock_result = None
        
        try:
            # Check if it's a known crypto symbol
            if crypto_service.is_crypto_symbol(symbol_clean) or crypto_service.is_crypto_name(symbol_clean):
                crypto_data = await crypto_service.get_crypto_info(symbol_clean)
                crypto_result = {
                    "symbol": crypto_data.get("symbol", symbol_clean),
                    "name": crypto_data.get("name", symbol_clean),
                    "type": "crypto",
                    "current_price": crypto_data.get("current_price", 0),
                    "valid": True
                }
                logger.info(f"✅ Found as crypto: {crypto_result['name']}")
        except Exception as e:
            logger.debug(f"Not found as crypto: {e}")
        
        # If not found as crypto, try as stock
        if not crypto_result:
            try:
                # Check if it's a valid stock symbol
                if stock_service.is_stock_symbol(symbol_clean):
                    stock_data = await stock_service.get_stock_info(symbol_clean)
                    stock_result = {
                        "symbol": stock_data.get("symbol", symbol_clean),
                        "name": stock_data.get("company_name", symbol_clean),
                        "type": "stock", 
                        "current_price": stock_data.get("current_price", 0),
                        "valid": True
                    }
                    logger.info(f"✅ Found as stock: {stock_result['name']}")
            except Exception as e:
                logger.debug(f"Not found as stock: {e}")
        
        # Return results
        if crypto_result:
            return {
                "success": True,
                "data": crypto_result,
                "message": f"Symbol '{symbol}' validated as cryptocurrency"
            }
        elif stock_result:
            return {
                "success": True,
                "data": stock_result,
                "message": f"Symbol '{symbol}' validated as stock"
            }
        else:
            return {
                "success": False,
                "data": {
                    "symbol": symbol_clean,
                    "name": symbol_clean,
                    "type": "unknown",
                    "valid": False
                },
                "message": f"Symbol '{symbol}' not found in either crypto or stock databases"
            }
            
    except Exception as e:
        logger.error(f"❌ Error validating symbol {symbol}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Validation failed: {str(e)}") 