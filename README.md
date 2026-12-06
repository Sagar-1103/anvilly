# Anvilly: AI Full-Stack Web & Mobile App Generator

Anvilly is an autonomous AI developer platform that transforms natural language prompts into working web and mobile applications across both the **Web IDE** and the **native Expo Mobile App**. It provisions isolated E2B cloud sandboxes, runs a multi-step agent loop with real-time SSE streaming and human-in-the-loop Q&A, encrypts per-user BYOK LLM credentials, and lets you preview apps live or ship standalone Android APK/AAB builds directly from your phone.

Demo Video (Web): [YouTube Demo](https://youtu.be/rD1jf3OR3is?si=PlAw13TwdDk6QJOL)  
Demo Video (Mobile): [YouTube Demo](https://youtu.be/6sNOzO7ARVs?si=fLzNEGlwbAeoV0Ez)

---

## Application Preview

### Web IDE Demo

https://github.com/user-attachments/assets/048228ce-6d7d-4f8a-8a1a-f81ab08158a7

### Mobile App Demo

Watch on YouTube: [Mobile App Demo](https://youtu.be/6sNOzO7ARVs?si=fLzNEGlwbAeoV0Ez)

---

## Features

- **Prompt to Web or Mobile App**: Generate full web apps (`React + Bun + Tailwind CSS + Shadcn UI`) or mobile apps (`React Native + Expo SDK`) from natural language.
- **Cross-Platform Web IDE & Native Mobile App**: Build and iterate from either the Next.js browser IDE or the Expo iOS/Android mobile app with shared projects, chat history, and cloud sandboxes.
- **Bring Your Own Key (BYOK) & Encrypted Credential Vault**: Supports **OpenAI**, **DeepSeek**, and **OpenRouter** keys (plus Expo tokens for mobile builds), encrypted at rest with AES-GCM via the isolated credential service.
- **Isolated Cloud Sandboxes (E2B)**: Every project runs inside a dedicated E2B container with isolated CPU, RAM, filesystem, and auto-managed dev servers.
- **Autonomous Agentic Tool Loop**: Plans architecture, writes/reads/deletes files, executes shell commands, builds to verify compilation, and restarts dev servers with automatic preview reloading.
- **Interactive Human-in-the-Loop Q&A**: When design or product choices are ambiguous, the agent pauses and streams interactive multi-choice `Design Decision` cards (plus custom answers) into chat.
- **Real-Time SSE Streaming & Compaction**: Streams live text, grouped tool actions, Q&A prompts, and `restart_project` signals via SSE, backed by tiered context compaction and Redis active-session recovery.
- **Live Web & Expo Previews**: Interactive responsive iframe preview on Web, embedded mobile `WebPreview` + `ExpoPreview` QR (`exps://` tunnels) on Mobile, and background Puppeteer WebP project thumbnails.
- **Cloud Android Builds (EAS APK / AAB)**: Trigger, track, cancel, and download standalone Android builds directly from the mobile app (`Cloud Builds`).
- **Offline Queue & MMKV Caching (Mobile)**: Caches project lists, chat histories, and build records locally via MMKV and queues offline prompts/project creations until connectivity returns.
- **Push Notifications & OTA Updates (Mobile)**: Native `expo-notifications` alerts for build status, agent completion, and Q&A input, plus `expo-updates` in-app update prompts.
- **Authentication & Multi-Tenant Isolation**: Credentials (bcrypt) and OAuth (Google, GitHub, Discord) across Web (`NextAuth.js`) and Mobile (Google Native Sign-In + direct OAuth PKCE).

---

## Tech Stack

### Web IDE (`apps/web`)
- **Framework**: Next.js 16 (App Router) & React 19
- **Language**: TypeScript
- **Styling & UI**: Tailwind CSS v4, `tw-animate-css`, Radix UI, Lucide React, Sonner
- **Code Editor**: Monaco Editor (`@monaco-editor/react`)
- **Preview & Rendering**: `qrcode.react`, `react-markdown`, `remark-gfm`
- **Authentication**: NextAuth.js (JWT session strategy)

### Mobile App (`apps/mobile`)
- **Framework**: Expo SDK 58 (`expo-router`) & React Native 0.88 (React 19)
- **Language**: TypeScript
- **State & Storage**: Zustand 5, `react-native-mmkv`, `expo-secure-store`
- **Streaming & Preview**: `expo/fetch` (`ReadableStream` SSE), `react-native-webview`, `react-native-qrcode-svg`
- **Mobile Platform**: `expo-notifications`, `expo-updates`, `@react-native-google-signin/google-signin`, `@react-native-community/netinfo`, `lucide-react-native`

### Backend & AI (`apps/backend`)
- **Runtime & HTTP**: Bun (`Bun.serve`) with custom lightweight `Router` and `TransformStream` SSE
- **AI / LLM Engine**: Unified `OpenAICompatibleProvider` (`openai` SDK) supporting OpenAI, DeepSeek, and OpenRouter
- **Cloud Sandboxes & Builds**: E2B (`@e2b/code-interpreter`, `e2b`) & EAS CLI cloud build orchestration
- **Screenshots & Notifications**: Puppeteer (`@sparticuz/chromium-min` / headless Chromium) & Expo Push API
- **Caching & Validation**: Redis (`redis`), Zod v4

### Credential Service (`apps/credential-service`)
- **Runtime**: Bun (`Bun.serve`)
- **Security**: Per-user AES encryption, internal secret verification, Prisma + PostgreSQL

### Database & Monorepo (`packages/db`)
- **Database & ORM**: PostgreSQL + Prisma 7 (`@prisma/client`, `@prisma/adapter-pg`)
- **Monorepo Engine**: Turborepo v2 (`turbo`) with Bun workspaces

---

## Architecture

![Anvilly System Architecture](./anvilly-architecture.png)

- **Client Layer (Web & Mobile)**: Next.js Monaco IDE and Expo iOS/Android app sharing real-time SSE streams, live previews, and project state.
- **Orchestration Layer (Backend)**: Bun HTTP/SSE server managing auth, E2B sandboxes, the autonomous agent loop, context compaction, push notifications, and EAS build polling.
- **Vault Layer (Credential Service)**: Isolated microservice that encrypts/decrypts user LLM API keys and Expo tokens.
- **Intelligence Layer (BYOK Multi-Provider)**: Routes user-configured keys to OpenAI, DeepSeek, or OpenRouter models.
- **Runtime Layer (E2B + EAS)**: Persistent E2B cloud sandboxes for live web/Expo dev servers plus Expo Application Services (EAS) for standalone Android builds.
- **Persistence Layer (PostgreSQL & Redis)**: PostgreSQL stores users, projects, history, builds, push tokens, and encrypted keys via Prisma; Redis manages agent locks, active session state, and caches.

---

## Getting Started

Follow these steps to set up and run Anvilly locally.

### Prerequisites

- **Bun**: v1.2+ ([Installation Guide](https://bun.sh))
- **Node.js**: v18+ (for Next.js / Expo tooling compatibility)
- **PostgreSQL**: Local PostgreSQL instance or hosted database (Neon, Supabase, etc.)
- **Redis**: Local Redis instance or hosted service (Upstash, Redis Cloud)
- **E2B API Key**: Account at [e2b.dev](https://e2b.dev)
- **User LLM Key**: OpenAI, DeepSeek, or OpenRouter API key (configured per-user inside the in-app **API Key Vault** after signing in)

---

### 1. Repository Setup

Clone the repository and install all monorepo dependencies using Bun:

```bash
git clone https://github.com/Sagar-1103/anvilly.git
cd anvilly
bun install
```

---

### 2. Environment Configuration

#### Database Package Configuration
Create `packages/db/.env`:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/anvilly_db"
```

#### Credential Service Configuration
Create `apps/credential-service/.env` (see [apps/credential-service/.env.example](./apps/credential-service/.env.example)):

```env
PORT=3002
JWT_SECRET="your_jwt_secret_key_minimum_32_characters"
MASTER_ENCRYPTION_KEY="your_64_char_hex_encryption_key"
INTERNAL_SERVICE_SECRET="your_internal_service_secret"
DATABASE_URL="postgresql://username:password@localhost:5432/anvilly_db"
CORS_ORIGINS="http://localhost:3000,http://localhost:3001"
```

#### Backend Configuration
Create `apps/backend/.env` (see [apps/backend/.env.example](./apps/backend/.env.example)):

```env
PORT=3001
CORS_ORIGIN="http://localhost:3000"
JWT_SECRET="your_jwt_secret_key_minimum_32_characters"

# Credential Service
CREDENTIAL_SERVICE_URL="http://127.0.0.1:3002"
INTERNAL_SERVICE_SECRET="your_internal_service_secret"
CRON_SECRET="your_cron_secret_for_build_polling"

# E2B Sandbox Platform
E2B_API_KEY="your_e2b_api_key"
SANDBOX_TIMEOUT_MS=240000

# Cache & Database
REDIS_URL="redis://localhost:6379"
DATABASE_URL="postgresql://username:password@localhost:5432/anvilly_db"

# Optional Mobile OAuth Providers
GOOGLE_CLIENT_ID="your_google_web_client_id"
GOOGLE_CLIENT_SECRET="your_google_client_secret"
MOBILE_GITHUB_CLIENT_ID="your_mobile_github_client_id"
MOBILE_GITHUB_CLIENT_SECRET="your_mobile_github_client_secret"
DISCORD_CLIENT_ID="your_discord_client_id"
DISCORD_CLIENT_SECRET="your_discord_client_secret"
```

#### Web App Configuration
Create `apps/web/.env` (see [apps/web/.env.example](./apps/web/.env.example)):

```env
DATABASE_URL="postgresql://username:password@localhost:5432/anvilly_db"
JWT_SECRET="your_jwt_secret_key_minimum_32_characters"
NEXTAUTH_URL="http://localhost:3000"
NEXT_PUBLIC_BACKEND_URL="http://localhost:3001"
CREDENTIAL_SERVICE_URL="http://127.0.0.1:3002"

# Optional OAuth Providers
AUTH_GITHUB_ID="your_web_github_client_id"
AUTH_GITHUB_SECRET="your_web_github_client_secret"
GOOGLE_CLIENT_ID="your_google_client_id"
GOOGLE_CLIENT_SECRET="your_google_client_secret"
DISCORD_CLIENT_ID="your_discord_client_id"
DISCORD_CLIENT_SECRET="your_discord_client_secret"
```

#### Mobile App Configuration
Create `apps/mobile/.env` (see [apps/mobile/.env.example](./apps/mobile/.env.example)):

```env
EXPO_PUBLIC_WEB_URL=http://10.0.2.2:3000
EXPO_PUBLIC_BACKEND_URL=http://10.0.2.2:3001

# Public OAuth Client IDs (optional)
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your_google_web_client_id
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your_google_ios_client_id
EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME=com.googleusercontent.apps.your_google_ios_client_prefix
EXPO_PUBLIC_GITHUB_CLIENT_ID=your_mobile_github_client_id
EXPO_PUBLIC_DISCORD_CLIENT_ID=your_discord_client_id
```

*(For Android FCM push notifications and Google Native Sign-In on a device/emulator, place your Firebase `google-services.json` in `apps/mobile/`—see [apps/mobile/README.md](./apps/mobile/README.md) for EAS build & OTA update commands.)*

---

### 3. Database Initialization

Push the Prisma schema to your PostgreSQL database and build `@repo/db`:

```bash
bunx prisma db push --schema=packages/db/prisma/schema.prisma
bun run --filter @repo/db build
```

---

### 4. Running the Application

Start the backend, credential service, and web app via Turborepo:

```bash
bun dev
```

This concurrently starts:
- **Web App**: `http://localhost:3000`
- **Backend API**: `http://localhost:3001`
- **Credential Service**: `http://localhost:3002`

To run the **Mobile App** in a separate terminal:

```bash
cd apps/mobile
bun run dev
```

---

## Agent Capabilities & Sandboxing

When a user submits a prompt, Anvilly initializes an E2B sandboxed workspace and executes an autonomous agent loop:

| Tool | Purpose |
|---|---|
| `write_file_tool` | Creates or replaces application source files inside the sandbox. |
| `read_file_tool` | Inspects existing project files or configuration templates. |
| `delete_file_tool` | Removes obsolete or conflicting files during code refactoring. |
| `bash_tool` | Installs dependencies (`bun add`, `npx expo install`, etc.) and inspects files. |
| `build_project_tool` | Runs verification builds (`bun run build` / `npx tsc --noEmit`) to catch compile errors. |
| `run_project_tool` | Starts or restarts the dev server (Bun/Expo) and triggers live preview refreshes. |
| `qna_tool` | Pauses execution and streams interactive design choices when clarification is needed. |
