from typing import Annotated, Sequence, TypedDict, Dict, Any, List, Optional
from langchain_core.messages import BaseMessage
from langgraph.graph.message import add_messages

class AgentState(TypedDict):
    messages: Annotated[Sequence[BaseMessage], add_messages]
    doctor_id: Optional[int]
    crm_data: Dict[str, Any]
    missing_fields: List[str]
    next_question: Optional[str]
    agent_action: Optional[str] # e.g. "ask_question", "confirm_save", "saved", "recommend", "idle"
    recommendations: Optional[List[Dict[str, Any]]]
    summary_report: Optional[Dict[str, Any]]
    reminder_report: Optional[Dict[str, Any]]
