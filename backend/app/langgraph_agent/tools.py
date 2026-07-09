# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import json
from typing import Dict, Any, List, Optional
from app.repositories.doctor import DoctorRepository
from app.repositories.interaction import InteractionRepository
from app.schemas.doctor import DoctorCreate
from app.schemas.interaction import InteractionCreate, InteractionUpdate

# 1. Log Interaction Tool
def log_interaction_tool(crm_data: Dict[str, Any], creator_id: int, db: Session) -> Dict[str, Any]:
    """Logs the interaction details into the database after validation."""
    doctor_repo = DoctorRepository(db)
    interaction_repo = InteractionRepository(db)
    
    # 1. Check if doctor exists, else try to create one or match name
    doc_name = crm_data.get("doctor_name", "Unknown Doctor")
    hospital = crm_data.get("hospital", "Unknown Hospital")
    specialization = crm_data.get("specialization", "General Medicine")
    location = crm_data.get("location", "Not Specified")
    
    doctor = doctor_repo.get_by_name_and_hospital(doc_name, hospital)
    if not doctor:
        # Create a new doctor record dynamically if not found
        doctor_in = DoctorCreate(
            name=doc_name,
            hospital=hospital,
            specialization=specialization,
            location=location,
            potential_score=float(crm_data.get("prescription_potential_score", 50.0)),
            distance_from_rep=float(crm_data.get("distance", 5.0)),
            prescription_potential=crm_data.get("prescription_potential", "Medium"),
            priority=crm_data.get("priority", "Medium")
        )
        doctor = doctor_repo.create(doctor_in)
        
    # Update doctor's last meeting date
    meeting_date_val = crm_data.get("meeting_date", datetime.utcnow())
    if isinstance(meeting_date_val, str):
        try:
            meeting_date_val = datetime.fromisoformat(meeting_date_val.replace('Z', ''))
        except:
            meeting_date_val = datetime.utcnow()
    doctor.last_meeting_date = meeting_date_val
    db.commit()
    
    # 2. Extract values for interaction log
    products = crm_data.get("products_discussed", [])
    if isinstance(products, str):
        products = [p.strip() for p in products.split(",") if p.strip()]
        
    comp_products = crm_data.get("competitor_products", [])
    if isinstance(comp_products, str):
        comp_products = [p.strip() for p in comp_products.split(",") if p.strip()]
        
    action_items = crm_data.get("action_items", [])
    if isinstance(action_items, str):
        action_items = [a.strip() for a in action_items.split(",") if a.strip()]

    # Auto-compile meeting summary and actions if missing in the payload
    meeting_sum = crm_data.get("meeting_summary", "")
    if not meeting_sum:
        summary_data = meeting_summary_tool(crm_data)
        meeting_sum = summary_data["meeting_summary"]
        if not action_items:
            action_items = summary_data["action_items"]

    # Parse next follow up date
    next_follow_up = crm_data.get("next_follow_up_date")
    if isinstance(next_follow_up, str) and next_follow_up:
        try:
            next_follow_up = datetime.fromisoformat(next_follow_up.replace('Z', ''))
        except:
            next_follow_up = datetime.utcnow() + timedelta(days=14)
    elif not next_follow_up:
        next_follow_up = datetime.utcnow() + timedelta(days=14)

    interaction_in = InteractionCreate(
        doctor_id=doctor.id,
        meeting_date=meeting_date_val,
        meeting_time=crm_data.get("meeting_time", "10:00 AM"),
        location=crm_data.get("location", doctor.location),
        purpose=crm_data.get("purpose", "Regular HCP Visit"),
        products_discussed=products,
        competitor_products=comp_products,
        doctor_feedback=crm_data.get("doctor_feedback", "No feedback recorded"),
        doctor_sentiment=crm_data.get("doctor_sentiment", "Neutral"),
        next_follow_up_date=next_follow_up,
        follow_up_notes=crm_data.get("follow_up_notes", "Standard follow up visit"),
        prescription_potential=crm_data.get("prescription_potential", "Medium"),
        priority=crm_data.get("priority", "Medium"),
        action_items=action_items,
        meeting_summary=meeting_sum,
        representative_notes=crm_data.get("representative_notes", ""),
        status="Submitted"
    )
    
    interaction = interaction_repo.create(interaction_in, creator_id)
    
    # Create the follow up reminder row
    reminder_content = f"Hi {doctor.name},\n\nHope you are doing well. This is a follow-up regarding our meeting on {interaction.meeting_time} regarding {', '.join(products)}. {crm_data.get('follow_up_notes', '')}\n\nBest regards,\nCRM Agent"
    interaction_repo.add_follow_up(
        interaction_id=interaction.id,
        doctor_id=doctor.id,
        reminder_date=next_follow_up,
        email_content=reminder_content
    )
    
    return {
        "status": "success",
        "interaction_id": interaction.id,
        "doctor_id": doctor.id,
        "message": f"Successfully logged interaction {interaction.id} for Dr. {doctor.name}"
    }

