# Anvilly Backend: Autonomous AI Agent Orchestrator & Sandbox Engine

## Features

- **Autonomous Agent Loop**: Iterative ReAct-style agent cycle that plans architecture, writes/reads/deletes files, installs packages, runs builds, and restarts dev servers.
- **Agent Tool Ecosystem**:
  - `write_file_tool`: Creates or updates source code inside the sandbox container.
  - `read_file_tool`: Reads configuration files and existing code to guide subsequent edits.
  - `delete_file_tool`: Deletes obsolete or conflicting files during refactoring.
  - `bash_tool`: Executes shell commands inside `/home/user/app` (e.g., package installations).
  - `build_project_tool`: Runs verification builds (`bun run build` / `npx tsc --noEmit`) and reports errors back to the agent.
  - `run_project_tool`: Starts/restarts development servers (Bun/Expo) and emits `restart_project` to clients.
  - `qna_tool`: Pauses execution and streams structured clarification questions to the client until answered (or timed out).
- **Multi-Provider BYOK LLM Engine**: Unified OpenAI-compatible provider supporting **OpenAI**, **DeepSeek** (including thinking-mode `reasoning_content`), and **OpenRouter**, resolved per-user from the credential service.
- **Isolated E2B Sandboxes**: Provisions dedicated E2B container environments per project with automatic pause/resume lifecycles and Cloudflare/Expo tunnel routing.
- **Server-Sent Events (SSE)**: Web `TransformStream` streaming with 5-second keep-alive heartbeats, delivering live text, tool calls, Q&A prompts, `restart_project`, and classified errors.
- **Tiered Context Compaction & Redis Session State**: Summarizes older turns, maintains active-turn scratchpads and concurrency locks in Redis, and recovers in-flight Q&A sessions across reconnects.
- **Cloud EAS Builds & Push Notifications**: Triggers, cancels, and polls Expo Application Services (EAS) Android builds and dispatches Expo push notifications.
- **Automated Puppeteer Previews**: Background headless Chromium capture generates WebP thumbnails for web projects.
- **Prisma & PostgreSQL Integration**: Manages users, projects, history, builds, push tokens, and notification preferences via `@repo/db`.

---

## Tech Stack

- **Runtime & HTTP**: Bun (`Bun.serve`) with a custom lightweight HTTP router
- **AI / LLM Engine**: `openai` SDK (`OpenAICompatibleProvider` for OpenAI, DeepSeek, OpenRouter)
- **Sandboxes**: E2B Code Interpreter (`@e2b/code-interpreter`, `e2b`)
- **Database**: PostgreSQL with Prisma 7 (`@repo/db`)
- **Cache & Locks**: Redis (`redis`)
- **Headless Browser**: Puppeteer (`puppeteer`, `@sparticuz/chromium-min`)
- **Authentication**: JWT verification (`jsonwebtoken`, `bcryptjs`, `google-auth-library`)
- **Validation**: Zod v4

---

## Architecture

![Anvilly System Architecture](../../anvilly-architecture.png)

- **Client Layer (Web & Mobile)**: Next.js Monaco IDE and Expo iOS/Android app consuming REST and SSE streams.
- **Orchestration Layer (Backend)**: Bun HTTP/SSE server coordinating auth, sandboxes, the agent loop, compaction, EAS builds, and push notifications.
- **Vault Layer (Credential Service)**: Isolated microservice storing encrypted user LLM API keys and Expo tokens.
- **Runtime Layer (E2B + EAS)**: Isolated E2B containers for live web/Expo dev servers plus EAS Cloud for standalone Android APK/AAB compilation.
- **Persistence Layer (PostgreSQL & Redis)**: PostgreSQL stores durable project/build/user records; Redis stores locks, active sessions, and caches.

---

## API Reference

Protected routes require `Authorization: Bearer <jwt>` (cron/internal routes accept `X-Internal-Secret` or `Authorization: Bearer <CRON_SECRET>`).

### System
| Method | Route | Description |
|---|---|---|
| `GET` | `/health`, `/api/health` | Health check returning `{ success: true }`. |

### Auth (`/api/auth`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/api/auth/oauth/google` | Mobile Google Sign-In (`idToken`) exchange returning backend JWT + user. |
| `POST` | `/api/auth/oauth/github` | Mobile GitHub OAuth code exchange returning backend JWT + user. |
| `POST` | `/api/auth/oauth/discord` | Mobile Discord OAuth code exchange returning backend JWT + user. |

