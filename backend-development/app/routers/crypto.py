from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any, Optional
from app.services.crypto_service import CryptoService
from loguru import logger

router = APIRouter()
crypto_service = CryptoService()

@router.get("/crypto/markets")
async def get_crypto_markets(
    limit: int = Query(100, description="Number of cryptocurrencies to return", ge=1, le=250),
    page: int = Query(1, description="Page number", ge=1)
):
    """
    Get cryptocurrency market data
    
    Args:
        limit: Number of cryptocurrencies to return
        page: Page number
    
    Returns:
        List of cryptocurrencies with market data
    """
    try:
        logger.info(f"📊 API request for crypto markets (limit: {limit}, page: {page})")
        
        # Get market data from CoinGecko
        market_data = await crypto_service._make_request(
            "coins/markets",
            params={
                "vs_currency": "usd",
                "order": "market_cap_desc",
                "per_page": limit,
                "page": page,
                "sparkline": "false"
            }
        )
        
        # Format market data
        formatted_markets = []
        for coin in market_data:
            formatted_markets.append({
                'id': coin.get('id', ''),
                'symbol': coin.get('symbol', '').upper(),
                'name': coin.get('name', ''),
                'image': coin.get('image', ''),
                'current_price': coin.get('current_price', 0),
                'market_cap': coin.get('market_cap', 0),
                'market_cap_rank': coin.get('market_cap_rank', 0),
                'volume_24h': coin.get('total_volume', 0),
                'price_change_percentage_24h': coin.get('price_change_percentage_24h', 0),
                'price_change_percentage_7d': coin.get('price_change_percentage_7d_in_currency', 0),
                'circulating_supply': coin.get('circulating_supply', 0),
                'total_supply': coin.get('total_supply', 0),
                'max_supply': coin.get('max_supply', 0),
                'ath': coin.get('ath', 0),
                'ath_change_percentage': coin.get('ath_change_percentage', 0),
                'ath_date': coin.get('ath_date', ''),
                'atl': coin.get('atl', 0),
                'atl_change_percentage': coin.get('atl_change_percentage', 0),
                'atl_date': coin.get('atl_date', ''),
                'last_updated': coin.get('last_updated', ''),
                'data_type': 'crypto'
            })
        
        return {
            "success": True,
            "data": formatted_markets,
            "message": f"Retrieved {len(formatted_markets)} cryptocurrency markets"
        }
        
    except Exception as e:
        logger.error(f"❌ Error fetching crypto markets: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/crypto/search")
async def search_crypto(
    q: str = Query(..., description="Search query for crypto name or symbol"),
    limit: int = Query(10, description="Maximum number of results", ge=1, le=50)
):
    """
    Search for cryptocurrencies by name or symbol
    
    Args:
        q: Search query
        limit: Maximum number of results
    
    Returns:
        List of matching cryptocurrencies
    """
    try:
        logger.info(f"🔍 API request for crypto search: {q} (limit: {limit})")
        
        search_results = await crypto_service.search_crypto(q)
        
        # Limit results
        limited_results = search_results[:limit]
        
        return {
            "success": True,
            "data": limited_results,
            "message": f"Found {len(limited_results)} cryptocurrencies matching '{q}'"
        }
        
    except Exception as e:
        logger.error(f"❌ Error searching crypto: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/crypto/trending")
async def get_trending_crypto():
    """
    Get trending cryptocurrencies
    
    Returns:
        List of trending cryptocurrencies
    """
    try:
        logger.info("🔥 API request for trending crypto")
        
        trending_data = await crypto_service._make_request("search/trending")
        
        # Format trending data
        formatted_trending = []
        for coin in trending_data.get('coins', []):
            coin_data = coin.get('item', {})
            formatted_trending.append({
                'id': coin_data.get('id', ''),
                'symbol': coin_data.get('symbol', '').upper(),
                'name': coin_data.get('name', ''),
                'market_cap_rank': coin_data.get('market_cap_rank', 0),
                'thumb': coin_data.get('thumb', ''),
                'large': coin_data.get('large', ''),
                'price_btc': coin_data.get('price_btc', 0),
                'score': coin_data.get('score', 0),
                'data_type': 'crypto'
            })
        
        return {
            "success": True,
            "data": formatted_trending,
            "message": f"Retrieved {len(formatted_trending)} trending cryptocurrencies"
        }
        
    except Exception as e:
        logger.error(f"❌ Error fetching trending crypto: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/crypto")
async def get_multiple_cryptos(symbols_or_names: List[str] = Query(..., description="List of crypto symbols or names")):
    """
    Get data for multiple cryptocurrencies
    
    Args:
        symbols_or_names: List of crypto symbols or names
    
    Returns:
        Dictionary with crypto data for each symbol/name
    """
    try:
        logger.info(f"📊 API request for multiple cryptos: {symbols_or_names}")
        
        crypto_data = await crypto_service.get_multiple_cryptos(symbols_or_names)
        
        return {
            "success": True,
            "data": crypto_data,
            "message": f"Retrieved data for {len(crypto_data)} cryptocurrencies"
        }
        
    except Exception as e:
        logger.error(f"❌ Error fetching multiple cryptos: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/crypto/{symbol_or_name}")
