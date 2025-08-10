"""
Google Gemini AI Service - Enhanced with Gemini 2.5 Pro and reasoning capabilities
Provides advanced AI analysis for the multi-agent investment system
"""

import asyncio
import google.generativeai as genai
from typing import Dict, Any, Optional, List
import logging
from datetime import datetime
from ..core.config import settings

logger = logging.getLogger(__name__)

class GeminiService:
    """
    Google Gemini AI Service with advanced reasoning capabilities
    """
    
    def __init__(self):
        self.is_configured = False
        self.model = None
        self._setup_gemini()
    
    def _setup_gemini(self):
        """Setup Google Gemini AI with the configured API key and model"""
        try:
            if not settings.GOOGLE_GEMINI_API_KEY:
                logger.warning("Google Gemini API key not provided. AI features will be limited.")
                return
            
            # Configure Gemini
            genai.configure(api_key=settings.GOOGLE_GEMINI_API_KEY)
            
            # Initialize the model - Using Gemini 2.5 Pro with reasoning
            model_config = {
                "temperature": 0.7,
                "top_p": 0.8,
                "top_k": 40,
                "max_output_tokens": 8192,
            }
            
            # Safety settings for investment analysis
            safety_settings = [
                {
                    "category": "HARM_CATEGORY_HARASSMENT",
                    "threshold": "BLOCK_MEDIUM_AND_ABOVE"
                },
                {
                    "category": "HARM_CATEGORY_HATE_SPEECH",
                    "threshold": "BLOCK_MEDIUM_AND_ABOVE"
                },
                {
                    "category": "HARM_CATEGORY_SEXUALLY_EXPLICIT",
                    "threshold": "BLOCK_MEDIUM_AND_ABOVE"
                },
                {
                    "category": "HARM_CATEGORY_DANGEROUS_CONTENT",
                    "threshold": "BLOCK_MEDIUM_AND_ABOVE"
                }
            ]
            
            self.model = genai.GenerativeModel(
                model_name=settings.GEMINI_MODEL,
                generation_config=model_config,
                safety_settings=safety_settings
            )
            
            self.is_configured = True
            logger.info(f"✅ Gemini AI configured successfully with model: {settings.GEMINI_MODEL}")
            
        except Exception as e:
            logger.error(f"❌ Failed to configure Gemini AI: {e}")
            self.is_configured = False
    
    async def analyze_investment_opportunity(self, analysis_data: str) -> Dict[str, Any]:
        """
        Analyze investment opportunity using Gemini 2.5 Pro with reasoning
        """
        if not self.is_configured:
            return {
                "analysis": "AI analysis unavailable - Gemini not configured",
                "recommendation": "NEUTRAL - Unable to provide AI-powered recommendation",
                "reasoning": "Google Gemini AI service is not available",
                "confidence": 0.0,
                "risk_assessment": "Unknown",
                "key_factors": []
            }
        
        try:
            # Enhanced prompt for investment analysis with reasoning
            prompt = f"""
You are an expert investment analyst with deep knowledge of financial markets, technical analysis, and fundamental analysis. 

Analyze the following investment opportunity and provide a comprehensive analysis with detailed reasoning:

{analysis_data}

Please provide a thorough analysis following this structure:

## INVESTMENT ANALYSIS

### 1. EXECUTIVE SUMMARY
- Overall recommendation (BUY/HOLD/SELL/AVOID)
- Confidence level (0-100%)
- Target time horizon
- Key thesis in 2-3 sentences

### 2. DETAILED REASONING
Provide step-by-step reasoning for your recommendation:
- **News Sentiment Analysis**: How does the news sentiment impact the stock?
- **Technical Analysis**: What do the price movements and trends indicate?
- **Correlation Analysis**: How strong is the news-price correlation?
- **Market Context**: Consider broader market conditions
- **Risk-Reward Assessment**: Evaluate potential upside vs downside

### 3. KEY FACTORS
List the top 5 factors driving your recommendation:
1. [Factor 1 with explanation]
2. [Factor 2 with explanation]
3. [Factor 3 with explanation]
4. [Factor 4 with explanation]
5. [Factor 5 with explanation]

### 4. RISK ASSESSMENT
- **Primary Risks**: Top 3 risks that could impact the investment
- **Risk Level**: LOW/MEDIUM/HIGH
- **Mitigation Strategies**: How to manage identified risks

### 5. CATALYSTS & WATCH POINTS
- **Positive Catalysts**: Events that could drive price higher
- **Negative Catalysts**: Events that could drive price lower
- **Key Metrics to Monitor**: What to watch going forward

### 6. POSITION SIZING & TIMING
- **Recommended Position Size**: Conservative/Moderate/Aggressive
- **Entry Strategy**: Best timing for entry
- **Exit Strategy**: When to take profits or cut losses

### 7. ALTERNATIVE SCENARIOS
- **Bull Case**: Best case scenario and probability
- **Bear Case**: Worst case scenario and probability
- **Base Case**: Most likely scenario

Provide specific, actionable insights based on the data provided. Use professional investment terminology and be precise with your analysis.
"""
            
            # Generate response with reasoning
            response = await asyncio.to_thread(
                self.model.generate_content,
                prompt
            )
            
            if not response or not response.text:
                raise Exception("Empty response from Gemini")
            
            analysis_text = response.text
            
            # Extract structured data from the response
            structured_analysis = self._parse_gemini_response(analysis_text)
            
            return {
                "analysis": analysis_text,
                "recommendation": structured_analysis.get("recommendation", "NEUTRAL"),
                "reasoning": structured_analysis.get("reasoning", "Analysis completed"),
                "confidence": structured_analysis.get("confidence", 75.0),
                "risk_assessment": structured_analysis.get("risk_level", "MEDIUM"),
                "key_factors": structured_analysis.get("key_factors", []),
                "catalysts": structured_analysis.get("catalysts", {}),
                "scenarios": structured_analysis.get("scenarios", {}),
                "position_sizing": structured_analysis.get("position_sizing", "Moderate"),
                "model_used": settings.GEMINI_MODEL,
                "reasoning_enabled": settings.ENABLE_REASONING,
                "timestamp": datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Gemini analysis failed: {e}")
            return {
                "analysis": f"AI analysis failed: {str(e)}",
                "recommendation": "NEUTRAL - Analysis failed",
                "reasoning": f"Error occurred during analysis: {str(e)}",
                "confidence": 0.0,
                "risk_assessment": "Unknown",
                "key_factors": [],
                "error": str(e)
            }
    
    def _parse_gemini_response(self, response_text: str) -> Dict[str, Any]:
        """Parse structured data from Gemini response"""
        try:
            structured_data = {}
            
            # Extract recommendation
            if "BUY" in response_text.upper():
                structured_data["recommendation"] = "BUY"
            elif "SELL" in response_text.upper():
                structured_data["recommendation"] = "SELL"
            elif "HOLD" in response_text.upper():
                structured_data["recommendation"] = "HOLD"
            elif "AVOID" in response_text.upper():
                structured_data["recommendation"] = "AVOID"
            else:
                structured_data["recommendation"] = "NEUTRAL"
            
            # Extract confidence level
            import re
            confidence_match = re.search(r'(\d+)%', response_text)
            if confidence_match:
                structured_data["confidence"] = float(confidence_match.group(1))
            
            # Extract risk level
            if "HIGH" in response_text.upper() and "RISK" in response_text.upper():
                structured_data["risk_level"] = "HIGH"
            elif "LOW" in response_text.upper() and "RISK" in response_text.upper():
                structured_data["risk_level"] = "LOW"
            else:
                structured_data["risk_level"] = "MEDIUM"
            
            # Extract key factors (simplified)
            factors = []
            lines = response_text.split('\n')
            for line in lines:
                if line.strip().startswith(('1.', '2.', '3.', '4.', '5.')):
                    factors.append(line.strip())
            structured_data["key_factors"] = factors[:5]
            
            # Extract reasoning (first paragraph after "DETAILED REASONING")
            reasoning_start = response_text.find("DETAILED REASONING")
            if reasoning_start != -1:
                reasoning_section = response_text[reasoning_start:reasoning_start+500]
                structured_data["reasoning"] = reasoning_section
            
            return structured_data
            
        except Exception as e:
            logger.warning(f"Failed to parse Gemini response structure: {e}")
            return {}
    
    async def analyze_news_sentiment(self, news_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Analyze news sentiment using Gemini 2.5 Pro"""
        if not self.is_configured:
            return {"sentiment": "neutral", "confidence": 0.0}
        
        try:
            # Prepare news summary for analysis
            news_summary = "\n".join([
                f"- {news['title']} ({news['source']}): {news['summary'][:200]}"
                for news in news_data[:10]  # Limit to top 10 news
            ])
            
            prompt = f"""
Analyze the sentiment of the following news articles and provide a detailed sentiment analysis:

NEWS ARTICLES:
{news_summary}

Please provide:
1. Overall sentiment (VERY_POSITIVE, POSITIVE, NEUTRAL, NEGATIVE, VERY_NEGATIVE)
2. Confidence level (0-100%)
3. Key positive themes
4. Key negative themes
5. Market impact assessment
6. Reasoning for your sentiment classification

Format your response clearly with each section.
"""
            
            response = await asyncio.to_thread(
                self.model.generate_content,
                prompt
            )
            
            if response and response.text:
                return {
                    "sentiment_analysis": response.text,
                    "processed_articles": len(news_data),
                    "model_used": settings.GEMINI_MODEL,
                    "timestamp": datetime.now().isoformat()
                }
            
        except Exception as e:
            logger.error(f"News sentiment analysis failed: {e}")
        
        return {"sentiment": "neutral", "confidence": 0.0, "error": "Analysis failed"}
    
    async def generate_market_insights(self, market_data: Dict[str, Any]) -> Dict[str, Any]:
        """Generate market insights using Gemini 2.5 Pro"""
        if not self.is_configured:
            return {"insights": "Market insights unavailable - AI not configured"}
        
        try:
            prompt = f"""
As a senior market analyst, provide insights based on the following market data:

{market_data}

Please provide:
1. Market trend analysis
2. Key opportunities
3. Major risks
4. Sector-specific insights
5. Timing considerations
6. Strategic recommendations

Provide actionable insights that investors can use for decision-making.
"""
            
            response = await asyncio.to_thread(
                self.model.generate_content,
                prompt
            )
            
            if response and response.text:
                return {
                    "market_insights": response.text,
                    "model_used": settings.GEMINI_MODEL,
                    "timestamp": datetime.now().isoformat()
                }
            
        except Exception as e:
            logger.error(f"Market insights generation failed: {e}")
        
        return {"insights": "Failed to generate market insights"}

# Singleton instance
gemini_service = GeminiService() 