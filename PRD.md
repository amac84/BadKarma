**Product Requirements Document (PRD)**

**Project Name**: Treewalk ❤️ Recognition System (Microsoft Teams Version)

**Deployment Target**: Azure (App Service + Azure SQL)

---

### 🌟 Objective

Build a lightweight, cost-effective, and functional employee recognition system for Microsoft Teams that mimics and replaces the core functionality of KarmaBot. It will allow Treewalk team members to give and track kudos (❤️ points), assign values, and view leaderboards, without the overhead or limitations of third-party tools.

---

### ⚙️ Core Features

#### 1. **❤️ Recognition Message Parsing**

* Triggered by a message starting with `@username(s) +1` or `++` or `@user ++` syntax.
* Supports multiple tagged users in a single message.
* Each recipient receives **1 ❤️ point individually**.
* The same value and reason are **shared** across all recipients.
* Only supports explicit (at)bot mentions in a chat message for now.
* Rejects the message if no reason is given (if reason is mandatory).

#### 2. **Approval Workflow**

* Approval flow is **disabled** in v1.
* ❤️ points are instantly applied upon message send.
* No manual moderation or delays.

#### 3. **Values Assignment**

* Values to be assigned at the point of ❤️ creation.
* Dropdown or button UI: must select a fixed Treewalk value.
* The fixed values are:
    * Ownership
    * Kaizen
    * Support
    * Mastery
* These values are hardcoded in the system and are not editable via an admin panel.

#### 4. **Leaderboard View**

* Tabs for 1w, 4w, QTD, YTD, All
* Toggle: Received vs. Granted ❤️
* Ranked by ❤️ points
* Display profile initials/photo, name, ❤️ count
* Leaderboard interval default: 4 weeks
* Option to publish leaderboard to Teams channel weekly
* Timeframes are calculated relative to **today**

#### 5. **Reports Dashboard**

* Engagement Overview:

  * Active users count
  * Total ❤️ granted
  * Time series activity (by day/week)
  * Value distribution (chart: Ownership, Kaizen, Support, Mastery)
* Team Profiles:

  * Table of users with birthday, role, total ❤️, and presence
  * Import/export CSV capability

#### 6. **MS Teams Tabs / Pages**

* **Feed Tab**: Displays individual ❤️ events (giver, recipient, reason, timestamp, value)
* **Leaderboard Tab**: Filterable rankings table
* **Reports Tab**:

  * Engagement graphs
  * Value breakdown
  * Team member table view
* **Settings Tab**:

  * Global configuration
  * Permissions
  * Limits and rules
  * Notifications and important dates
  * Branding and Dashboard settings

---

### 📃 Settings Page Instructions

#### Global

* Toggle limits (❤️ points per person per week/month, per admin, etc)
* Optional: enable "Self-balanced limit" (dynamic cap based on ❤️ received)
* Mandatory reason toggle (force user to add reason to ❤️ request)
* Timezone selector for consistency

#### Permissions

* Granular dropdowns:

  * Who can give ❤️: Everyone | Admins | Specific Roles
  * Who can edit roles: Admins only
  * Who can view leaderboard: Everyone | Admins only
* Security contact + billing contact (single entry each)

#### Notifications

* Toggles for:

  * Mute bot DMs
  * Weekly summary to moderators
  * Post leaderboard to Teams channel

#### Important Dates

* Birthday/work anniversary reminders:

  * Options: On the day / 1 day before / 1 week before
* Toggle ❤️ on these occasions (default = off)

#### Roles / Departments / Groups

* UI to assign employees to one or more departments
* Create nested groups for filtering/reporting
* Manage access levels by role (read/write/admin)
* **Role types:** Owner, Admin, and Regular User

#### Values Management

* Values (Ownership, Kaizen, Support, Mastery) are fixed and not configurable through an admin UI.
* The system will use these predefined values for all ❤️ point assignments.

#### Dashboard Settings

* Dashboard visibility: Private | Public | Team-wide
* Toggles to show:

  * Granted ❤️
  * Latest ❤️
  * Leaderboard
* Leaderboard interval selector (default 4 weeks)

#### Branding

* Hardcoded Treewalk brand style
* Card style and color fixed (no user-selectable settings)
* Consistent response preview shown in UI

---

### 📙 Azure Architecture Overview

#### High-Level Diagram

```
Microsoft Teams → Adaptive Card → Azure App Service (Node.js or FastAPI) → Azure SQL Database
                                                       ↘
                                                   Azure Blob Storage (optional for logs/exports)
```

#### Components

* **App Service (Web App)**

  * Handles message parsing, leaderboard computation, data writes
  * Configured for staging & production slots

* **Azure SQL Database**

  * Stores users, ❤️ transactions (HeartRecords with their assigned value), and audit logs.
  * (The separate 'Values' table is no longer needed as values are a fixed enum).

* **Azure Active Directory (AAD)**

  * Microsoft Teams SSO login for secure access

* **Azure Blob Storage**

  * Optional: to store exported CSVs, backup logs

* **Azure Key Vault**

  * Secure storage for Teams API tokens, DB connection strings, and other secrets

* **App Insights + Log Analytics**

  * Basic telemetry and exception tracking

#### Deployment

* Managed via GitHub Actions
* Auto-deploy on `main` to staging, manual promotion to production

#### Environments

* **Development**: dev-heartbot.treewalkapps.net (isolated SQL instance)
* **Production**: heartbot.treewalkapps.net (production Azure SQL, monitored)

#### Security

* Role-based access controls (RBAC) via Azure AD
* All endpoints behind Teams authentication
* Minimum TLS 1.2 enforcement
* Daily backup for database (with 7-day retention)

---

### 📚 Data Model (Simplified)

#### Users Table

* `id`
* `name`
* `email`
* `team`
* `birthday`
* `role`
* `department`

#### HeartRecords Table (formerly Karma)

* `id`
* `giver_id`
* `recipient_id`
* `timestamp`
* `reason`
* `value` (enum: Ownership | Kaizen | Support | Mastery) - This is a fixed enum.

#### Values Table

* This table is no longer required as values are fixed and part of an Enum in the `HeartRecords` table.

#### Audit Table (Optional)

* `id`
* `raw_message`
* `status` (parsed | rejected)
* `notes`

---

### ⚡ Tech Stack

* **Frontend**: Microsoft Teams Tab app (React) + Adaptive Cards (chat triggers)
* **Backend**: Azure App Service (Python/FastAPI or Node.js/Express)
* **Database**: Azure SQL
* **Auth**: Azure AD SSO for Teams
* **Storage**: Azure Blob (optional, for exports)
* **Secrets**: Azure Key Vault
* **Monitoring**: Azure Application Insights

---

### ✅ Non-Goals (v1)

* No reward system (coins or fulfillment)
* No Slack or Zapier integration
* No AI features (sentiment, NLP, tagging suggestions)
* No birthday automation beyond reminders
* No real-time card previews, randomized value suggestions, or time-triggered leaderboard posts
* No ❤️ point reassignment

---

### ⏳ Timeline Targets

* Week 1: Finalize PRD, mockups, and architecture sketch
* Week 2–3: Build core parsing engine, approval flow, database schema for ❤️ points
* Week 4: Build tabs for Feed, Leaderboard, Reports
* Week 5: Deploy for test channel (Recognition & Gratitude)
* Week 6: Production release org-wide

---

### ✨ Next Steps

1. Incorporate screenshots into UI spec with layout examples
2. Register Microsoft Teams App with SSO permissions
3. Build GitHub issues from this PRD for dev execution
