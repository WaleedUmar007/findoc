"""
Correlation Agent Service - Analyzes correlation between news sentiment and stock performance
This agent determines how news sentiment correlates with stock price movements
"""

import asyncio
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional, Tuple
import logging
import statistics
from collections import defaultdict
import json

logger = logging.getLogger(__name__)

class CorrelationAgent:
    """
    Correlation Agent - Analyzes correlation between news sentiment and stock performance
    """
    
    def __init__(self):
        self.sentiment_weights = {
            'positive': 1.0,
            'negative': -1.0,
            'neutral': 0.0
        }
    
    def calculate_sentiment_score(self, news_data: Dict[str, Any]) -> Dict[str, float]:
        """Calculate overall sentiment score from news data"""
        try:
            positive_count = news_data['news_breakdown']['positive']
            negative_count = news_data['news_breakdown']['negative']
            neutral_count = news_data['news_breakdown']['neutral']
            total_count = positive_count + negative_count + neutral_count
            
            if total_count == 0:
                return {
                    'sentiment_score': 0.0,
                    'sentiment_strength': 0.0,
                    'positive_ratio': 0.0,
                    'negative_ratio': 0.0,
                    'sentiment_classification': 'neutral'
                }
            
            # Calculate weighted sentiment score (-1 to +1)
            sentiment_score = (
                (positive_count * self.sentiment_weights['positive']) +
                (negative_count * self.sentiment_weights['negative']) +
                (neutral_count * self.sentiment_weights['neutral'])
            ) / total_count
            
            # Calculate sentiment strength (0 to 1)
            sentiment_strength = (positive_count + negative_count) / total_count
            
            # Calculate ratios
            positive_ratio = positive_count / total_count
            negative_ratio = negative_count / total_count
            
            # Classify overall sentiment
            if sentiment_score > 0.2:
                sentiment_classification = 'bullish'
            elif sentiment_score < -0.2:
                sentiment_classification = 'bearish'
            else:
                sentiment_classification = 'neutral'
            
            return {
                'sentiment_score': round(sentiment_score, 3),
                'sentiment_strength': round(sentiment_strength, 3),
                'positive_ratio': round(positive_ratio, 3),
                'negative_ratio': round(negative_ratio, 3),
                'sentiment_classification': sentiment_classification,
                'total_articles': total_count
            }
            
        except Exception as e:
            logger.error(f"Error calculating sentiment score: {e}")
            return {
                'sentiment_score': 0.0,
                'sentiment_strength': 0.0,
                'positive_ratio': 0.0,
                'negative_ratio': 0.0,
                'sentiment_classification': 'neutral',
                'total_articles': 0
            }
    
    def analyze_price_momentum(self, stock_data: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze recent price momentum and trends"""
        try:
            if not stock_data or 'historical_data' not in stock_data:
                return {'momentum': 'unknown', 'trend_strength': 0.0}
            
            prices = stock_data['historical_data']
            if len(prices) < 2:
                return {'momentum': 'unknown', 'trend_strength': 0.0}
            
            # Get recent price changes
            recent_changes = []
            for i in range(1, min(len(prices), 6)):  # Last 5 days
                if prices[i-1] != 0:
                    change = (prices[i] - prices[i-1]) / prices[i-1]
                    recent_changes.append(change)
            
            if not recent_changes:
                return {'momentum': 'unknown', 'trend_strength': 0.0}
            
            # Calculate momentum metrics
            avg_change = statistics.mean(recent_changes)
            trend_strength = abs(avg_change)
            
            # Classify momentum
            if avg_change > 0.02:  # More than 2% average daily gain
                momentum = 'strong_bullish'
            elif avg_change > 0.005:  # More than 0.5% average daily gain
                momentum = 'bullish'
            elif avg_change < -0.02:  # More than 2% average daily loss
                momentum = 'strong_bearish'
            elif avg_change < -0.005:  # More than 0.5% average daily loss
                momentum = 'bearish'
            else:
                momentum = 'sideways'
            
            # Calculate volatility
            if len(recent_changes) > 1:
                volatility = statistics.stdev(recent_changes)
            else:
                volatility = 0.0
            
            return {
                'momentum': momentum,
                'trend_strength': round(trend_strength, 4),
                'average_daily_change': round(avg_change, 4),
                'volatility': round(volatility, 4),
                'days_analyzed': len(recent_changes)
            }
            
        except Exception as e:
            logger.error(f"Error analyzing price momentum: {e}")
            return {'momentum': 'unknown', 'trend_strength': 0.0}
    
    def calculate_news_stock_correlation(self, news_sentiment: Dict[str, Any], stock_momentum: Dict[str, Any]) -> Dict[str, Any]:
        """Calculate correlation between news sentiment and stock momentum"""
        try:
            sentiment_score = news_sentiment.get('sentiment_score', 0.0)
            sentiment_classification = news_sentiment.get('sentiment_classification', 'neutral')
            momentum = stock_momentum.get('momentum', 'unknown')
            trend_strength = stock_momentum.get('trend_strength', 0.0)
            
            # Determine correlation strength
            correlation_strength = 0.0
            correlation_direction = 'neutral'
            
            # Map momentum to numeric values
            momentum_values = {
                'strong_bullish': 1.0,
                'bullish': 0.5,
                'sideways': 0.0,
                'bearish': -0.5,
                'strong_bearish': -1.0,
                'unknown': 0.0
            }
            
            momentum_score = momentum_values.get(momentum, 0.0)
            
            # Calculate correlation
            if sentiment_score != 0 and momentum_score != 0:
                # Simple correlation: if both positive or both negative, correlation is positive
                if (sentiment_score > 0 and momentum_score > 0) or (sentiment_score < 0 and momentum_score < 0):
                    correlation_strength = min(abs(sentiment_score), abs(momentum_score))
                    correlation_direction = 'positive'
                else:
                    correlation_strength = min(abs(sentiment_score), abs(momentum_score))
                    correlation_direction = 'negative'
                
            # Calculate confidence based on data quality factors (ALWAYS calculate, not just when there's correlation)
            total_articles = news_sentiment.get('total_articles', 0)
            sentiment_strength = news_sentiment.get('sentiment_strength', 0.0)
            days_analyzed = stock_momentum.get('days_analyzed', 0)
            
            # Data availability score (0-1)
            data_availability = min(total_articles / 5, 1.0)  # 5+ articles = max data score
            
            # Historical data quality (0-1)
            historical_quality = min(days_analyzed / 30, 1.0)  # 30+ days = max quality
            
            # Sentiment data quality (0-1) - even neutral sentiment can be high quality
            sentiment_data_quality = min(max(sentiment_strength, 0.3), 1.0)  # Min 30% for having any sentiment data
            
            # Market data quality (0-1)
            market_data_quality = 0.8 if momentum != 'unknown' else 0.3
            
            # Combined confidence factors with weights
            confidence_factors = [
                data_availability * 0.3,       # 30% - News data availability
                historical_quality * 0.25,     # 25% - Historical data quality
                sentiment_data_quality * 0.25, # 25% - Sentiment analysis quality
                market_data_quality * 0.2      # 20% - Market data quality
            ]
            
            # Base confidence from data quality
            base_confidence = sum(confidence_factors)
            
            # Bonus confidence for having actual correlation
            correlation_bonus = 0.0
            if correlation_strength > 0:
                correlation_bonus = min(correlation_strength * 0.3, 0.3)  # Up to 30% bonus
                
            # Final confidence calculation
            correlation_confidence = min(base_confidence + correlation_bonus, 1.0)
            
            # Determine correlation level
            if correlation_strength > 0.7:
                correlation_level = 'strong'
            elif correlation_strength > 0.4:
                correlation_level = 'moderate'
            elif correlation_strength > 0.1:
                correlation_level = 'weak'
            else:
                correlation_level = 'none'
            
            return {
                'correlation_strength': round(correlation_strength, 3),
                'correlation_direction': correlation_direction,
                'correlation_level': correlation_level,
                'correlation_confidence': round(correlation_confidence, 3),
                'sentiment_score': sentiment_score,
                'momentum_score': momentum_score,
                'analysis_quality': 'high' if correlation_confidence > 0.6 else 'medium' if correlation_confidence > 0.3 else 'low'
            }
            
        except Exception as e:
            logger.error(f"Error calculating correlation: {e}")
            return {
                'correlation_strength': 0.0,
                'correlation_direction': 'neutral',
                'correlation_level': 'none',
                'correlation_confidence': 0.0,
                'analysis_quality': 'low'
            }
    
    def generate_correlation_insights(self, correlation_data: Dict[str, Any], news_sentiment: Dict[str, Any], stock_momentum: Dict[str, Any]) -> List[str]:
        """Generate human-readable insights about the correlation"""
        insights = []
        
        try:
            correlation_level = correlation_data.get('correlation_level', 'none')
            correlation_direction = correlation_data.get('correlation_direction', 'neutral')
            sentiment_classification = news_sentiment.get('sentiment_classification', 'neutral')
            momentum = stock_momentum.get('momentum', 'unknown')
            
            # Main correlation insight
            if correlation_level == 'strong':
                if correlation_direction == 'positive':
                    insights.append(f"Strong positive correlation detected: {sentiment_classification} news sentiment aligns with {momentum} stock momentum")
                else:
                    insights.append(f"Strong negative correlation detected: {sentiment_classification} news sentiment contrasts with {momentum} stock momentum")
            elif correlation_level == 'moderate':
                insights.append(f"Moderate correlation between news sentiment and stock performance")
            elif correlation_level == 'weak':
                insights.append(f"Weak correlation between news sentiment and stock performance")
            else:
                insights.append(f"No significant correlation detected between news sentiment and stock performance")
            
            # Sentiment insights
            positive_ratio = news_sentiment.get('positive_ratio', 0.0)
            negative_ratio = news_sentiment.get('negative_ratio', 0.0)
            total_articles = news_sentiment.get('total_articles', 0)
            
            if total_articles > 0:
                if positive_ratio > 0.6:
                    insights.append(f"Predominantly positive news coverage ({positive_ratio:.1%} of {total_articles} articles)")
                elif negative_ratio > 0.6:
                    insights.append(f"Predominantly negative news coverage ({negative_ratio:.1%} of {total_articles} articles)")
                else:
                    insights.append(f"Mixed news coverage with balanced sentiment ({total_articles} articles analyzed)")
            
            # Stock momentum insights
            avg_change = stock_momentum.get('average_daily_change', 0.0)
            volatility = stock_momentum.get('volatility', 0.0)
            
            if avg_change > 0.01:
                insights.append(f"Stock showing strong upward momentum with {avg_change:.2%} average daily gain")
            elif avg_change < -0.01:
                insights.append(f"Stock showing strong downward momentum with {avg_change:.2%} average daily loss")
            else:
                insights.append(f"Stock showing sideways movement with minimal momentum")
            
            if volatility > 0.03:
                insights.append(f"High volatility detected ({volatility:.2%}) - stock price is fluctuating significantly")
            elif volatility > 0.015:
                insights.append(f"Moderate volatility detected ({volatility:.2%}) - normal price fluctuations")
            else:
                insights.append(f"Low volatility detected ({volatility:.2%}) - stable price movement")
            
            # Confidence insight
            confidence = correlation_data.get('correlation_confidence', 0.0)
            if confidence > 0.7:
                insights.append("High confidence in correlation analysis due to strong data quality")
            elif confidence > 0.4:
                insights.append("Moderate confidence in correlation analysis")
            else:
                insights.append("Low confidence in correlation analysis - limited data available")
            
        except Exception as e:
            logger.error(f"Error generating insights: {e}")
            insights.append("Unable to generate detailed insights due to data processing error")
        
        return insights
    
    async def analyze_correlation(self, news_data: Dict[str, Any], stock_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Main method - Analyze correlation between news sentiment and stock performance
        This is the primary interface for the Correlation Agent
        """
        logger.info(f"Correlation Agent: Starting analysis for {news_data.get('company_symbol', 'Unknown')}")
        
        try:
            # Calculate sentiment metrics
            news_sentiment = self.calculate_sentiment_score(news_data)
            
            # Analyze stock momentum
            stock_momentum = self.analyze_price_momentum(stock_data)
            
            # Calculate correlation
            correlation_data = self.calculate_news_stock_correlation(news_sentiment, stock_momentum)
            
            # Generate insights
            insights = self.generate_correlation_insights(correlation_data, news_sentiment, stock_momentum)
            
            result = {
                'company_symbol': news_data.get('company_symbol', 'Unknown'),
                'company_name': news_data.get('company_name', 'Unknown'),
                'analysis_timestamp': datetime.now().isoformat(),
                'news_sentiment': news_sentiment,
                'stock_momentum': stock_momentum,
                'correlation_analysis': correlation_data,
                'insights': insights,
                'recommendation': self._generate_recommendation(correlation_data, news_sentiment, stock_momentum),
                'agent_status': 'completed'
            }
            
            logger.info(f"Correlation Agent: Completed analysis for {news_data.get('company_symbol', 'Unknown')}")
            return result
            
        except Exception as e:
            logger.error(f"Correlation Agent error: {e}")
            return {
                'company_symbol': news_data.get('company_symbol', 'Unknown'),
                'company_name': news_data.get('company_name', 'Unknown'),
                'analysis_timestamp': datetime.now().isoformat(),
                'error': str(e),
                'agent_status': 'failed'
            }
    
    def _generate_recommendation(self, correlation_data: Dict[str, Any], news_sentiment: Dict[str, Any], stock_momentum: Dict[str, Any]) -> str:
        """Generate investment recommendation based on correlation analysis"""
        try:
            correlation_level = correlation_data.get('correlation_level', 'none')
            correlation_direction = correlation_data.get('correlation_direction', 'neutral')
            sentiment_classification = news_sentiment.get('sentiment_classification', 'neutral')
            momentum = stock_momentum.get('momentum', 'unknown')
            confidence = correlation_data.get('correlation_confidence', 0.0)
            
            if confidence < 0.3:
                return "Insufficient data for reliable recommendation - consider waiting for more market data"
            
            if correlation_level in ['strong', 'moderate'] and correlation_direction == 'positive':
                if sentiment_classification == 'bullish' and momentum in ['bullish', 'strong_bullish']:
                    return "BULLISH - Strong positive correlation with favorable news and upward momentum"
                elif sentiment_classification == 'bearish' and momentum in ['bearish', 'strong_bearish']:
                    return "BEARISH - Strong negative correlation with unfavorable news and downward momentum"
            
            if sentiment_classification == 'bullish' and momentum in ['bullish', 'strong_bullish']:
                return "CAUTIOUSLY BULLISH - Positive indicators but correlation needs monitoring"
            elif sentiment_classification == 'bearish' and momentum in ['bearish', 'strong_bearish']:
                return "CAUTIOUSLY BEARISH - Negative indicators suggest potential downside"
            else:
                return "NEUTRAL - Mixed signals, recommend monitoring for clearer trends"
                
        except Exception as e:
            logger.error(f"Error generating recommendation: {e}")
            return "Unable to generate recommendation due to analysis error"

# Singleton instance
correlation_agent = CorrelationAgent() 