async def get_crypto_data(
    symbol_or_name: str,
    timeframe: str = Query("7d", description="Time period for historical data (7d, 30d, 90d, 180d, 1y, 2y, 5y)")
):
    """
    Get comprehensive cryptocurrency data for a given symbol or name
    
    Args:
        symbol_or_name: Crypto symbol (BTC) or name (Bitcoin)
        timeframe: Time period for historical data
    
    Returns:
        Crypto data including price, market cap, volume, historical data, etc.
    """
    try:
        logger.info(f"🪙 API request for crypto data: {symbol_or_name} ({timeframe})")
        
        crypto_data = await crypto_service.get_crypto_data(symbol_or_name, timeframe)
        
        return {
            "success": True,
            "data": crypto_data,
            "message": f"Crypto data retrieved successfully for {symbol_or_name}"
        }
        
    except Exception as e:
        logger.error(f"❌ Error fetching crypto data for {symbol_or_name}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/crypto/{symbol_or_name}/info")
async def get_crypto_info(symbol_or_name: str):
    """
    Get basic cryptocurrency information without historical data
    
    Args:
        symbol_or_name: Crypto symbol (BTC) or name (Bitcoin)
    
    Returns:
        Basic crypto information including current price, market cap, etc.
    """
    try:
        logger.info(f"🪙 API request for crypto info: {symbol_or_name}")
        
        crypto_info = await crypto_service.get_crypto_info(symbol_or_name)
        
        return {
            "success": True,
            "data": crypto_info,
            "message": f"Crypto info retrieved successfully for {symbol_or_name}"
        }
        
    except Exception as e:
        logger.error(f"❌ Error fetching crypto info for {symbol_or_name}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/crypto/{symbol_or_name}/historical")
async def get_crypto_historical_data(
    symbol_or_name: str,
    timeframe: str = Query("7d", description="Time period (7d, 30d, 90d, 180d, 1y, 2y, 5y)")
):
    """
    Get historical price data for cryptocurrency
    
    Args:
        symbol_or_name: Crypto symbol (BTC) or name (Bitcoin)
        timeframe: Time period for historical data
    
    Returns:
        Historical price data with dates and prices
    """
    try:
        logger.info(f"📊 API request for crypto historical data: {symbol_or_name} ({timeframe})")
        
        historical_data = await crypto_service.get_crypto_historical_data(symbol_or_name, timeframe)
        
        return {
            "success": True,
            "data": historical_data,
            "message": f"Historical data retrieved successfully for {symbol_or_name}"
        }
        
    except Exception as e:
        logger.error(f"❌ Error fetching crypto historical data for {symbol_or_name}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/crypto/{symbol_or_name}/forecasting")
async def get_crypto_forecasting_data(
    symbol_or_name: str,
    timeframe: str = Query("7d", description="Analysis timeframe")
):
    """
    Get crypto data optimized for forecasting with extended historical data
    
    Args:
        symbol_or_name: Crypto symbol (BTC) or name (Bitcoin)
        timeframe: Analysis timeframe
    
    Returns:
        Crypto data with extended historical data for forecasting
    """
    try:
        logger.info(f"🔮 API request for crypto forecasting data: {symbol_or_name} ({timeframe})")
        
        forecasting_data = await crypto_service.get_crypto_data_for_forecasting(symbol_or_name, timeframe)
        
        return {
            "success": True,
            "data": forecasting_data,
            "message": f"Forecasting data retrieved successfully for {symbol_or_name}"
        }
        
    except Exception as e:
        logger.error(f"❌ Error fetching crypto forecasting data for {symbol_or_name}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/crypto/{symbol_or_name}/validate")
async def validate_crypto_symbol(symbol_or_name: str):
    """
    Validate if a symbol or name is a valid cryptocurrency
    
    Args:
        symbol_or_name: Crypto symbol or name to validate
    
    Returns:
        Validation result
    """
    try:
        logger.info(f"✅ API request for crypto validation: {symbol_or_name}")
        
        # Try to get basic info to validate
        try:
            crypto_info = await crypto_service.get_crypto_info(symbol_or_name)
            is_valid = True
            crypto_data = crypto_info
        except:
            is_valid = False
            crypto_data = None
        
        # Also check pattern matching
        is_crypto_symbol = crypto_service.is_crypto_symbol(symbol_or_name)
        is_crypto_name = crypto_service.is_crypto_name(symbol_or_name)
        
        return {
            "success": True,
            "data": {
                "symbol_or_name": symbol_or_name,
                "is_valid": is_valid,
                "is_crypto_symbol": is_crypto_symbol,
                "is_crypto_name": is_crypto_name,
                "crypto_data": crypto_data
            },
            "message": f"Validation completed for {symbol_or_name}"
        }
        
    except Exception as e:
        logger.error(f"❌ Error validating crypto symbol {symbol_or_name}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e)) 