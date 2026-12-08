# TaskLulu 🎓
### AI-Powered Academic & Group Assignment Management System

**ILMU Hackathon Project**

| Project Information | Details |
|---|---|
| Project Name | TaskLulu |
| Team Name | Ctrl + Alt + Delulu |
| Competition | ILMU Hackathon |
| Live Demo | https://tasklulu-ai.vercel.app/ |

## About TaskLulu
TaskLulu is a web-based academic management system designed to help university students organise assignments, understand academic requirements, collaborate with team members, manage responsibilities, and track assignment progress.

By combining AI-powered academic tools with task management and team collaboration features, TaskLulu aims to make assignment planning more organised, efficient, and manageable.

---

## 📌 Problem Statement

University students often receive lengthy assignment documents containing instructions, assessment criteria, questions, deliverables, and submission deadlines.

For group assignments, team leaders are responsible for understanding the requirements, dividing the work into smaller tasks, distributing responsibilities, setting deadlines, and monitoring team progress.

Managing these activities manually can be time-consuming and confusing, especially when assignments involve multiple sections and team members.

TaskLulu addresses these challenges by providing a centralised platform where students can analyse assignment requirements, organise tasks, collaborate with team members, and monitor their academic progress.

---

## 🎯 Target Users

- University students working on individual assignments.
- University students involved in group projects.
- Group leaders who need to distribute tasks and coordinate team activities.
- Students who want to improve their assignment planning and academic organisation.

---

## ✨ Key Features

### 1. Personal Dashboard
A centralised dashboard that provides students with an overview of their academic activities.

- Personalised welcome message.
- Personal to-do list based on tasks assigned to the logged-in user.
- Upcoming assignment and task deadlines.
- Assignment progress overview.
- My Active Assignments.
- Quick overview of total, completed, and pending tasks.
- Weekly Progress.
- Lulu's Smart Suggestion.

### 2. Document Hub
A central place for students to manage their assignment documents.

- Upload assignment documents.
- Support for PDF and DOCX files.
- Organise and access uploaded documents.
- Access assignment-related documents and analysis.

### 3. AI Assignment Analysis
AI-powered analysis helps students understand assignment requirements and organise their work.

- Analyse uploaded assignment documents.
- Identify assignment requirements and important instructions.
- Identify sections, deliverables, and relevant tasks.
- Generate structured task suggestions.
- Help students understand what needs to be completed.

AI-generated suggestions should be reviewed by the student or team leader before being used as final tasks.

### 4. Smart Task Breakdown
Break large assignments into smaller and more manageable tasks.

- Generate actionable task suggestions.
- Organise tasks into manageable activities.
- Assign responsibilities to team members.
- Set task priorities and deadlines.
- Monitor task status.
- Support task collaboration through group workspaces.

### 5. Team Workspace & Collaboration
A shared workspace that allows students to collaborate on group assignments.

- Create and manage group workspaces.
- Invite team members through email invitations.
- Join workspaces through invitation links.
- View team member information.
- View assigned tasks and individual responsibilities.
- Monitor individual and overall team progress.
- Manage invitations and team membership.
- Update task progress.

### 6. My Tasks
A dedicated page for managing personal responsibilities.

- View tasks assigned to the logged-in user.
- Monitor pending and completed tasks.
- Update task status.
- Organise personal academic responsibilities.

### 7. Deadline Calendar
A calendar-based view for tracking important academic dates.

- View upcoming task deadlines.
- View assignment submission dates.
- Monitor important academic activities.
- Identify overdue tasks and upcoming deadlines.

### 8. AI Study Planner
An AI-powered study planning tool that helps students organise their study time.

- Generate personalised study plans based on selected pending tasks.
- Set available study hours.
- Choose preferred study periods: Morning, Afternoon, Evening, or Flexible.
- Organise study sessions based on academic responsibilities.

### 9. AI Rubric Checker
An AI-powered evaluation tool that helps students review their assignments against marking criteria.

- Paste assignment content or upload a PDF/DOCX file.
- Paste or upload the lecturer's marking rubric.
- Evaluate assignments against individual marking criteria.
- Generate estimated scores and grades.
- Provide criterion-by-criterion feedback.
- Identify assignment strengths and weaknesses.
- Highlight potentially missing requirements.
- Provide prioritised improvement suggestions.

**Note:** AI-generated scores and grades are estimates for learning and improvement purposes only. They are not official university grades.

### 10. User Authentication & Account Management
Secure account access and personal account management.

- User registration and login.
- Personal user accounts.
- Session-based authentication.
- Profile and account management.
- Logout functionality.

---

## 🔄 System Workflow

TaskLulu supports the following general assignment management workflow:

1. **Register or Login** – Students create an account or sign in to access their personal dashboard.
2. **Upload Assignment Documents** – Students upload assignment guidelines or related documents in PDF or DOCX format.
3. **Analyse Assignment Requirements** – AI tools help identify important instructions, requirements, and possible tasks.
4. **Break Down Assignment Tasks** – Large assignment requirements are organised into smaller actionable tasks.
5. **Review and Organise Tasks** – The team leader reviews task suggestions, manages responsibilities, and organises deadlines.
6. **Create a Team Workspace** – The leader creates a shared workspace and invites team members.
7. **Collaborate and Update Progress** – Team members access their responsibilities and update their task statuses.
8. **Monitor Assignment Progress** – Students track personal responsibilities, team progress, and upcoming deadlines.
9. **Plan Study Sessions and Improve Assignments** – Students can use AI Study Planner and AI Rubric Checker to support their academic work.

