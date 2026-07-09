from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class Interaction(Base):
    __tablename__ = "interactions"
    
    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False)
    created_by = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    
    # Core Meeting Info
    meeting_date = Column(DateTime, default=datetime.utcnow)
    meeting_time = Column(String(50), nullable=True) # e.g. "14:30"
    location = Column(String(200), nullable=True)
    purpose = Column(String(250), nullable=True)
    
    # Discussion Content
    products_discussed = Column(Text, nullable=True) # JSON list serialized to text
    competitor_products = Column(Text, nullable=True) # JSON list serialized to text
    doctor_feedback = Column(Text, nullable=True)
    doctor_sentiment = Column(String(50), nullable=True) # Positive, Neutral, Negative
    
    # Follow Ups & Predictions
    next_follow_up_date = Column(DateTime, nullable=True)
    follow_up_notes = Column(Text, nullable=True)
    prescription_potential = Column(String(50), nullable=True) # High, Medium, Low
    priority = Column(String(50), nullable=True) # High, Medium, Low
    
    # Output Summarizations
    action_items = Column(Text, nullable=True) # JSON list serialized to text
    meeting_summary = Column(Text, nullable=True)
    representative_notes = Column(Text, nullable=True)
    
    # Status
    status = Column(String(50), default="Submitted") # Draft, Submitted
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    doctor = relationship("Doctor", back_populates="interactions")
    creator = relationship("User", back_populates="interactions")
    history = relationship("InteractionHistory", back_populates="interaction", cascade="all, delete-orphan")
    reminders = relationship("FollowUp", back_populates="interaction", cascade="all, delete-orphan")

class InteractionHistory(Base):
    __tablename__ = "interaction_histories"
    
    id = Column(Integer, primary_key=True, index=True)
    interaction_id = Column(Integer, ForeignKey("interactions.id", ondelete="CASCADE"), nullable=False)
    changed_fields = Column(Text, nullable=False) # JSON object of changes e.g. {"feedback": {"old": "...", "new": "..."}}
    modified_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    modified_at = Column(DateTime, default=datetime.utcnow)
    
    interaction = relationship("Interaction", back_populates="history")

class FollowUp(Base):
    __tablename__ = "follow_ups"
    
    id = Column(Integer, primary_key=True, index=True)
    interaction_id = Column(Integer, ForeignKey("interactions.id", ondelete="CASCADE"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False)
    reminder_date = Column(DateTime, nullable=False)
    email_content = Column(Text, nullable=True)
    status = Column(String(50), default="Pending") # Pending, Sent
    scheduled_at = Column(DateTime, default=datetime.utcnow)
    
    interaction = relationship("Interaction", back_populates="reminders")
