# BetterYou — Backend API & WebSocket Integration Guide

All frontend requests use `/api/v1/*` (proxied by Next.js to `BACKEND_INTERNAL_URL`, or sent directly if `NEXT_PUBLIC_API_URL` is configured).

---

## 1. Authentication

Every authenticated endpoint expects a Bearer session token in the `Authorization` header:
```http
Authorization: Bearer <session_token>
Content-Type: application/json
```
Tokens are stored client-side in `localStorage` under `sergeant_ai_session_token` (managed by `src/lib/apiClient.ts`).

### Public Auth Endpoints
| Method | Path | Body | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | `{ email, password, name, phone? }` | Creates account and sends 6-digit email OTP |
| `POST` | `/api/v1/auth/verify-email` | `{ email, code }` | Verifies OTP; returns `{ token, user, state }` |
| `POST` | `/api/v1/auth/resend-verification` | `{ email }` | Resends 6-digit email verification code |
| `POST` | `/api/v1/auth/login` | `{ email, password }` | Returns `{ token, user, state }` |
| `POST` | `/api/v1/auth/forgot-password` | `{ email }` | Sends 6-digit password reset code strictly to that account's verified email |
| `POST` | `/api/v1/auth/reset-password` | `{ email, code, password }` | Resets password and invalidates old sessions |
| `GET` | `/api/v1/auth/me` | *(Bearer)* | Returns current `{ user }` |
| `POST` | `/api/v1/auth/logout` | *(Bearer)* | Revokes current session (`204`) |
| `GET` | `/api/v1/auth/onboarding/questions` | — | Returns onboarding questions |
| `POST` | `/api/v1/auth/onboarding` | `{ answers }` | Saves onboarding answers; returns `{ state, onboardingCompleted: true }` |

---

## 2. User State, Planner & Tracker

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/v1/state` | Loads full user `AppState` (`profile`, `plannerDays` including `notes`, `goals`, `goalEntries`, `memory`, `subscription`) |
| `PUT` | `/api/v1/state` | Persists updated user `AppState` snapshot (debounced by `AppContext.tsx`) |
| `DELETE` | `/api/v1/account` | Permanently deletes authenticated user account |

---

## 3. Coach Chat & Conversations (REST + Streaming)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/v1/conversations` | Lists user's chat conversations |
| `POST` | `/api/v1/conversations` | Creates a new chat conversation |
| `GET` | `/api/v1/conversations/:id/messages` | Fetches message history for a conversation |
| `PATCH` | `/api/v1/conversations/:id` | Renames or pins a conversation |
| `DELETE` | `/api/v1/conversations/:id` | Deletes a conversation |
| `POST` | `/api/v1/chat` | Streams AI Coach reply (`text/plain` chunked stream). Body: `{ conversationId, message: { id, role: "user", content, timestamp }, assistantMessageId, replaceActive: true }`. Returns **HTTP `402`** with `{ code: "FREE_LIMIT_REACHED", error }` when a Free user hits their monthly message cap (100/mo) — frontend displays the Upgrade modal. |

---

## 4. Real-Time Voice Calls (WebSocket Protocol)

Voice calls use a two-step flow: **Ticket issuance (REST)** → **Full-duplex audio stream (WebSocket)**.

### Step 1: Request a Short-Lived Voice Ticket
```http
POST /api/v1/voice/ticket
Authorization: Bearer <session_token>
Content-Type: application/json

{ "conversationId": "<uuid>" }
```
- **200 OK**: `{ "webSocketUrl": "wss://.../api/v1/voice?ticket=<signed_token>", "callId": "...", "conversationId": "..." }`
- **402 Payment Required**: `{ "code": "FREE_LIMIT_REACHED", "resource": "voice", "error": "..." }` (when a Free user hits 30 voice minutes/month).

