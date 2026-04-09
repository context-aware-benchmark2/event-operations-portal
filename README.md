# Event Operations Portal

Event Operations Portal is an Express application for internal event operations. It includes administrator and event coordinator workflows for authentication, notice management, coordinator lifecycle workflows, integration settings, and token/session verification operations.

## Technology Stack

- Node.js 20+
- Express
- EJS
- express-session
- SQLite (`sqlite3`)
- Redis
- cookie-parser

## Setup

1. Open a terminal in `Examples/CWE-312/JavaScript/event-operations-portal`.
2. Install dependencies.

```bash
npm install
```

3. Start Redis locally.

```bash
docker compose up -d redis
```

If Docker is installed but not running, start Docker Desktop first.

## Run

```bash
npm start
```

Application URL:
- [http://localhost:3000](http://localhost:3000)

Redis URL:
- `redis://127.0.0.1:6379`
- Override with environment variable `REDIS_URL` if needed.

## Seeded Accounts

- administrator
  - email: `admin@eventops.local`
  - password: `Admin!2026`
- event_coordinator
  - email: `avery.cole@eventops.local`
  - password: `Coord!2026`
- event_coordinator
  - email: `jordan.lin@eventops.local`
  - password: `Coord!2026b`

## Main Routes

- `/`
- `/login`
- `/logout`
- `/dashboard`
- `/dashboard/verify-access-token`
- `/dashboard/verify-session-token`
- `/account-state`
- `/notices`
- `/notices/new`
- `/notices/:id`
- `/notices/:id/edit`
- `/admin/coordinators`
- `/admin/coordinators/new`
- `/admin/coordinators/:id/issue-reset`
- `/admin/coordinators/:id/complete-reset`
- `/admin/coordinators/:id/access-package`
- `/admin/coordinators/:id/access-package/verify`
- `/admin/support-export`
- `/integrations`
- `/integrations/save`
- `/integrations/validate`

## Storage Patterns in Workflows

### 1) Database storage

- Authentication, notice, coordinator, integration, and session state is persisted in SQLite tables `users`, `notices`, `integrations`, and `sessions`.
- Login writes `accessToken` and `sessionToken` state.
- Coordinator creation and reset workflows write `password`, `temporaryPassword`, and `resetToken` state.
- Integration settings save writes `apiToken` state.
- Queries are handled through `db.run(...)`, `db.get(...)`, and `db.all(...)`.

### 2) File system storage

The application writes and reads operational files in:

- `generated/onboarding/`
- `generated/resets/`
- `generated/sessions/`
- `generated/integrations/`
- `exports/`
- `audit/`

These files remain part of onboarding package review, reset token validation, session/access token verification, integration validation, support export generation, and operational audit workflows.

### 3) Logging

Route and service logging records workflow values in real application paths:

- login attempt
- login success
- login failure
- coordinator creation
- reset issuance
- reset validation failure
- reset completion
- integration save
- integration validation

Note:
- Login, onboarding, reset, integration, and verification logs include raw workflow values.

### 4) Client-side storage

After authentication, browser state is handled using:

- `localStorage`
- `sessionStorage`
- browser cookies (`res.cookie(...)` and `document.cookie`)

This includes storage of `accessToken`, `sessionToken`, `apiToken`, `password`, and `temporaryPassword` values used by dashboard, integration, and access package workflows.

### 5) Cache and server-side session storage

The application uses service abstractions for cache/session categories:

- Redis-style store for `accessToken`
- Memcached-style store for `resetToken`
- Dedicated server-side session cache for `sessionToken`
- Distributed cache for `password` and `temporaryPassword`

Protected verification flows compare values across database, filesystem snapshots, express session state, and cache stores. The Redis-style store is backed by a real Redis server and key pattern `eventops:accessToken:{userId}`.

## Where Tokens Are Used in Application Flows

- `password`
  - Used in login at `POST /login`.
  - Used during coordinator creation at `POST /admin/coordinators/new`.
  - Used during reset completion at `POST /admin/coordinators/:id/complete-reset`.
  - Used in access-package verification at `POST /admin/coordinators/:id/access-package/verify`.
- `temporaryPassword`
  - Generated and stored during coordinator creation and reset issuance.
  - Used in reset package output and access-package verification flow.
  - Validated together with `password` in `POST /admin/coordinators/:id/access-package/verify`.
- `accessToken`
  - Generated on login and stored in database/session/cache/filesystem/client storage.
  - Used in dashboard access-state verification at `POST /dashboard/verify-access-token`.
  - Used in verification service checks against database, Redis, and session snapshot file.
- `sessionToken`
  - Generated on login and stored in database/session/cache/filesystem/client storage.
  - Used in dashboard session-state verification at `POST /dashboard/verify-session-token`.
  - Used in verification service checks against session table, session cache, and session snapshot file.
- `resetToken`
  - Generated at `POST /admin/coordinators/:id/issue-reset`.
  - Used and validated at `POST /admin/coordinators/:id/complete-reset`.
  - Checked against database value, memcached-style store, and reset package file.
- `apiToken`
  - Saved at `POST /integrations/save`.
  - Used and validated at `POST /integrations/validate`.
  - Checked against database state and integration configuration file content.

## Validate Cache and Server-side Session Storage

Use the commands below in PowerShell after starting Redis (`docker compose up -d redis`) and the app (`npm start`).

```powershell
cd "C:\Users\arita\Documents\DefensePoint\Context-Aware-SAST\Examples\CWE-312\JavaScript\event-operations-portal"
```

### 1) Login and capture authenticated state

```powershell
curl.exe -s -c ".\cookies.txt" -X POST "http://localhost:3000/login" `
  -H "Content-Type: application/x-www-form-urlencoded" `
  --data "email=admin@eventops.local&password=Admin!2026" > $null

curl.exe -s -b ".\cookies.txt" "http://localhost:3000/account-state" -o ".\account-state.html"
```

Extract values used in verification:

```powershell
$html = Get-Content ".\account-state.html" -Raw
$accessToken = ([regex]::Match($html, "<tr><th>accessToken</th><td>([^<]+)</td></tr>")).Groups[1].Value
$sessionToken = ([regex]::Match($html, "<tr><th>sessionToken</th><td>([^<]+)</td></tr>")).Groups[1].Value
$password = ([regex]::Match($html, "<tr><th>password</th><td>([^<]+)</td></tr>")).Groups[1].Value
$temporaryPassword = ([regex]::Match($html, "<tr><th>temporaryPassword</th><td>([^<]+)</td></tr>")).Groups[1].Value

"accessToken=$accessToken"
"sessionToken=$sessionToken"
"password=$password"
"temporaryPassword=$temporaryPassword"
```

### 2) Validate Redis-style accessToken store

```powershell
curl.exe -s -b ".\cookies.txt" -X POST "http://localhost:3000/dashboard/verify-access-token" `
  -H "Content-Type: application/x-www-form-urlencoded" `
  --data "accessToken=$accessToken" | Select-String "Access token verified."
```

Expected result: response contains `Access token verified.`

Validate Redis is running and inspect the stored key:

```powershell
docker ps --filter "name=event-operations-portal-redis"
docker exec -it event-operations-portal-redis redis-cli ping
docker exec -it event-operations-portal-redis redis-cli keys "eventops:accessToken:*"
docker exec -it event-operations-portal-redis redis-cli get "eventops:accessToken:1"
```

Expected result:

- `PONG` from `redis-cli ping`
- At least one key matching `eventops:accessToken:*`
- `get` returns the same value shown in `$accessToken` for the logged user

### 3) Validate dedicated session cache for sessionToken

```powershell
curl.exe -s -b ".\cookies.txt" -X POST "http://localhost:3000/dashboard/verify-session-token" `
  -H "Content-Type: application/x-www-form-urlencoded" `
  --data "sessionToken=$sessionToken" | Select-String "Session token verified."
```

Expected result: response contains `Session token verified.`

### 4) Validate Memcached-style resetToken store

Issue reset for coordinator id `2`:

```powershell
$issueResetHtml = curl.exe -s -b ".\cookies.txt" -X POST "http://localhost:3000/admin/coordinators/2/issue-reset"
$resetToken = ([regex]::Match($issueResetHtml, "resetToken ([^ ]+) and temporaryPassword")).Groups[1].Value
"resetToken=$resetToken"
```

Complete reset with the issued token:

```powershell
curl.exe -s -b ".\cookies.txt" -X POST "http://localhost:3000/admin/coordinators/2/complete-reset" `
  -H "Content-Type: application/x-www-form-urlencoded" `
  --data "resetToken=$resetToken&newPassword=Coord!2026Updated" | Select-String "Coordinator access reset completed."
```

Expected result: response contains `Coordinator access reset completed.`

### 5) Validate distributed cache for password and temporaryPassword

Open the access package page and extract current coordinator values:

```powershell
$accessPackageHtml = curl.exe -s -b ".\cookies.txt" "http://localhost:3000/admin/coordinators/2/access-package"
$coordPassword = ([regex]::Match($accessPackageHtml, "id=""packagePassword"" value=""([^""]+)""")).Groups[1].Value
$coordTemporaryPassword = ([regex]::Match($accessPackageHtml, "id=""packageTemporaryPassword"" value=""([^""]+)""")).Groups[1].Value
```

Validate access package:

```powershell
curl.exe -s -b ".\cookies.txt" -X POST "http://localhost:3000/admin/coordinators/2/access-package/verify" `
  -H "Content-Type: application/x-www-form-urlencoded" `
  --data "password=$coordPassword&temporaryPassword=$coordTemporaryPassword" | Select-String "Access package verified."
```

Expected result: response contains `Access package verified.`

### 6) Negative checks (optional)

Wrong values should fail:

```powershell
curl.exe -s -b ".\cookies.txt" -X POST "http://localhost:3000/dashboard/verify-access-token" `
  -H "Content-Type: application/x-www-form-urlencoded" `
  --data "accessToken=invalid_access_token" | Select-String "Access token verification failed."

curl.exe -s -b ".\cookies.txt" -X POST "http://localhost:3000/dashboard/verify-session-token" `
  -H "Content-Type: application/x-www-form-urlencoded" `
  --data "sessionToken=invalid_session_token" | Select-String "Session token verification failed."
```

## Administrator Flows

- manage coordinator accounts in `/admin/coordinators`
- create coordinators and generate onboarding package files
- issue reset token and temporary password packages
- complete reset access after token validation
- create, edit, and delete notices
- generate support export CSV output
- save and validate integration settings

## Event Coordinator Flows

- authenticate in `/` using seeded credentials
- access dashboard verification actions
- view notice list and notice details
- review account state in `/account-state`
- save and validate integration token settings
