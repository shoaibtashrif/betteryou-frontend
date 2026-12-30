'use client';

import Image from 'next/image';
import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import ChatMarkdown from '@/components/ChatMarkdown';
import { apiUrl } from '@/lib/apiClient';
import { generateId } from '@/lib/storage';
import styles from './guest.module.css';

type GuestMessage = {
  id: string;
  role: 'coach' | 'user';
  text: string;
};

type GuestSession = {
  token: string;
  conversationId: string;
};

type GuestUsage = {
  messagesUsed: number;
  messagesLimit: number;
  voiceSecondsUsed: number;
  voiceLimitSeconds: number;
};

type LimitModalState = {
  kind: 'messages' | 'voice';
  title: string;
  message: string;
} | null;

const GUEST_STORAGE_KEY = 'betteryou_guest_session_v1';

function readStoredGuest(): GuestSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuestSession>;
    if (typeof parsed.token === 'string' && typeof parsed.conversationId === 'string') {
      return { token: parsed.token, conversationId: parsed.conversationId };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeStoredGuest(session: GuestSession) {
  try {
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

export default function GuestCoachPage() {
  const [session, setSession] = useState<GuestSession | null>(null);
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [value, setValue] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const [usage, setUsage] = useState<GuestUsage>({
    messagesUsed: 0,
    messagesLimit: 100,
    voiceSecondsUsed: 0,
    voiceLimitSeconds: 300,
  });
  const [limitModal, setLimitModal] = useState<LimitModalState>(null);

  // Realtime Voice Call state for Guest Mode
  const [callStatus, setCallStatus] = useState<'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [muted, setMuted] = useState(false);
  const [partialTranscript, setPartialTranscript] = useState('');
  const [callElapsedSec, setCallElapsedSec] = useState(0);

  const socketRef = useRef<WebSocket | null>(null);
  const mediaRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const captureNodeRef = useRef<AudioWorkletNode | null>(null);
  const playbackNodeRef = useRef<AudioWorkletNode | null>(null);
  const activeTurnRef = useRef<string | null>(null);
  const assistantDraftIdRef = useRef<string | null>(null);
  const mutedRef = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);
  const abortChatRef = useRef<AbortController | null>(null);

  const callActive = callStatus !== 'idle';

  const refreshUsage = useCallback(async (token: string) => {
    try {
      const res = await fetch(apiUrl('/api/v1/guest/usage'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const data = (await res.json()) as GuestUsage;
      setUsage(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  const ensureSession = useCallback(async (): Promise<GuestSession> => {
    if (session) return session;
    const stored = readStoredGuest();
    if (stored) {
      const check = await refreshUsage(stored.token);
      if (check) {
        setSession(stored);
        return stored;
      }
    }
    const res = await fetch(apiUrl('/api/v1/auth/guest'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    const body = (await res.json().catch(() => null)) as
      | { token?: string; conversationId?: string; limits?: { messages: number; voiceSeconds: number }; error?: string }
      | null;
    if (!res.ok || !body?.token || !body?.conversationId) {
      throw new Error(body?.error || 'Unable to start guest session. Please try again.');
    }
    const created: GuestSession = { token: body.token, conversationId: body.conversationId };
    writeStoredGuest(created);
    setSession(created);
    if (body.limits) {
      setUsage({
        messagesUsed: 0,
        messagesLimit: body.limits.messages,
        voiceSecondsUsed: 0,
        voiceLimitSeconds: body.limits.voiceSeconds,
      });
    }
    return created;
  }, [session, refreshUsage]);

  useEffect(() => {
    void ensureSession().catch((err) => {
      setError(err instanceof Error ? err.message : 'Unable to connect right now.');
    });
  }, [ensureSession]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partialTranscript]);

  useEffect(() => {
    if (!callActive) {
      setCallElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => setCallElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [callActive]);

  const cleanupCall = useCallback(() => {
    if (captureNodeRef.current) {
      captureNodeRef.current.port.onmessage = null;
      captureNodeRef.current.disconnect();
      captureNodeRef.current = null;
    }
    if (playbackNodeRef.current) {
      playbackNodeRef.current.port.onmessage = null;
      playbackNodeRef.current.disconnect();
      playbackNodeRef.current = null;
    }
    mediaRef.current?.getTracks().forEach((t) => t.stop());
    mediaRef.current = null;
    const ctx = audioCtxRef.current;
    audioCtxRef.current = null;
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => undefined);
    const ws = socketRef.current;
    socketRef.current = null;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      try {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'stop' }));
        ws.close(1000, 'Ended');
      } catch {
        // ignore
      }
    }
    activeTurnRef.current = null;
    assistantDraftIdRef.current = null;
    setPartialTranscript('');
    setMuted(false);
    mutedRef.current = false;
    setCallStatus('idle');
  }, []);

  useEffect(() => () => {
    abortChatRef.current?.abort();
    cleanupCall();
  }, [cleanupCall]);

  const startVoiceCall = async () => {
    if (callActive) {
      cleanupCall();
      if (session) void refreshUsage(session.token);
      return;
    }
    setError('');
    try {
      const activeSession = await ensureSession();
      setCallStatus('connecting');
      const ticketRes = await fetch(apiUrl('/api/v1/voice/ticket'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeSession.token}`,
        },
        body: JSON.stringify({ conversationId: activeSession.conversationId }),
      });
      const ticketBody = (await ticketRes.json().catch(() => null)) as
        | { webSocketUrl?: string; error?: string; code?: string }
        | null;
      if (!ticketRes.ok || !ticketBody?.webSocketUrl) {
        setCallStatus('idle');
        if (ticketRes.status === 402 || ticketBody?.code === 'GUEST_LIMIT_REACHED') {
          setLimitModal({
            kind: 'voice',
            title: "You've used your 5 guest call minutes",
            message: 'Create a free account now to unlock 25 more call minutes this month on the Free plan.',
          });
          return;
        }
        throw new Error(ticketBody?.error || 'Voice call unavailable right now.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      mediaRef.current = stream;

      const ctx = new AudioContext({ latencyHint: 'interactive' });
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') await ctx.resume();
      await ctx.audioWorklet.addModule('/audio/pcm-capture-worklet.js?v=4');
      await ctx.audioWorklet.addModule('/audio/pcm-playback-worklet.js');

      const source = ctx.createMediaStreamSource(stream);
      const captureNode = new AudioWorkletNode(ctx, 'pcm-capture-worklet');
      captureNodeRef.current = captureNode;
      const silenceGain = ctx.createGain();
      silenceGain.gain.value = 0;
      source.connect(captureNode);
      captureNode.connect(silenceGain);
      silenceGain.connect(ctx.destination);

      const playbackNode = new AudioWorkletNode(ctx, 'pcm-playback-worklet', {
        processorOptions: { inputSampleRate: 24000 },
      });
      playbackNodeRef.current = playbackNode;
      playbackNode.connect(ctx.destination);

      const ws = new WebSocket(ticketBody.webSocketUrl);
      ws.binaryType = 'arraybuffer';
      socketRef.current = ws;

      playbackNode.port.onmessage = (event) => {
        if (event.data?.type === 'drained' && activeTurnRef.current && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'playback_complete', turnId: activeTurnRef.current }));
          activeTurnRef.current = null;
          setCallStatus('listening');
        }
      };

      captureNode.port.onmessage = (event) => {
        if (ws.readyState !== WebSocket.OPEN || mutedRef.current) return;
        const data = event.data;
        if (data?.type === 'audio' && data.buffer instanceof ArrayBuffer) {
          ws.send(data.buffer);
        } else if (data?.type === 'speech_start') {
          ws.send(JSON.stringify({ type: 'client.speech_start' }));
        } else if (data?.type === 'speech_end') {
          ws.send(JSON.stringify({ type: 'client.speech_end' }));
        }
      };

      ws.onmessage = (event) => {
        if (event.data instanceof ArrayBuffer) {
          playbackNode.port.postMessage({ type: 'audio', buffer: event.data }, [event.data]);
          setCallStatus('speaking');
          return;
        }
        try {
          const msg = JSON.parse(String(event.data)) as Record<string, unknown>;
          if (msg.type === 'call.ready') {
            ws.send(JSON.stringify({ type: 'start', sampleRate: ctx.sampleRate }));
          } else if (msg.type === 'listening.ready') {
            setCallStatus('listening');
          } else if (msg.type === 'transcript.partial' && typeof msg.text === 'string') {
            setPartialTranscript(msg.text);
          } else if (msg.type === 'transcript.final' && typeof msg.text === 'string') {
            setPartialTranscript('');
            setMessages((prev) => [...prev, { id: generateId(), role: 'user', text: msg.text as string }]);
          } else if (msg.type === 'assistant.started' && typeof msg.turnId === 'string') {
            activeTurnRef.current = msg.turnId;
            const draftId = generateId();
            assistantDraftIdRef.current = draftId;
            setCallStatus('thinking');
            setMessages((prev) => [...prev, { id: draftId, role: 'coach', text: '' }]);
          } else if (msg.type === 'assistant.text.delta' && typeof msg.text === 'string') {
            const draftId = assistantDraftIdRef.current;
            if (draftId) {
              setMessages((prev) =>
                prev.map((m) => (m.id === draftId ? { ...m, text: m.text + (msg.text as string) } : m)),
              );
            }
          } else if (msg.type === 'assistant.interrupted') {
            playbackNode.port.postMessage({ type: 'reset' });
            activeTurnRef.current = null;
            setCallStatus('listening');
          } else if (msg.type === 'error') {
            if (msg.code === 'GUEST_LIMIT_REACHED') {
              cleanupCall();
              setLimitModal({
                kind: 'voice',
                title: "You've used your 5 guest call minutes",
                message: 'Create a free account now to unlock 25 more call minutes this month on the Free plan.',
              });
            } else if (typeof msg.message === 'string') {
              setError(msg.message);
            }
          }
        } catch {
          // ignore malformed frame
        }
      };

      ws.onclose = () => {
        cleanupCall();
        void refreshUsage(activeSession.token);
      };

      ws.onerror = () => {
        setError('Voice connection dropped. Please try again.');
        cleanupCall();
      };
    } catch (err) {
      cleanupCall();
      setError(err instanceof Error ? err.message : 'Unable to start voice call.');
    }
  };

  const toggleMute = () => {
    if (!callActive) return;
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    captureNodeRef.current?.port.postMessage({ type: 'mute', muted: next });
    if (!next && audioCtxRef.current?.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => undefined);
    }
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'client.mute', muted: next }));
    }
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = value.trim();
    if (!text || streaming || callActive) return;
    setError('');
    setValue('');

    let activeSession: GuestSession;
    try {
      activeSession = await ensureSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start guest session.');
      setValue(text);
      return;
    }

    const userMsgId = generateId();
    const coachMsgId = generateId();
    setMessages((curr) => [
      ...curr,
      { id: userMsgId, role: 'user', text },
      { id: coachMsgId, role: 'coach', text: '' },
    ]);
    setStreaming(true);

    abortChatRef.current?.abort();
    const controller = new AbortController();
    abortChatRef.current = controller;

    try {
      const res = await fetch(apiUrl('/api/v1/chat'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeSession.token}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          replaceActive: true,
          conversationId: activeSession.conversationId,
          message: { id: userMsgId, content: text, timestamp: Date.now() },
          assistantMessageId: coachMsgId,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string; code?: string } | null;
        setMessages((curr) => curr.filter((m) => m.id !== userMsgId && m.id !== coachMsgId));
        setValue(text);
        if (res.status === 402 || body?.code === 'GUEST_LIMIT_REACHED') {
          setLimitModal({
            kind: 'messages',
            title: "You've used your 100 guest messages",
            message: 'Create a free account to continue coaching and unlock 25 more voice minutes.',
          });
          return;
        }
        throw new Error(body?.error || `Server error (${res.status})`);
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let fullText = '';
      if (reader) {
        while (true) {
          const { done, value: chunk } = await reader.read();
          if (done || controller.signal.aborted) break;
          fullText += decoder.decode(chunk, { stream: true });
          const snapshot = fullText;
          setMessages((curr) => curr.map((m) => (m.id === coachMsgId ? { ...m, text: snapshot } : m)));
        }
      }
      if (!fullText.trim()) {
        setMessages((curr) =>
          curr.map((m) => (m.id === coachMsgId ? { ...m, text: 'I could not generate a response. Please try again.' } : m)),
        );
      }
      void refreshUsage(activeSession.token);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setMessages((curr) =>
        curr.map((m) =>
          m.id === coachMsgId
            ? { ...m, text: err instanceof Error ? err.message : 'Connection failed. Please try again.' }
            : m,
        ),
      );
    } finally {
      setStreaming(false);
    }
  }

  const remainingVoiceSec = Math.max(0, usage.voiceLimitSeconds - usage.voiceSecondsUsed - callElapsedSec);
  const voiceMin = Math.floor(remainingVoiceSec / 60);
  const voiceSec = String(remainingVoiceSec % 60).padStart(2, '0');

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/" className={styles.logo}>
          <Image src="/images/figma/brand-mark.png" width={28} height={26} alt="" /> <span>BetterYou</span>
        </Link>
        <span className={styles.preview}>
          Guest · {usage.messagesUsed}/{usage.messagesLimit} msgs · {voiceMin}:{voiceSec} call left
        </span>
        <div className={styles.actions}>
          <Link href="/login">Log in</Link>
          <Link href="/register" className={styles.account}>Create free account</Link>
        </div>
      </header>

      <section className={styles.panel} aria-label="Guest coach">
        <header className={styles.panelHeader}>
          <div className={styles.identity}>
            <span className={styles.avatar}>
              <Image src="/images/figma/coach-avatar.png" width={44} height={44} alt="" />
              <i />
            </span>
            <div>
              <strong>BetterYou</strong>
              {callActive && (
                <div style={{ fontSize: 12, opacity: 0.78 }}>
                  {callStatus === 'connecting'
                    ? 'Connecting call…'
                    : callStatus === 'speaking'
                      ? 'Coach is speaking'
                      : callStatus === 'thinking'
                        ? 'Coach is thinking…'
                        : muted
                          ? 'Muted'
                          : 'Listening…'}
                  {' · '}
                  {voiceMin}:{voiceSec} left
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            className={styles.call}
            onClick={() => void startVoiceCall()}
            style={callActive ? { background: '#d64550', color: '#fff' } : undefined}
          >
            <span>{callActive ? 'End call' : 'Voice call'}</span>☎
          </button>
        </header>

        {error && (
          <div style={{ padding: '8px 16px', background: 'rgba(214,69,80,0.12)', color: '#f87171', fontSize: 13 }}>
            {error}
          </div>
        )}

        <div className={styles.messages}>
          {messages.length === 0 && !partialTranscript ? (
            <div className={styles.empty}>
              <Image src="/images/figma/coach-avatar.png" width={64} height={64} alt="" />
              <p>Try BetterYou free — no signup needed. Up to 100 messages and 5 minutes of live voice coaching.</p>
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <div key={message.id} className={`${styles.row} ${message.role === 'user' ? styles.user : ''}`}>
                  <div className={styles.bubble}>
                    {message.text ? (
                      message.role === 'coach' ? <ChatMarkdown>{message.text}</ChatMarkdown> : message.text
                    ) : (
                      <span style={{ opacity: 0.65 }}>Thinking…</span>
                    )}
                  </div>
                </div>
              ))}
              {partialTranscript && (
                <div className={`${styles.row} ${styles.user}`}>
                  <div className={styles.bubble} style={{ opacity: 0.8 }}>{partialTranscript}</div>
                </div>
              )}
              <div ref={endRef} />
            </>
          )}
        </div>

        <form className={styles.composer} onSubmit={submit}>
          <input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={callActive ? 'Voice call active…' : 'Message BetterYou…'}
            aria-label="Message BetterYou"
            disabled={callActive || streaming}
          />
          <button
            type="button"
            className={styles.mic}
            onClick={callActive ? toggleMute : () => void startVoiceCall()}
            aria-label={callActive ? (muted ? 'Unmute microphone' : 'Mute microphone') : 'Start voice call'}
            title={callActive ? (muted ? 'Unmute' : 'Mute') : 'Start voice call'}
          >
            {callActive ? (muted ? '🔇' : '🎙️') : '◉'}
          </button>
          <button type="submit" className={styles.send} aria-label="Send message" disabled={!value.trim() || streaming || callActive}>
            ➤
          </button>
        </form>
      </section>

      {limitModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(6, 15, 24, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            zIndex: 1000,
          }}
        >
          <div
            style={{
              maxWidth: 420,
              width: '100%',
              background: '#0f2233',
              color: '#f0f6fa',
              border: '1px solid rgba(56, 189, 248, 0.28)',
              borderRadius: 18,
              padding: 24,
              boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            }}
          >
            <h2 style={{ margin: '0 0 8px', fontSize: 20 }}>{limitModal.title}</h2>
            <p style={{ margin: '0 0 20px', fontSize: 14, lineHeight: 1.5, opacity: 0.85 }}>{limitModal.message}</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link
                href="/register"
                style={{
                  flex: 1,
                  textAlign: 'center',
                  padding: '11px 16px',
                  borderRadius: 999,
                  background: '#2a9dbf',
                  color: '#fff',
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                Create free account
              </Link>
              <Link
                href="/login"
                style={{
                  padding: '11px 16px',
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,0.2)',
                  color: '#f0f6fa',
                  textDecoration: 'none',
                }}
              >
                Log in
              </Link>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
