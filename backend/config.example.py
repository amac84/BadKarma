# Configuration Example for Local Development
# Copy this file to config.py and update with your actual values

# Database Configuration for Local PostgreSQL
DATABASE_URL = "postgresql+asyncpg://postgres:your_password@localhost:5432/heart_db"

# For production with Azure SQL Server:
# DATABASE_URL = "mssql+aioodbc://username:password@server.database.windows.net:1433/database?driver=ODBC+Driver+18+for+SQL+Server&Encrypt=yes&TrustServerCertificate=no"

# Azure Configuration (for production)
AZURE_AD_TENANT_ID = "your_tenant_id"
AZURE_AD_CLIENT_ID = "your_client_id" 
AZURE_AD_CLIENT_SECRET = "your_client_secret"

# Teams Configuration
TEAMS_APP_ID = "your_teams_app_id"
BOT_ID = "your_bot_id"
BOT_PASSWORD = "your_bot_password"

# Environment
ENVIRONMENT = "development"
DEBUG = True 