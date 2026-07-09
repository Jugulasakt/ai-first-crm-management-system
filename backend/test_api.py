import sys
import os
from fastapi.testclient import TestClient
import json

# Add parent directory to path so app can be imported
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.main import app
from app.database import engine, Base, SessionLocal
from app.models.user import User
from app.models.doctor import Doctor
from app.models.interaction import Interaction

client = TestClient(app)

def setup_test_db():
    print("Setting up fresh test database...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    # Clean tables
    db.query(Interaction).delete()
    db.query(Doctor).delete()
    db.query(User).delete()
    db.commit()
    db.close()

def test_workflow():
    setup_test_db()
    
    # 1. Register User
    print("Testing /auth/register...")
    reg_res = client.post("/api/v1/auth/register", json={
        "username": "test_rep",
        "email": "test@rep.com",
        "password": "password123",
        "full_name": "Test Representative",
        "role": "sales_rep"
    })
    assert reg_res.status_code == 201, reg_res.text
    print("User Registration OK.")
    
    # 2. Login User
    print("Testing /auth/login...")
    login_res = client.post("/api/v1/auth/login", data={
        "username": "test_rep",
        "password": "password123"
    })
    assert login_res.status_code == 200, login_res.text
    token_data = login_res.json()
    token = token_data["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    print("User Login OK.")
    
    # 3. Create Doctor
    print("Testing /doctors creation...")
    doc_res = client.post("/api/v1/doctors/", headers=headers, json={
        "name": "Rajesh Kumar",
        "hospital": "Apollo Hospital",
        "specialization": "Cardiology",
        "location": "Metro Block A",
        "potential_score": 90.0,
        "distance_from_rep": 2.5,
        "prescription_potential": "High",
        "priority": "High"
    })
    assert doc_res.status_code == 201, doc_res.text
    doc_id = doc_res.json()["id"]
    print("Doctor Profile Registration OK.")
    
    # 4. Fetch Doctor Recommendations
    print("Testing /doctors/recommendations...")
    rec_res = client.get("/api/v1/doctors/recommendations", headers=headers)
    assert rec_res.status_code == 200, rec_res.text
    assert len(rec_res.json()) > 0
    print("Doctor Proximity Recommendations OK.")

    # 5. Test Conversational AI Chat Flow (LangGraph Mock Integration)
    print("Testing /ai/chat flow...")
    session_id = "test_session_123"
    
    # Send first message: "I met Dr. Kumar today."
    chat_res = client.post("/api/v1/ai/chat", headers=headers, json={
        "session_id": session_id,
        "message": "I met Dr. Kumar today."
    })
    assert chat_res.status_code == 200, chat_res.text
    state1 = chat_res.json()
    assert "Kumar" in state1["crm_data"]["doctor_name"]
    print("Chat Step 1 (Doctor Extraction) OK.")
    
    # Send second message: "Apollo Hospital."
    chat_res = client.post("/api/v1/ai/chat", headers=headers, json={
        "session_id": session_id,
        "message": "Apollo Hospital."
    })
    assert chat_res.status_code == 200, chat_res.text
    state2 = chat_res.json()
    assert state2["crm_data"]["hospital"] == "Apollo Hospital"
    print("Chat Step 2 (Hospital Extraction) OK.")

    # Send third message: "Discussed Lipitor and Ecosprin."
    chat_res = client.post("/api/v1/ai/chat", headers=headers, json={
        "session_id": session_id,
        "message": "Discussed Lipitor and Ecosprin."
    })
    assert chat_res.status_code == 200, chat_res.text
    state3 = chat_res.json()
    assert "Lipitor" in state3["crm_data"]["products_discussed"]
    print("Chat Step 3 (Products Discussed Extraction) OK.")

    # Send fourth message: "He responded positively and requested brochure details."
    chat_res = client.post("/api/v1/ai/chat", headers=headers, json={
        "session_id": session_id,
        "message": "He responded positively and requested brochure details."
    })
    assert chat_res.status_code == 200, chat_res.text
    state4 = chat_res.json()
    
    # Check that saving tool was executed automatically
    assert state4["agent_action"] == "saved"
    print("Chat Step 4 (Complete Form & Log to DB) OK.")
    
    # 6. Fetch Interaction History List
    print("Testing /interactions list...")
    list_res = client.get("/api/v1/interactions/", headers=headers)
    assert list_res.status_code == 200, list_res.text
    assert len(list_res.json()) > 0
    print("Fetch Log History list OK.")
    
    print("\nALL BACKEND API AND LANGGRAPH TESTS COMPLETED SUCCESSFULLY!")

if __name__ == "__main__":
    test_workflow()
