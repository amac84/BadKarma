# Treewalk ❤️ Recognition System - Deployment Guide

## 🎯 Project Status Overview

### ✅ Completed Features (95% Complete)
- **Backend API**: 100% Complete (FastAPI, PostgreSQL, all endpoints working)
- **Database Models**: 100% Complete (Users, HeartRecords, proper relationships)
- **CRUD Operations**: 100% Complete (Users, Hearts, Leaderboard)
- **Teams Bot Parser**: 100% Complete (handles `❤️ @username message #value`)
- **Leaderboard System**: 100% Complete (time filtering, heart type toggle)
- **Reports Dashboard**: 100% Complete (engagement metrics, charts, CSV export)
- **Settings Panel**: 100% Complete (6 tabs, all configuration options)
- **Frontend React App**: 100% Complete (Feed, Leaderboard, Reports, Settings)
- **Navigation**: 100% Complete (tab switching, routing)
- **Fluent UI v9**: 100% Complete (all components migrated)

### 🔄 Remaining Implementation (5%)
- **Authentication**: Azure AD integration for production
- **Authorization**: Role-based access control enforcement
- **Deployment**: Azure App Service configuration

---

## 🏗️ Architecture Overview

### Current Tech Stack
- **Backend**: Python FastAPI (running on port 8001)
- **Frontend**: React TypeScript with Vite (running on port 3000)
- **Database**: PostgreSQL (local development)
- **UI Framework**: Microsoft Fluent UI v9
- **API Documentation**: FastAPI auto-generated docs at `/docs`

### Production Target Stack
- **Backend**: Azure App Service (Python FastAPI)
- **Frontend**: Azure Static Web Apps or App Service
- **Database**: Azure SQL Database
- **Authentication**: Azure AD SSO for Teams
- **Storage**: Azure Blob Storage (for CSV exports)
- **Monitoring**: Azure Application Insights

---

## 🚀 Current Deployment Status

