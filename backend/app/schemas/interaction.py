from pydantic import BaseModel, field_validator
from datetime import datetime
from typing import List, Optional, Any, Dict
import json

class InteractionBase(BaseModel):
    doctor_id: int
    meeting_date: Optional[datetime] = None
    meeting_time: Optional[str] = None
    location: Optional[str] = None
    purpose: Optional[str] = None
    
    # Products and competitors can be list of strings
    products_discussed: List[str] = []
    competitor_products: List[str] = []
    
    doctor_feedback: Optional[str] = None
    doctor_sentiment: Optional[str] = "Neutral"
    
    next_follow_up_date: Optional[datetime] = None
    follow_up_notes: Optional[str] = None
    prescription_potential: Optional[str] = "Medium"
    priority: Optional[str] = "Medium"
    
    action_items: List[str] = []
    meeting_summary: Optional[str] = None
    representative_notes: Optional[str] = None
    status: Optional[str] = "Submitted"

class InteractionCreate(InteractionBase):
    pass

class InteractionUpdate(BaseModel):
    meeting_date: Optional[datetime] = None
    meeting_time: Optional[str] = None
    location: Optional[str] = None
    purpose: Optional[str] = None
    products_discussed: Optional[List[str]] = None
    competitor_products: Optional[List[str]] = None
    doctor_feedback: Optional[str] = None
    doctor_sentiment: Optional[str] = None
    next_follow_up_date: Optional[datetime] = None
    follow_up_notes: Optional[str] = None
    prescription_potential: Optional[str] = None
    priority: Optional[str] = None
    action_items: Optional[List[str]] = None
    meeting_summary: Optional[str] = None
    representative_notes: Optional[str] = None
    status: Optional[str] = None

class InteractionHistoryResponse(BaseModel):
    id: int
    interaction_id: int
    changed_fields: Dict[str, Any]
    modified_by: int
    modified_at: datetime

    @field_validator('changed_fields', mode='before')
    @classmethod
    def parse_changed_fields(cls, v):
        if isinstance(v, str):
            try:
                return json.loads(v)
            except:
                return {}
        return v

    class Config:
        from_attributes = True

class FollowUpResponse(BaseModel):
    id: int
    interaction_id: int
    doctor_id: int
    reminder_date: datetime
    email_content: Optional[str]
    status: str
    scheduled_at: datetime

    class Config:
        from_attributes = True

class InteractionResponse(BaseModel):
    id: int
    doctor_id: int
    created_by: int
    meeting_date: datetime
    meeting_time: Optional[str]
    location: Optional[str]
    purpose: Optional[str]
    products_discussed: List[str] = []
    competitor_products: List[str] = []
    doctor_feedback: Optional[str]
    doctor_sentiment: Optional[str]
    next_follow_up_date: Optional[datetime]
    follow_up_notes: Optional[str]
    prescription_potential: Optional[str]
    priority: Optional[str]
    action_items: List[str] = []
    meeting_summary: Optional[str]
    representative_notes: Optional[str]
    status: str
    created_at: datetime
    updated_at: datetime
    
    # Nested relations
    history: List[InteractionHistoryResponse] = []
    reminders: List[FollowUpResponse] = []

    @field_validator('products_discussed', 'competitor_products', 'action_items', mode='before')
    @classmethod
    def parse_json_lists(cls, v):
        if isinstance(v, str):
            try:
                return json.loads(v)
            except Exception:
                return []
        return v or []

    class Config:
        from_attributes = True