---

## 📋 System Rules & Access Control

TaskLulu is designed around role-based collaboration and personal task management.

- Every user must authenticate before accessing private academic information.
- A user can be a team leader in one workspace and a member in another.
- Only authorised team leaders can manage assignment information and task allocation.
- Members can update the progress of their assigned tasks according to their permissions.
- All authorised team members can view overall team progress.
- Personal dashboards display tasks relevant to the logged-in user.
- Invitation links are associated with the intended workspace and invitation.
- Task progress is reflected in the workspace.
- Team leaders can manage team membership and invitations.
- Unauthorised users must not be able to access private workspace information.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| JavaScript | Application functionality |
| Vite | Frontend development and build tool |
| Supabase | Backend services and database |
| Supabase Authentication | User authentication and session management |
| Supabase PostgreSQL | Database and relational data storage |
| Supabase Edge Functions | Server-side functions and AI integrations |
| Supabase RPC | Database operations and collaboration workflows |
| Google Gemini API | AI-powered academic features |
| PDF.js | Extract text from PDF documents |
| Mammoth.js | Extract text from DOCX documents |
| CSS | Styling and responsive layouts |
| GitHub | Source code management and version control |
| Vercel | Application hosting and deployment |

---

## 🗄️ Database Overview

TaskLulu uses Supabase PostgreSQL to store and manage application data.

The main data areas include:

- **User Accounts** – User identity and account information.
- **Documents** – Uploaded assignment documents and related information.
- **Groups / Workspaces** – Assignment collaboration workspaces and leader information.
- **Group Members** – Relationships between users and workspaces.
- **Tasks** – Task descriptions, priorities, deadlines, and statuses.
- **Invitations** – Team invitations and invitation-related information.
- **Study Plans** – Information used to organise AI-generated study sessions, where applicable.

The database uses relational structures and database functions to support workspace management, invitations, task operations, and collaboration.

---

## 🤖 AI Behaviour & Guidelines

TaskLulu uses AI to assist students with academic planning and assignment improvement.

The AI features are designed around the following principles:

1. Assignment analysis should be based on the information supplied by the student.
2. AI must not invent assignment requirements, references, or evidence.
3. Missing deadlines must not be assumed or fabricated.
4. AI-generated task suggestions should be reviewed before being used as final tasks.
5. Unclear assignment instructions should be highlighted for student review.
6. AI-generated evaluation scores must be presented as estimates rather than official grades.
7. Students remain responsible for reviewing and verifying AI-generated information.

**AI Service Availability:** AI-powered features depend on the availability and usage limits of the Google Gemini API. Temporary service interruptions may affect AI requests.

---

## 🚀 Getting Started

### Prerequisites

Before running TaskLulu locally, make sure you have:

- Node.js
- npm
- A Supabase project
- A Google Gemini API key

### Installation

1. Clone the repository:

```bash
git clone https://github.com/jennaaa07/Ctrl-Alt-Delulu.git
```

2. Navigate to the project folder:

```bash
cd tasklulu
```

3. Install dependencies:

```bash
npm install
```

4. Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://skgshjgbaznkegzepcob.supabase.co/
VITE_SUPABASE_ANON_KEY=sb_publishable_WTHDJZxRTa4wRRCfNvWpPQ_It3xJBPH 
```

5. Configure the required Supabase Edge Function secrets:

```env
SUPABASE_URL=https://skgshjgbaznkegzepcob.supabase.co/
SUPABASE_ANON_KEY=sb_publishable_WTHDJZxRTa4wRRCfNvWpPQ_It3xJBPH 
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

These are server-side Edge Function secrets and should be configured in Supabase, not exposed in frontend code.

6. Start the development server:

```bash
npm run dev
```

7. Open the local URL displayed in your terminal.

---

## 🌐 Deployment

TaskLulu is deployed using Vercel.

The application source code is maintained in GitHub, while Vercel is used to build and host the frontend application.

Supabase provides the backend infrastructure, database, authentication, and Edge Functions.

Deployment requires the appropriate frontend environment variables and Supabase Edge Function secrets to be configured.

---

## 🔐 Security & Privacy

- Authentication is handled through Supabase Auth.
- Private workspace information should only be accessible to authorised users.
- Database access should be protected through appropriate Row Level Security (RLS) policies.
- Gemini API keys must remain in server-side environment secrets.
- Invitation workflows use invitation records and database validation to control workspace access.

---

## 🔮 Future Enhancements

Potential improvements include:

- More advanced personalised academic recommendations.
- Enhanced deadline reminder notifications.
- Real-time team collaboration updates.
- More detailed study analytics and progress reports.
- Additional document formats and document analysis capabilities.
- More advanced AI-powered academic assistance.

---

## 💡 Project Vision

TaskLulu aims to make university assignment management easier by bringing document organisation, AI-powered academic assistance, task management, and team collaboration together in one platform.

**Plan smarter. Work together. Achieve more with TaskLulu.** 🎓
