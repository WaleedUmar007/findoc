"""
Forecasting Router - Stock Price Prediction Endpoints
Provides Prophet-based forecasting for stock prices
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any, List, Optional
import logging
from ..services.forecasting_service import forecasting_service
from ..services.stock_service import stock_service

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post("/forecast/{symbol}")
async def forecast_stock_price(
    symbol: str,
    forecast_periods: List[int] = Query([30, 60, 90], description="Forecast periods in days"),
    timeframe: str = Query("30d", description="Historical data timeframe for model training (1d, 7d, 30d, 90d, 1y)")
):
    """
    Generate stock price forecasts using Prophet
    
    Args:
        symbol: Stock symbol (e.g., 'AAPL', 'TSLA', 'GOOGL')
        forecast_periods: List of forecast periods in days (default: [30, 60, 90])
        timeframe: Timeframe for historical data collection
    
    Returns:
        Prophet-based price forecasts with confidence intervals
    """
    try:
        logger.info(f"🔮 Generating forecasts for {symbol} with periods {forecast_periods}")
        
        # Validate symbol (reuse stock service validation)
        if not stock_service.is_stock_symbol(symbol):
            raise HTTPException(
                status_code=400,
                detail=f"'{symbol}' appears to be a cryptocurrency symbol. Stock forecasting is for stocks only."
            )
        
        # Validate forecast periods
        if not forecast_periods or any(period <= 0 or period > 365 for period in forecast_periods):
            raise HTTPException(
                status_code=400,
                detail="Forecast periods must be between 1 and 365 days"
            )
        
        # Fetch extended stock data for forecasting
        stock_data = await stock_service.get_stock_data_for_forecasting(symbol, timeframe)
        
        if not stock_data.get('forecasting_ready', False):
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient historical data for {symbol}. Need at least 30 data points for reliable forecasting."
            )
        
        # Generate forecasts
        forecasts = await forecasting_service.generate_forecasts(
            symbol,
            stock_data['extended_historical_data'],
            stock_data['extended_historical_dates'],
            forecast_periods
        )
        
        return {
            "success": True,
            "data": forecasts,
            "message": f"Price forecasts generated successfully for {symbol}",
            "metadata": {
                "symbol": symbol,
                "forecast_periods": forecast_periods,
                "training_timeframe": timeframe,
                "historical_data_points": stock_data['extended_data_points'],
                "model_type": "Prophet"
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error generating forecasts for {symbol}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate forecasts: {str(e)}")

@router.get("/forecast/{symbol}/quick")
async def quick_forecast(
    symbol: str,
    days: int = Query(30, description="Number of days to forecast", ge=1, le=365)
):
    """
    Generate a quick 30-day forecast with default settings
    
    Args:
        symbol: Stock symbol
        days: Number of days to forecast (default: 30)
    
    Returns:
        Single period forecast result
    """
    try:
        logger.info(f"🔮 Generating quick {days}-day forecast for {symbol}")
        
        # Validate symbol
        if not stock_service.is_stock_symbol(symbol):
            raise HTTPException(
                status_code=400,
                detail=f"'{symbol}' appears to be a cryptocurrency symbol. Stock forecasting is for stocks only."
            )
        
        # Fetch stock data with appropriate timeframe
        timeframe = "30d" if days <= 30 else "90d" if days <= 90 else "1y"
        stock_data = await stock_service.get_stock_data_for_forecasting(symbol, timeframe)
        
        if not stock_data.get('forecasting_ready', False):
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient historical data for {symbol}. Need at least 30 data points for forecasting."
            )
        
        # Generate single period forecast
        forecasts = await forecasting_service.generate_forecasts(
            symbol,
            stock_data['extended_historical_data'],
            stock_data['extended_historical_dates'],
            [days]
        )
        
        # Extract the single forecast result
        forecast_key = f"{days}_days"
        if forecast_key in forecasts['forecasts']:
            single_forecast = forecasts['forecasts'][forecast_key]
            
            return {
                "success": True,
                "data": {
                    "symbol": symbol,
                    "forecast_period": days,
                    "current_price": single_forecast['current_price'],
                    "predicted_price": single_forecast['predicted_price'],
                    "price_change": single_forecast['price_change'],
                    "price_change_percent": single_forecast['price_change_percent'],
                    "confidence_lower": single_forecast['confidence_lower'],
                    "confidence_upper": single_forecast['confidence_upper'],
                    "trend_direction": single_forecast['trend_direction'],
                    "confidence_score": single_forecast['confidence_score'],
                    "forecast_data": single_forecast['forecast_data']
                },
                "message": f"{days}-day forecast generated successfully for {symbol}",
                "model_performance": forecasts.get('model_performance', {})
            }
        else:
            raise HTTPException(status_code=500, detail="Failed to generate forecast")
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error generating quick forecast for {symbol}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate quick forecast: {str(e)}")

@router.get("/forecast/models/info")
async def get_forecasting_models_info():
    """
    Get information about available forecasting models and capabilities
    
    Returns:
        Information about forecasting models and features
    """
    return {
        "success": True,
        "data": {
            "primary_model": {
                "name": "Facebook Prophet",
                "version": "latest",
                "description": "Time series forecasting model designed for business applications",
                "strengths": [
                    "Handles seasonality and trends automatically",
                    "Robust to missing data and outliers", 
                    "Provides uncertainty intervals",
                    "Works well with daily stock price data"
                ],
                "limitations": [
                    "Requires at least 30 data points",
                    "Best for data with strong seasonal patterns",
                    "Linear growth assumption may not suit all stocks"
                ]
            },
            "supported_features": {
                "forecast_periods": "1-365 days",
                "confidence_intervals": "80% confidence bands",
                "seasonality": ["weekly", "monthly", "yearly"],
                "trend_detection": "automatic",
                "holiday_effects": "configurable",
                "data_sources": ["Yahoo Finance via yfinance"]
            },
            "minimum_requirements": {
                "historical_data_points": 30,
                "recommended_data_points": 90,
                "maximum_forecast_horizon": 365
            },
            "model_configuration": {
                "changepoint_prior_scale": 0.1,
                "seasonality_prior_scale": 10,
                "interval_width": 0.8,
                "growth": "linear",
                "seasonality_mode": "additive"
            }
        },
        "message": "Forecasting model information retrieved successfully"
    }

@router.get("/forecast/validation/{symbol}")
async def validate_forecasting_readiness(symbol: str):
    """
    Check if a stock symbol has sufficient data for forecasting
    
    Args:
        symbol: Stock symbol to validate
    
    Returns:
        Validation result with data availability information
    """
    try:
        logger.info(f"🔍 Validating forecasting readiness for {symbol}")
        
        # Validate symbol
        if not stock_service.is_stock_symbol(symbol):
            return {
                "success": False,
                "data": {
                    "symbol": symbol,
                    "is_ready": False,
                    "reason": "Not a valid stock symbol - appears to be cryptocurrency",
                    "recommendation": "Use cryptocurrency analysis endpoints instead"
                },
                "message": f"{symbol} is not suitable for stock forecasting"
            }
        
        # Check data availability with minimal timeframe
        try:
            stock_data = await stock_service.get_stock_data_for_forecasting(symbol, "30d")
            
            is_ready = stock_data.get('forecasting_ready', False)
            data_points = stock_data.get('extended_data_points', 0)
            
            return {
                "success": True,
                "data": {
                    "symbol": symbol,
                    "company_name": stock_data.get('company_name', 'Unknown'),
                    "is_ready": is_ready,
                    "historical_data_points": data_points,
                    "minimum_required": 30,
                    "data_quality": "good" if data_points >= 90 else "adequate" if data_points >= 30 else "insufficient",
                    "recommended_forecast_periods": [30, 60, 90] if is_ready else [],
                    "last_updated": stock_data.get('last_updated'),
                    "reason": "Sufficient data available" if is_ready else f"Only {data_points} data points available, need at least 30"
                },
                "message": f"Forecasting validation completed for {symbol}"
            }
            
        except Exception as data_error:
            return {
                "success": False,
                "data": {
                    "symbol": symbol,
                    "is_ready": False,
                    "reason": f"Error fetching stock data: {str(data_error)}",
                    "recommendation": "Check if symbol is correct and try again"
                },
                "message": f"Could not validate {symbol} for forecasting"
            }
        
    except Exception as e:
        logger.error(f"❌ Error validating forecasting readiness for {symbol}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Validation failed: {str(e)}") 