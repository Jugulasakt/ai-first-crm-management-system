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

## 10-Minute Interview Demo Script

1. **Minute 0-2 (The Pitch)**:
   - "Good morning. I'm presenting the AI-First CRM HCP Module designed for pharmaceutical sales reps. Instead of forcing busy representatives to fill out painful structured forms on their phones between clinic visits, this system offers a dual mode: a standard form and a smart ChatGPT-style chat widget that extracts metadata on-the-fly and syncs it with a SQL database using LangGraph."
2. **Minute 2-4 (Walkthrough Dashboard)**:
   - Point out the glassmorphic dark-mode dashboard.
   - Show the **Proximity Route Planner** simulating doctor locations, and the **Recommended Doctor Visits** panel ranking doctors by potential score, priority, and distance.
3. **Minute 4-7 (Conversational AI logging in Action)**:
   - Navigate to the **Log Visit via AI** chat page.
   - Type: *"Met Dr. Kumar today."* Show the live CRM sidebar showing `doctor_name` extracted as `Dr. Rajesh Kumar` (linked to seeded doctor) and `hospital` extracted as `Apollo Hospital`.
   - The assistant asks: *"Which of our pharmaceutical products were discussed?"*
   - Type: *"Discussed Lipitor and Ecosprin."* Notice the chips instantly populating in the preview sidebar.
   - The assistant asks: *"How did the doctor respond?"*
   - Type: *"He was happy and requested dosage brochures."*
   - Watch the sentiment chip turn green (**Positive**), the action items checklist auto-populate, and the entire visit log automatically save to the database.
4. **Minute 7-9 (Audit History Trail)**:
   - Navigate to **Interaction Logs**. Select the visit we just saved.
   - Click **Modify Log Fields** and change the feedback details.
   - Click **Save**. Look at the **Audit History Trail** on the right side: it lists exactly what changed, who changed it, and when, proving the *Edit Interaction Tool* is tracking audit trail history.
5. **Minute 9-10 (Analytics & Q&A)**:
   - Go to **Analytics Insight** to show the Recharts pie/bar charts showing sentiment metrics, specialty distributions, and product shares updated in real-time.

---

## Architecture Viva & Interview Q&A

### 1. Why did you choose LangGraph over a standard LangChain chain?
- **Answer**: Standard chains are linear and struggles with conversational loops. LangGraph allows us to define cycles (loops). We model visit logging as a cyclic graph: extract -> validate -> loop to user if incomplete -> persist once complete. This gives us precise control over the conversation flow, tool execution, and state history.

### 2. How did you implement database independence (SQLite vs MySQL) and clean architecture?
- **Answer**: I implemented the **Repository Pattern** (`UserRepository`, `DoctorRepository`, `InteractionRepository`). This isolates the database access layer from the FastAPI route controllers and service business logic. We use SQLAlchemy as our ORM, meaning we can switch from SQLite to MySQL simply by changing the `DATABASE_URL` environment variable.

### 3. How does the system handle audit history trails for interaction edits?
- **Answer**: We created an `InteractionHistory` table related to the `Interaction` table. When the representative triggers the `edit_interaction_tool` via PUT request, the repository compares the incoming fields with the existing database object. For every modified field, it logs the change as a JSON object `{"field_name": {"old": "...", "new": "..."}}` along with a timestamp and user ID into the history table, preserving a full audit trail.
