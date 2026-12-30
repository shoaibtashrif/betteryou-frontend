# Voice interruption and account routing audit — 2026-12-24

## Findings

Production voice usage records identify Inworld for Shaista's recent calls on December 23–24. Earlier December 18 calls used Cartesia. The retained voice logs cover five sessions: 134 browser barge-in candidates and 26 confirmed interruptions. Confirmations took 395–2225 ms. These counts do not establish that every candidate was genuine speech.

The browser ignored `speech.candidate`; playback continued while STT decided whether speech was echo. The server also depended on a provider SpeechStarted timestamp; without it, confirmation elapsed time could remain zero. Both paths have been corrected.

Client completion events repeatedly reported a 5000 ms maximum buffer, consistent with an older cached player. The currently served source had a 60-second ring, but its overflow path also discarded oldest speech. Inworld can deliver longer replies much faster than playback. Dropping speech can sound like accelerated or skipping audio. This is a plausible explanation, not proof of the user's precise 4× symptom. No recording or original audible samples were available in the logs.

## Changes

- Pause locally on detected speech, preserving queued audio while STT confirms.
- Resume at the same playback rate after an echo rejection; timeout after 1.5 seconds if STT is silent.
- Confirmed interruption resets playback and aborts the old server response.
- Preserve a confirmation timestamp even without a provider SpeechStarted event.
- Grow PCM buffering for bursts instead of dropping the opening of the reply. A 10-minute safety limit ends the call with a visible error rather than silently skipping speech.
- Bump the playback worklet URL version so a new call loads the updated player.
- Add a server-only `HYBRID_ROUTING_ADMIN_USER_IDS` comma-separated allowlist. Selected admin accounts bypass the sandbox and use the existing routine/EQ configuration in both chat and voice. Other accounts retain existing routing behavior. It does not disable an already enabled global hybrid setting.
- Expose per-account routing status in the admin settings response and UI.

User approved activation for `shaistaamjad@ymail.com` and `admin@sergeant.ai`. Configured production model names were `claude-haiku-5-5` (routine) and `claude-opus-5-5` (EQ). These are observed configuration values, not a model availability verification. No paid model or voice generation request was made during the audit.

## Validation

- PCM duration tests at 24, 44.1 and 48 kHz.
- Pause/resume/reset and burst buffering regression tests.
- Server interruption tests including missing provider event and echo rejection.
- Routing tests for allowlisted admin, other admin, ordinary user and global routing disabled.
- Existing noise filtering tests.
- Backend and frontend TypeScript checks, targeted frontend ESLint.

A real iPhone call is still required to confirm the audible symptom is resolved. Reload the site before starting that call; an already open call retains its original player.

## Deployment

Backend and frontend Docker builds succeeded and were deployed on December 24. Both containers passed health checks; the backend reported database and Redis connected. The served playback worklet includes pause/resume and the no-drop growing buffer. The deployed resolver was exercised with loaded production settings (without sending LLM requests): both approved accounts selected Haiku for a routine message and Opus for an emotional message; another admin retained the sandbox. Global routing settings were not changed. Prior container image IDs are recorded on the server in `/tmp/voice-routing-previous-images.txt`.