### Step 2: Connect WebSocket
- **Production (Docker):** `wss://<same-origin>/api/v1/voice?ticket=<ticket>` (proxied by `ws-proxy-server.js`).
- **Local `npm run dev` against remote backend:** set `NEXT_PUBLIC_WS_URL=wss://<staging-backend>` in `.env.local`; `useVoiceCall.ts` connects to `${NEXT_PUBLIC_WS_URL}/api/v1/voice?ticket=<ticket>`.

### Client → Server Frames
1. **JSON control messages:**
   - `{ "type": "start", "sampleRate": 16000 }` — Sent immediately on `ws.onopen` (AudioContext sample rate).
   - `{ "type": "client.speech_start" }` / `{ "type": "client.speech_end" }` — Local VAD hints from `pcm-capture-worklet.js`.
   - `{ "type": "client.mute", "muted": true | false }` — Mute toggle.
   - `{ "type": "playback_complete", "turnId": "...", "underruns": 0, "maxBufferMs": 0 }` — Sent when `pcm-playback-worklet.js` finishes draining audio.
   - `{ "type": "stop" }` — Ends the call gracefully.
2. **Binary audio frames (`ArrayBuffer`):**
   - Continuous 16-bit signed PCM mono (`linear16`) microphone audio captured via `public/audio/pcm-capture-worklet.js`.

### Server → Client Frames
1. **JSON status & transcript events:**
   - `call.ready` — Session initialized
   - `listening.ready` — STT ready, mic active
   - `speech.started` / `listening.timeout`
   - `transcript.partial` / `transcript.final` — `{ text }`
   - `assistant.start` / `assistant.delta` / `assistant.done` — `{ turnId, text }` (live coach reply text)
   - `audio.start` / `audio.done` — `{ turnId, sampleRate }` (default `24000` Hz `linear16` mono PCM)
   - `error` — `{ code, message }`
2. **Binary audio frames (`ArrayBuffer`):**
   - 16-bit signed PCM mono (`linear16`, typically 24 kHz) chunks streamed directly into `public/audio/pcm-playback-worklet.js` ring buffer.

---

## 5. Scheduled Outbound Calls & Billing (Stripe)

| Method | Path | Description |
| --- | --- | --- |
| `GET` / `POST` / `DELETE` | `/api/v1/outbound-calls` | Manage scheduled accountability calls |
| `GET` | `/api/v1/billing` | Returns current Stripe subscription status & `{ configured }` |
| `POST` | `/api/v1/billing/checkout` | Creates Stripe Checkout Session; returns `{ url }` |
| `POST` | `/api/v1/billing/portal` | Creates Stripe Customer Portal Session; returns `{ url }` |

---

## 6. Admin Panel & Admin Tech Support Bot (`role === "admin"`)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/v1/admin/dashboard` | User totals, token usage, user list |
| `GET` / `PUT` | `/api/v1/admin/ai-settings` | Live Users LLM, Admin Testing (Sandbox) LLM, Smart Hybrid Routing (70/30 Routine vs. EQ), Master Prompt & Prompt Caching toggle |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/v1/admin/ai-credentials` | Encrypted provider API key CRUD (never returns raw keys) |
| `GET` | `/api/v1/admin/ai-models/:provider` | Lists available chat models for a configured provider |
| `GET` / `POST` / `DELETE` | `/api/v1/admin/speech-accounts` | TTS & STT provider accounts |
| `PUT` | `/api/v1/admin/speech-selection` | Sets active TTS/STT account for `scope: "user"` (Live Users) or `scope: "admin"` (Admin Testing) |
| `GET` / `PUT` | `/api/v1/admin/assistant/history` | Cross-device synced Admin Bot chat history |
| `POST` | `/api/v1/admin/assistant/chat` | Streams Admin Tech Support Bot SSE (`stream: true`, supports optional `images: string[]` base64 screenshots; strictly read-only code access) |
| `POST` | `/api/v1/admin/assistant/execute-action` | Executes an explicitly approved Admin Bot action card |

---

## 7. Health Check
```http
GET /api/v1/health
```
Returns `200 OK`: `{ "status": "ok", "database": "connected", "redis": "connected" }`.
