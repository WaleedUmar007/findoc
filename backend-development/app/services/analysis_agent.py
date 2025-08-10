"""
Analysis Agent Service - Master agent that coordinates all other agents
This agent combines data from News Agent, Stock Data Agent, and Correlation Agent
to provide comprehensive analysis and recommendations
"""

import asyncio
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
import logging
import json
from .news_agent import news_agent
from .stock_service import stock_service
from .crypto_service import CryptoService
from .correlation_agent import correlation_agent
from .gemini_service import gemini_service
from .forecasting_service import forecasting_service
from .sec_agent import SECAgent

logger = logging.getLogger(__name__)

class AnalysisAgent:
    """
    Analysis Agent - Master agent that coordinates all other agents
    Provides comprehensive analysis by combining all agent outputs
    """
    
    def __init__(self):
        self.agent_timeout = 30  # seconds
        self.crypto_service = CryptoService()
        self.sec_agent = SECAgent()
    
    async def coordinate_agents(self, company_symbol: str, company_name: str, timeframe: str = '7d') -> Dict[str, Any]:
        """
        Coordinate all agents to gather comprehensive data
        """
        logger.info(f"Analysis Agent: Coordinating agents for {company_name} ({company_symbol}) with {timeframe} timeframe")
        
        # Initialize results
        results = {
            'company_symbol': company_symbol,
            'company_name': company_name,
            'analysis_timestamp': datetime.now().isoformat(),
            'agents_status': {
                'news_agent': 'pending',
                'stock_agent': 'pending',
                'correlation_agent': 'pending',
                'forecasting_agent': 'pending',
                'gemini_agent': 'pending'
            },
            'agents_data': {}
        }
        
        try:
            # Determine if this is a crypto or stock
            is_crypto = self.crypto_service.is_crypto_symbol(company_symbol) or self.crypto_service.is_crypto_name(company_name)
            results['asset_type'] = 'crypto' if is_crypto else 'stock'
            
            # Step 1: Launch News Agent
            logger.info("Analysis Agent: Launching News Agent")
            news_task = asyncio.create_task(
                news_agent.browse_internet_for_news(company_symbol, company_name, timeframe)
            )
            
            # Step 2: Launch Stock/Crypto Agent
            if is_crypto:
                logger.info("Analysis Agent: Launching Crypto Agent")
                data_task = asyncio.create_task(
                    self.crypto_service.get_crypto_data_for_forecasting(company_symbol, timeframe)
                )
            else:
                logger.info("Analysis Agent: Launching Stock Agent")
                data_task = asyncio.create_task(
                    stock_service.get_stock_data_for_forecasting(company_symbol, timeframe)
                )
            
            # Wait for news and data tasks to complete first
            news_data, data_result = await asyncio.gather(
                news_task, data_task,
                return_exceptions=True
            )
            
            # Process News Agent results
            if isinstance(news_data, Exception):
                logger.error(f"News Agent failed: {news_data}")
                results['agents_status']['news_agent'] = 'failed'
                results['agents_data']['news_error'] = str(news_data)
            else:
                results['agents_status']['news_agent'] = 'completed'
                results['agents_data']['news'] = news_data
                logger.info(f"News Agent completed: {len(news_data.get('all_news', []))} articles")
            
            # Process Stock/Crypto Agent results
            if isinstance(data_result, Exception):
                agent_type = 'crypto' if is_crypto else 'stock'
                logger.error(f"{agent_type.title()} Agent failed: {data_result}")
                results['agents_status']['stock_agent'] = 'failed'
                results['agents_data']['stock_error'] = str(data_result)
            else:
                results['agents_status']['stock_agent'] = 'completed'
                results['agents_data']['stock'] = data_result
                agent_type = 'crypto' if is_crypto else 'stock'
                logger.info(f"{agent_type.title()} Agent completed: {data_result.get('symbol', 'N/A')}")
            
            # Step 2.5: Launch SEC Agent
            logger.info("Analysis Agent: Launching SEC Agent")
            try:
                sec_data = await self.sec_agent.fetch_filings(company_symbol)
                results['agents_status']['sec_agent'] = 'completed'
                results['agents_data']['sec'] = sec_data
                logger.info(f"SEC Agent completed: {sec_data.get('message', '')}")
            except Exception as e:
                logger.error(f"SEC Agent failed: {e}")
                results['agents_status']['sec_agent'] = 'failed'
                results['agents_data']['sec_error'] = str(e)
            
            # Step 3: Launch Correlation Agent (only if we have both news and stock data)
            if not isinstance(news_data, Exception) and not isinstance(data_result, Exception):
                logger.info("Analysis Agent: Launching Correlation Agent")
                try:
                    correlation_data = await correlation_agent.analyze_correlation(news_data, data_result)
                    results['agents_status']['correlation_agent'] = 'completed'
                    results['agents_data']['correlation'] = correlation_data
                    logger.info(f"Correlation Agent completed: {len(correlation_data.get('insights', []))} insights")
                except Exception as e:
                    logger.error(f"Correlation Agent failed: {e}")
                    results['agents_status']['correlation_agent'] = 'failed'
                    results['agents_data']['correlation_error'] = str(e)
            else:
                logger.warning("Correlation Agent skipped: Missing news or stock data")
                results['agents_status']['correlation_agent'] = 'skipped'
            
            # Step 4: Launch Forecasting Agent (if we have data)
            if not isinstance(data_result, Exception) and data_result.get('extended_historical_data'):
                try:
                    logger.info("Analysis Agent: Launching Forecasting Agent")
                    
                    # Determine forecast periods based on timeframe
                    if timeframe in ['1d', '5d']:
                        forecast_periods = [7, 14, 30]  # Short-term forecasts for very short analysis
                    elif timeframe in ['1mo', '3mo']:
                        forecast_periods = [30, 60, 90]  # Standard forecasts
                    else:
                        forecast_periods = [30, 60, 90]  # Always use these periods
                    
                    # Call forecasting service directly (it's not async)
                    forecasting_data = forecasting_service.generate_forecasts(
                        company_symbol,
                        data_result['extended_historical_data'],
                        data_result['extended_historical_dates'],
                        forecast_periods
                    )
                    
                    if isinstance(forecasting_data, Exception):
                        logger.error(f"Forecasting Agent failed: {forecasting_data}")
                        results['agents_status']['forecasting_agent'] = 'failed'
                        results['agents_data']['forecasting_error'] = str(forecasting_data)
                    else:
                        results['agents_status']['forecasting_agent'] = 'completed'
                        results['agents_data']['forecasting'] = forecasting_data
                        logger.info(f"Forecasting Agent completed: Generated {len(forecasting_data.get('forecasts', {}))} forecasts")
                        
                except Exception as e:
                    logger.error(f"Forecasting Agent error: {e}")
                    results['agents_status']['forecasting_agent'] = 'failed'
                    results['agents_data']['forecasting_error'] = str(e)
            else:
                if not data_result:
                    logger.warning("Forecasting Agent skipped: No data available")
                else:
                    logger.warning("Forecasting Agent skipped: Insufficient historical data for forecasting")
                results['agents_status']['forecasting_agent'] = 'skipped'
            
            # Step 5: Launch Gemini Agent for AI analysis
            if news_data or data_result:
                logger.info("Analysis Agent: Launching Gemini AI Agent")
                
                # Prepare data for Gemini analysis
                gemini_input = self._prepare_gemini_input(results)
                
                try:
                    gemini_data = await gemini_service.analyze_investment_opportunity(gemini_input)
                    results['agents_status']['gemini_agent'] = 'completed'
                    results['agents_data']['gemini'] = gemini_data
                    logger.info("Gemini Agent completed: AI analysis generated")
                except Exception as e:
                    logger.error(f"Gemini Agent failed: {e}")
                    results['agents_status']['gemini_agent'] = 'failed'
                    results['agents_data']['gemini_error'] = str(e)
            else:
                logger.warning("Gemini Agent skipped: No data available for analysis")
                results['agents_status']['gemini_agent'] = 'skipped'
            
            return results
            
        except Exception as e:
            logger.error(f"Analysis Agent coordination error: {e}")
            results['coordination_error'] = str(e)
            return results
    
    def _prepare_gemini_input(self, results: Dict[str, Any]) -> str:
        """Prepare input text for Gemini AI analysis"""
        try:
            company_symbol = results['company_symbol']
            company_name = results['company_name']
            
            input_text = f"Investment Analysis Request for {company_name} ({company_symbol})\n\n"
            
            # Add stock data
            if 'stock' in results['agents_data']:
                stock_data = results['agents_data']['stock']
                input_text += f"STOCK DATA:\n"
                input_text += f"Current Price: ${stock_data.get('current_price', 'N/A')}\n"
                input_text += f"Daily Change: {stock_data.get('daily_change', 'N/A')}%\n"
                input_text += f"Volume: {stock_data.get('volume', 'N/A')}\n"
                input_text += f"Market Cap: ${stock_data.get('market_cap', 'N/A')}\n\n"
            
            # Add news data
            if 'news' in results['agents_data']:
                news_data = results['agents_data']['news']
                input_text += f"NEWS ANALYSIS:\n"
                input_text += f"Total Articles Found: {news_data.get('total_news_found', 0)}\n"
                input_text += f"Positive News: {news_data.get('news_breakdown', {}).get('positive', 0)}\n"
                input_text += f"Negative News: {news_data.get('news_breakdown', {}).get('negative', 0)}\n"
                input_text += f"Neutral News: {news_data.get('news_breakdown', {}).get('neutral', 0)}\n\n"
                
                # Add sample news headlines
                if news_data.get('all_news'):
                    input_text += "Recent News Headlines:\n"
                    for i, news in enumerate(news_data['all_news'][:5]):
                        input_text += f"{i+1}. {news['title']} ({news['sentiment']})\n"
                    input_text += "\n"
            
            # Add correlation analysis
            if 'correlation' in results['agents_data']:
                correlation_data = results['agents_data']['correlation']
                input_text += f"CORRELATION ANALYSIS:\n"
                correlation_analysis = correlation_data.get('correlation_analysis', {})
                input_text += f"Correlation Level: {correlation_analysis.get('correlation_level', 'unknown')}\n"
                input_text += f"Correlation Direction: {correlation_analysis.get('correlation_direction', 'unknown')}\n"
                input_text += f"Confidence: {correlation_analysis.get('correlation_confidence', 0.0)}\n\n"
                
                # Add insights
                if correlation_data.get('insights'):
                    input_text += "Key Insights:\n"
                    for insight in correlation_data['insights']:
                        input_text += f"- {insight}\n"
                    input_text += "\n"
            
            input_text += "Please provide a comprehensive investment analysis including:\n"
            input_text += "1. Overall investment recommendation (BUY/HOLD/SELL)\n"
            input_text += "2. Risk assessment\n"
            input_text += "3. Key factors driving the recommendation\n"
            input_text += "4. Potential catalysts or risks to watch\n"
            input_text += "5. Time horizon considerations\n"
            
            return input_text
            
        except Exception as e:
            logger.error(f"Error preparing Gemini input: {e}")
            return f"Investment analysis request for {results.get('company_name', 'Unknown')} ({results.get('company_symbol', 'Unknown')})"
    
    def generate_executive_summary(self, results: Dict[str, Any]) -> Dict[str, Any]:
        """Generate executive summary from all agent results"""
        try:
            summary = {
                'company_symbol': results['company_symbol'],
                'company_name': results['company_name'],
                'analysis_timestamp': results['analysis_timestamp'],
                'overall_status': 'completed',
                'data_quality': 'high',
                'key_metrics': {},
                'recommendations': [],
                'risk_factors': [],
                'opportunities': [],
                'next_steps': []
            }
            
            # Determine overall status
            failed_agents = [agent for agent, status in results['agents_status'].items() if status == 'failed']
            if len(failed_agents) > 2:
                summary['overall_status'] = 'failed'
                summary['data_quality'] = 'low'
            elif len(failed_agents) > 0:
                summary['overall_status'] = 'partial'
                summary['data_quality'] = 'medium'
            
            # Extract key metrics
            if 'stock' in results['agents_data']:
                stock_data = results['agents_data']['stock']
                summary['key_metrics']['current_price'] = stock_data.get('current_price')
                summary['key_metrics']['daily_change'] = stock_data.get('daily_change')
                summary['key_metrics']['volume'] = stock_data.get('volume')
            
            if 'news' in results['agents_data']:
                news_data = results['agents_data']['news']
                summary['key_metrics']['total_news'] = news_data.get('total_news_found', 0)
                summary['key_metrics']['news_sentiment'] = news_data.get('news_breakdown', {})
            
            if 'correlation' in results['agents_data']:
                correlation_data = results['agents_data']['correlation']
                correlation_analysis = correlation_data.get('correlation_analysis', {})
                summary['key_metrics']['correlation_level'] = correlation_analysis.get('correlation_level')
                summary['key_metrics']['correlation_confidence'] = correlation_analysis.get('correlation_confidence')
                
                # Extract recommendations from correlation insights
                if correlation_data.get('insights'):
                    summary['recommendations'].extend(correlation_data['insights'][:3])
                
                # Extract recommendation
                if correlation_data.get('recommendation'):
                    summary['recommendations'].append(correlation_data['recommendation'])
            
            # Extract Gemini insights
            if 'gemini' in results['agents_data']:
                gemini_data = results['agents_data']['gemini']
                if gemini_data.get('analysis'):
                    summary['recommendations'].append(f"AI Analysis: {gemini_data['analysis'][:200]}...")
            
            # Extract SEC analysis
            if 'sec' in results['agents_data']:
                sec_data = results['agents_data']['sec']
                if sec_data.get('filings'):
                    summary['key_metrics']['sec_filings'] = sec_data['filings']
                if sec_data.get('message'):
                    summary['recommendations'].append(f"SEC Analysis: {sec_data['message']}")
            
            # Generate risk factors and opportunities
            if 'correlation' in results['agents_data']:
                correlation_data = results['agents_data']['correlation']
                stock_momentum = correlation_data.get('stock_momentum', {})
                
                volatility = stock_momentum.get('volatility', 0.0)
                if volatility > 0.03:
                    summary['risk_factors'].append(f"High volatility detected ({volatility:.2%})")
                
                momentum = stock_momentum.get('momentum', 'unknown')
                if momentum in ['strong_bullish', 'bullish']:
                    summary['opportunities'].append("Strong upward momentum detected")
                elif momentum in ['strong_bearish', 'bearish']:
                    summary['risk_factors'].append("Downward momentum detected")
            
            # Generate next steps
            if summary['data_quality'] == 'high':
                summary['next_steps'].append("Monitor for any significant news or price movements")
                summary['next_steps'].append("Consider position sizing based on risk tolerance")
            else:
                summary['next_steps'].append("Gather additional data for more reliable analysis")
                summary['next_steps'].append("Wait for more market data before making decisions")
            
            return summary
            
        except Exception as e:
            logger.error(f"Error generating executive summary: {e}")
            return {
                'company_symbol': results.get('company_symbol', 'Unknown'),
                'company_name': results.get('company_name', 'Unknown'),
                'overall_status': 'failed',
                'error': str(e)
            }
    
    async def analyze_investment_opportunity(self, company_symbol: str, company_name: str, timeframe: str = '7d') -> Dict[str, Any]:
        """
        Main method - Analyze investment opportunity using all agents
        This is the primary interface for the Analysis Agent
        """
        logger.info(f"Analysis Agent: Starting comprehensive analysis for {company_name} ({company_symbol}) with {timeframe} timeframe")
        
        try:
            # Coordinate all agents
            results = await self.coordinate_agents(company_symbol, company_name, timeframe)
            
            # Generate executive summary
            executive_summary = self.generate_executive_summary(results)
            
            # Combine everything
            final_analysis = {
                'executive_summary': executive_summary,
                'detailed_results': results,
                'analysis_metadata': {
                    'total_agents_used': len(results['agents_status']),
                    'successful_agents': len([s for s in results['agents_status'].values() if s == 'completed']),
                    'failed_agents': len([s for s in results['agents_status'].values() if s == 'failed']),
                    'analysis_duration': 'completed',
                    'timeframe': timeframe,
                    'data_sources': []
                }
            }
            
            # Add data sources
            if 'news' in results['agents_data']:
                final_analysis['analysis_metadata']['data_sources'].append('Internet News Sources')
            if 'stock' in results['agents_data']:
                final_analysis['analysis_metadata']['data_sources'].append('Yahoo Finance')
            if 'gemini' in results['agents_data']:
                final_analysis['analysis_metadata']['data_sources'].append('Google Gemini AI')
            if 'sec' in results['agents_data']:
                final_analysis['analysis_metadata']['data_sources'].append('SEC EDGAR Filings')
            
            logger.info(f"Analysis Agent: Completed comprehensive analysis for {company_name}")
            return final_analysis
            
        except Exception as e:
            logger.error(f"Analysis Agent failed: {e}")
            return {
                'executive_summary': {
                    'company_symbol': company_symbol,
                    'company_name': company_name,
                    'overall_status': 'failed',
                    'error': str(e)
                },
                'detailed_results': {
                    'error': str(e),
                    'analysis_timestamp': datetime.now().isoformat()
                },
                'analysis_metadata': {
                    'total_agents_used': 0,
                    'successful_agents': 0,
                    'failed_agents': 4,
                    'analysis_duration': 'failed'
                }
            }

# Singleton instance
analysis_agent = AnalysisAgent() 