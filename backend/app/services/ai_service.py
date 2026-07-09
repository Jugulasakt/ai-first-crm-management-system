from sqlalchemy.orm import Session
from typing import Dict, Any, List, Optional
from langchain_core.messages import HumanMessage, AIMessage
from app.langgraph_agent.graph import compiled_graph
from app.langgraph_agent.tools import log_interaction_tool
from datetime import datetime

# Thread-safe in-memory session registry for CRM session contexts
# In production, this can be stored in a Redis cache or Database table
_chat_sessions: Dict[str, Dict[str, Any]] = {}

def get_or_create_session(session_id: str) -> Dict[str, Any]:
    if session_id not in _chat_sessions:
        _chat_sessions[session_id] = {
            "messages": [],
            "doctor_id": None,
            "crm_data": {
                "doctor_name": "",
                "hospital": "",
                "specialization": "",
                "meeting_date": datetime.utcnow().isoformat(),
                "meeting_time": "",
                "location": "",
                "purpose": "",
                "products_discussed": [],
                "competitor_products": [],
                "doctor_feedback": "",
                "doctor_sentiment": "Neutral",
                "next_follow_up_date": "",
                "follow_up_notes": "",
                "prescription_potential": "Medium",
                "priority": "Medium",
                "action_items": [],
                "meeting_summary": "",
                "representative_notes": ""
            },
            "missing_fields": ["doctor_name", "hospital", "products_discussed", "doctor_feedback"],
            "next_question": "Hello! I am your AI CRM Assistant. Let's log your doctor interaction. Which doctor did you meet today?",
            "agent_action": "ask_question",
            "recommendations": None,
            "summary_report": None,
            "reminder_report": None
        }
        # Seed the first welcome question into the messages log
        _chat_sessions[session_id]["messages"].append(
            AIMessage(content=_chat_sessions[session_id]["next_question"])
        )
    return _chat_sessions[session_id]

class AIService:
    @staticmethod
    def process_chat_message(session_id: str, message: str, user_id: int, db: Session) -> Dict[str, Any]:
        session = get_or_create_session(session_id)
        
        # 1. Add user message
        session["messages"].append(HumanMessage(content=message))
        
        # 2. Invoke LangGraph workflow with config context
        inputs = {
            "messages": session["messages"],
            "doctor_id": session["doctor_id"],
            "crm_data": session["crm_data"],
            "missing_fields": session["missing_fields"],
            "next_question": session["next_question"],
            "agent_action": session["agent_action"],
            "recommendations": session["recommendations"],
            "summary_report": session["summary_report"],
            "reminder_report": session["reminder_report"]
        }
        
        # Run graph passing session database and user context
        result = compiled_graph.invoke(
            inputs,
            config={"configurable": {"db": db, "user_id": user_id}}
        )
        
        # 3. Update session cache
        session["messages"] = list(result["messages"])
        session["crm_data"] = result["crm_data"]
        session["missing_fields"] = result["missing_fields"]
        session["next_question"] = result["next_question"]
        session["agent_action"] = result["agent_action"]
        session["recommendations"] = result["recommendations"]
        session["summary_report"] = result["summary_report"]
        session["reminder_report"] = result["reminder_report"]
        
        # 4. Handle completed/saved state post-verification
        save_result = None
        if result["agent_action"] == "saved" and session.get("agent_action") != "saved":
            # Append completion message to messages history if not already appended
            has_completion = any("Logged Successfully" in m.content for m in session["messages"] if isinstance(m, AIMessage))
            if not has_completion:
                summary_text = result["crm_data"].get("meeting_summary", "")
                followup_date = result["crm_data"].get("next_follow_up_date", "")
                if isinstance(followup_date, str) and followup_date:
                    followup_date = followup_date[:10]
                    
                completion_text = (
                    f"🎉 **Visit Logged Successfully!**\n\n"
                    f"I have extracted all fields and saved the visit record to the CRM database.\n\n"
                    f"**Summary:** {summary_text}\n\n"
                    f"**Follow-Up Date:** {followup_date or 'Not specified'}"
                )
                session["messages"].append(AIMessage(content=completion_text))
                session["agent_action"] = "saved"
                session["next_question"] = None
                
        # Convert langchain message list to serializeable dicts for frontend API
        serializable_messages = []
        for m in session["messages"]:
            role = "user" if isinstance(m, HumanMessage) else "assistant"
            serializable_messages.append({"role": role, "content": m.content})
            
        return {
            "messages": serializable_messages,
            "crm_data": session["crm_data"],
            "missing_fields": session["missing_fields"],
            "next_question": session["next_question"],
            "agent_action": session["agent_action"],
            "save_result": save_result
        }

    @staticmethod
    def get_session_history(session_id: str) -> Dict[str, Any]:
        session = get_or_create_session(session_id)
        serializable_messages = []
        for m in session["messages"]:
            role = "user" if isinstance(m, HumanMessage) else "assistant"
            serializable_messages.append({"role": role, "content": m.content})
            
        return {
            "messages": serializable_messages,
            "crm_data": session["crm_data"],
            "missing_fields": session["missing_fields"],
            "agent_action": session["agent_action"]
        }

    @staticmethod
    def reset_chat_session(session_id: str) -> None:
        if session_id in _chat_sessions:
            del _chat_sessions[session_id]
        get_or_create_session(session_id)
