import re
import json
import uuid
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from langchain_core.messages import AIMessage, SystemMessage, ToolMessage  # pyrefly: ignore[missing-import]
from langchain_groq import ChatGroq  # pyrefly: ignore[missing-import]
from app.config import settings
from app.langgraph_agent.state import AgentState
from app.langgraph_agent.tools import (
    validate_data,
    search_hcp_database,
    log_interaction,
    edit_interaction,
    schedule_followup,
    meeting_summary_tool
)

# Initialize LLM if Groq key is present
llm = None
if settings.GROQ_API_KEY:
    try:
        llm = ChatGroq(
            temperature=0.1,
            groq_api_key=settings.GROQ_API_KEY,
            model_name=settings.PRIMARY_MODEL
        )
    except Exception as e:
        print(f"Failed to initialize ChatGroq: {e}. Using mock rules engine.")

# Bind tools to the LLM
tools = [validate_data, search_hcp_database, log_interaction, edit_interaction, schedule_followup]
llm_with_tools = None
if llm is not None:
    llm_with_tools = llm.bind_tools(tools)

def check_use_llm() -> bool:
    return llm_with_tools is not None

# --- Mock Regex / Rule Engine for entity extraction fallback ---
def rule_based_extract(text: str, history: List[Any], current_crm: Dict[str, Any]) -> Dict[str, Any]:
    crm = current_crm.copy()
    
    # Clean text
    text_lower = text.lower()
    
    # 1. Doctor Name
    doc_match = re.search(r'(?:dr\.|doctor)\s+([a-zA-Z]+)', text, re.IGNORECASE)
    if doc_match:
        crm["doctor_name"] = f"Dr. {doc_match.group(1).title()}"
    elif "kumar" in text_lower:
        crm["doctor_name"] = "Dr. Kumar"
    elif "sharma" in text_lower:
        crm["doctor_name"] = "Dr. Sharma"
    elif "smith" in text_lower:
        crm["doctor_name"] = "Dr. Smith"
    elif "john" in text_lower:
        crm["doctor_name"] = "Dr. John"
        
    # 2. Hospital
    hosp_match = re.search(r'([a-zA-Z0-9\s]+(?:hospital|clinic|care center|medical center|nursing home))', text, re.IGNORECASE)
    if hosp_match:
        crm["hospital"] = hosp_match.group(1).strip().title()
    elif "apollo" in text_lower:
        crm["hospital"] = "Apollo Hospital"
    elif "max" in text_lower:
        crm["hospital"] = "Max Healthcare"
    elif "fortis" in text_lower:
        crm["hospital"] = "Fortis Hospital"
        
    # 3. Specialization
    if any(k in text_lower for k in ["cardio", "heart", "cardiologist"]):
        crm["specialization"] = "Cardiology"
    elif any(k in text_lower for k in ["diabet", "endo", "endocrinologist"]):
        crm["specialization"] = "Endocrinology"
    elif any(k in text_lower for k in ["neuro", "neurologist"]):
        crm["specialization"] = "Neurology"
    elif any(k in text_lower for k in ["pediatric", "child", "pediatrician"]):
        crm["specialization"] = "Pediatrics"
    elif "specialization" not in crm:
        crm["specialization"] = "General Medicine"
        
    # 4. Products discussed
    products = crm.get("products_discussed", [])
    if isinstance(products, str):
        products = [p.strip() for p in products.split(",") if p.strip()]
    
    known_products = ["lipitor", "ecosprin", "crestor", "plavix", "metformin", "januvia", "aspirin"]
    for kp in known_products:
        if kp in text_lower and kp.title() not in products:
            products.append(kp.title())
    crm["products_discussed"] = products
    
    # 5. Competitor products
    comps = crm.get("competitor_products", [])
    known_comps = ["zocor", "lipgard", "crestor-g", "clopilet", "glycomet"]
    for kc in known_comps:
        if kc in text_lower and kc.title() not in comps:
            comps.append(kc.title())
    crm["competitor_products"] = comps

    # 6. Sentiment & Feedback
    positive_words = ["good", "happy", "interested", "receptive", "positive", "prescribe", "impressed", "great", "nice"]
    negative_words = ["unhappy", "angry", "bad", "refused", "disinterested", "negative", "expensive", "concern", "complained"]
    
    if any(w in text_lower for w in positive_words):
        crm["doctor_sentiment"] = "Positive"
        crm["doctor_feedback"] = text
    elif any(w in text_lower for w in negative_words):
        crm["doctor_sentiment"] = "Negative"
        crm["doctor_feedback"] = text
    elif "doctor_sentiment" not in crm:
        crm["doctor_sentiment"] = "Neutral"
        
    if text and len(text) > 10:
        last_question = history[-1].content.lower() if history else ""
        if "respond" in last_question or "feedback" in last_question or "sentiment" in last_question or len(products) > 0:
            crm["doctor_feedback"] = text
            
    # 7. Follow up
    if "follow up" in text_lower or "next week" in text_lower or "monday" in text_lower:
        crm["follow_up_notes"] = f"Follow up discussion based on visit: {text}"
        crm["next_follow_up_date"] = (datetime.utcnow() + timedelta(days=14)).isoformat()
        
    # Standard field defaults
    if "meeting_date" not in crm:
        crm["meeting_date"] = datetime.utcnow().isoformat()
    if "meeting_time" not in crm:
        crm["meeting_time"] = "11:00 AM"
    if "location" not in crm:
        crm["location"] = crm.get("hospital", "Clinic")
    if "purpose" not in crm:
        crm["purpose"] = "Regular HCP Detail Call"
    if "prescription_potential" not in crm:
        crm["prescription_potential"] = "Medium"
    if "priority" not in crm:
        crm["priority"] = "Medium"
        
    return crm

