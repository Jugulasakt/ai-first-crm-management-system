from langgraph.graph import StateGraph, END  # pyrefly: ignore[missing-import]
from langgraph.prebuilt import ToolNode  # pyrefly: ignore[missing-import]
# No typing imports needed
from app.langgraph_agent.state import AgentState
from app.langgraph_agent.nodes import (
    agent_node,
    state_updater_node,
    follow_up_generator_node
)
from app.langgraph_agent.tools import (
    validate_data,
    search_hcp_database,
    log_interaction,
    edit_interaction,
    schedule_followup
)

# 1. Define the tools list and prebuilt ToolNode
tools = [validate_data, search_hcp_database, log_interaction, edit_interaction, schedule_followup]
tool_node = ToolNode(tools)

# 2. Router Functions
def should_continue(state: AgentState) -> str:
    """Routes the agent execution: if LLM has tool calls, execute them. Otherwise update state."""
    messages = state.get("messages", [])
    if not messages:
        return "state_updater"
    last_message = messages[-1]
    if hasattr(last_message, "tool_calls") and last_message.tool_calls:
        return "tools"
    return "state_updater"

from langchain_core.messages import ToolMessage  # pyrefly: ignore[missing-import]

def route_state_updater(state: AgentState) -> str:
    """Decides if graph loops back to agent, queries next field, or terminates."""
    messages = state.get("messages", [])
    if not messages:
        return "end"
    
    last_msg = messages[-1]
    
    # Loop back to agent if the last message is a ToolMessage (to let the LLM parse tool results)
    if isinstance(last_msg, ToolMessage) or last_msg.__class__.__name__ == "ToolMessage":
        return "agent"
        
    # Loop back to agent if we just generated tool calls
    if hasattr(last_msg, "tool_calls") and last_message_has_tool_calls(last_msg):
        return "agent"
        
    # Check if there are missing fields to ask about
    missing = state.get("missing_fields", [])
    action = state.get("agent_action")
    
    if missing and action == "ask_question":
        return "follow_up"
        
    return "end"

def last_message_has_tool_calls(msg) -> bool:
    return bool(getattr(msg, "tool_calls", None))

# 3. Build Graph
workflow = StateGraph(AgentState)

# Add Nodes
workflow.add_node("agent", agent_node)
workflow.add_node("tools", tool_node)
workflow.add_node("state_updater", state_updater_node)
workflow.add_node("follow_up_prompter", follow_up_generator_node)

# Set Entry Point
workflow.set_entry_point("agent")

# Connect Edges and Routing Loops
workflow.add_conditional_edges(
    "agent",
    should_continue,
    {
        "tools": "tools",
        "state_updater": "state_updater"
    }
)

# After tools run, update state
workflow.add_edge("tools", "state_updater")

# Branch conditional edge from state_updater
workflow.add_conditional_edges(
    "state_updater",
    route_state_updater,
    {
        "agent": "agent",
        "follow_up": "follow_up_prompter",
        "end": END
    }
)

# Link follow-up prompts to end
workflow.add_edge("follow_up_prompter", END)

# Compile Graph
compiled_graph = workflow.compile()


