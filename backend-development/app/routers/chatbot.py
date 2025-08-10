"""
Investment Chatbot API Router
Handles chatbot interactions with expert personalities and image analysis
"""

from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from fastapi.responses import JSONResponse
from typing import Dict, Any, Optional, List
import logging
from datetime import datetime
import base64
import io
from PIL import Image
from pydantic import BaseModel

from ..services.chatbot_service import investment_chatbot

logger = logging.getLogger(__name__)

router = APIRouter()

# Request models
class ChatRequest(BaseModel):
    message: str
    expert_style: Optional[str] = None
    context: Optional[Dict[str, Any]] = None

class ConceptRequest(BaseModel):
    concept: str
    context: Optional[Dict[str, Any]] = None

class QuickQuestionRequest(BaseModel):
    question_type: str
    context: Optional[Dict[str, Any]] = None

@router.post("/chat")
async def chat_with_ai(request: ChatRequest):
    """
    Chat with the investment AI assistant
    
    Args:
        request: Chat request containing message, expert_style, and context
    """
    try:
        if not request.message.strip():
            raise HTTPException(status_code=400, detail="Message cannot be empty")
        
        # Validate expert style if provided
        if request.expert_style and request.expert_style not in ["buffett", "musk", "graham", "lynch"]:
            raise HTTPException(
                status_code=400, 
                detail=f"Invalid expert style. Available: buffett, musk, graham, lynch"
            )
        
        response = await investment_chatbot.chat_with_context(
            message=request.message,
            expert_style=request.expert_style,
            context=request.context
        )
        
        return {
            "success": True,
            "data": response,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chat-with-image")
async def chat_with_image(
    message: str = Form(...),
    image: UploadFile = File(...),
    expert_style: Optional[str] = Form(None),
    context: Optional[str] = Form(None)  # JSON string
):
    """
    Chat with image analysis capability
    
    Args:
        message: User's question about the image
        image: Image file to analyze
        expert_style: Optional expert personality
        context: Optional context as JSON string
    """
    try:
        # Validate image type
        if not image.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="File must be an image")
        
        # Read and encode image
        image_bytes = await image.read()
        
        # Validate image size (max 10MB)
        if len(image_bytes) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Image too large (max 10MB)")
        
        # Convert to base64
        image_base64 = base64.b64encode(image_bytes).decode('utf-8')
        image_data = f"data:{image.content_type};base64,{image_base64}"
        
        # Parse context if provided
        parsed_context = None
        if context:
            import json
            try:
                parsed_context = json.loads(context)
            except json.JSONDecodeError:
                logger.warning("Invalid context JSON provided")
        
        response = await investment_chatbot.chat_with_context(
            message=message,
            expert_style=expert_style,
            context=parsed_context,
            image_data=image_data
        )
        
        return {
            "success": True,
            "data": response,
            "image_analyzed": True,
            "timestamp": datetime.now().isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Image chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/explain-concept")
async def explain_investment_concept(request: ConceptRequest):
    """
    Explain investment concepts with examples
    
    Args:
        request: Concept request containing concept and context
    """
    try:
        if not request.concept.strip():
            raise HTTPException(status_code=400, detail="Concept cannot be empty")
        
        response = await investment_chatbot.explain_concept(
            concept=request.concept,
            context=request.context
        )
        
        return {
            "success": True,
            "data": response,
            "concept": request.concept,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Concept explanation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chart-help")
async def get_chart_help(chart_context: Dict[str, Any]):
    """
    Get help understanding chart analysis
    
    Args:
        chart_context: Context about the chart being viewed
    """
    try:
        response = await investment_chatbot.analyze_chart_help(chart_context)
        
        return {
            "success": True,
            "data": response,
            "chart_context": chart_context,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Chart help error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/experts")
async def get_available_experts():
    """Get list of available expert personalities"""
    try:
        experts = investment_chatbot.get_available_experts()
        
        return {
            "success": True,
            "data": experts,
            "count": len(experts),
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Get experts error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/status")
async def get_chatbot_status():
    """Get chatbot system status"""
    try:
        status = {
            "configured": investment_chatbot.is_configured,
            "available_features": {
                "text_chat": investment_chatbot.is_configured,
                "image_analysis": investment_chatbot.is_configured,
                "expert_personalities": len(investment_chatbot.expert_personalities),
                "context_awareness": True
            },
            "model_info": {
                "text_model": "gemini-2.0-flash-exp",
                "vision_model": "gemini-2.0-flash-exp"
            }
        }
        
        return {
            "success": True,
            "data": status,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Status check error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/quick-questions")
async def handle_quick_questions(request: QuickQuestionRequest):
    """
    Handle common quick questions with predefined responses
    
    Args:
        request: Quick question request containing question_type and context
    """
    try:
        quick_questions = {
            "chart": "How do I read this stock chart?",
            "volatility": "What does volatility mean and how does it affect my investment?",
            "risk": "What are the main risks I should consider?",
            "recommendation": "Can you explain the AI recommendation?",
            "timeframe": "What timeframe should I consider for this investment?",
            "diversification": "How does this fit into a diversified portfolio?",
            "entry_point": "Is this a good entry point for this stock?",
            "exit_strategy": "What should be my exit strategy?"
        }
        
        if request.question_type not in quick_questions:
            raise HTTPException(
                status_code=400, 
                detail=f"Invalid question type. Available: {', '.join(quick_questions.keys())}"
            )
        
        question = quick_questions[request.question_type]
        
        response = await investment_chatbot.chat_with_context(
            message=question,
            context=request.context
        )
        
        return {
            "success": True,
            "data": response,
            "question_type": request.question_type,
            "question": question,
            "timestamp": datetime.now().isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Quick question error: {e}")
        raise HTTPException(status_code=500, detail=str(e)) 