### Projects (`/api/projects`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/api/projects` | Creates a project record, generates title/description, and provisions an E2B sandbox. |
| `GET` | `/api/projects` | Lists all projects owned by the authenticated user. |
| `GET` | `/api/projects/:projectId` | Fetches project metadata, preview/tunnel URLs, chat history, and active Redis session state. |
| `POST` | `/api/projects/:projectId` | Runs `agentLoop` for an initial or follow-up prompt and streams SSE events. |
| `POST` | `/api/projects/:projectId/abort` | Aborts an active `agentLoop` run, resolves pending `qna_tool` waits, and releases the project lock. |
| `PATCH` | `/api/projects/:projectId` | Updates project title and description metadata. |
| `DELETE` | `/api/projects/:projectId` | Deletes a project, terminates its E2B sandbox, and clears Redis caches. |
| `POST` | `/api/projects/answer` | Submits the user's answer for a pending `qna_tool` question to resume the agent. |
| `GET` | `/api/projects/ping/:projectId` | Wakes/recreates the sandbox if paused and ensures Web/Expo dev servers are running. |
| `POST` | `/api/projects/:projectId/refresh-thumbnail` | Captures a fresh WebP preview screenshot for a web project. |
| `GET` | `/api/projects/:projectId/files` | Lists the file tree of the project's sandbox. |
| `GET` | `/api/projects/:projectId/files/read?path=<path>` | Reads raw file contents from the sandbox filesystem. |
| `POST` | `/api/projects/:projectId/build` | Triggers an async EAS Android build (`APK` / `AAB`) for an Expo project. |
| `GET` | `/api/projects/:projectId/builds` | Lists and syncs EAS build records for a project. |
| `POST` | `/api/projects/:projectId/builds/:buildId/cancel` | Cancels an active queued/in-progress EAS build. |

### Notifications (`/api/notifications`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/api/notifications/register` | Registers or updates an Expo push token for the authenticated user. |
| `DELETE` | `/api/notifications/register` | Unregisters an Expo push token (e.g., on mobile logout). |
| `GET` | `/api/notifications/preferences` | Fetches per-category notification preferences (`buildComplete`, `buildFailed`, `agentDone`). |
| `PATCH` | `/api/notifications/preferences` | Updates notification preferences. |
| `GET`, `POST` | `/api/notifications/poll-builds` | Polls active EAS builds (authorized via internal or cron secret). |

---

## Environment Configuration

Create `apps/backend/.env` from [.env.example](./.env.example):

```env
PORT=3001
CORS_ORIGIN="http://localhost:3000"
JWT_SECRET="your_jwt_secret_key_minimum_32_characters"

# Credential Service (Required)
CREDENTIAL_SERVICE_URL="http://127.0.0.1:3002"
INTERNAL_SERVICE_SECRET="your_internal_service_secret"
CRON_SECRET="your_cron_secret_for_build_polling"

# E2B Sandbox Platform
E2B_API_KEY="your_e2b_api_key"
SANDBOX_TIMEOUT_MS=240000

# Cache & Database
REDIS_URL="redis://localhost:6379"
DATABASE_URL="postgresql://username:password@localhost:5432/anvilly_db"

# Redis Cache TTLs (Optional - defaults in seconds)
SESSION_TTL_SECONDS=900
STATE_CACHE_TTL_SECONDS=604800
CHAT_CACHE_TTL_SECONDS=3600
LOCK_TTL_SECONDS=120

# Optional Mobile OAuth Providers
GOOGLE_CLIENT_ID="your_google_web_client_id"
GOOGLE_CLIENT_SECRET="your_google_client_secret"
MOBILE_GITHUB_CLIENT_ID="your_mobile_github_client_id"
MOBILE_GITHUB_CLIENT_SECRET="your_mobile_github_client_secret"
DISCORD_CLIENT_ID="your_discord_client_id"
DISCORD_CLIENT_SECRET="your_discord_client_secret"
```

---

## Getting Started

### Prerequisites

- **Bun**: v1.2+ ([Installation](https://bun.sh))
- **PostgreSQL**: Running instance with `@repo/db` schema pushed (`bunx prisma db push --schema=packages/db/prisma/schema.prisma`)
- **Redis**: Running instance (local or hosted)
- **E2B API Key**: From [e2b.dev](https://e2b.dev)
- **Credential Service**: Running instance of `apps/credential-service`

### Installation & Run

From the monorepo root or inside `apps/backend/`:

```bash
# Install dependencies
bun install

# Start backend server
cd apps/backend
bun run dev
```

The backend API server will start on `http://localhost:3001`.