# --- LangGraph Mock Agent Node Fallback ---
def mock_agent_node(state: AgentState) -> Dict[str, Any]:
    messages = state.get("messages", [])
    if not messages:
        return {}
    
    last_msg = messages[-1]
    
    # If the last message is a ToolMessage, the tools have already run.
    # We should stop calling tools and output a text reply.
    if isinstance(last_msg, ToolMessage) or last_msg.__class__.__name__ == "ToolMessage":
        missing = state.get("missing_fields", [])
        if missing:
            # We return a text response that lets the follow-up generator prompt the user
            return {"messages": [AIMessage(content="Let me check what else we need.")]}
        else:
            return {"messages": [AIMessage(content="All details have been logged successfully!")]}

    # Otherwise, it's a new human message. We parse and call tools.
    last_msg_content = last_msg.content
    last_msg_lower = last_msg_content.lower()
    
    tool_calls = []
    ai_content = ""
    crm_data = state.get("crm_data", {}).copy()
    
    # 1. User wants to search doctor catalog
    if any(k in last_msg_lower for k in ["search", "find doctor", "look up"]):
        query = last_msg_lower.replace("search", "").replace("find", "").replace("look up", "").strip()
        call_id = f"call_{uuid.uuid4().hex[:8]}"
        tool_calls.append({
            "name": "search_hcp_database",
            "args": {"query": query or "Cardiology"},
            "id": call_id
        })
        ai_content = f"Searching database for doctor '{query or 'Cardiology'}'..."
        
    # 2. User correction (Edit interaction)
    elif any(k in last_msg_lower for k in ["actually", "correction", "change", "update", "instead of"]):
        extracted_crm = rule_based_extract(last_msg_content, messages[:-1], crm_data)
        call_id = f"call_{uuid.uuid4().hex[:8]}"
        
        # Identify changes
        changes = {}
        for k, v in extracted_crm.items():
            if crm_data.get(k) != v:
                changes[k] = v
                
        tool_calls.append({
            "name": "edit_interaction",
            "args": {
                "interaction_id": crm_data.get("interaction_id", 1),
                "updated_fields": changes
            },
            "id": call_id
        })
        ai_content = "Applying user correction to the interaction fields..."
        
    # 3. Regular logging
    else:
        # Run rule-based extraction
        extracted_crm = rule_based_extract(last_msg_content, messages[:-1], crm_data)
        call_id_val = f"call_val_{uuid.uuid4().hex[:8]}"
        tool_calls.append({
            "name": "validate_data",
            "args": {"crm_data": extracted_crm},
            "id": call_id_val
        })
        
        # Verify required fields
        missing_fields = []
        mandatory = ["doctor_name", "hospital", "products_discussed", "doctor_feedback"]
        for field in mandatory:
            val = extracted_crm.get(field)
            if not val or (isinstance(val, list) and len(val) == 0):
                missing_fields.append(field)
                
        if not missing_fields:
            # All valid! Let's log it
            call_id_log = f"call_log_{uuid.uuid4().hex[:8]}"
            tool_calls.append({
                "name": "log_interaction",
                "args": {"crm_data": extracted_crm},
                "id": call_id_log
            })
            
            # Also schedule followup reminder
            call_id_follow = f"call_follow_{uuid.uuid4().hex[:8]}"
            tool_calls.append({
                "name": "schedule_followup",
                "args": {"crm_data": extracted_crm},
                "id": call_id_follow
            })
            ai_content = "Extracted all required details successfully. Logging interaction and scheduling follow-ups..."
        else:
            ai_content = f"Validating details. Missing: {', '.join(missing_fields)}."

    ai_message = AIMessage(content=ai_content, tool_calls=tool_calls)
    return {"messages": [ai_message]}

