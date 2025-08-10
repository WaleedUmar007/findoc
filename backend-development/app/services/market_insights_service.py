"""
Market Insights Service - Provides automated market analysis every 6 hours
Uses the existing multi-agent system to analyze popular assets and generate insights
"""

import asyncio
import json
import logging
import random
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from pathlib import Path
import aiofiles

from .analysis_agent import AnalysisAgent
from .news_agent import NewsAgent
from .stock_service import StockService
from .correlation_agent import CorrelationAgent
from .gemini_service import GeminiService

logger = logging.getLogger(__name__)

class MarketInsightsService:
    """
    Market Insights Service - Automatically analyzes market conditions
    """
    
    def __init__(self):
        self.analysis_agent = AnalysisAgent()
        
        # Expanded asset pool for dynamic selection
        self.crypto_pool = [
            {"symbol": "BTC", "name": "Bitcoin", "type": "crypto", "priority": 1},
            {"symbol": "ETH", "name": "Ethereum", "type": "crypto", "priority": 1},
            {"symbol": "SOL", "name": "Solana", "type": "crypto", "priority": 2},
            {"symbol": "ADA", "name": "Cardano", "type": "crypto", "priority": 2},
            {"symbol": "AVAX", "name": "Avalanche", "type": "crypto", "priority": 2},
            {"symbol": "DOT", "name": "Polkadot", "type": "crypto", "priority": 3},
            {"symbol": "MATIC", "name": "Polygon", "type": "crypto", "priority": 3},
            {"symbol": "LINK", "name": "Chainlink", "type": "crypto", "priority": 3},
            {"symbol": "UNI", "name": "Uniswap", "type": "crypto", "priority": 3},
            {"symbol": "LTC", "name": "Litecoin", "type": "crypto", "priority": 4},
            {"symbol": "BCH", "name": "Bitcoin Cash", "type": "crypto", "priority": 4},
            {"symbol": "XRP", "name": "Ripple", "type": "crypto", "priority": 4},
        ]
        
        self.stock_pool = [
            {"symbol": "AAPL", "name": "Apple Inc.", "type": "stock", "priority": 1},
            {"symbol": "MSFT", "name": "Microsoft Corporation", "type": "stock", "priority": 1},
            {"symbol": "GOOGL", "name": "Alphabet Inc.", "type": "stock", "priority": 1},
            {"symbol": "AMZN", "name": "Amazon.com Inc.", "type": "stock", "priority": 1},
            {"symbol": "NVDA", "name": "NVIDIA Corporation", "type": "stock", "priority": 1},
            {"symbol": "TSLA", "name": "Tesla, Inc.", "type": "stock", "priority": 2},
            {"symbol": "META", "name": "Meta Platforms Inc.", "type": "stock", "priority": 2},
            {"symbol": "NFLX", "name": "Netflix Inc.", "type": "stock", "priority": 2},
            {"symbol": "AMD", "name": "Advanced Micro Devices", "type": "stock", "priority": 2},
            {"symbol": "CRM", "name": "Salesforce Inc.", "type": "stock", "priority": 3},
            {"symbol": "PYPL", "name": "PayPal Holdings Inc.", "type": "stock", "priority": 3},
            {"symbol": "INTC", "name": "Intel Corporation", "type": "stock", "priority": 3},
            {"symbol": "ORCL", "name": "Oracle Corporation", "type": "stock", "priority": 4},
            {"symbol": "IBM", "name": "International Business Machines", "type": "stock", "priority": 4},
        ]
        
        # Dynamic selection - will be populated by _select_assets_for_analysis()
        self.popular_assets = []
        
        # Cache file path
        self.cache_file = Path("market_insights_cache.json")
        self.cache_duration = timedelta(hours=6)
        
        # In-memory cache
        self.insights_cache = None
        self.last_update = None
        
        # Analysis status tracking
        self.analysis_in_progress = False
        self.current_analysis_status = "idle"
        
        # Initialize with default selection
        self._select_assets_for_analysis()
    
    def _find_asset_in_pool(self, symbol: str, asset_type: str) -> Optional[Dict[str, Any]]:
        """Find an asset in the appropriate pool by symbol"""
        pool = self.crypto_pool if asset_type == "crypto" else self.stock_pool
        return next((asset for asset in pool if asset['symbol'].upper() == symbol.upper()), None)
    
    async def analyze_custom_assets(self, custom_assets: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyze user-selected custom assets instead of the rotating selection
        
        Args:
            custom_assets: List of asset dictionaries to analyze
            
        Returns:
            Market insights data for the custom assets
        """
        try:
            logger.info(f"Starting custom asset analysis for {len(custom_assets)} assets")
            
            insights = {
                "generated_at": datetime.now().isoformat(),
                "analysis_type": "custom_watchlist",
                "market_sentiment": {
                    "overall": "neutral",
                    "confidence": 0.0,
                    "assets": []
                },
                "ai_recommendations": [],
                "key_metrics": {
                    "fear_greed_index": 50,
                    "market_volatility": "medium",
                    "trend_strength": "neutral"
                },
                "market_analysis": "Analyzing your custom watchlist...",
                "top_movers": [],
                "analysis_summary": {}
            }
            
            # Analyze each custom asset with timeout protection
            asset_analyses = []
            max_analysis_time = 300  # 5 minutes total timeout
            start_time = datetime.now()
            
            logger.info(f"Starting analysis of {len(custom_assets)} custom assets")
            
            for asset in custom_assets:
                try:
                    # Check if we've exceeded our time budget
                    elapsed_time = (datetime.now() - start_time).total_seconds()
                    if elapsed_time > max_analysis_time:
                        logger.warning(f"Analysis timeout reached, proceeding with {len(asset_analyses)} completed analyses")
                        break
                    
                    logger.info(f"Analyzing custom asset {asset['symbol']}...")
                    
                    # Run multi-agent analysis for this asset with timeout
                    try:
                        result = await asyncio.wait_for(
                            self.analysis_agent.analyze_investment_opportunity(
                                company_symbol=asset['symbol'],
                                company_name=asset['name'],
                                timeframe='1d'  # Use 1 day for custom analysis
                            ),
                            timeout=60  # 1 minute per asset max
                        )
                        
                        if result and result.get('executive_summary'):
                            asset_analysis = self._extract_asset_insights(asset, result)
                            asset_analyses.append(asset_analysis)
                            
                            logger.info(f"Successfully analyzed custom asset {asset['symbol']}")
                        else:
                            logger.warning(f"No analysis result for custom asset {asset['symbol']}")
                            
                    except asyncio.TimeoutError:
                        logger.warning(f"Analysis timeout for custom asset {asset['symbol']}, continuing with other assets")
                        continue
                        
                except Exception as e:
                    logger.error(f"Error analyzing custom asset {asset['symbol']}: {e}")
                    continue
            
            # Generate aggregate insights (even with partial data)
            if asset_analyses:
                logger.info(f"Generating custom insights from {len(asset_analyses)} analyzed assets")
                insights = await self._aggregate_custom_insights(asset_analyses, custom_assets)
            else:
                logger.warning("No custom asset analyses completed, using fallback insights")
                insights = await self._get_custom_fallback_insights(custom_assets)
            
            logger.info("Custom asset analysis completed successfully")
            return insights
            
        except Exception as e:
            logger.error(f"Error generating custom asset insights: {e}")
            return await self._get_custom_fallback_insights(custom_assets)
    
    async def _aggregate_custom_insights(self, asset_analyses: List[Dict[str, Any]], original_assets: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Aggregate insights from custom asset analyses"""
        try:
            # Use the existing aggregation method but customize the text
            insights = await self._aggregate_insights(asset_analyses)
            
            # Customize for personal watchlist
            insights["analysis_type"] = "custom_watchlist"
            insights["generated_at"] = datetime.now().isoformat()
            
            # Generate personalized market analysis text
            crypto_analyses = [a for a in asset_analyses if a['type'] == 'crypto']
            stock_analyses = [a for a in asset_analyses if a['type'] == 'stock']
            
            personal_analysis = self._generate_personal_analysis_text(crypto_analyses, stock_analyses, insights["market_sentiment"]["overall"], insights["market_sentiment"]["confidence"])
            insights["market_analysis"] = personal_analysis
            
            # Add custom summary
            insights["analysis_summary"]["watchlist_type"] = "custom"
            insights["analysis_summary"]["requested_assets"] = len(original_assets)
            
            return insights
            
        except Exception as e:
            logger.error(f"Error aggregating custom insights: {e}")
            return await self._get_custom_fallback_insights(original_assets)
    
    def _generate_personal_analysis_text(self, crypto_analyses, stock_analyses, sentiment, confidence):
        """Generate personalized analysis text for user's watchlist"""
        try:
            # Generate sentiment description
            if sentiment == 'bullish':
                sentiment_desc = "bullish momentum in your selected assets"
            elif sentiment == 'bearish':
                sentiment_desc = "bearish pressure across your watchlist"
            else:
                sentiment_desc = "mixed signals in your portfolio selections"
            
            confidence_desc = "high confidence" if confidence > 70 else "moderate confidence" if confidence > 50 else "low confidence - careful monitoring advised"
            
            analysis_parts = []
            
            # Personal crypto analysis
            if crypto_analyses:
                crypto_bullish = len([a for a in crypto_analyses if a['sentiment'] == 'bullish'])
                crypto_bearish = len([a for a in crypto_analyses if a['sentiment'] == 'bearish'])
                crypto_total = len(crypto_analyses)
                
                crypto_names = [f"**{crypto['name']} ({crypto['symbol']})**" for crypto in crypto_analyses[:3]]
                
                crypto_desc = f"**Your Crypto Selections**: {crypto_bullish}/{crypto_total} showing positive momentum. "
                crypto_desc += f"Your picks {', '.join(crypto_names)} are {'performing well' if crypto_bullish > crypto_bearish else 'facing headwinds' if crypto_bearish > crypto_bullish else 'in consolidation'}. "
                crypto_desc += f"Monitor key support and resistance levels for your holdings."
                
                analysis_parts.append(crypto_desc)
            
            # Personal stock analysis  
            if stock_analyses:
                stock_bullish = len([a for a in stock_analyses if a['sentiment'] == 'bullish'])
                stock_bearish = len([a for a in stock_analyses if a['sentiment'] == 'bearish'])
                stock_total = len(stock_analyses)
                
                stock_names = [f"**{stock['name']} ({stock['symbol']})**" for stock in stock_analyses[:3]]
                
                stock_desc = f"**Your Stock Selections**: {stock_bullish}/{stock_total} in positive territory. "
                stock_desc += f"Your chosen stocks {', '.join(stock_names)} are {'outperforming' if stock_bullish > stock_bearish else 'underperforming' if stock_bearish > stock_bullish else 'trading sideways'}. "
                stock_desc += f"Consider your position sizing and risk management strategy."
                
                analysis_parts.append(stock_desc)
            
            # Personal overview
            overview_desc = f"**Your Watchlist Analysis**: Current assessment shows {sentiment_desc} with {confidence_desc}. "
            overview_desc += f"This analysis is specifically tailored to your selected assets and reflects their individual performance patterns. "
            overview_desc += f"Consider rebalancing or adjusting positions based on these personalized insights."
            
            # Combine all analysis
            full_analysis = overview_desc
            if analysis_parts:
                full_analysis += "\n\n" + "\n\n".join(analysis_parts)
            
            return full_analysis
            
        except Exception as e:
            logger.error(f"Error generating personal analysis text: {e}")
            return "**Your Personal Watchlist**: Analysis of your selected assets is currently being processed. Your custom selections allow for more targeted investment insights tailored to your specific interests and portfolio focus."
    
    async def _get_custom_fallback_insights(self, custom_assets: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Generate fallback insights for custom assets when analysis fails"""
        crypto_assets = [a for a in custom_assets if a['type'] == 'crypto']
        stock_assets = [a for a in custom_assets if a['type'] == 'stock']
        
        return {
            "generated_at": datetime.now().isoformat(),
            "analysis_type": "custom_watchlist_fallback",
            "market_sentiment": {
                "overall": "NEUTRAL",
                "confidence": 50.0,
                "assets": []
            },
            "ai_recommendations": [
                {
                    "type": "WATCH",
                    "message": f"Monitor your selected assets: {', '.join([a['symbol'] for a in custom_assets[:6]])}",
                    "confidence": 50
                }
            ],
            "key_metrics": {
                "fear_greed_index": 50,
                "market_volatility": "Medium",
                "trend_strength": "Neutral"
            },
            "market_analysis": f"**Your Personal Watchlist**: You have selected {len(crypto_assets)} crypto assets and {len(stock_assets)} stock assets for monitoring. Custom analysis is temporarily unavailable, but your selections ({', '.join([a['symbol'] for a in custom_assets])}) will be analyzed as soon as possible. Consider diversifying your watchlist across different sectors and market caps for optimal insights.",
            "top_movers": [],
            "analysis_summary": {
                "total_assets_analyzed": len(custom_assets),
                "crypto_count": len(crypto_assets),
                "stock_count": len(stock_assets),
                "bullish_count": 0,
                "bearish_count": 0,
                "neutral_count": len(custom_assets),
                "watchlist_type": "custom",
                "requested_assets": len(custom_assets)
            }
        }
    
    def _select_assets_for_analysis(self) -> None:
        """
        Dynamically select assets for analysis based on rotation and priority
        Selects 3 crypto + 3 stocks with weighted preference for higher priority assets
        """
        try:
            # Use current hour as seed for rotation (changes every 6 hours)
            current_time = datetime.now()
            rotation_seed = (current_time.year * 1000 + current_time.month * 100 + 
                           current_time.day * 10 + (current_time.hour // 6))
            random.seed(rotation_seed)
            
            # Define selection strategy: prioritize higher priority assets but ensure variety
            def get_weighted_selection(asset_pool: List[Dict], count: int) -> List[Dict]:
                """Select assets with weighted probability based on priority"""
                # Create weighted list (priority 1 = weight 4, priority 2 = weight 3, etc.)
                weighted_assets = []
                for asset in asset_pool:
                    weight = 5 - asset.get('priority', 3)  # Higher priority = higher weight
                    weighted_assets.extend([asset] * weight)
                
                # Select unique assets
                selected = []
                available_assets = asset_pool.copy()
                
                for _ in range(min(count, len(available_assets))):
                    if not available_assets:
                        break
                    
                    # Weighted random selection from available assets
                    available_weighted = []
                    for asset in available_assets:
                        weight = 5 - asset.get('priority', 3)
                        available_weighted.extend([asset] * weight)
                    
                    if available_weighted:
                        chosen = random.choice(available_weighted)
                        selected.append(chosen)
                        available_assets.remove(chosen)
                
                return selected
            
            # Select 3 crypto and 3 stocks
            selected_crypto = get_weighted_selection(self.crypto_pool, 3)
            selected_stocks = get_weighted_selection(self.stock_pool, 3)
            
            # Combine selections
            self.popular_assets = selected_crypto + selected_stocks
            
            # Always ensure BTC and a major stock are included for consistency
            symbols = [asset['symbol'] for asset in self.popular_assets]
            
            # If BTC not selected, replace a random crypto with BTC
            if 'BTC' not in symbols:
                btc_asset = next(asset for asset in self.crypto_pool if asset['symbol'] == 'BTC')
                crypto_in_selection = [asset for asset in self.popular_assets if asset['type'] == 'crypto']
                if crypto_in_selection:
                    self.popular_assets.remove(random.choice(crypto_in_selection))
                    self.popular_assets.append(btc_asset)
            
            # If no major tech stock, replace one with AAPL
            major_stocks = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA']
            if not any(symbol in major_stocks for symbol in symbols):
                aapl_asset = next(asset for asset in self.stock_pool if asset['symbol'] == 'AAPL')
                stock_in_selection = [asset for asset in self.popular_assets if asset['type'] == 'stock']
                if stock_in_selection:
                    self.popular_assets.remove(random.choice(stock_in_selection))
                    self.popular_assets.append(aapl_asset)
            
            # Log the selection
            crypto_symbols = [asset['symbol'] for asset in self.popular_assets if asset['type'] == 'crypto']
            stock_symbols = [asset['symbol'] for asset in self.popular_assets if asset['type'] == 'stock']
            
            logger.info(f"Selected assets for analysis - Crypto: {crypto_symbols}, Stocks: {stock_symbols}")
            logger.info(f"Rotation seed: {rotation_seed} (changes every 6 hours)")
            
        except Exception as e:
            logger.error(f"Error selecting assets for analysis: {e}")
            # Fallback to default selection
            self.popular_assets = [
                {"symbol": "BTC", "name": "Bitcoin", "type": "crypto", "priority": 1},
                {"symbol": "ETH", "name": "Ethereum", "type": "crypto", "priority": 1},
                {"symbol": "SOL", "name": "Solana", "type": "crypto", "priority": 2},
                {"symbol": "AAPL", "name": "Apple Inc.", "type": "stock", "priority": 1},
                {"symbol": "NVDA", "name": "NVIDIA Corporation", "type": "stock", "priority": 1},
                {"symbol": "TSLA", "name": "Tesla, Inc.", "type": "stock", "priority": 2},
            ]
    
    async def get_market_insights(self, force_refresh: bool = False) -> Dict[str, Any]:
        """
        Get current market insights, refresh if needed
        
        Args:
            force_refresh: Force refresh even if cache is still valid
            
        Returns:
            Market insights data
        """
        try:
            # Check if we need to refresh
            if await self._should_refresh_insights(force_refresh):
                logger.info("Refreshing market insights...")
                await self._generate_fresh_insights()
            
            # Return cached insights
            if self.insights_cache:
                return self.insights_cache
            
            # Fallback to file cache
            return await self._load_insights_from_file()
            
        except Exception as e:
            logger.error(f"Error getting market insights: {e}")
            return await self._get_fallback_insights()
    
    async def _should_refresh_insights(self, force_refresh: bool) -> bool:
        """Check if insights need to be refreshed"""
        if force_refresh:
            return True
        
        if not self.insights_cache or not self.last_update:
            # Try to load from file first
            file_data = await self._load_insights_from_file()
            if file_data and 'generated_at' in file_data:
                generated_at = datetime.fromisoformat(file_data['generated_at'])
                if datetime.now() - generated_at < self.cache_duration:
                    self.insights_cache = file_data
                    self.last_update = generated_at
                    return False
            return True
        
        # Check if cache is expired
        return datetime.now() - self.last_update > self.cache_duration
    
    async def _generate_fresh_insights(self):
        """Generate fresh market insights using multi-agent analysis"""
        try:
            # Prevent concurrent analysis runs
            if self.analysis_in_progress:
                logger.info("Analysis already in progress, returning cached data")
                return
            
            self.analysis_in_progress = True
            self.current_analysis_status = "starting"
            
            # Select new assets for this analysis cycle (6-hour rotation)
            self._select_assets_for_analysis()
            
            insights = {
                "generated_at": datetime.now().isoformat(),
                "market_sentiment": {
                    "overall": "neutral",
                    "confidence": 0.0,
                    "assets": []
                },
                "ai_recommendations": [],
                "key_metrics": {
                    "fear_greed_index": 50,
                    "market_volatility": "medium",
                    "trend_strength": "neutral"
                },
                "market_analysis": "Analyzing market conditions...",
                "top_movers": [],
                "analysis_summary": {}
            }
            
            # Analyze each popular asset with timeout protection
            asset_analyses = []
            max_analysis_time = 300  # 5 minutes total timeout
            start_time = datetime.now()
            
            self.current_analysis_status = f"analyzing_assets"
            logger.info(f"Starting analysis of {len(self.popular_assets)} popular assets")
            
            for asset in self.popular_assets:
                try:
                    # Check if we've exceeded our time budget
                    elapsed_time = (datetime.now() - start_time).total_seconds()
                    if elapsed_time > max_analysis_time:
                        logger.warning(f"Analysis timeout reached, proceeding with {len(asset_analyses)} completed analyses")
                        break
                    
                    logger.info(f"Analyzing {asset['symbol']}...")
                    self.current_analysis_status = f"analyzing_{asset['symbol']}"
                    
                    # Run multi-agent analysis for this asset with timeout
                    try:
                        result = await asyncio.wait_for(
                            self.analysis_agent.analyze_investment_opportunity(
                                company_symbol=asset['symbol'],
                                company_name=asset['name'],
                                timeframe='1d'  # Use 1 day for market insights
                            ),
                            timeout=60  # 1 minute per asset max
                        )
                        
                        if result and result.get('executive_summary'):
                            asset_analysis = self._extract_asset_insights(asset, result)
                            asset_analyses.append(asset_analysis)
                            
                            logger.info(f"Successfully analyzed {asset['symbol']}")
                            
                            # If we have at least 3 assets analyzed, we can provide good insights
                            if len(asset_analyses) >= 3:
                                logger.info(f"Sufficient data gathered ({len(asset_analyses)} assets), generating insights")
                        else:
                            logger.warning(f"No analysis result for {asset['symbol']}")
                            
                    except asyncio.TimeoutError:
                        logger.warning(f"Analysis timeout for {asset['symbol']}, continuing with other assets")
                        continue
                        
                except Exception as e:
                    logger.error(f"Error analyzing {asset['symbol']}: {e}")
                    continue
            
            # Generate aggregate insights (even with partial data)
            if asset_analyses:
                logger.info(f"Generating insights from {len(asset_analyses)} analyzed assets")
                insights = await self._aggregate_insights(asset_analyses)
            else:
                logger.warning("No asset analyses completed, using fallback insights")
                insights = await self._get_fallback_insights()
            
            # Cache the results
            self.insights_cache = insights
            self.last_update = datetime.now()
            
            # Save to file
            await self._save_insights_to_file(insights)
            
            logger.info("Market insights generated successfully")
            
        except Exception as e:
            logger.error(f"Error generating fresh insights: {e}")
            self.insights_cache = await self._get_fallback_insights()
        finally:
            # Reset analysis status
            self.analysis_in_progress = False
            self.current_analysis_status = "completed"
    
    def _extract_asset_insights(self, asset: Dict[str, str], analysis_result: Dict[str, Any]) -> Dict[str, Any]:
        """Extract insights from a single asset analysis"""
        try:
            summary = analysis_result.get('executive_summary', {})
            details = analysis_result.get('detailed_results', {})
            agents_data = details.get('agents_data', {})
            
            # Extract key data
            correlation_data = agents_data.get('correlation', {})
            stock_data = agents_data.get('stock', {})
            gemini_data = agents_data.get('gemini', {})
            
            # Get sentiment
            sentiment_data = correlation_data.get('news_sentiment', {})
            sentiment = sentiment_data.get('sentiment_classification', 'neutral')
            confidence = correlation_data.get('correlation_analysis', {}).get('correlation_confidence', 0.0) * 100
            
            # Get price data
            current_price = summary.get('key_metrics', {}).get('current_price', 0)
            price_change = summary.get('key_metrics', {}).get('daily_change', 0)
            
            # Get recommendation
            recommendation = gemini_data.get('recommendation', 'NEUTRAL').upper()
            
            return {
                "symbol": asset['symbol'],
                "name": asset['name'],
                "type": asset['type'],
                "sentiment": sentiment,
                "confidence": confidence,
                "current_price": current_price,
                "price_change": price_change,
                "recommendation": recommendation,
                "recommendation_confidence": gemini_data.get('confidence', 75),
                "key_factors": gemini_data.get('key_factors', [])[:3],  # Top 3 factors
                "analysis_summary": summary
            }
            
        except Exception as e:
            logger.error(f"Error extracting insights for {asset['symbol']}: {e}")
            return {
                "symbol": asset['symbol'],
                "name": asset['name'],
                "type": asset['type'],
                "sentiment": "neutral",
                "confidence": 0,
                "current_price": 0,
                "price_change": 0,
                "recommendation": "NEUTRAL",
                "recommendation_confidence": 0,
                "key_factors": [],
                "analysis_summary": {}
            }
    
    async def _aggregate_insights(self, asset_analyses: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Aggregate insights from multiple asset analyses"""
        try:
            # Calculate overall market sentiment
            sentiment_scores = {
                'bullish': sum(1 for a in asset_analyses if a['sentiment'] == 'bullish'),
                'bearish': sum(1 for a in asset_analyses if a['sentiment'] == 'bearish'),
                'neutral': sum(1 for a in asset_analyses if a['sentiment'] == 'neutral')
            }
            
            total_assets = len(asset_analyses)
            overall_sentiment = max(sentiment_scores, key=sentiment_scores.get)
            
            # Calculate average confidence
            avg_confidence = sum(a['confidence'] for a in asset_analyses) / total_assets if total_assets > 0 else 0
            
            # Generate AI recommendations with detailed analysis
            recommendations = []
            
            # Separate by asset type for better categorization
            crypto_assets = [a for a in asset_analyses if a['type'] == 'crypto']
            stock_assets = [a for a in asset_analyses if a['type'] == 'stock']
            
            # Generate crypto recommendations
            for asset in crypto_assets:
                rec = self._generate_detailed_recommendation(asset, 'crypto')
                if rec:
                    recommendations.append(rec)
            
            # Generate stock recommendations
            for asset in stock_assets:
                rec = self._generate_detailed_recommendation(asset, 'stock')
                if rec:
                    recommendations.append(rec)
            
            # Sort recommendations by confidence and relevance
            recommendations.sort(key=lambda x: (x['confidence'], x.get('priority', 0)), reverse=True)
            recommendations = recommendations[:5]  # Top 5 recommendations
            
            # Generate market analysis text
            crypto_analyses = [a for a in asset_analyses if a['type'] == 'crypto']
            stock_analyses = [a for a in asset_analyses if a['type'] == 'stock']
            
            market_analysis = self._generate_market_analysis_text(
                crypto_analyses, stock_analyses, overall_sentiment, avg_confidence
            )
            
            # Key metrics
            key_metrics = {
                "fear_greed_index": min(max(int(avg_confidence), 0), 100),
                "market_volatility": self._calculate_volatility_level(asset_analyses),
                "trend_strength": self._calculate_trend_strength(asset_analyses)
            }
            
            return {
                "generated_at": datetime.now().isoformat(),
                "market_sentiment": {
                    "overall": overall_sentiment.upper(),
                    "confidence": round(avg_confidence, 1),
                    "assets": asset_analyses
                },
                "ai_recommendations": recommendations,
                "key_metrics": key_metrics,
                "market_analysis": market_analysis,
                "top_movers": self._get_top_movers(asset_analyses),
                "analysis_summary": {
                    "total_assets_analyzed": total_assets,
                    "crypto_count": len(crypto_analyses),
                    "stock_count": len(stock_analyses),
                    "bullish_count": sentiment_scores['bullish'],
                    "bearish_count": sentiment_scores['bearish'],
                    "neutral_count": sentiment_scores['neutral']
                }
            }
            
        except Exception as e:
            logger.error(f"Error aggregating insights: {e}")
            return await self._get_fallback_insights()
    
    def _generate_detailed_recommendation(self, asset: Dict[str, Any], asset_type: str) -> Dict[str, Any]:
        """Generate detailed recommendation with specific insights"""
        try:
            symbol = asset['symbol']
            name = asset['name']
            recommendation = asset.get('recommendation', 'NEUTRAL')
            confidence = asset.get('recommendation_confidence', 50)
            sentiment = asset.get('sentiment', 'neutral')
            price_change = asset.get('price_change', 0)
            key_factors = asset.get('key_factors', [])
            
            # Skip if confidence is too low
            if confidence < 40:
                return None
            
            # Determine signal type and priority
            signal_type = "HOLD"
            priority = 1
            message = ""
            
            if recommendation == 'BUY' and confidence > 60:
                signal_type = "BUY SIGNAL"
                priority = 3
                if asset_type == 'crypto':
                    message = f"**{name} ({symbol})** - Strong bullish momentum detected. "
                    if price_change > 5:
                        message += f"Currently up {price_change:.1f}% with continued upward pressure. "
                    message += f"Consider accumulating on any dips below current levels."
                else:
                    message = f"**{name} ({symbol})** - Institutional buying pressure evident. "
                    if price_change > 3:
                        message += f"Stock showing strength with {price_change:.1f}% gains. "
                    message += f"Strong fundamentals support higher prices."
                    
            elif recommendation == 'SELL' and confidence > 60:
                signal_type = "SELL SIGNAL"
                priority = 3
                if asset_type == 'crypto':
                    message = f"**{name} ({symbol})** - Bearish divergence forming. "
                    if price_change < -3:
                        message += f"Down {abs(price_change):.1f}% with more downside likely. "
                    message += f"Consider reducing exposure or setting stop losses."
                else:
                    message = f"**{name} ({symbol})** - Technical breakdown detected. "
                    if price_change < -2:
                        message += f"Declining {abs(price_change):.1f}% on weak fundamentals. "
                    message += f"Risk management advised."
                    
            elif sentiment == 'bullish' and confidence > 50:
                signal_type = "WATCH"
                priority = 2
                message = f"**{name} ({symbol})** - Positive sentiment building. "
                if price_change > 0:
                    message += f"Up {price_change:.1f}% with potential for continuation. "
                message += f"Monitor for breakout above resistance levels."
                
            elif sentiment == 'bearish' and confidence > 50:
                signal_type = "CAUTION"
                priority = 2
                message = f"**{name} ({symbol})** - Bearish sentiment emerging. "
                if price_change < 0:
                    message += f"Down {abs(price_change):.1f}% on negative factors. "
                message += f"Watch for support level tests."
                
            else:
                signal_type = "HOLD"
                priority = 1
                message = f"**{name} ({symbol})** - Maintain current positions. "
                if abs(price_change) < 2:
                    message += f"Stable price action suggests consolidation phase. "
                message += f"Wait for clearer directional signals."
            
            # Add key factors if available
            if key_factors and len(key_factors) > 0:
                message += f" Key factor: {key_factors[0][:50]}..."
            
            return {
                "type": signal_type,
                "message": message,
                "confidence": confidence,
                "priority": priority,
                "symbol": symbol,
                "asset_type": asset_type
            }
            
        except Exception as e:
            logger.error(f"Error generating detailed recommendation for {asset.get('symbol', 'unknown')}: {e}")
            return None
    
    def _generate_recommendation_message(self, asset: Dict[str, Any]) -> str:
        """Legacy method - Generate simple recommendation message for an asset"""
        if asset['recommendation'] == 'BUY':
            return f"showing strong breakout potential"
        elif asset['recommendation'] == 'SELL':
            return f"showing bearish signals"
        elif asset['recommendation'] == 'WATCH':
            return f"approaching key resistance level"
        else:
            return f"maintain current positions"
    
    def _generate_market_analysis_text(self, crypto_analyses, stock_analyses, sentiment, confidence):
        """Generate detailed human-readable market analysis"""
        try:
            # Generate sentiment description
            if sentiment == 'bullish':
                sentiment_desc = "strong bullish momentum across multiple sectors"
            elif sentiment == 'bearish':
                sentiment_desc = "bearish pressure with risk-off sentiment dominating"
            else:
                sentiment_desc = "mixed signals with markets consolidating in neutral territory"
            
            confidence_desc = "high confidence" if confidence > 70 else "moderate confidence" if confidence > 50 else "low confidence - cautious approach recommended"
            
            analysis_parts = []
            
            # Crypto market analysis
            if crypto_analyses:
                crypto_bullish = len([a for a in crypto_analyses if a['sentiment'] == 'bullish'])
                crypto_bearish = len([a for a in crypto_analyses if a['sentiment'] == 'bearish'])
                crypto_total = len(crypto_analyses)
                
                crypto_sentiment = "bullish" if crypto_bullish > crypto_bearish else "bearish" if crypto_bearish > crypto_bullish else "mixed"
                
                # Get specific crypto insights
                crypto_names = []
                for crypto in crypto_analyses[:3]:  # Top 3 cryptos
                    if crypto['sentiment'] != 'neutral':
                        crypto_names.append(f"{crypto['name']} ({crypto['sentiment']})")
                
                crypto_desc = f"**Cryptocurrency Markets**: {crypto_sentiment.capitalize()} sentiment with {crypto_bullish}/{crypto_total} assets showing positive signals. "
                if crypto_names:
                    crypto_desc += f"Key movements: {', '.join(crypto_names)}. "
                crypto_desc += f"Bitcoin and major altcoins are setting the tone for the broader crypto market."
                
                analysis_parts.append(crypto_desc)
            
            # Stock market analysis  
            if stock_analyses:
                stock_bullish = len([a for a in stock_analyses if a['sentiment'] == 'bullish'])
                stock_bearish = len([a for a in stock_analyses if a['sentiment'] == 'bearish'])
                stock_total = len(stock_analyses)
                
                stock_sentiment = "bullish" if stock_bullish > stock_bearish else "bearish" if stock_bearish > stock_bullish else "mixed"
                
                # Get specific stock insights
                stock_names = []
                for stock in stock_analyses[:3]:  # Top 3 stocks
                    if stock['sentiment'] != 'neutral':
                        stock_names.append(f"{stock['name']} ({stock['sentiment']})")
                
                stock_desc = f"**Equity Markets**: {stock_sentiment.capitalize()} trend with {stock_bullish}/{stock_total} major stocks in positive territory. "
                if stock_names:
                    stock_desc += f"Notable performances: {', '.join(stock_names)}. "
                stock_desc += f"Technology and growth sectors continue to influence market direction."
                
                analysis_parts.append(stock_desc)
            
            # Market correlation insights
            correlation_desc = f"**Market Overview**: Current analysis shows {sentiment_desc} with {confidence_desc}. "
            
            if crypto_analyses and stock_analyses:
                correlation_desc += f"Cross-asset correlation patterns suggest {'coordinated movement' if sentiment != 'neutral' else 'divergent sector performance'}. "
            
            correlation_desc += f"Risk management and position sizing remain critical in the current environment."
            
            # Combine all analysis
            full_analysis = correlation_desc
            if analysis_parts:
                full_analysis += "\n\n" + "\n\n".join(analysis_parts)
            
            return full_analysis
            
        except Exception as e:
            logger.error(f"Error generating market analysis text: {e}")
            return "**Market Analysis Update**: Our multi-agent analysis system is currently processing real-time market data from various sources including news sentiment, technical indicators, and institutional flows. This comprehensive analysis combines insights from cryptocurrency markets, equity sectors, and cross-asset correlations to provide actionable market intelligence. Please check back in a few minutes for the complete analysis."
    
    def _calculate_volatility_level(self, analyses: List[Dict[str, Any]]) -> str:
        """Calculate overall market volatility level"""
        try:
            # Count price changes > 5%
            high_volatility_count = sum(1 for a in analyses if abs(a.get('price_change', 0)) > 5)
            
            if high_volatility_count >= len(analyses) * 0.6:
                return "High"
            elif high_volatility_count >= len(analyses) * 0.3:
                return "Medium"
            else:
                return "Low"
        except:
            return "Medium"
    
    def _calculate_trend_strength(self, analyses: List[Dict[str, Any]]) -> str:
        """Calculate overall trend strength"""
        try:
            bullish_count = sum(1 for a in analyses if a['sentiment'] == 'bullish')
            bearish_count = sum(1 for a in analyses if a['sentiment'] == 'bearish')
            
            if bullish_count >= len(analyses) * 0.7:
                return "Strong"
            elif bearish_count >= len(analyses) * 0.7:
                return "Weak"
            else:
                return "Neutral"
        except:
            return "Neutral"
    
    def _get_top_movers(self, analyses: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Get top price movers"""
        try:
            # Sort by absolute price change
            sorted_analyses = sorted(analyses, key=lambda x: abs(x.get('price_change', 0)), reverse=True)
            
            return [{
                "symbol": a['symbol'],
                "name": a['name'],
                "price_change": a.get('price_change', 0),
                "sentiment": a['sentiment']
            } for a in sorted_analyses[:3]]
            
        except Exception as e:
            logger.error(f"Error getting top movers: {e}")
            return []
    
    async def _save_insights_to_file(self, insights: Dict[str, Any]):
        """Save insights to cache file"""
        try:
            async with aiofiles.open(self.cache_file, 'w') as f:
                await f.write(json.dumps(insights, indent=2))
            logger.info("Market insights saved to cache file")
        except Exception as e:
            logger.error(f"Error saving insights to file: {e}")
    
    async def _load_insights_from_file(self) -> Dict[str, Any]:
        """Load insights from cache file"""
        try:
            if self.cache_file.exists():
                async with aiofiles.open(self.cache_file, 'r') as f:
                    content = await f.read()
                    insights = json.loads(content)
                    logger.info("Market insights loaded from cache file")
                    return insights
        except Exception as e:
            logger.error(f"Error loading insights from file: {e}")
        
        return await self._get_fallback_insights()
    
    async def _get_fallback_insights(self) -> Dict[str, Any]:
        """Get fallback insights when analysis fails"""
        return {
            "generated_at": datetime.now().isoformat(),
            "market_sentiment": {
                "overall": "NEUTRAL",
                "confidence": 50.0,
                "assets": []
            },
            "ai_recommendations": [
                {"type": "WATCH", "message": "Market analysis in progress", "confidence": 50},
                {"type": "HOLD", "message": "Maintain current positions", "confidence": 50},
                {"type": "WATCH", "message": "Monitor key support levels", "confidence": 50}
            ],
            "key_metrics": {
                "fear_greed_index": 50,
                "market_volatility": "Medium",
                "trend_strength": "Neutral"
            },
            "market_analysis": "Market analysis is currently being updated. The system is processing real-time data from multiple sources to provide you with the most accurate insights. Please check back in a few minutes for fresh analysis.",
            "top_movers": [],
            "analysis_summary": {
                "total_assets_analyzed": 0,
                "crypto_count": 0,
                "stock_count": 0,
                "bullish_count": 0,
                "bearish_count": 0,
                "neutral_count": 0
            },
            "status": "fallback"
        }

# Global instance
market_insights_service = MarketInsightsService() 