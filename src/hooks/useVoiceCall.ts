'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { createVoiceTicket } from '@/lib/apiClient';
import { generateId, getTimestamp } from '@/lib/storage';

export type VoiceCallStatus =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'ended'
  | 'error';

interface AssistantDraft {
  messageId: string;
  turnId: string;
  content: string;
}

interface UseVoiceCallOptions {
  conversationId: string | null;
}

export function useVoiceCall({ conversationId }: UseVoiceCallOptions) {
  const { dispatch, refreshChatConversations } = useAppContext();
  const [status, setStatus] = useState<VoiceCallStatus>('idle');
  const [error, setError] = useState('');
  const [muted, setMuted] = useState(false);
  const [partialTranscript, setPartialTranscript] = useState('');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const mediaRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const captureNodeRef = useRef<AudioWorkletNode | null>(null);
  const playbackNodeRef = useRef<AudioWorkletNode | null>(null);
  const activeAudioTurnRef = useRef<string | null>(null);
  const assistantDraftRef = useRef<AssistantDraft | null>(null);
  const turnStartedAtRef = useRef<number | null>(null);
  const latencyRecordedRef = useRef(false);
  const mutedRef = useRef(false);
  const boundConversationRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const candidateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resumePlayback = useCallback(() => {
    if (candidateTimerRef.current) clearTimeout(candidateTimerRef.current);
    candidateTimerRef.current = null;
    playbackNodeRef.current?.port.postMessage({ type: 'resume' });
  }, []);

  const pausePlaybackCandidate = useCallback(() => {
    if (!activeAudioTurnRef.current) return;
    playbackNodeRef.current?.port.postMessage({ type: 'pause' });
    if (candidateTimerRef.current) clearTimeout(candidateTimerRef.current);
    // Resume if STT never confirms or rejects a noise candidate.
    candidateTimerRef.current = setTimeout(resumePlayback, 1500);
  }, [resumePlayback]);

  const removeAssistantDraft = useCallback((turnId?: string) => {
    const draft = assistantDraftRef.current;
    if (!draft || (turnId && draft.turnId !== turnId)) return;
    if (!draft.content.trim()) dispatch({ type: 'REMOVE_CHAT_MESSAGE', payload: draft.messageId });
    assistantDraftRef.current = null;
  }, [dispatch]);

  const stopPlayback = useCallback(() => {
    if (candidateTimerRef.current) clearTimeout(candidateTimerRef.current);
    candidateTimerRef.current = null;
    playbackNodeRef.current?.port.postMessage({ type: 'reset' });
    activeAudioTurnRef.current = null;
  }, []);

  const releaseMedia = useCallback(() => {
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
    mediaRef.current?.getTracks().forEach((track) => track.stop());
    mediaRef.current = null;
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== 'closed') void context.close();
  }, []);

  const resetLocalCall = useCallback((removeIncompleteAssistant: boolean) => {
    if (removeIncompleteAssistant) removeAssistantDraft();
    stopPlayback();
    releaseMedia();
    boundConversationRef.current = null;
    setPartialTranscript('');
    mutedRef.current = false;
    setMuted(false);
  }, [releaseMedia, removeAssistantDraft, stopPlayback]);

  const stopCall = useCallback((notifyServer = true) => {
    const socket = socketRef.current;
    socketRef.current = null;
    if (socket) {
      socket.onmessage = null;
      socket.onerror = null;
    }
    const closed = new Promise<void>((resolve) => {
      if (socket?.readyState !== WebSocket.OPEN || !notifyServer) { socket?.close(); resolve(); return; }
      const timer = setTimeout(() => { socket.close(); resolve(); }, 3000);
      socket.addEventListener('close', () => { clearTimeout(timer); resolve(); }, { once: true });
      socket.send(JSON.stringify({ type: 'stop' }));
    });
    resetLocalCall(true);
    if (mountedRef.current) {
      setError('');
      setStatus('idle');
    }
    void closed.then(() => refreshChatConversations()).catch(() => undefined);
  }, [refreshChatConversations, resetLocalCall]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const socket = socketRef.current;
      socketRef.current = null;
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'stop' }));
      }
      socket?.close();
      resetLocalCall(true);
    };
  }, [resetLocalCall]);

  useEffect(() => {
    if (
      boundConversationRef.current &&
      conversationId !== boundConversationRef.current &&
      socketRef.current
    ) {
      stopCall();
    }
  }, [conversationId, stopCall]);

  const scheduleAudio = useCallback((data: ArrayBuffer) => {
    const playback = playbackNodeRef.current;
    if (!playback || !activeAudioTurnRef.current) return;
    if (!latencyRecordedRef.current && turnStartedAtRef.current !== null) {
      latencyRecordedRef.current = true;
      setLatencyMs(Math.round(performance.now() - turnStartedAtRef.current));
    }
    playback.port.postMessage({ type: 'audio', buffer: data }, [data]);
  }, []);

  const finishPlaybackWhenDrained = useCallback((turnId: string) => {
    if (activeAudioTurnRef.current !== turnId) return;
    playbackNodeRef.current?.port.postMessage({ type: 'end' });
  }, []);

  const handleServerMessage = useCallback((event: MessageEvent<string | ArrayBuffer>) => {
    if (!mountedRef.current || !socketRef.current || event.target !== socketRef.current) {
      return;
    }
    if (event.data instanceof ArrayBuffer) {
      scheduleAudio(event.data);
      return;
    }

    let message: Record<string, unknown>;
    try {
      message = JSON.parse(event.data) as Record<string, unknown>;
    } catch {
      return;
    }
    const type = String(message.type || '');
    const text = typeof message.text === 'string' ? message.text : '';
    const turnId = typeof message.turnId === 'string' ? message.turnId : '';

    if (type === 'listening.ready') {
      setError('');
      setStatus('listening');
    } else if (type === 'speech.candidate') {
      pausePlaybackCandidate();
    } else if (type === 'speech.candidate.rejected') {
      resumePlayback();
    } else if (type === 'speech.started') {
      setPartialTranscript('Listening…');
    } else if (type === 'listening.timeout') {
      setPartialTranscript('Still listening—speak when you are ready.');
      window.setTimeout(() => {
        if (mountedRef.current) setPartialTranscript('');
      }, 2200);
    } else if (type === 'transcript.partial') {
      setPartialTranscript(text);
    } else if (type === 'transcript.final') {
      setError('');
      setPartialTranscript('');
      dispatch({
        type: 'ADD_MESSAGE',
        payload: { id: generateId(), role: 'user', content: text, timestamp: getTimestamp() },
      });
      dispatch({ type: 'INCREMENT_MESSAGES' });
      turnStartedAtRef.current = performance.now();
      latencyRecordedRef.current = false;
      setLatencyMs(null);
      setStatus('thinking');
    } else if (type === 'assistant.started' && turnId) {
      removeAssistantDraft();
      const draft: AssistantDraft = {
        messageId: generateId(),
        turnId,
        content: '',
      };
      assistantDraftRef.current = draft;
      dispatch({
        type: 'ADD_MESSAGE',
        payload: { id: draft.messageId, role: 'assistant', content: '', timestamp: getTimestamp() },
      });
      setStatus('thinking');
    } else if (type === 'assistant.text.delta' && text) {
      const draft = assistantDraftRef.current;
      if (!draft || draft.turnId !== turnId) return;
      draft.content += text;
      dispatch({
        type: 'UPDATE_CHAT_MESSAGE',
        payload: { id: draft.messageId, content: draft.content },
      });
    } else if (type === 'assistant.text.final') {
      const draft = assistantDraftRef.current;
      if (!draft || draft.turnId !== turnId) return;
      draft.content = text || draft.content;
      if (!draft.content.trim()) {
        removeAssistantDraft(turnId);
        return;
      }
      dispatch({
        type: 'UPDATE_CHAT_MESSAGE',
        payload: { id: draft.messageId, content: draft.content },
      });
      if (activeAudioTurnRef.current !== turnId) assistantDraftRef.current = null;
    } else if (type === 'audio.start' && turnId) {
      stopPlayback();
      activeAudioTurnRef.current = turnId;
      playbackNodeRef.current?.port.postMessage({
        type: 'start', sampleRate: Number(message.sampleRate) || 24_000,
      });
      setStatus('speaking');
    } else if (type === 'audio.end') {
      finishPlaybackWhenDrained(turnId);
    } else if (type === 'assistant.interrupted') {
      stopPlayback();
      if (!assistantDraftRef.current?.content.trim()) removeAssistantDraft(turnId);
      else assistantDraftRef.current = null;
      setStatus('listening');
    } else if (type === 'error') {
      const code = typeof message.code === 'string' ? message.code : '';
      setError(typeof message.message === 'string' ? message.message : 'Voice call error');
      if (code === 'coach_error') {
        removeAssistantDraft(turnId || undefined);
        setStatus('listening');
      } else if (code !== 'tts_error') {
        removeAssistantDraft(turnId || undefined);
        setStatus('error');
        socketRef.current?.close(1011, 'Voice provider unavailable');
      }
    }
  }, [dispatch, finishPlaybackWhenDrained, removeAssistantDraft, scheduleAudio, stopPlayback, pausePlaybackCandidate, resumePlayback]);

  const startCall = useCallback(async (scheduleId?: string) => {
    if (!conversationId || socketRef.current) return;
    setStatus('connecting');
    setError('');
    setPartialTranscript('');
    setLatencyMs(null);
    mutedRef.current = false;
    setMuted(false);

    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaRef.current = media;
      const ticket = await createVoiceTicket(conversationId, scheduleId);
      if (!mountedRef.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      boundConversationRef.current = ticket.conversationId;
      mediaRef.current = media;
      const context = new AudioContext({ latencyHint: 'interactive' });
      audioContextRef.current = context;
      await Promise.all([
        context.audioWorklet.addModule('/audio/pcm-capture-worklet.js?v=4'),
        context.audioWorklet.addModule('/audio/pcm-playback-worklet.js?v=5'),
      ]);
      await context.resume();

      const source = context.createMediaStreamSource(media);
      const capture = new AudioWorkletNode(context, 'sergeant-pcm-capture');
      const playback = new AudioWorkletNode(context, 'sergeant-pcm-playback', {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [1],
      });
      captureNodeRef.current = capture;
      playbackNodeRef.current = playback;
      playback.connect(context.destination);
      playback.port.onmessage = (event: MessageEvent<{
        type?: string;
        count?: number;
        bufferedMs?: number;
        targetMs?: number;
        underruns?: number;
        maxBufferMs?: number;
      }>) => {
        const socket = socketRef.current;
        if (event.data?.type === 'overflow') {
          stopCall();
          setError('The voice response exceeded the playback limit. Please start a new call.');
          return;
        }
        if (event.data?.type === 'underrun' || event.data?.type === 'rebuffered') {
          if (socket?.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({
              type: 'client.playback_metric',
              metric: event.data.type,
              turnId: activeAudioTurnRef.current,
              count: event.data.count,
              bufferedMs: event.data.bufferedMs,
              targetMs: event.data.targetMs,
            }));
          }
          return;
        }
        if (event.data?.type !== 'drained') return;
        const completedTurnId = activeAudioTurnRef.current;
        activeAudioTurnRef.current = null;
        if (completedTurnId && socket?.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({
            type: 'playback_complete',
            turnId: completedTurnId,
            underruns: event.data.underruns || 0,
            maxBufferMs: event.data.maxBufferMs || 0,
          }));
        }
        if (assistantDraftRef.current?.turnId === completedTurnId) {
          assistantDraftRef.current = null;
        }
        if (mountedRef.current && socketRef.current?.readyState === WebSocket.OPEN) {
          setStatus('listening');
        }
      };

      const silentGain = context.createGain();
      silentGain.gain.value = 0;
      source.connect(capture);
      capture.connect(silentGain).connect(context.destination);

      const ticketUrl = new URL(ticket.webSocketUrl);
      const ticketParam = ticketUrl.searchParams.get('ticket') || '';
      const configuredWsBase = (process.env.NEXT_PUBLIC_WS_URL || '').trim().replace(/\/$/, '');
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsBase = configuredWsBase || `${wsProtocol}//${window.location.host}`;
      const wsUrl = `${wsBase}/api/v1/voice?ticket=${encodeURIComponent(ticketParam)}`;
      const socket = new WebSocket(wsUrl);
      socket.binaryType = 'arraybuffer';
      socketRef.current = socket;

      capture.port.onmessage = (event: MessageEvent<ArrayBuffer | { type?: string }>) => {
        if (mutedRef.current || socket.readyState !== WebSocket.OPEN) return;
        if (event.data instanceof ArrayBuffer) {
          socket.send(event.data);
        } else if (event.data?.type === 'speech_start' || event.data?.type === 'speech_end') {
          if (event.data.type === 'speech_start') pausePlaybackCandidate();
          socket.send(JSON.stringify({ type: `client.${event.data.type}` }));
        }
      };
      socket.onopen = () => {
        socket.send(JSON.stringify({ type: 'start', sampleRate: context.sampleRate }));
      };
      socket.onmessage = handleServerMessage;
      socket.onerror = () => {
        if (!mountedRef.current) return;
        setError('Unable to connect to the realtime voice service.');
        setStatus('error');
      };
      socket.onclose = () => {
        if (socketRef.current !== socket) return;
        socketRef.current = null;
        resetLocalCall(true);
        if (mountedRef.current) setStatus((current) => current === 'error' ? 'error' : 'ended');
        void refreshChatConversations().catch(() => undefined);
      };
    } catch (caught) {
      resetLocalCall(true);
      if (!mountedRef.current) return;
      setError(caught instanceof Error ? caught.message : 'Unable to start the call');
      setStatus('error');
    }
  }, [conversationId, handleServerMessage, refreshChatConversations, resetLocalCall, pausePlaybackCandidate, stopCall]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    mediaRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });
    if (!next && audioContextRef.current?.state === 'suspended') {
      void audioContextRef.current.resume().catch(() => {});
    }
    captureNodeRef.current?.port.postMessage({ type: 'mute', muted: next });
    const socket = socketRef.current;
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'client.mute', muted: next }));
    }
    if (next) setPartialTranscript('');
    setMuted(next);
  }, []);

  const active = ['connecting', 'listening', 'thinking', 'speaking'].includes(status);

  return {
    active,
    error,
    latencyMs,
    muted,
    partialTranscript,
    startCall,
    status,
    stopCall,
    toggleMute,
  };
}