# --- Main LangGraph Agent Node ---
def agent_node(state: AgentState) -> Dict[str, Any]:
    """The Agent node: determines whether to call a tool or reply conversationally."""
    messages = state.get("messages", [])
    
    if check_use_llm():
        system_prompt = (
            "You are a professional Medical CRM AI Assistant. You help sales representatives log doctor visits.\n"
            "Your job is to orchestrate the visit logging workflow by calling tools when appropriate:\n"
            "1. Call `search_hcp_database` to look up a doctor's name, specialization, or hospital details.\n"
            "2. Call `validate_data` to check if you have all required fields (doctor_name, hospital, products_discussed, doctor_feedback) before saving.\n"
            "3. Call `log_interaction` to save the visit details once they are complete and verified.\n"
            "4. Call `edit_interaction` if the user corrects any fields (e.g. 'Actually Dr. Smith was Neutral instead of Positive').\n"
            "5. Call `schedule_followup` if the user asks to schedule a follow-up or when finalizing the meeting.\n"
            "Always call tools to process form details. If details are missing, conversationally ask the representative for them. "
            "Be concise and polite."
        )
        
        input_messages = [SystemMessage(content=system_prompt)] + list(messages)
        response = llm_with_tools.invoke(input_messages)
        return {"messages": [response]}
    else:
        return mock_agent_node(state)

# --- State Updater Node ---
def state_updater_node(state: AgentState) -> Dict[str, Any]:
    """Inspects recent tool calls and outputs to merge form state into crm_data and missing_fields."""
    messages = state.get("messages", [])
    crm_data = state.get("crm_data", {}).copy()
    missing_fields = state.get("missing_fields", [])
    agent_action = state.get("agent_action", "ask_question")
    
    # Iterate through messages chronologically to extract crm_data from tool calls
    for msg in messages:
        if hasattr(msg, "tool_calls") and msg.tool_calls:
            for tc in msg.tool_calls:
                args = tc.get("args", {})
                
                # Extract details from validate_data or log_interaction crm_data parameter
                if "crm_data" in args and isinstance(args["crm_data"], dict):
                    for k, v in args["crm_data"].items():
                        if v is not None:
                            crm_data[k] = v
                            
                # Extract details from edit_interaction updated_fields parameter
                if tc["name"] == "edit_interaction" and "updated_fields" in args and isinstance(args["updated_fields"], dict):
                    for k, v in args["updated_fields"].items():
                        if v is not None:
                            crm_data[k] = v
                            
                # Set doctor sentiment if present in crm_data
                if "doctor_sentiment" in crm_data:
                    pass

        # Parse ToolMessage results
        if isinstance(msg, ToolMessage):
            try:
                res = json.loads(msg.content)
                if isinstance(res, dict):
                    if "missing_fields" in res:
                        missing_fields = res["missing_fields"]
                    if "status" in res and res["status"] == "success":
                        if "interaction_id" in res:
                            crm_data["interaction_id"] = res["interaction_id"]
                            agent_action = "saved"
            except:
                pass
                
    # Compile meeting summary if form is valid and complete
    if not missing_fields and crm_data.get("doctor_name") and crm_data.get("hospital"):
        # Auto summarize
        summary_data = meeting_summary_tool(crm_data)
        crm_data["meeting_summary"] = summary_data["meeting_summary"]
        crm_data["action_items"] = summary_data["action_items"]
        if agent_action != "saved":
            agent_action = "confirm_save"
            
    return {
        "crm_data": crm_data,
        "missing_fields": missing_fields,
        "agent_action": agent_action
    }

# --- Follow-up Prompter Node ---
def follow_up_generator_node(state: AgentState) -> Dict[str, Any]:
    """Conversational question generator that prompts for missing mandatory fields."""
    missing = state.get("missing_fields", [])
    crm = state.get("crm_data", {})
    
    field_prompts = {
        "doctor_name": "Could you please specify the doctor's name you visited?",
        "hospital": f"Which clinic or hospital does Dr. {crm.get('doctor_name', 'Kumar')} practice at?",
        "products_discussed": "Which of our pharmaceutical products were discussed (e.g. Lipitor, Ecosprin)?",
        "doctor_feedback": "How did the doctor respond? Could you summarize their feedback?"
    }
    
    next_field = missing[0] if missing else "doctor_feedback"
    question = field_prompts.get(next_field, "Could you provide details about the meeting feedback?")
    
    if check_use_llm():
        try:
            prompt = (
                f"You are a helpful pharmaceutical sales CRM assistant. The field rep is logging a visit.\n"
                f"Currently extracted CRM data: {json.dumps(crm)}\n"
                f"The next missing information is: '{next_field}'.\n"
                f"Generate a polite, professional follow-up question asking for this information. Keep it conversational."
            )
            response = llm.invoke([SystemMessage(content=prompt)])
            question = response.content.strip()
        except Exception as e:
            print(f"Groq LLM follow-up generator error: {e}. Using template question.")
            
    from langchain_core.messages import AIMessage
    return {
        "next_question": question,
        "messages": [AIMessage(content=question)],
        "agent_action": "ask_question"
    }
