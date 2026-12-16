# BetterYou — Standalone Frontend (Next.js 16 / React 19 / TypeScript)

This is the standalone frontend repository for **BetterYou (AI Accountability Coach)**. It is fully decoupled from the backend codebase and communicates with the BetterYou Backend strictly over **REST APIs**, **Server-Sent Events (SSE)**, and **WebSockets**.

---

## Quick Start (Local Development)

### 1. Prerequisites
- **Node.js 20+** (Node 22 recommended)
- **npm 10+**
- A running BetterYou Backend URL (either local `http://localhost:4000` or the staging HTTPS URL shared by your backend lead).

### 2. Install & Configure Environment
```bash
npm install
cp .env.example .env.local
```

Edit `.env.local`:
```env
# Point to your local or staging backend
BACKEND_INTERNAL_URL=https://your-staging-backend.example.com

# Keep empty to use Next.js server-side /api/v1/* proxy (avoids CORS)
NEXT_PUBLIC_API_URL=

# Required only for real-time Voice Calls during `npm run dev` against a remote backend
NEXT_PUBLIC_WS_URL=wss://your-staging-backend.example.com
```

> **Security:** Never commit `.env.local`, API keys, or session tokens. All LLM, TTS, STT, Stripe, and database credentials live strictly on the backend server.

### 3. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000`.

### 4. Typecheck, Lint & Production Build
```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## Project Structure
- `src/app/` — Next.js App Router pages:
  - `/` — Marketing landing page (V3 BetterYou)
  - `/login`, `/register`, `/forgot-password`, `/onboarding` — Auth & onboarding flow
  - `/coach` — AI Coach chat (SSE streaming) + Real-time Voice Call UI
  - `/planner` — Daily Focus, Top 3 Priorities, Time Blocks & synced Notepad
  - `/tracker` — Habit & Goal Tracker
  - `/calls` — Scheduled Accountability Calls
  - `/profile`, `/settings`, `/subscribe`, `/help` — User account, theme, Stripe billing & help
  - `/admin` — Admin Command Center (Models, Hybrid Routing, Voice, Prompts, Users, Admin Tech Support Bot)
  - `/api/v1/[...path]` & `/api/v1/chat` — Built-in Next.js server-side proxy forwarding to `BACKEND_INTERNAL_URL`
- `src/components/` — Reusable UI components (`AppShell`, `Sidebar`, `VoiceCallStage`, `AdminAssistantPanel`, `SpeechAccountsPanel`, `ChatMarkdown`, etc.)
- `src/context/AppContext.tsx` — Global authenticated user + synced app state (`profile`, `plannerDays`, `goals`, `goalEntries`, `chatConversations`, `subscription`)
- `src/hooks/useVoiceCall.ts` — Full-duplex WebSocket + AudioWorklet voice call hook
- `src/lib/apiClient.ts` — Typed REST & SSE client wrapper
- `public/audio/` — AudioWorklet processors (`pcm-capture-worklet.js`, `pcm-playback-worklet.js`)
- `ws-proxy-server.js` — Production HTTP + WebSocket proxy wrapper (used by Docker / `standalone` output)

---

## API & WebSocket Documentation
See **[API_AND_WEBSOCKET_DOCS.md](./API_AND_WEBSOCKET_DOCS.md)** for the complete REST API, SSE streaming, and real-time Voice WebSocket specification.