# 2. Edit Interaction Tool
def edit_interaction_tool(interaction_id: int, updated_fields: Dict[str, Any], modifier_id: int, db: Session) -> Dict[str, Any]:
    """Modifies the interaction fields and generates an audit log entry."""
    interaction_repo = InteractionRepository(db)
    interaction = interaction_repo.get_by_id(interaction_id)
    
    if not interaction:
        return {"status": "error", "message": f"Interaction {interaction_id} not found"}
        
    # Translate incoming fields to schema update
    update_data = InteractionUpdate(**updated_fields)
    updated_interaction = interaction_repo.update(interaction, update_data, modifier_id)
    
    return {
        "status": "success",
        "interaction_id": updated_interaction.id,
        "message": f"Successfully updated interaction {updated_interaction.id} and logged changes in audit history."
    }

# 3. Doctor Recommendation Tool
def doctor_recommendation_tool(db: Session, limit: int = 5) -> List[Dict[str, Any]]:
    """Analyzes and recommends doctors based on priority, distance, potential score, and date of last visit."""
    doctor_repo = DoctorRepository(db)
    doctors = doctor_repo.get_recommendations(limit=limit)
    
    recs = []
    for rank, doc in enumerate(doctors, start=1):
        reason = f"Dr. {doc.name} (Specialty: {doc.specialization}) at {doc.hospital} has a high prescription potential score of {doc.potential_score}. "
        if doc.distance_from_rep < 5:
            reason += f"Conveniently close by ({doc.distance_from_rep} km). "
        if doc.last_meeting_date:
            days_ago = (datetime.utcnow() - doc.last_meeting_date).days
            if days_ago > 30:
                reason += f"It has been {days_ago} days since your last meeting."
        else:
            reason += "No past visits recorded, perfect for an introduction."
            
        recs.append({
            "priority_rank": rank,
            "doctor_id": doc.id,
            "name": doc.name,
            "hospital": doc.hospital,
            "specialization": doc.specialization,
            "location": doc.location,
            "distance": doc.distance_from_rep,
            "potential_score": doc.potential_score,
            "recommendation_reason": reason
        })
        
    return recs

# 4. Meeting Summary Tool
def meeting_summary_tool(crm_data: Dict[str, Any], chat_history: str = "") -> Dict[str, Any]:
    """Generates a professional meeting summary, action items, doctor feedback, and sentiment details."""
    doc_name = crm_data.get("doctor_name", "the doctor")
    products = crm_data.get("products_discussed", [])
    if isinstance(products, list):
        products = ", ".join(products)
    
    feedback = crm_data.get("doctor_feedback", "Discussed product catalog and efficacy.")
    sentiment = crm_data.get("doctor_sentiment", "Neutral")
    
    # Short concise meeting summary
    summary = f"Discussed {products or 'portfolio'} with Dr. {doc_name}. Sentiment: {sentiment}."
    
    actions = [
        f"Send clinical trial studies of {products or 'products'} to Dr. {doc_name}.",
        f"Schedule follow-up visit on {crm_data.get('next_follow_up_date', 'scheduled date')}."
    ]
    
    return {
        "meeting_summary": summary,
        "action_items": actions,
        "doctor_mood": sentiment,
        "feedback_points": [feedback]
    }

