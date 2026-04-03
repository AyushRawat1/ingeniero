# Ingeniero

> Autonomous coding agent powered by Claude. Assign tasks, watch it write code, review the PR.

Ingeniero connects to your GitHub repositories and Jira board. You describe what you want built — in plain English or via a Jira ticket — and the agent clones your repo, explores the codebase, writes the code, runs tests, commits, and opens a pull request. You review and approve.

---

## How It Works

```
You create a task (or assign a Jira ticket to the bot)
        ↓
Ingeniero clones your repo to a sandboxed workspace
        ↓
Claude reads files, searches code, understands the codebase
        ↓
Claude writes code, fixes errors, runs tests
        ↓
Changes are committed and pushed to a new branch
        ↓
A GitHub PR is opened automatically
        ↓
You review the diff in the UI and click Approve or Reject
        ↓
PR is merged (or closed) — Jira ticket updated automatically
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Agent brain | Claude (Anthropic API) |
| Backend API | FastAPI + Python 3.12 |
| Task queue | Celery + Redis |
| Database | MongoDB (Motor async driver) |
| Frontend | Next.js 14 + Tailwind CSS |
| Git operations | GitPython |
| GitHub integration | PyGithub |
| Jira integration | python-jira |
| Infrastructure | Docker / Podman Compose |

---

## Prerequisites

Before you start, you need accounts and credentials for:

- **Anthropic** — for the Claude API (the agent brain)
- **GitHub** — for OAuth login and repo access
- **Jira** (optional) — for automatic ticket-to-task triggering
- **Docker or Podman** — to run the stack locally

---

## Step-by-Step Setup

### Step 1 — Clone the Repository

```bash
git clone https://github.com/AyushRawat1/ingeniero.git
cd ingeniero
```

---

### Step 2 — Get Your Anthropic API Key

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Sign in or create an account
3. Click **API Keys** in the left sidebar
4. Click **Create Key**, give it a name (e.g. `ingeniero`)
5. Copy the key — it starts with `sk-ant-...`
6. Add credits at **Billing → Add Credits** (minimum $5)

> The key is only shown once. Copy it immediately.

---

### Step 3 — Create a GitHub OAuth App

This is required for the "Sign in with GitHub" button.

1. Go to [github.com/settings/developers](https://github.com/settings/developers)
2. Click **OAuth Apps** → **New OAuth App**
3. Fill in:
   - **Application name:** `Ingeniero`
   - **Homepage URL:** `http://localhost:3000`
   - **Authorization callback URL:** `http://localhost:3000/auth/callback`
4. Click **Register application**
5. Copy the **Client ID**
6. Click **Generate a new client secret** → copy it

---

### Step 4 — Create a GitHub Personal Access Token

This is used by the agent to clone repos and open PRs.

