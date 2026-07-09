from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.schemas.interaction import InteractionResponse, InteractionCreate, InteractionUpdate, FollowUpResponse
from app.repositories.interaction import InteractionRepository
from app.services.auth_service import get_current_user
from app.models.user import User

router = APIRouter(prefix="/interactions", tags=["Interactions"])

@router.get("/", response_model=List[InteractionResponse])
def get_interactions(
    doctor_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    repo = InteractionRepository(db)
    return repo.list_interactions(doctor_id=doctor_id, skip=skip, limit=limit)

@router.get("/followups", response_model=List[FollowUpResponse])
def get_followups(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    repo = InteractionRepository(db)
    return repo.list_follow_ups()

@router.get("/{interaction_id}", response_model=InteractionResponse)
def get_interaction(
    interaction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    repo = InteractionRepository(db)
    interaction = repo.get_by_id(interaction_id)
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return interaction

@router.post("/", response_model=InteractionResponse, status_code=status.HTTP_201_CREATED)
def create_interaction(
    interaction_in: InteractionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # This matches Method 1: logging via structured form
    repo = InteractionRepository(db)
    interaction = repo.create(interaction_in, creator_id=current_user.id)
    
    # Generate follow-up reminders and emails automatically
    from app.langgraph_agent.tools import follow_up_reminder_tool
    crm_data_dict = interaction_in.model_dump()
    
    # Retrieve Doctor name for email content formatting
    from app.repositories.doctor import DoctorRepository
    doc_repo = DoctorRepository(db)
    doc = doc_repo.get_by_id(interaction_in.doctor_id)
    crm_data_dict["doctor_name"] = doc.name if doc else "Doctor"
    
    reminder_data = follow_up_reminder_tool(crm_data_dict)
    
    repo.add_follow_up(
        interaction_id=interaction.id,
        doctor_id=interaction.doctor_id,
        reminder_date=interaction.next_follow_up_date,
        email_content=reminder_data["email_body"]
    )
    
    # Reload with relations loaded
    return repo.get_by_id(interaction.id)

@router.put("/{interaction_id}", response_model=InteractionResponse)
def edit_interaction(
    interaction_id: int,
    interaction_in: InteractionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # This implements Edit Interaction Tool with Audit History logging
    from app.langgraph_agent.tools import edit_interaction_tool
    
    # Convert incoming schema to non-none update dictionary
    updates = interaction_in.model_dump(exclude_unset=True)
    
    result = edit_interaction_tool(
        interaction_id=interaction_id,
        updated_fields=updates,
        modifier_id=current_user.id,
        db=db
    )
    
    if result["status"] == "error":
        raise HTTPException(status_code=404, detail=result["message"])
        
    repo = InteractionRepository(db)
    return repo.get_by_id(interaction_id)
