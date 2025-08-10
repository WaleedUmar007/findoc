"""
Investment Chatbot Service with Gemini 2.0 Flash
Provides expert investment advice with personality-based responses and image analysis
"""

import asyncio
import google.generativeai as genai
from typing import Dict, Any, Optional, List
import logging
from datetime import datetime
import base64
import io
from PIL import Image
from ..core.config import settings

logger = logging.getLogger(__name__)

class InvestmentChatbot:
    """
    Investment Chatbot powered by Gemini 2.0 Flash
    Features:
    - Expert investment advice with personality-based responses
    - Image analysis for charts and financial documents
    - Context-aware responses based on current analysis
    - Educational explanations for investment concepts
    """
    
    def __init__(self):
        self.is_configured = False
        self.model = None
        self.vision_model = None
        self._setup_chatbot()
        
        # Expert personalities for different response styles
        self.expert_personalities = {
            "buffett": {
                "name": "Warren Buffett",
                "style": "Value investing focused, long-term thinking, conservative approach",
                "catchphrases": ["Be fearful when others are greedy", "Time in the market beats timing the market", "Price is what you pay, value is what you get"],
                "approach": "Fundamental analysis, dividend growth, economic moats"
            },
            "musk": {
                "name": "Elon Musk",
                "style": "Innovation focused, disruptive technology, high-risk high-reward",
                "catchphrases": ["The future is going to be weird", "When something is important enough, you do it even if the odds are not in your favor"],
                "approach": "Technology disruption, sustainable energy, space economy"
            },
            "graham": {
                "name": "Benjamin Graham",
                "style": "Deep value investing, margin of safety, contrarian approach",
                "catchphrases": ["The intelligent investor is a realist who sells to optimists and buys from pessimists"],
                "approach": "Security analysis, intrinsic value, defensive investing"
            },
            "lynch": {
                "name": "Peter Lynch",
                "style": "Growth investing, research-driven, retail investor friendly",
                "catchphrases": ["Invest in what you know", "Behind every stock is a company. Find out what it's doing"],
                "approach": "Growth at reasonable price, consumer trends, local knowledge"
            }
        }
    
    def _setup_chatbot(self):
        """Setup Gemini 2.0 Flash for chatbot functionality"""
        try:
            if not settings.GOOGLE_GEMINI_API_KEY:
                logger.warning("Gemini API key not configured. Chatbot will be limited.")
                return
            
            genai.configure(api_key=settings.GOOGLE_GEMINI_API_KEY)
            
            # Text-only model configuration
            text_config = {
                "temperature": 0.8,  # Higher for more creative responses
                "top_p": 0.9,
                "top_k": 40,
                "max_output_tokens": 4096,
            }
            
            # Vision model configuration
            vision_config = {
                "temperature": 0.7,
                "top_p": 0.8,
                "top_k": 40,
                "max_output_tokens": 4096,
            }
            
            self.model = genai.GenerativeModel(
                model_name="gemini-2.0-flash-exp",
                generation_config=text_config
            )
            
            self.vision_model = genai.GenerativeModel(
                model_name="gemini-2.0-flash-exp",
                generation_config=vision_config
            )
            
            self.is_configured = True
            logger.info("✅ Investment Chatbot configured successfully")
            
        except Exception as e:
            logger.error(f"❌ Failed to configure chatbot: {e}")
            self.is_configured = False
    
    async def chat_with_context(
        self, 
        message: str, 
        context: Optional[Dict[str, Any]] = None,
        expert_style: Optional[str] = None,
        image_data: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Chat with investment context and expert personality
        """
        if not self.is_configured:
            return {
                "response": "I'm sorry, but the investment chatbot is currently unavailable. Please check the system configuration.",
                "expert": "system",
                "timestamp": datetime.now().isoformat()
            }
        
        try:
            # Build the system prompt with expert personality
            system_prompt = self._build_system_prompt(expert_style, context)
            
            # Prepare the full prompt
            full_prompt = f"{system_prompt}\n\nUser Question: {message}\n\nResponse:"
            
            # Handle image analysis if provided
            if image_data:
                response = await self._analyze_with_image(full_prompt, image_data)
            else:
                response = await asyncio.to_thread(
                    self.model.generate_content,
                    full_prompt
                )
            
            if not response or not response.text:
                raise Exception("Empty response from Gemini")
            
            # Extract expert used and format response
            expert_used = expert_style or "general"
            expert_info = self.expert_personalities.get(expert_used, {})
            
            return {
                "response": response.text,
                "expert": expert_used,
                "expert_name": expert_info.get("name", "AI Investment Assistant"),
                "context_used": bool(context),
                "image_analyzed": bool(image_data),
                "timestamp": datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Chatbot error: {e}")
            return {
                "response": f"I apologize, but I encountered an error while processing your question: {str(e)}",
                "expert": "system",
                "error": str(e),
                "timestamp": datetime.now().isoformat()
            }
    
    async def _analyze_with_image(self, prompt: str, image_data: str) -> Any:
        """Analyze image with Gemini Vision"""
        try:
            # Decode base64 image
            image_bytes = base64.b64decode(image_data.split(',')[1] if ',' in image_data else image_data)
            image = Image.open(io.BytesIO(image_bytes))
            
            # Enhanced prompt for image analysis
            vision_prompt = f"""
            {prompt}
            
            I've provided an image that may contain:
            - Stock charts or financial graphs
            - Trading interfaces or dashboards
            - Financial documents or reports
            - Investment-related screenshots
            
            Please analyze the image and provide detailed insights based on what you see, 
            incorporating your investment expertise to explain the significance of any 
            patterns, trends, or data shown.
            """
            
            response = await asyncio.to_thread(
                self.vision_model.generate_content,
                [vision_prompt, image]
            )
            
            return response
            
        except Exception as e:
            logger.error(f"Image analysis error: {e}")
            # Fallback to text-only response
            return await asyncio.to_thread(
                self.model.generate_content,
                prompt + "\n\n(Note: Image analysis was not available for this request)"
            )
    
    def _build_system_prompt(self, expert_style: Optional[str], context: Optional[Dict[str, Any]]) -> str:
        """Build comprehensive system prompt with expert personality and context"""
        
        # Base system prompt
        base_prompt = """
You are an expert investment advisor and financial analyst AI assistant. Your role is to provide:

1. **Expert Investment Advice**: Offer professional, well-reasoned investment guidance
2. **Educational Explanations**: Explain complex financial concepts in simple terms
3. **Market Analysis**: Analyze trends, patterns, and market conditions
4. **Risk Assessment**: Evaluate investment risks and provide balanced perspectives
5. **Strategy Recommendations**: Suggest appropriate investment strategies

**Core Principles:**
- Always provide reasoning behind your advice
- Consider risk tolerance and investment horizon
- Explain technical terms when used
- Offer multiple perspectives when appropriate
- Emphasize the importance of diversification and due diligence
- Remind users that past performance doesn't guarantee future results

**Important Disclaimers:**
- This is educational content, not personalized financial advice
- Users should consult with qualified financial advisors for specific situations
- All investments carry risk, including potential loss of principal
"""
        
        # Add expert personality if specified
        if expert_style and expert_style in self.expert_personalities:
            expert = self.expert_personalities[expert_style]
            personality_prompt = f"""
**Expert Personality - {expert['name']}:**
- Investment Style: {expert['style']}
- Key Philosophy: {expert['approach']}
- Signature Insights: {', '.join(expert['catchphrases'])}

Respond in the style and perspective of {expert['name']}, incorporating their investment philosophy and approach.
"""
            base_prompt += personality_prompt
        
        # Add context if provided
        if context:
            context_prompt = "\n**Current Context:**\n"
            
            if context.get('current_analysis'):
                analysis = context['current_analysis']
                context_prompt += f"""
- Currently analyzing: {analysis.get('symbol', 'N/A')} ({analysis.get('company_name', 'N/A')})
- Current price: ${analysis.get('current_price', 'N/A')}
- Price change: {analysis.get('price_change', 'N/A')}%
- AI recommendation: {analysis.get('recommendation', 'N/A')}
- Risk level: {analysis.get('risk_level', 'N/A')}
- Timeframe: {analysis.get('timeframe', 'N/A')}
"""
            
            if context.get('market_data'):
                market = context['market_data']
                context_prompt += f"""
- Market sentiment: {market.get('sentiment', 'N/A')}
- News articles analyzed: {market.get('news_count', 'N/A')}
- Volatility: {market.get('volatility', 'N/A')}%
"""
            
            if context.get('user_viewing'):
                context_prompt += f"- User is currently viewing: {context['user_viewing']}"
            
            base_prompt += context_prompt
        
        return base_prompt
    
    async def explain_concept(self, concept: str, context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Explain investment concepts with examples"""
        
        concept_prompt = f"""
Please provide a comprehensive explanation of the investment concept: "{concept}"

Include:
1. **Definition**: Clear, simple definition
2. **How it works**: Step-by-step explanation
3. **Real-world example**: Practical example to illustrate
4. **Why it matters**: Importance for investors
5. **Common misconceptions**: What people often get wrong
6. **Practical application**: How to use this knowledge

Make it educational and accessible for both beginners and intermediate investors.
"""
        
        return await self.chat_with_context(concept_prompt, context)
    
    async def analyze_chart_help(self, chart_context: Dict[str, Any]) -> Dict[str, Any]:
        """Provide help understanding chart analysis"""
        
        chart_prompt = f"""
The user is looking at a stock chart and needs help understanding it. Here's what they're seeing:

Chart Details:
- Symbol: {chart_context.get('symbol', 'N/A')}
- Timeframe: {chart_context.get('timeframe', 'N/A')}
- Current Price: ${chart_context.get('current_price', 'N/A')}
- Price Change: {chart_context.get('price_change', 'N/A')}%
- High: ${chart_context.get('high', 'N/A')}
- Low: ${chart_context.get('low', 'N/A')}

Please explain:
1. How to read this price chart
2. What the price movement patterns might indicate
3. Key things to look for in stock charts
4. What this specific chart tells us about the stock
5. Common chart patterns and their meanings
6. How to use this information for investment decisions

Make it beginner-friendly but comprehensive.
"""
        
        return await self.chat_with_context(chart_prompt, chart_context)
    
    def get_available_experts(self) -> List[Dict[str, str]]:
        """Get list of available expert personalities"""
        return [
            {
                "id": key,
                "name": expert["name"],
                "style": expert["style"],
                "approach": expert["approach"]
            }
            for key, expert in self.expert_personalities.items()
        ]

# Global chatbot instance
investment_chatbot = InvestmentChatbot() 