1. Go to [github.com/settings/tokens/new](https://github.com/settings/tokens/new) (Classic)
2. Note: `ingeniero-agent`
3. Expiration: 90 days
4. Check the **`repo`** scope (top-level — checks all sub-scopes)
5. Click **Generate token** → copy it (starts with `ghp_` or `github_pat_`)

---

### Step 5 — Configure Environment Variables

```bash
cp .env.example .env
```

Open `.env` and fill in your values:

```env
# Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# GitHub OAuth App (from Step 3)
GITHUB_CLIENT_ID=Ov23li...
GITHUB_CLIENT_SECRET=abc123...

# GitHub Personal Access Token (from Step 4)
GITHUB_TOKEN=ghp_...

# Auth
JWT_SECRET=pick-any-long-random-string-here

# Leave the rest as-is for local development
MONGO_URI=mongodb://mongo:27017
REDIS_URL=redis://redis:6379/0
CLAUDE_MODEL=claude-haiku-4-5-20251001
MAX_AGENT_STEPS=40
```

Then create the frontend env file:

```bash
# frontend/.env.local
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_GITHUB_CLIENT_ID=Ov23li...   # same as GITHUB_CLIENT_ID above
```

---

### Step 6 — Start the Stack

**With Docker:**
```bash
docker compose up --build
```

**With Podman:**
```bash
podman-compose up --build
```

First run takes 3-5 minutes (downloading images + installing dependencies).

You'll know it's ready when you see:
```
backend_1  | INFO:     Application startup complete.
frontend_1 | ▲ Next.js 14.2.3 - Local: http://localhost:3000
worker_1   | celery@... ready.
```

**Services running:**

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |

---

### Step 7 — Sign In

1. Open **http://localhost:3000**
2. Click **Sign in with GitHub**
3. Authorize Ingeniero on GitHub
4. You'll be redirected to the dashboard

---

### Step 8 — Connect a Repository

1. Click **Repos** in the left sidebar
2. Click **Connect Repo**
3. Paste your GitHub repository URL (e.g. `https://github.com/yourname/your-repo`)
4. Click **Add**

The agent will clone this repo when running tasks against it.

---

### Step 9 — Create Your First Task

1. Click **New Task** (top right of the dashboard)
2. Fill in:
   - **Title** — short summary of what you want (e.g. "Add user authentication")
   - **Description** — detailed instructions for the agent. Be specific:
     - Which files to modify
     - What the expected behaviour is
     - Any constraints (e.g. "use the existing User model", "don't modify tests")
   - **Repository** — select from the dropdown
   - **Jira Ticket** — optional, links the task to a Jira ticket
3. Click **Run Agent**

---

### Step 10 — Watch the Agent Work

After creating a task, you'll be taken to the task detail page with:

- **Live log stream** — see every step the agent takes in real time (reading files, writing code, running tests, committing)
- **Status badge** — `Queued → Running → Needs Review`

The agent will:
1. Clone your repo
2. Explore the codebase (list files, read key files)
3. Write or modify the necessary code
4. Run tests if it detects a test suite (pytest, npm test, etc.)
5. Commit all changes to a new branch (`ingeniero/<task-id>`)
6. Push the branch and open a GitHub PR

---

### Step 11 — Review and Approve

When the agent finishes, the task status changes to **Needs Review**.

On the task detail page:
- **Code changes** panel shows the diff (what was added/removed)
- **View on GitHub** link opens the PR directly
- **Approve & Merge** — merges the PR via GitHub API
- **Reject** — closes the PR (with a comment explaining it was rejected)

---

## Jira Integration (Optional)

Jira integration lets tickets automatically trigger agent tasks when assigned to a bot account.

### Setup

1. Go to **Settings** in the Ingeniero sidebar
2. Fill in your Jira credentials:
   - **Jira URL:** `https://yourname.atlassian.net`
   - **Email:** your Atlassian email
   - **API Token:** create at [id.atlassian.com/manage-profile/security/api-tokens](https://id.atlassian.com/manage-profile/security/api-tokens)
3. Click **Save**

### Webhook Setup

For auto-triggering, Jira needs to send events to Ingeniero. Use [ngrok](https://ngrok.com) if running locally:

```bash
# Terminal 1 — run the stack
podman-compose up

# Terminal 2 — expose your local server
ngrok http 8000
# Copy the URL: https://abc123.ngrok-free.app
```

In Jira:
1. Go to `https://yourname.atlassian.net/plugins/servlet/webhooks`
2. Click **Create a WebHook**
3. URL: `https://abc123.ngrok-free.app/webhooks/jira`
4. Events: check **Issue Created** and **Issue Updated**
5. Save

### Using It

Set `JIRA_BOT_EMAIL` in your `.env` to the email of a Jira user (can be your own for personal use).

Whenever you assign a Jira ticket to that user, Ingeniero automatically:
1. Creates a task from the ticket summary and description
2. Runs the agent
3. Comments the PR link on the Jira ticket
4. Moves the ticket to "In Review"

When you approve in Ingeniero, the Jira ticket moves to "Done".

---

## Writing Good Task Descriptions

The quality of the agent's output directly depends on how well you describe the task. Here's the difference:

**Bad description:**
```
Add login
```

**Good description:**
```
Add JWT email/password authentication to the API.

1. Add POST /auth/register — accepts email + password, hashes with bcrypt,
   saves to the users collection in MongoDB, returns a JWT token.
2. Add POST /auth/login — verifies email + password against the stored hash,
   returns a JWT on success or 401 on failure.
3. Token should expire in 24 hours.
4. Use the existing User model in backend/models/user.py.
5. Add tests in tests/test_auth.py covering register, login, and invalid credentials.
```

**Tips:**
- Mention specific file paths when you know them
- Describe the expected inputs and outputs
- List acceptance criteria clearly
- Reference existing code patterns to follow
- Mention what NOT to change if relevant

---

## Project Structure

```
ingeniero/
├── backend/
│   ├── agent/
│   │   ├── loop.py          # Core Claude agent loop (plan → act → commit)
│   │   └── tools.py         # Agent tools: read_file, write_file, run_command...
│   ├── api/
│   │   ├── auth.py          # GitHub OAuth + JWT endpoints
│   │   ├── tasks.py         # Task CRUD + SSE log streaming
│   │   ├── repos.py         # Repo management
│   │   └── webhooks.py      # Jira + GitHub webhook handlers
│   ├── integrations/
│   │   ├── github_client.py # GitHub API (PRs, merges, repo info)
│   │   └── jira_client.py   # Jira API (tickets, transitions, comments)
│   ├── worker/
│   │   ├── celery_app.py    # Celery configuration
│   │   └── tasks.py         # Background task: runs agent, opens PR
│   ├── models/              # Pydantic models (Task, User)
│   ├── config.py            # All environment variable config
│   ├── database.py          # MongoDB connection + indexes
│   └── main.py              # FastAPI app entry point
├── frontend/
│   └── src/
│       ├── app/             # Next.js pages (dashboard, tasks, settings)
│       └── components/      # UI components (TaskCard, LogStream, DiffViewer...)
├── docker-compose.yml
└── .env.example
```

---

## Agent Tools

The agent has access to these tools when working on your codebase:

| Tool | What It Does |
|------|-------------|
| `read_file` | Read any file with optional line range |
| `write_file` | Create or overwrite a file |
| `list_files` | Show directory tree |
| `search_code` | Grep across all files |
| `run_command` | Run shell commands (tests, linters, installs) |
| `git_diff` | See what changed |
| `git_status` | See modified/untracked files |

All tools are sandboxed to the cloned workspace — the agent cannot access anything outside the repo.

---

## Troubleshooting

### "Waiting for agent to start..." for a long time
The Celery worker isn't picking up the task. Check worker logs:
```bash
podman logs ingeniero_worker_1 --tail 20
```

### "Your credit balance is too low"
Your Anthropic account has no credits. Add credits at [console.anthropic.com/settings/billing](https://console.anthropic.com/settings/billing).

### "ModuleNotFoundError: No module named 'agent'"
PYTHONPATH is not set. Make sure your `docker-compose.yml` has `PYTHONPATH: /app` under both `backend` and `worker` services.

### Failed tasks cluttering the dashboard
Clear them via the MongoDB shell:
```bash
# Docker
docker exec -it ingeniero_mongo_1 mongosh ingeniero --eval "db.tasks.deleteMany({status:'FAILED'})"

# Podman
podman exec ingeniero_mongo_1 mongosh ingeniero --eval "db.tasks.deleteMany({status:'FAILED'})"
```

### GitHub OAuth 404
Your `NEXT_PUBLIC_GITHUB_CLIENT_ID` is missing or wrong. Check `frontend/.env.local` and restart the frontend container.

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | Your Anthropic API key |
| `GITHUB_CLIENT_ID` | Yes | GitHub OAuth App client ID |
| `GITHUB_CLIENT_SECRET` | Yes | GitHub OAuth App client secret |
| `GITHUB_TOKEN` | Yes | Personal access token for repo access |
| `JWT_SECRET` | Yes | Secret for signing JWTs (any random string) |
| `JIRA_URL` | No | Your Jira instance URL |
| `JIRA_EMAIL` | No | Your Jira account email |
| `JIRA_API_TOKEN` | No | Your Jira API token |
| `JIRA_BOT_EMAIL` | No | Email of the Jira user that triggers the agent |
| `CLAUDE_MODEL` | No | Claude model to use (default: `claude-haiku-4-5-20251001`) |
| `MAX_AGENT_STEPS` | No | Max tool calls per task (default: 40) |
| `MONGO_URI` | No | MongoDB connection string |
| `REDIS_URL` | No | Redis connection string |

---

## License

MIT
