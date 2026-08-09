# Treewalk ❤️ Recognition System (Microsoft Teams Version)

This project aims to build a lightweight, cost-effective, and functional employee recognition system for Microsoft Teams. It will allow Treewalk team members to give and track kudos (❤️ points), assign values, and view leaderboards.

## Project Structure

- **/backend**: Contains the Python FastAPI application responsible for handling API requests, business logic, and database interactions for the ❤️ recognition system.
- **/frontend**: Contains the React-based Microsoft Teams Tab application for the user interface.
- **/PRD.md**: The detailed Product Requirements Document for this project.

## Tech Stack

- **Backend**: Python (FastAPI) with PostgreSQL
- **Frontend**: React (Microsoft Teams Tab) with Fluent UI
- **Database**: PostgreSQL (local development) / Azure SQL (production)
- **Authentication**: Azure AD SSO for Teams
- **Deployment**: Azure App Service, managed via GitHub Actions

## Getting Started

### Prerequisites

- Python 3.11+ installed
- Node.js 18+ and npm installed
- PostgreSQL 15+ running locally
- Git for version control

### 1. Clone and Setup Virtual Environment

```bash
# Clone the repository
git clone <repository-url>
cd BadKarma

# Create and activate Python virtual environment
python -m venv venv

# Windows
venv\Scripts\activate

# Unix/Mac
source venv/bin/activate

# Verify activation (should show (venv) in prompt)
python --version
```

### 2. Backend Setup

```bash
# Ensure virtual environment is activated (should see (venv) in prompt)
venv\Scripts\activate

# Install Python dependencies (if not already installed)
pip install -r requirements.txt

# Set up database (ensure PostgreSQL is running)
# Create database 'heart_db' in PostgreSQL

# Start the FastAPI server
python -m uvicorn backend.main:app --reload
```

The backend will be available at `http://localhost:8000`
- API documentation: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

### 3. Frontend Setup

```bash
# Navigate to frontend directory (in a new terminal)
cd frontend

# Install Node.js dependencies (local to project)
npm install

# Start the React development server
npm run dev
```

The frontend will be available at `http://localhost:3000`

### 4. Database Configuration

Update `backend/database.py` with your PostgreSQL connection details:

```python
DATABASE_URL = "postgresql+asyncpg://username:password@localhost:5432/heart_db"
```

### 5. Testing the Application

**Backend API Testing:**
```bash
# Test users endpoint
curl http://localhost:8000/api/users/

# Test hearts endpoint  
curl http://localhost:8000/api/hearts/

# Test leaderboard
curl http://localhost:8000/api/leaderboard/
```

**Frontend Testing:**
- Open `http://localhost:3000` in your browser
- Navigate through Feed, Leaderboard, Reports, and Settings tabs
- Verify API integration by checking browser console for any errors

## Virtual Environment Guidelines

**⚠️ Important**: Always use virtual environments for Python development.

**Before any development work:**
```bash
# Activate virtual environment
venv\Scripts\activate  # Windows
source venv/bin/activate  # Unix/Mac

# Verify activation
echo $VIRTUAL_ENV  # Should show venv path
```

**Installing new packages:**
```bash
# ✅ Correct (with venv activated)
pip install package_name
pip freeze > requirements.txt

# ❌ Wrong (global installation)
pip install package_name  # without venv activation
```

## Project Status

- **Backend API**: ✅ Complete (Users, Hearts, Leaderboard, Teams Bot)
- **Database Models**: ✅ Complete  
- **CRUD Operations**: ✅ Complete
- **Teams Bot Parser**: ✅ Complete (`❤️ @username message #value`)
- **Frontend React App**: ✅ Complete (Feed, Leaderboard views)
- **Authentication**: 🔄 In Progress (Azure AD integration)
- **Deployment**: 📅 Planned (Azure App Service)

## API Endpoints

- `GET /api/users/` - List all users
- `GET /api/hearts/` - Paginated recognition feed with timeframe, value, giver, and recipient filters
- `POST /api/hearts/` - Create new heart record
- `GET /api/leaderboard/` - Get tied rankings with timeframe, team, and department filters
- `GET /api/reports/team-profiles` - Paginated, sortable team engagement profiles
- `POST /api/teams/messages` - Process Teams bot messages

## Current UX limitations

- Until Teams/Azure AD identity mapping is complete, the Give Heart dialog asks the user
  to select both the giver and recipient. The backend still validates that they differ.
- Settings are currently stored in backend process memory. They can reset whenever the
  server restarts; the Settings page displays this limitation.

## Development Commands

```bash
# Backend (with venv activated - CRITICAL)
venv\Scripts\activate  # Windows (MUST see (venv) prefix)
python -m uvicorn backend.main:app --reload

# Frontend (separate terminal)
cd frontend
npm run dev

# Database migration (future)
alembic upgrade head
```

## PowerShell Users (Windows)
- **Do NOT use `&&`** - PowerShell doesn't support it
- **Use separate commands** or semicolons `;`
- **Always activate venv first** before any Python work

```powershell
# ✅ Correct
venv\Scripts\activate
python -m uvicorn backend.main:app --reload

# ✅ Also correct
cd frontend; npm run dev

# ❌ Wrong - will cause syntax error
cd frontend && npm run dev
```

## Contributing

1. Always activate the virtual environment before development
2. Follow the `.cursorrules` guidelines for package management
3. Update `requirements.txt` after installing new Python packages
4. Commit `package-lock.json` for Node.js dependencies
5. Test both backend and frontend before committing changes 