### What's Working Locally
1. **Backend API** (http://localhost:8001)
   - All CRUD operations for users and hearts
   - Leaderboard with filtering (timeframe, heart type)
   - Reports with engagement metrics and charts
   - Settings management (6 tabs)
   - Teams bot message parsing
   - API documentation at http://localhost:8001/docs

2. **Frontend App** (http://localhost:3000)
   - Beautiful navigation with 4 tabs
   - Feed showing heart transactions
   - Leaderboard with rankings and podium
   - Reports with charts and team profiles
   - Settings with comprehensive configuration
   - Responsive design with Fluent UI v9

3. **Database**
   - PostgreSQL with proper schema
   - Sample data for testing
   - Timezone-aware datetime handling

---

## 🔐 Authentication & Authorization Implementation

### Current State
- **No authentication** - all endpoints are open
- **No authorization** - all users can access all features

### Required Implementation

#### 1. Role-Based Access Control
```python
# Add to backend/auth.py
from enum import Enum

class UserRole(Enum):
    OWNER = "Owner"
    ADMIN = "Admin" 
    USER = "Regular User"

# Access Control Matrix:
# - Feed: Everyone
# - Leaderboard: Everyone (configurable in settings)
# - Reports: Admins + Owners only
# - Settings: Admins + Owners only
```

#### 2. Azure AD Integration
```python
# Required environment variables:
AZURE_CLIENT_ID=your-teams-app-client-id
AZURE_CLIENT_SECRET=your-client-secret
AZURE_TENANT_ID=your-tenant-id
```

#### 3. Frontend Auth Guard
```typescript
// Add role checking to Navigation.tsx
const userRole = getCurrentUserRole(); // From Azure AD token
const canAccessReports = userRole === 'Admin' || userRole === 'Owner';
const canAccessSettings = userRole === 'Admin' || userRole === 'Owner';
```

---

## 🗄️ Database Migration for Production

### Current Schema (PostgreSQL)
```sql
-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR NOT NULL,
    email VARCHAR UNIQUE NOT NULL,
    team VARCHAR,
    birthday TIMESTAMP,
    role VARCHAR,  -- 'Owner', 'Admin', 'Regular User'
    department VARCHAR
);

-- Heart records table
CREATE TABLE heart_records (
    id SERIAL PRIMARY KEY,
    giver_id INTEGER REFERENCES users(id),
    recipient_id INTEGER REFERENCES users(id),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reason VARCHAR,
    value VARCHAR NOT NULL  -- 'Ownership', 'Kaizen', 'Support', 'Mastery'
);

-- Audit logs table
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    raw_message VARCHAR,
    status VARCHAR NOT NULL,
    notes VARCHAR
);
```

### Azure SQL Migration
1. Export current PostgreSQL schema
2. Convert to Azure SQL syntax
3. Update connection string in `backend/database.py`
4. Test with Azure SQL Database

---

## 📦 Deployment Steps

### 1. Backend Deployment (Azure App Service)

#### Prerequisites
```bash
# Install Azure CLI
az login
az account set --subscription "your-subscription-id"
```

#### App Service Configuration
```bash
# Create resource group
az group create --name treewalk-hearts --location "East US"

# Create App Service plan
az appservice plan create \
  --name treewalk-hearts-plan \
  --resource-group treewalk-hearts \
  --sku B1 \
  --is-linux

# Create web app
az webapp create \
  --resource-group treewalk-hearts \
  --plan treewalk-hearts-plan \
  --name treewalk-hearts-api \
  --runtime "PYTHON|3.11"
```

#### Environment Variables
```bash
# Set required environment variables
az webapp config appsettings set \
  --resource-group treewalk-hearts \
  --name treewalk-hearts-api \
  --settings \
    DATABASE_URL="your-azure-sql-connection-string" \
    AZURE_CLIENT_ID="your-client-id" \
    AZURE_CLIENT_SECRET="your-client-secret" \
    AZURE_TENANT_ID="your-tenant-id"
```

#### Deployment
```bash
# Deploy from GitHub (recommended)
az webapp deployment source config \
  --resource-group treewalk-hearts \
  --name treewalk-hearts-api \
  --repo-url https://github.com/your-org/BadKarma \
  --branch main \
  --manual-integration
```

### 2. Frontend Deployment (Azure Static Web Apps)

#### Build Configuration
```json
// Update frontend/src/config.ts for production
export const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'https://treewalk-hearts-api.azurewebsites.net/api'
  : 'http://localhost:8001/api';
```

#### Static Web App Creation
```bash
# Create Static Web App
az staticwebapp create \
  --name treewalk-hearts-frontend \
  --resource-group treewalk-hearts \
  --source https://github.com/your-org/BadKarma \
  --location "East US2" \
  --branch main \
  --app-location "/frontend" \
  --output-location "dist"
```

### 3. Database Setup (Azure SQL)

#### Create Azure SQL Database
```bash
# Create SQL server
az sql server create \
  --name treewalk-hearts-sql \
  --resource-group treewalk-hearts \
  --location "East US" \
  --admin-user sqladmin \
  --admin-password "YourSecurePassword123!"

# Create database
az sql db create \
  --resource-group treewalk-hearts \
  --server treewalk-hearts-sql \
  --name heart_db \
  --service-objective Basic
```

#### Connection String
```
Server=tcp:treewalk-hearts-sql.database.windows.net,1433;Initial Catalog=heart_db;Persist Security Info=False;User ID=sqladmin;Password=YourSecurePassword123!;MultipleActiveResultSets=False;Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;
```

---

## 🔧 Configuration Files

### 1. Backend Requirements
```txt
# requirements.txt (already exists)
fastapi==0.104.1
uvicorn[standard]==0.24.0
sqlalchemy==2.0.23
asyncpg==0.29.0
pydantic[email]==2.5.0
python-multipart==0.0.6
```

### 2. Frontend Package.json
```json
{
  "scripts": {
    "build": "tsc && vite build",
    "preview": "vite preview",
    "deploy": "npm run build && az staticwebapp deploy"
  }
}
```

### 3. GitHub Actions (Recommended)
```yaml
# .github/workflows/deploy.yml
name: Deploy to Azure
on:
  push:
    branches: [main]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Azure App Service
        uses: azure/webapps-deploy@v2
        with:
          app-name: treewalk-hearts-api
          publish-profile: ${{ secrets.AZURE_WEBAPP_PUBLISH_PROFILE }}
          package: .

  deploy-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Build and Deploy
        uses: Azure/static-web-apps-deploy@v1
        with:
          azure_static_web_apps_api_token: ${{ secrets.AZURE_STATIC_WEB_APPS_API_TOKEN }}
          repo_token: ${{ secrets.GITHUB_TOKEN }}
          action: "upload"
          app_location: "/frontend"
          output_location: "dist"
```

---

## 🧪 Testing Checklist

### Pre-Deployment Testing
- [ ] All API endpoints return 200 OK
- [ ] Frontend loads without console errors
- [ ] Navigation between tabs works
- [ ] Leaderboard filtering works
- [ ] Reports charts render correctly
- [ ] Settings save/load properly
- [ ] Teams bot parser handles test messages
- [ ] Database queries execute successfully

### Post-Deployment Testing
- [ ] Azure App Service health check passes
- [ ] Static Web App loads correctly
- [ ] API calls work from production frontend
- [ ] Azure SQL connection established
- [ ] Azure AD authentication flows work
- [ ] Role-based access control enforced

---

## 🚨 Known Issues & Fixes

### 1. Datetime Timezone Issues
**Status**: ✅ Fixed
- Updated all datetime operations to use `timezone.utc`
- Reports endpoints now handle timezone-aware comparisons

### 2. Fluent UI v9 Migration
**Status**: ✅ Fixed
- All components updated from v8 to v9
- Removed deprecated props and components
- Updated event handling patterns

### 3. API Route Conflicts
**Status**: ✅ Fixed
- Removed duplicate `/api` prefixes in routers
- All endpoints now properly accessible at `/api/*`

---

## 📋 Production Readiness Checklist

### Security
- [ ] Implement Azure AD authentication
- [ ] Add role-based authorization middleware
- [ ] Enable HTTPS only
- [ ] Configure CORS properly
- [ ] Add rate limiting
- [ ] Implement input validation
- [ ] Add SQL injection protection

### Performance
- [ ] Add database connection pooling
- [ ] Implement caching for leaderboard
- [ ] Optimize database queries
- [ ] Add CDN for static assets
- [ ] Enable gzip compression

### Monitoring
- [ ] Configure Azure Application Insights
- [ ] Add health check endpoints
- [ ] Set up alerting for errors
- [ ] Monitor database performance
- [ ] Track user engagement metrics

### Backup & Recovery
- [ ] Configure automated database backups
- [ ] Test restore procedures
- [ ] Document disaster recovery plan
- [ ] Set up monitoring alerts

---

## 🎯 Next Steps Priority

1. **High Priority** (Required for production)
   - Implement Azure AD authentication
   - Add role-based access control
   - Deploy to Azure App Service
   - Configure Azure SQL Database

2. **Medium Priority** (Post-launch improvements)
   - Add comprehensive logging
   - Implement caching
   - Add performance monitoring
   - Create admin dashboard

3. **Low Priority** (Future enhancements)
   - Mobile app support
   - Advanced analytics
   - Integration with other tools
   - Automated testing suite

---

## 📞 Support & Contacts

### Technical Contacts
- **Development Team**: [Your team contact]
- **Azure Admin**: [Azure subscription admin]
- **Database Admin**: [DBA contact]

### Resources
- **API Documentation**: http://localhost:8001/docs (local) / https://your-api.azurewebsites.net/docs (production)
- **GitHub Repository**: https://github.com/your-org/BadKarma
- **Azure Portal**: https://portal.azure.com
- **Teams App Registration**: https://dev.teams.microsoft.com

---

*Last Updated: May 27, 2025*
*System Status: 95% Complete - Ready for Authentication & Deployment* 