# 5. Follow-up Reminder Tool
def follow_up_reminder_tool(crm_data: Dict[str, Any]) -> Dict[str, Any]:
    """Drafts customized follow-up emails and notification alerts."""
    doc_name = crm_data.get("doctor_name", "Doctor")
    products = crm_data.get("products_discussed", [])
    if isinstance(products, list):
        products = ", ".join(products)
        
    follow_up_date = crm_data.get("next_follow_up_date", "our next meeting")
    notes = crm_data.get("follow_up_notes", "Standard follow up regarding clinical efficacy.")
    
    email_body = (
        f"Dear Dr. {doc_name},\n\n"
        f"Thank you for taking the time to meet with me. I appreciate your feedback regarding "
        f"{products or 'our therapeutics'}. As discussed, I am writing to follow up with details on "
        f"{notes}.\n\n"
        f"I will check in again around {follow_up_date} to see if you have any questions or require further samples.\n\n"
        f"Best regards,\n"
        f"Pharmaceutical Sales Representative"
    )
    
    notification_alert = f"Reminder: Follow up with Dr. {doc_name} regarding {products or 'visit'} by {follow_up_date}."
    
    return {
        "reminder_date": follow_up_date,
        "email_subject": f"Follow-up: Discussion regarding {products or 'Therapeutics'}",
        "email_body": email_body,
        "notification_alert": notification_alert
    }

# Bonus Tool 1: Doctor Search Tool
def doctor_search_tool(query: str, db: Session) -> List[Dict[str, Any]]:
    """Searches doctors in the database by specialization, hospital, or name."""
    repo = DoctorRepository(db)
    docs = repo.list_doctors(search=query)
    return [
        {
            "id": doc.id,
            "name": doc.name,
            "hospital": doc.hospital,
            "specialization": doc.specialization,
            "location": doc.location,
            "potential_score": doc.potential_score,
            "priority": doc.priority
        }
        for doc in docs
    ]

# Bonus Tool 2: Product Knowledge Tool
def product_knowledge_tool(product_name: str) -> Dict[str, Any]:
    """Retrieves key clinical studies, FDA approvals, and dosage indications for drugs."""
    products_db = {
        "lipitor": {
            "name": "Lipitor (Atorvastatin Calcium)",
            "class": "Statin (HMG-CoA reductase inhibitor)",
            "indications": "Hypercholesterolemia, cardiovascular disease prevention.",
            "dosage": "10 mg to 80 mg once daily.",
            "clinical_trials": "CARDS study showed 37% reduction in major cardiovascular events.",
            "competitors": "Crestor (Rosuvastatin), Zocor (Simvastatin)."
        },
        "ecosprin": {
            "name": "Ecosprin (Aspirin)",
            "class": "Antiplatelet / NSAID",
            "indications": "Prevention of myocardial infarction and ischemic stroke.",
            "dosage": "75 mg to 150 mg daily.",
            "clinical_trials": "ISIS-2 trial demonstrated significant reduction in cardiovascular mortality.",
            "competitors": "Plavix (Clopidogrel)."
        },
        "crestor": {
            "name": "Crestor (Rosuvastatin)",
            "class": "Statin",
            "indications": "Lipid reduction, cardiovascular risk reduction.",
            "dosage": "5 mg to 40 mg once daily.",
            "clinical_trials": "JUPITER trial showed a 44% reduction in first cardiovascular events.",
            "competitors": "Lipitor (Atorvastatin)."
        }
    }
    key = product_name.lower().strip()
    return products_db.get(key, {
        "name": product_name,
        "class": "Pharmaceutical Therapeutic Product",
        "indications": "Refer to official FDA package insert.",
        "dosage": "As directed by physician.",
        "clinical_trials": "Standard Phase III clinical evaluations completed.",
        "competitors": "Generic alternatives available."
    })


