from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Dict, Any, Optional, List
from app.database import get_db
from app.services.ai_service import AIService
from app.services.auth_service import get_current_user
from app.models.user import User
from app.models.interaction import Interaction
from app.models.doctor import Doctor
from sqlalchemy import func

router = APIRouter(prefix="/ai", tags=["AI Conversational & Analytics"])

class ChatRequest(BaseModel):
    session_id: str
    message: str

@router.post("/chat")
def chat_with_agent(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Processes user chat dialogue, updates LangGraph state, and saves logs when form is complete."""
    result = AIService.process_chat_message(
        session_id=payload.session_id,
        message=payload.message,
        user_id=current_user.id,
        db=db
    )
    return result

@router.get("/session/{session_id}")
def get_chat_session(
    session_id: str,
    current_user: User = Depends(get_current_user)
):
    """Retrieves conversation thread and current form validation states for a specific session."""
    return AIService.get_session_history(session_id)

@router.post("/session/{session_id}/reset")
def reset_chat_session(
    session_id: str,
    current_user: User = Depends(get_current_user)
):
    """Clears and re-seeds a conversation session."""
    AIService.reset_chat_session(session_id)
    return {"status": "success", "message": f"Chat session {session_id} reset successfully."}

@router.get("/analytics")
def get_dashboard_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Aggregates CRM database statistics for dashboard KPI widgets and graph displays."""
    total_doctors = db.query(Doctor).count()
    total_interactions = db.query(Interaction).count()
    
    # Sentiment distribution
    sentiments = db.query(
        Interaction.doctor_sentiment, 
        func.count(Interaction.id)
    ).group_by(Interaction.doctor_sentiment).all()
    
    sentiment_counts = {"Positive": 0, "Neutral": 0, "Negative": 0}
    for sent, count in sentiments:
        if sent in sentiment_counts:
            sentiment_counts[sent] = count
            
    # Specialty distribution
    specialties = db.query(
        Doctor.specialization, 
        func.count(Doctor.id)
    ).group_by(Doctor.specialization).all()
    
    specialty_distribution = {spec: count for spec, count in specialties}
    
    # Products Discussed distribution
    interactions = db.query(Interaction.products_discussed).all()
    product_counts = {}
    import json
    for (prod_str,) in interactions:
        if prod_str:
            try:
                prods = json.loads(prod_str)
                if isinstance(prods, list):
                    for p in prods:
                        product_counts[p] = product_counts.get(p, 0) + 1
            except:
                pass
                
    # Prescription Potential counts
    potentials = db.query(
        Doctor.prescription_potential,
        func.count(Doctor.id)
    ).group_by(Doctor.prescription_potential).all()
    potential_distribution = {pot: count for pot, count in potentials}

    return {
        "kpis": {
            "total_doctors": total_doctors,
            "total_interactions": total_interactions,
            "positive_sentiment_rate": round(
                (sentiment_counts["Positive"] / max(total_interactions, 1)) * 100, 1
            )
        },
        "sentiments": sentiment_counts,
        "specialties": specialty_distribution,
        "products": product_counts,
        "potentials": potential_distribution
    }
