from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any, Optional
from app.services.stock_service import stock_service
from loguru import logger

router = APIRouter()

@router.get("/stocks/{symbol}")
async def get_stock_data(symbol: str):
    """
    Get comprehensive stock data for a given symbol
    
    Args:
        symbol: Stock symbol (e.g., 'AAPL', 'TSLA', 'GOOGL')
    
    Returns:
        Stock data including price, market cap, volume, etc.
    """
    try:
        # Validate that this is likely a stock symbol
        if not stock_service.is_stock_symbol(symbol):
            raise HTTPException(
                status_code=400,
                detail=f"'{symbol}' appears to be a cryptocurrency symbol. Please use the crypto endpoints for cryptocurrency data."
            )
        
        stock_data = await stock_service.get_stock_info(symbol)
        
        return {
            "success": True,
            "data": stock_data,
            "message": f"Stock data retrieved successfully for {symbol}"
        }
        
    except Exception as e:
        logger.error(f"❌ Error fetching stock data for {symbol}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/stocks")
async def get_multiple_stocks(symbols: List[str] = Query(..., description="List of stock symbols")):
    """
    Get data for multiple stocks
    
    Args:
        symbols: List of stock symbols
    
    Returns:
        Dictionary with stock data for each symbol
    """
    try:
        if not symbols:
            raise HTTPException(status_code=400, detail="At least one symbol is required")
        
        if len(symbols) > 20:
            raise HTTPException(status_code=400, detail="Maximum 20 symbols allowed per request")
        
        # Validate symbols
        invalid_symbols = [s for s in symbols if not stock_service.is_stock_symbol(s)]
        if invalid_symbols:
            raise HTTPException(
                status_code=400,
                detail=f"The following symbols appear to be cryptocurrency symbols: {', '.join(invalid_symbols)}. Please use crypto endpoints for cryptocurrency data."
            )
        
        stocks_data = await stock_service.get_multiple_stocks(symbols)
        
        return {
            "success": True,
            "data": stocks_data,
            "message": f"Stock data retrieved successfully for {len(symbols)} symbols"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error fetching multiple stocks: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/stocks/search")
async def search_stocks(
    q: str = Query(..., description="Search query for stock name or symbol"),
    limit: int = Query(10, description="Maximum number of results", ge=1, le=50)
):
    """
    Search for stocks by name or symbol
    
    Args:
        q: Search query
        limit: Maximum number of results to return
    
    Returns:
        List of matching stocks
    """
    try:
        if len(q.strip()) < 1:
            raise HTTPException(status_code=400, detail="Search query must be at least 1 character long")
        
        search_results = await stock_service.search_stocks(q)
        
        # Limit results
        limited_results = search_results[:limit]
        
        return {
            "success": True,
            "data": limited_results,
            "message": f"Found {len(limited_results)} stocks matching '{q}'"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error searching stocks: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/stocks/{symbol}/validate")
async def validate_stock_symbol(symbol: str):
    """
    Validate if a symbol is a stock symbol
    
    Args:
        symbol: Symbol to validate
    
    Returns:
        Validation result
    """
    try:
        is_stock = stock_service.is_stock_symbol(symbol)
        
        return {
            "success": True,
            "data": {
                "symbol": symbol.upper(),
                "isStock": is_stock,
                "type": "stock" if is_stock else "crypto or other"
            },
            "message": f"Symbol validation completed for {symbol}"
        }
        
    except Exception as e:
        logger.error(f"❌ Error validating symbol {symbol}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e)) 