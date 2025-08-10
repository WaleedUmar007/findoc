"""
Stock Price Forecasting Service using Prophet
Provides 30, 60, and 90-day price predictions
"""

import pandas as pd
import numpy as np
from prophet import Prophet
from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
from loguru import logger
import warnings
warnings.filterwarnings('ignore')

class ForecastingService:
    """
    Stock price forecasting service using Facebook Prophet
    """
    
    def __init__(self):
        self.min_data_points = 30  # Minimum data points for reliable forecasting
        
    def prepare_data_for_prophet(self, historical_data: List[float], historical_dates: List[str]) -> pd.DataFrame:
        """
        Prepare stock data for Prophet forecasting
        
        Args:
            historical_data: List of stock prices
            historical_dates: List of corresponding dates
            
        Returns:
            DataFrame formatted for Prophet (ds, y columns)
        """
        try:
            # Create DataFrame
            df = pd.DataFrame({
                'ds': pd.to_datetime(historical_dates),
                'y': historical_data
            })
            
            # Sort by date
            df = df.sort_values('ds').reset_index(drop=True)
            
            # Remove any NaN values
            df = df.dropna()
            
            logger.info(f"Prepared {len(df)} data points for Prophet forecasting")
            return df
            
        except Exception as e:
            logger.error(f"Error preparing data for Prophet: {str(e)}")
            raise Exception(f"Failed to prepare data for forecasting: {str(e)}")
    
    def create_prophet_model(self, df: pd.DataFrame) -> Prophet:
        """
        Create and configure Prophet model for stock price forecasting
        
        Args:
            df: DataFrame with historical price data
            
        Returns:
            Configured Prophet model
        """
        try:
            # Configure Prophet model
            model = Prophet(
                changepoint_prior_scale=0.1,  # More conservative changepoints for stocks
                seasonality_prior_scale=10,   # Moderate seasonality
                holidays_prior_scale=10,      # Consider market holidays
                daily_seasonality=False,      # No daily patterns for stock prices
                weekly_seasonality=True,      # Weekly patterns exist in markets
                yearly_seasonality=True,      # Annual patterns in markets
                interval_width=0.8,           # 80% confidence intervals
                growth='linear',              # Linear growth for stocks
                seasonality_mode='additive'   # Additive seasonality
            )
            
            # Add custom seasonalities
            model.add_seasonality(
                name='monthly',
                period=30.5,
                fourier_order=5
            )
            
            # Add market-specific holidays (optional enhancement)
            # Could be extended to include market closure days
            
            logger.info("Prophet model configured for stock forecasting")
            return model
            
        except Exception as e:
            logger.error(f"Error creating Prophet model: {str(e)}")
            raise Exception(f"Failed to create forecasting model: {str(e)}")
    
    def generate_forecasts(self, symbol: str, historical_data: List[float], 
                          historical_dates: List[str], forecast_periods: List[int] = [30, 60, 90]) -> Dict[str, Any]:
        """
        Generate price forecasts for specified periods
        
        Args:
            symbol: Stock symbol
            historical_data: Historical price data
            historical_dates: Corresponding dates
            forecast_periods: List of forecast periods in days (default: [30, 60, 90])
            
        Returns:
            Dictionary containing forecasts for each period
        """
        try:
            logger.info(f"Starting forecast generation for {symbol}")
            
            # Validate data
            if len(historical_data) < self.min_data_points:
                raise Exception(f"Insufficient data for forecasting. Need at least {self.min_data_points} data points, got {len(historical_data)}")
            
            # Prepare data
            df = self.prepare_data_for_prophet(historical_data, historical_dates)
            
            # Create and train model
            model = self.create_prophet_model(df)
            model.fit(df)
            logger.info(f"Prophet model trained with {len(df)} data points")
            
            # Generate forecasts for each period
            forecasts = {}
            
            for period in forecast_periods:
                logger.info(f"Generating {period}-day forecast for {symbol}")
                
                # Create future dataframe
                future = model.make_future_dataframe(periods=period, freq='D')
                
                # Generate forecast
                forecast = model.predict(future)
                
                # Extract forecast data (only future periods)
                forecast_data = forecast.tail(period)
                
                # Calculate prediction statistics
                current_price = historical_data[-1]
                final_predicted_price = forecast_data['yhat'].iloc[-1]
                price_change = final_predicted_price - current_price
                price_change_percent = (price_change / current_price) * 100
                
                # Get confidence intervals
                lower_bound = forecast_data['yhat_lower'].iloc[-1]
                upper_bound = forecast_data['yhat_upper'].iloc[-1]
                
                # Prepare forecast result
                forecasts[f"{period}_days"] = {
                    "period_days": period,
                    "start_date": historical_dates[-1],
                    "end_date": (pd.to_datetime(historical_dates[-1]) + timedelta(days=period)).strftime('%Y-%m-%d'),
                    "current_price": float(current_price),
                    "predicted_price": float(final_predicted_price),
                    "price_change": float(price_change),
                    "price_change_percent": float(price_change_percent),
                    "confidence_lower": float(lower_bound),
                    "confidence_upper": float(upper_bound),
                    "forecast_data": {
                        "dates": [date.strftime('%Y-%m-%d') for date in forecast_data['ds']],
                        "predicted_prices": [float(price) for price in forecast_data['yhat']],
                        "lower_bound": [float(price) for price in forecast_data['yhat_lower']],
                        "upper_bound": [float(price) for price in forecast_data['yhat_upper']]
                    },
                    "trend_direction": "bullish" if price_change_percent > 2 else "bearish" if price_change_percent < -2 else "neutral",
                    "confidence_score": self._calculate_confidence_score(forecast_data, df)
                }
            
            # Generate summary
            summary = self._generate_forecast_summary(symbol, forecasts, current_price)
            
            result = {
                "symbol": symbol,
                "forecast_generated_at": datetime.now().isoformat(),
                "historical_data_points": len(historical_data),
                "model_type": "Prophet",
                "forecasts": forecasts,
                "summary": summary,
                "model_performance": self._evaluate_model_performance(model, df)
            }
            
            logger.info(f"Successfully generated forecasts for {symbol}")
            return result
            
        except Exception as e:
            logger.error(f"Error generating forecasts for {symbol}: {str(e)}")
            raise Exception(f"Failed to generate forecasts: {str(e)}")
    
    def _calculate_confidence_score(self, forecast_data: pd.DataFrame, training_data: pd.DataFrame) -> float:
        """
        Calculate confidence score based on prediction intervals and data quality
        
        Args:
            forecast_data: Prophet forecast results
            training_data: Historical training data
            
        Returns:
            Confidence score between 0 and 1
        """
        try:
            # Calculate interval width (smaller intervals = higher confidence)
            avg_interval_width = (forecast_data['yhat_upper'] - forecast_data['yhat_lower']).mean()
            avg_price = forecast_data['yhat'].mean()
            interval_ratio = avg_interval_width / avg_price
            
            # Data quality score (more data = higher confidence)
            data_quality_score = min(len(training_data) / 100, 1.0)  # Cap at 100 days
            
            # Trend consistency score
            trend_consistency = 1.0 - (forecast_data['yhat'].std() / forecast_data['yhat'].mean())
            trend_consistency = max(0, min(1, trend_consistency))
            
            # Combined confidence score
            confidence = (
                (1 - min(interval_ratio, 0.5)) * 0.4 +  # Interval width (40%)
                data_quality_score * 0.3 +              # Data quality (30%)
                trend_consistency * 0.3                  # Trend consistency (30%)
            )
            
            return float(min(max(confidence, 0.1), 0.95))  # Clamp between 0.1 and 0.95
            
        except Exception:
            return 0.5  # Default moderate confidence
    
    def _evaluate_model_performance(self, model: Prophet, df: pd.DataFrame) -> Dict[str, Any]:
        """
        Evaluate model performance using cross-validation
        
        Args:
            model: Trained Prophet model
            df: Training data
            
        Returns:
            Model performance metrics
        """
        try:
            # Simple performance evaluation
            # For production, you might want to use Prophet's cross_validation
            
            # Make predictions on training data
            forecast = model.predict(df)
            
            # Calculate metrics
            actual = df['y'].values
            predicted = forecast['yhat'].values
            
            # Mean Absolute Error
            mae = np.mean(np.abs(actual - predicted))
            
            # Mean Absolute Percentage Error
            mape = np.mean(np.abs((actual - predicted) / actual)) * 100
            
            # R-squared
            ss_res = np.sum((actual - predicted) ** 2)
            ss_tot = np.sum((actual - np.mean(actual)) ** 2)
            r_squared = 1 - (ss_res / ss_tot) if ss_tot != 0 else 0
            
            return {
                "mean_absolute_error": float(mae),
                "mean_absolute_percentage_error": float(mape),
                "r_squared": float(r_squared),
                "model_quality": "good" if r_squared > 0.7 else "moderate" if r_squared > 0.4 else "low"
            }
            
        except Exception as e:
            logger.warning(f"Could not evaluate model performance: {str(e)}")
            return {
                "mean_absolute_error": None,
                "mean_absolute_percentage_error": None,
                "r_squared": None,
                "model_quality": "unknown"
            }
    
    def _generate_forecast_summary(self, symbol: str, forecasts: Dict[str, Any], current_price: float) -> Dict[str, Any]:
        """
        Generate a summary of all forecasts
        
        Args:
            symbol: Stock symbol
            forecasts: Dictionary of forecasts for different periods
            current_price: Current stock price
            
        Returns:
            Forecast summary
        """
        try:
            # Analyze trends across periods
            trends = []
            avg_confidence = 0
            
            for period_key, forecast in forecasts.items():
                trends.append(forecast['trend_direction'])
                avg_confidence += forecast['confidence_score']
            
            avg_confidence /= len(forecasts)
            
            # Determine overall trend
            bullish_count = trends.count('bullish')
            bearish_count = trends.count('bearish')
            neutral_count = trends.count('neutral')
            
            if bullish_count > bearish_count + neutral_count:
                overall_trend = 'bullish'
            elif bearish_count > bullish_count + neutral_count:
                overall_trend = 'bearish'
            else:
                overall_trend = 'neutral'
            
            # Get 30-day forecast for key metrics
            short_term = forecasts.get('30_days', {})
            medium_term = forecasts.get('60_days', {})
            long_term = forecasts.get('90_days', {})
            
            return {
                "overall_trend": overall_trend,
                "average_confidence": float(avg_confidence),
                "short_term_outlook": {
                    "period": "30 days",
                    "trend": short_term.get('trend_direction', 'neutral'),
                    "price_change_percent": short_term.get('price_change_percent', 0)
                },
                "medium_term_outlook": {
                    "period": "60 days", 
                    "trend": medium_term.get('trend_direction', 'neutral'),
                    "price_change_percent": medium_term.get('price_change_percent', 0)
                },
                "long_term_outlook": {
                    "period": "90 days",
                    "trend": long_term.get('trend_direction', 'neutral'),
                    "price_change_percent": long_term.get('price_change_percent', 0)
                },
                "key_insights": self._generate_key_insights(forecasts, overall_trend, avg_confidence)
            }
            
        except Exception as e:
            logger.error(f"Error generating forecast summary: {str(e)}")
            return {
                "overall_trend": "neutral",
                "average_confidence": 0.5,
                "key_insights": ["Unable to generate forecast summary"]
            }
    
    def _generate_key_insights(self, forecasts: Dict[str, Any], overall_trend: str, avg_confidence: float) -> List[str]:
        """
        Generate key insights from forecasts
        
        Args:
            forecasts: Dictionary of forecasts
            overall_trend: Overall trend direction
            avg_confidence: Average confidence score
            
        Returns:
            List of key insights
        """
        insights = []
        
        try:
            # Confidence level insight
            if avg_confidence > 0.8:
                insights.append("High confidence prediction based on strong historical patterns")
            elif avg_confidence > 0.6:
                insights.append("Moderate confidence prediction with reasonable data quality")
            else:
                insights.append("Lower confidence prediction - consider additional analysis")
            
            # Trend insight
            if overall_trend == 'bullish':
                insights.append("Overall bullish trend expected across forecast periods")
            elif overall_trend == 'bearish':
                insights.append("Overall bearish trend expected across forecast periods")
            else:
                insights.append("Mixed or neutral trend expected - monitor for direction changes")
            
            # Period-specific insights
            if '30_days' in forecasts and '90_days' in forecasts:
                short_change = forecasts['30_days'].get('price_change_percent', 0)
                long_change = forecasts['90_days'].get('price_change_percent', 0)
                
                if abs(short_change) > abs(long_change):
                    insights.append("Short-term volatility expected to moderate over time")
                elif abs(long_change) > abs(short_change) * 2:
                    insights.append("Trend expected to strengthen over longer time periods")
            
            # Volatility insight
            volatility_measures = []
            for forecast in forecasts.values():
                if 'forecast_data' in forecast:
                    prices = forecast['forecast_data']['predicted_prices']
                    if len(prices) > 1:
                        volatility = np.std(prices) / np.mean(prices)
                        volatility_measures.append(volatility)
            
            if volatility_measures:
                avg_volatility = np.mean(volatility_measures)
                if avg_volatility > 0.1:
                    insights.append("High volatility expected - consider risk management")
                elif avg_volatility < 0.05:
                    insights.append("Low volatility expected - relatively stable price movement")
            
        except Exception as e:
            logger.warning(f"Error generating insights: {str(e)}")
            insights.append("Forecast completed - review detailed predictions for investment decisions")
        
        return insights[:4]  # Limit to 4 key insights

# Create service instance
forecasting_service = ForecastingService() 