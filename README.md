# AI-First CRM HCP Module – Log Interaction Screen

An industry-level, production-ready CRM solution designed for pharmaceutical field representatives to log and manage interactions with Healthcare Professionals (HCPs / Doctors). This application is built around an **AI-First philosophy**, offering a dual visit logger: a structured manual form (Method 1) and an interactive conversational chat (Method 2) powered by a **LangGraph State Graph agent**.

---

## Technical Stack

### Frontend
- **React** (v18+)
- **Redux Toolkit** (Global state slices)
- **React Router** (App layout routing)
- **Axios** (API requests with JWT interceptors)
- **Material UI** (Customized glassmorphic dark-mode theme)
- **Google Inter Font** (Sleek modern typography)

### Backend
- **Python** (v3.10+)
- **FastAPI** (High performance REST controllers)
- **SQLAlchemy** (Object-Relational Mapping)
- **Pydantic** (Data validation schemas)
- **PostgreSQL / MySQL / SQLite** (Cross-database compatibility)

### AI Engine
- **LangGraph** (Mandatory Conversational State Workflow Orchestration)
- **Groq API** (`gemma2-9b-it` primary, `llama-3.3-70b-versatile` secondary)
- **Rule-based Regex Fallback Engine** (Zero-setup local execution if no API key is specified)

---

## Directory Structure

```text
ai-first-crm/
  ├── backend/
  │   ├── app/
  │   │   ├── models/           # SQLAlchemy schemas (User, Doctor, Interaction, History)
  │   │   ├── schemas/          # Pydantic input/output validation models
  │   │   ├── repositories/     # Data Access layer abstraction
  │   │   ├── services/         # Auth helper, AI LangGraph broker service
  │   │   ├── routes/           # REST Controllers (/auth, /doctors, /interactions, /ai)
  │   │   ├── langgraph_agent/  # Conversational state graph engine (nodes, tools, state)
  │   │   ├── config.py         # Settings broker
  │   │   ├── database.py       # Engine and session creators
  │   │   └── main.py           # FastAPI entrypoint
  │   ├── requirements.txt
  │   ├── seed.py               # Database seeds
  │   └── .env.example
  ├── frontend/
  │   ├── src/
  │   │   ├── components/       # Common layouts, sidebars, headers
  │   │   ├── context/          # Custom theme mode context provider
  │   │   ├── store/            # Redux Toolkit store and slices (auth, doctors, chat, logs)
  │   │   ├── pages/            # Login, Dashboard, Doctor List, Details, History, Chat, Analytics
  │   │   ├── services/         # Axios api client
  │   │   ├── App.jsx           # Routes configuration
  │   │   ├── main.jsx          # DOM rendering
  │   │   └── index.css         # Reset styles & glassmorphic classes
  │   ├── package.json
  │   └── vite.config.js
  └── README.md                 # Project manual
```

---

## Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js v18+ and npm

### 1. Backend Setup
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure variables. Copy `.env.example` to `.env` and fill in your Groq API key:
   ```bash
   copy .env.example .env
   ```
5. Seed the database with target HCP data and representative accounts:
   ```bash
   python seed.py
   ```
6. Launch the FastAPI server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

### 2. Frontend Setup
1. Open a new terminal window and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to `http://localhost:5173`.
5. Log in using the seeded credentials:
   - **Username**: `rep_user`
   - **Password**: `password123`

---

## LangGraph Conversational Agent Flow

Our conversational interface uses **LangGraph** to model the stateful process of collecting CRM visit details. Rather than a simple prompt wrapper, it models visit logging as a structured state machine with Human-in-the-Loop validation:

```text
       [ User Chat Input ]
                │
                ▼
      [ Intent & Sentiment ]
                │
        ┌───────┴───────┐ (Log Visit Intent)
        ▼               ▼
   [Search/Recs]   [Entity Extractor] ──► Medical Entity NER & Products
                        │
                        ▼
                 [Form Validator]
                        │
        ┌───────────────┴───────────────┐
        ▼ (Incomplete)                  ▼ (All 4 Required Extracted)
   [Follow-up Prober]            [AI Meeting Summary Tool]
        │                               │
        ▼                               ▼
    [Wait Input]                [Follow-up Reminder Tool]
                                        │
                                        ▼
                               [Log Interaction Tool]
                                        │
                                        ▼
                               [SQLite / MySQL Write]
```

### Explanations of Core Graph Nodes
- **Intent Detector**: Evaluates if the user wants to log a visit, search doctors, or get recommended visits. Evaluates sentiment directly.
- **Entity Extractor Node**: Extracts hospitals, doctor names, products discussed, and feedback comments. Employs regex fallback if no Groq API Key is supplied.
- **Form Validator Node**: Checks if the mandatory visit fields (`doctor_name`, `hospital`, `products_discussed`, `doctor_feedback`) have been resolved.
- **Follow-up Generator Node**: Formulates a polite, contextual question asking for the next missing field in order (e.g. "Which products were discussed?").
- **Meeting Summary Tool Node**: Auto-compiles professional summaries and action items.
- **Follow-up Reminder Tool Node**: Pre-drafts follow-up emails and notification alerts.
- **Log Interaction Tool Node**: Interacts with SQLAlchemy models to insert the visit log and reminder alerts into the database.

---
### LangGraphs Used 
**1. log_interaction_tool (Save & Register Visit)**
What it does: Takes the validated state data compiled by the AI agent, matches the physician name against the local list, updates the doctor's "last meeting date", inserts a new visit record into the interactions table, and schedules follow-up alerts.
Why it's important: This is the core database write tool. It ensures that unstructured details captured via chat are correctly stored as clean SQL columns.

**2. edit_interaction_tool (Modify & Audit Logs)**
What it does: Modifies existing visit records. It calculates the delta differences (what fields were changed, their old values, and their new values) and registers a historical audit trail in the interaction_histories table.
Why it's important: Maintains compliance and transparency by ensuring all manual edits to interaction logs are tracked automatically for auditing.

**3. doctor_recommendation_tool (Proximity Route Planner)**
What it does: Queries the database to rank target physicians for representatives to visit. It computes a priority recommendation score using:
The doctor's prescription potential.
Travel distance from the representative's location.
Time elapsed since the last meeting (giving higher priority to physicians who haven't been visited recently).
Why it's important: Maximizes daily sales productivity by planning routes and listing the highest-value doctors nearby.

**4. meeting_summary_tool (Conversation Synthesizer)**
What it does: Synthesizes conversation transcripts or unstructured details into a professional meeting summary brief and automatically extracts actionable follow-up items.
Why it's important: Formulates clean bullet points and professional summaries from conversational inputs, saving representatives time spent writing long log notes.

**5. follow_up_reminder_tool (Email & Alert Automation)**
What it does: Automatically drafts a custom, professional email follow-up letter addressed to the physician, including specific references to the products discussed, and registers alert notifications.
Why it's important: Automates client communication and ensures representatives stay on top of next steps by scheduling alerts.

