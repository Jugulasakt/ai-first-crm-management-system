from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.schemas.doctor import DoctorResponse, DoctorCreate, DoctorRecommendation
from app.repositories.doctor import DoctorRepository
from app.services.auth_service import get_current_user
from app.models.user import User

router = APIRouter(prefix="/doctors", tags=["Doctors"])

@router.get("/", response_model=List[DoctorResponse])
def get_doctors(
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    repo = DoctorRepository(db)
    return repo.list_doctors(skip=skip, limit=limit, search=search)

@router.get("/recommendations", response_model=List[DoctorRecommendation])
def get_doctor_recommendations(
    limit: int = 5,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # This executes our Doctor Recommendation Tool logic
    from app.langgraph_agent.tools import doctor_recommendation_tool
    recs = doctor_recommendation_tool(db, limit=limit)
    
    # Map raw recommendations to schema
    repo = DoctorRepository(db)
    result = []
    for r in recs:
        doc = repo.get_by_id(r["doctor_id"])
        if doc:
            result.append({
                "doctor": doc,
                "recommendation_reason": r["recommendation_reason"],
                "priority_rank": r["priority_rank"]
            })
    return result

@router.get("/{doctor_id}", response_model=DoctorResponse)
def get_doctor(
    doctor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    repo = DoctorRepository(db)
    doc = repo.get_by_id(doctor_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doc

@router.post("/", response_model=DoctorResponse, status_code=status.HTTP_201_CREATED)
def create_doctor(
    doctor_in: DoctorCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    repo = DoctorRepository(db)
    existing = repo.get_by_name_and_hospital(doctor_in.name, doctor_in.hospital)
    if existing:
        raise HTTPException(status_code=400, detail="Doctor at this hospital already exists")
    return repo.create(doctor_in)
