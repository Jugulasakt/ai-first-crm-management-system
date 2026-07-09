from sqlalchemy import Column, Integer, String, Float, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class Doctor(Base):
    __tablename__ = "doctors"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), index=True, nullable=False)
    hospital = Column(String(150), index=True, nullable=False)
    specialization = Column(String(100), index=True, nullable=False)
    location = Column(String(200), nullable=True) # city or address
    potential_score = Column(Float, default=50.0) # 0 to 100
    distance_from_rep = Column(Float, default=0.0) # distance in kilometers
    prescription_potential = Column(String(50), default="Medium") # High, Medium, Low
    priority = Column(String(50), default="Medium") # High, Medium, Low
    last_meeting_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    interactions = relationship("Interaction", back_populates="doctor")