# --- LangGraph Tool-Calling Registrations ---
from langchain_core.tools import tool
from langchain_core.runnables import RunnableConfig

@tool
def validate_data(crm_data: Dict[str, Any]) -> str:
    """Validates the interaction data and returns the missing required fields.
    Required fields: doctor_name, hospital, products_discussed, doctor_feedback.
    Always validate the interaction details before attempting to save/log it.
    """
    mandatory = ["doctor_name", "hospital", "products_discussed", "doctor_feedback"]
    missing = []
    for field in mandatory:
        val = crm_data.get(field)
        if not val:
            missing.append(field)
        elif isinstance(val, list) and len(val) == 0:
            missing.append(field)
            
    status = "valid" if not missing else "invalid"
    return json.dumps({
        "status": status,
        "missing_fields": missing,
        "validation_message": "All mandatory fields are present." if status == "valid" else f"Missing fields: {', '.join(missing)}"
    })

@tool
def search_hcp_database(query: str, config: RunnableConfig) -> str:
    """Searches doctors/HCPs in the database by specialization, hospital, or name.
    Use this to look up a doctor's correct name, specialization, or hospital.
    """
    db = config["configurable"].get("db")
    if not db:
        return json.dumps({"error": "No database session in config"})
    from app.repositories.doctor import DoctorRepository
    repo = DoctorRepository(db)
    docs = repo.list_doctors(search=query)
    results = [
        {
            "id": doc.id,
            "name": doc.name,
            "hospital": doc.hospital,
            "specialization": doc.specialization,
            "location": doc.location,
            "potential_score": doc.potential_score,
            "priority": doc.priority
        }
        for doc in docs
    ]
    return json.dumps({"doctors": results})

@tool
def log_interaction(crm_data: Dict[str, Any], config: RunnableConfig) -> str:
    """Logs the interaction details into the database and schedules follow-up alerts.
    Only call this when the validation is successful (i.e. validate_data has no missing fields).
    """
    db = config["configurable"].get("db")
    creator_id = config["configurable"].get("user_id")
    if not db or not creator_id:
        return json.dumps({"status": "error", "message": "Database session or user credentials missing in config"})
        
    try:
        res = log_interaction_tool(crm_data, creator_id, db)
        return json.dumps(res)
    except Exception as e:
        return json.dumps({"status": "error", "message": str(e)})

@tool
def edit_interaction(interaction_id: int, updated_fields: Dict[str, Any], config: RunnableConfig) -> str:
    """Modifies specific fields of an existing interaction log in the database.
    Updates the visit record and logs an entry in the audit history.
    """
    db = config["configurable"].get("db")
    modifier_id = config["configurable"].get("user_id")
    if not db or not modifier_id:
        return json.dumps({"status": "error", "message": "Database session or user credentials missing in config"})
        
    try:
        res = edit_interaction_tool(interaction_id, updated_fields, modifier_id, db)
        return json.dumps(res)
    except Exception as e:
        return json.dumps({"status": "error", "message": str(e)})

@tool
def schedule_followup(crm_data: Dict[str, Any]) -> str:
    """Schedules a follow-up reminder and drafts a follow-up email.
    Arguments: crm_data containing doctor_name, products_discussed, and next_follow_up_date.
    """
    try:
        res = follow_up_reminder_tool(crm_data)
        return json.dumps(res)
    except Exception as e:
        return json.dumps({"status": "error", "message": str(e)})

