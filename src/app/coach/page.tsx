'use client';
import {greetingName} from '@/lib/greetingName';
import ChatMarkdown from '@/components/ChatMarkdown';
import VoiceCallStage from '@/components/VoiceCallStage';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAppContext } from '@/context/AppContext';
import { ChatMessage } from '@/lib/types';
import { generateId, getTimestamp } from '@/lib/storage';
import { apiUrl, createChatConversation, getAuthorizationHeaders } from '@/lib/apiClient';
import {
  formatCanadianTime,
  getCanadianGreeting,
  resolveCanadianTimeZone,
} from '@/lib/canadianTime';
import { useVoiceCall, VoiceCallStatus } from '@/hooks/useVoiceCall';

function getReflectionStarters(): string[] {
  return ['I need help staying focused today', 'I keep procrastinating on my goals', 'Help me plan my day', 'Morning reflection', 'Evening reflection'];
}

export default function CoachPage() {
  const {
    state, authUser, dispatch, activeConversationId, conversationsLoading,
    refreshChatConversations, selectConversation,
  } = useAppContext();
  const [input, setInput] = useState('');
  const [showScrollDown, setShowScrollDown] = useState(false);
  const isNearBottomRef = useRef(true);
  const initialScrolledConvRef = useRef<string | null>(null);
  const scrollToBottom = (behavior: ScrollBehavior = 'auto') => {
    const el = chatContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  };
  useEffect(() => {
    const el = chatContainerRef.current;
    if (!el) return;
    const onScroll = () => {
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      const nearBottom = distanceFromBottom <= 120;
      isNearBottomRef.current = nearBottom;
      setShowScrollDown(!nearBottom);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
    };
  }, [activeConversationId]);
  useEffect(() => {
    initialScrolledConvRef.current = null;
  }, [activeConversationId]);
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => () => {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setIsStreaming(false);
  }, [activeConversationId]);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [pendingImage, setPendingImage] = useState<{ dataUrl: string; name: string } | null>(null);
  const [imageError, setImageError] = useState('');
  const canadianTimeZone = resolveCanadianTimeZone(state.profile.timezone);
  const [greeting, setGreeting] = useState('');
  const [upgradePrompt, setUpgradePrompt] = useState<{ kind: 'messages' | 'voice'; title: string; message: string } | null>(null);
  const voice = useVoiceCall({ conversationId: activeConversationId });

  useEffect(() => {
    if (voice.error && /free plan limit|upgrade to pro/i.test(voice.error)) {
      setUpgradePrompt({
        kind: 'voice',
        title: 'Your 30 call minutes are used',
        message: 'Your free coach calls are used up. Upgrade to keep your calls going.',
      });
    }
  }, [voice.error]);
  useEffect(() => {
    if (conversationsLoading || !activeConversationId) return;
    const el = chatContainerRef.current;
    if (!el) return;
    if (initialScrolledConvRef.current !== activeConversationId) {
      initialScrolledConvRef.current = activeConversationId;
      isNearBottomRef.current = true;
      setShowScrollDown(false);
      el.scrollTo({ top: el.scrollHeight, behavior: 'instant' });
      const raf = window.requestAnimationFrame(() => {
        if (chatContainerRef.current) {
          chatContainerRef.current.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'instant' });
        }
      });
      return () => window.cancelAnimationFrame(raf);
    }
    if (isNearBottomRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'instant' });
    }
  }, [conversationsLoading, activeConversationId, state.chatMessages, voice.partialTranscript, voice.active]);
  const answeredOutbound = useRef<string|null>(null);
  useEffect(()=>{
    document.body.dataset.voiceActive=String(voice.active);
    return ()=>{delete document.body.dataset.voiceActive;};
  },[voice.active]);
  useEffect(()=>{
    const answer=(event?:Event)=>{
      const id=event instanceof CustomEvent?event.detail:new URLSearchParams(window.location.search).get('outbound');
      if(typeof id==='string'&&id&&answeredOutbound.current!==id&&activeConversationId&&!voice.active&&!isStreaming){
        answeredOutbound.current=id;
        void voice.startCall(id);
      }
    };
    answer();window.addEventListener('sergeant-outbound',answer);
    return ()=>window.removeEventListener('sergeant-outbound',answer);
  },[voice,activeConversationId,isStreaming]);

  useEffect(() => {
    const updateGreeting = () => setGreeting(getCanadianGreeting(canadianTimeZone));
    updateGreeting();
    const timer = window.setInterval(updateGreeting, 60_000);
    return () => window.clearInterval(timer);
  }, [canadianTimeZone]);

  const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(event.target.value);
    event.target.style.height = 'auto';
    // Cap at 2 visible lines (~52px) like WhatsApp; longer text scrolls inside
    event.target.style.height = `${Math.min(event.target.scrollHeight, 52)}px`;
  };

  const handleImageSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImageError('');
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
      setImageError('Please select a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setImageError('Image is too large (max 12 MB).');
      return;
    }
    try {
      const dataUrl = await prepareImageDataUrl(file);
      setPendingImage({ dataUrl, name: file.name });
      inputRef.current?.focus();
    } catch {
      setImageError('Could not read that image. Try another file.');
    }
  };

  const sendMessage = async (content: string, preserveDraft = false, imageDataUrl?: string) => {
    const trimmed = content.trim();
    if ((!trimmed && !imageDataUrl) || voice.active) return;
    let conversationId = activeConversationId;
    if (!conversationId) {
      try {
        const newConv = await createChatConversation();
        await refreshChatConversations();
        await selectConversation(newConv.id);
        conversationId = newConv.id;
      } catch (err) {
        console.error('Failed to create chat conversation', err);
        return;
      }
    }
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: trimmed || 'Shared an image.',
      timestamp: getTimestamp(),
      ...(imageDataUrl ? { imageDataUrl } : {}),
    };
    dispatch({ type: 'ADD_MESSAGE', payload: userMessage });
    dispatch({ type: 'INCREMENT_MESSAGES' });
    if (!preserveDraft) setInput('');
    setPendingImage(null);
    setImageError('');
    if (inputRef.current) inputRef.current.style.height = 'auto';

    const assistantMessage: ChatMessage = {
      id: generateId(), role: 'assistant', content: '', timestamp: getTimestamp(),
    };
    dispatch({ type: 'ADD_MESSAGE', payload: assistantMessage });
    setIsStreaming(true);

    let fullContent = '';
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const resetInactivityTimeout = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => controller.abort(), 180000);
    };
    resetInactivityTimeout();

    try {
      const response = await fetch(apiUrl('/api/v1/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthorizationHeaders() },
        signal: controller.signal,
        body: JSON.stringify({
          replaceActive: true,
          message: { id: userMessage.id, content: trimmed, timestamp: userMessage.timestamp },
          ...(imageDataUrl ? { image: { dataUrl: imageDataUrl } } : {}),
          assistantMessageId: assistantMessage.id,
          conversationId,
        }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string; code?: string } | null;
        if (response.status === 402 || body?.code === 'FREE_LIMIT_REACHED') {
          dispatch({ type: 'REMOVE_CHAT_MESSAGE', payload: assistantMessage.id });
          dispatch({ type: 'REMOVE_CHAT_MESSAGE', payload: userMessage.id });
          // Preserve user's draft when blocked at the 100-message Free quota.
          setInput(userMessage.content);
          setUpgradePrompt({
            kind: 'messages',
            title: "You've used your 100 messages",
            message: 'Your free messages are used up. Upgrade to keep talking with your coach today.',
          });
          return;
        }
        throw new Error(body?.error || `Server error (${response.status})`);
      }
      resetInactivityTimeout();

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done || controller.signal.aborted) break;
          resetInactivityTimeout();
          fullContent += decoder.decode(value, { stream: true });
          dispatch({
            type: 'UPDATE_CHAT_MESSAGE',
            payload: { id: assistantMessage.id, content: fullContent },
          });
        }
      }
      if (controller.signal.aborted) return;
      if (!fullContent.trim()) {
        dispatch({
          type: 'UPDATE_CHAT_MESSAGE',
          payload: { id: assistantMessage.id, content: 'The coach returned an empty response. Try again.' },
        });
      }
      await refreshChatConversations();
    } catch (error: unknown) {
      if (activeRequest.current !== controller) {
        if (!fullContent.trim()) dispatch({ type: 'REMOVE_CHAT_MESSAGE', payload: assistantMessage.id });
        return;
      }
      const isAbort = error instanceof Error && error.name === 'AbortError';
      dispatch({
        type: 'UPDATE_CHAT_MESSAGE',
        payload: {
          id: assistantMessage.id,
          content: isAbort
            ? 'The coach request timed out. Your message is saved—try again in a moment.'
            : error instanceof Error ? error.message : 'The coach connection failed. Try again.',
        },
      });
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      if (activeRequest.current === controller) { activeRequest.current = null; setIsStreaming(false); }
    }
  };

  const sendCurrentInput = () => {
    if ((!input.trim() && !pendingImage) || voice.active) return;
    void sendMessage(input, false, pendingImage?.dataUrl);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    sendCurrentInput();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    // Enter sends immediately (Shift+Enter inserts a newline)
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      sendCurrentInput();
    }
  };

  const firstName = greetingName(state.profile.name, authUser?.name);
  const hasConversation = state.chatMessages.length > 0;
  const showWelcome = !hasConversation && !voice.active && !voice.partialTranscript;
  const callDisabled = isStreaming || conversationsLoading || !activeConversationId;

  const handleCallButton = () => {
    if (voice.active) {
      voice.stopCall();
    } else {
      void voice.startCall();
    }
  };

  return (
    <div className={`coach-page ${voice.active ? 'is-calling' : hasConversation ? 'has-conversation' : 'is-welcome'}`}>
      <>{voice.active && <VoiceCallStage status={voice.status} muted={voice.muted} error={voice.error} onMute={voice.toggleMute} onEnd={()=>voice.stopCall()} />}</>
      {upgradePrompt && (
        <div
          className="v3-sub-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-modal-title"
          style={{ zIndex: 1300 }}
        >
          <div className="v3-sub-modal v3-sub-welcome-modal">
            <div className="v3-sub-modal-badge" style={{ width: 72, height: 72 }}>
              {upgradePrompt.kind === 'voice' ? (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M6.6 4.8h3.2l1.4 3.8-2 1.5a10.6 10.6 0 004.5 4.5l1.5-2 3.8 1.4v3.2a1.8 1.8 0 01-1.9 1.8A14.2 14.2 0 014.8 6.7a1.8 1.8 0 011.8-1.9z" stroke="#FFFFFF" strokeWidth="1.9" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 18.5l1.6-3.7A7.5 7.5 0 1112 19.5a7.7 7.7 0 01-3.3-.7L5 18.5z" stroke="#FFFFFF" strokeWidth="1.9" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            <span className="v3-sub-modal-pill">☆ FREE LIMIT REACHED</span>
            <h2 id="upgrade-modal-title">{upgradePrompt.title}</h2>
            <p className="v3-sub-modal-sub">{upgradePrompt.message}</p>
            <ul className="v3-sub-modal-list">
              <li><span>Unlimited messages and 600 call minutes</span><b>✓</b></li>
              <li><span>Advanced memory system</span><b>✓</b></li>
              <li><span>Accountability calls</span><b>✓</b></li>
              <li><span>Planner &amp; Tracker</span><b>✓</b></li>
            </ul>
            <div className="v3-sub-modal-meta">
              <span>Pro · cancel anytime</span>
              <Link href="/subscribe" onClick={() => setUpgradePrompt(null)}>
                Compare plans
              </Link>
            </div>
            <Link
              href="/subscribe"
              className="v3-sub-modal-primary"
              onClick={() => setUpgradePrompt(null)}
            >
              Upgrade to Pro →
            </Link>
            <button
              type="button"
              onClick={() => setUpgradePrompt(null)}
              style={{
                marginTop: 12,
                background: 'transparent',
                border: 0,
                color: 'var(--color-text-secondary, #5B7088)',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Maybe later
            </button>
          </div>
        </div>
      )}
      <div className="coach-workspace" hidden={voice.active}>
        <main className="coach-main">
          <header className="coach-conversation-header v3-coach-topbar">
            <div className="coach-conversation-identity">
              <span className="v3-coach-avatar-wrap">
                <Image src="/images/figma/coach-avatar.png" alt="BetterYou Coach" width={36} height={36} />
                <span className="v3-online-dot" aria-hidden="true" />
              </span>
              <strong>BetterYou</strong>
            </div>
            <CallButton
              active={voice.active}
              disabled={callDisabled && !voice.active}
              onClick={handleCallButton}
              status={voice.status}
            />
          </header>

          {(voice.active || voice.error) && (
            <div className={`coach-voice-session ${voice.status}`} role="status" aria-live="polite">
              <span className="coach-voice-status-dot" aria-hidden="true" />
              <div>
                <strong>{getVoiceStatusLabel(voice.status)}</strong>
                {voice.error ? (
                  <small>{voice.error}</small>
                ) : (
                  <small>
                    {voice.latencyMs !== null
                      ? `First audio ${voice.latencyMs} ms`
                      : 'Voice and chat share this conversation.'}
                  </small>
                )}
              </div>
              {voice.active && (
                <button type="button" onClick={voice.toggleMute} className={voice.muted ? 'is-muted' : ''}>
                  <UiIcon name="mic" />
                  <span>{voice.muted ? 'Unmute' : 'Mute'}</span>
                </button>
              )}
            </div>
          )}

          <div className="chat-messages" ref={chatContainerRef} style={{ overflowAnchor: 'none' }}>
            {conversationsLoading ? (
              <div className="v3-coach-skeleton" aria-busy="true">
                <div className="v3-skel v3-skel-circle" />
                <div className="v3-skel v3-skel-title" style={{ width: 320 }} />
                <div className="v3-skel-chips">
                  <div className="v3-skel v3-skel-chip" />
                  <div className="v3-skel v3-skel-chip" />
                  <div className="v3-skel v3-skel-chip" />
                </div>
              </div>
            ) : showWelcome ? (
              <div className="coach-empty-state v3-coach-welcome">
                <div className="v3-welcome-avatar">
                  <Image src="/images/figma/coach-avatar.png" alt="BetterYou Coach" width={196} height={196} priority />
                </div>
                <h1 className="v3-welcome-title">
                  {greeting && firstName ? `${greeting}, ${firstName}. What’s on your mind today?` : "Your coach is here. What’s on your mind today?"}
                </h1>
                <div className="chat-welcome-starters v3-starter-pills" aria-label="Conversation starters">
                  {getReflectionStarters().map((starter, index) => (
                    <button key={starter} className="chat-starter-btn" onClick={() => void sendMessage(starter)}><Image src={`/images/figma/${['focus', 'flame', 'calendar', 'sunrise', 'moon'][index] || 'focus'}.svg`} width={14} height={14} alt="" aria-hidden="true" />{starter}</button>
                  ))}
                </div>
                <div ref={messagesEndRef} />
              </div>
            ) : (
              <>
                {state.chatMessages.map(message => (
                  <div key={message.id} className={`chat-message ${message.role}`}>
                    {message.role === 'assistant' && (
                      <Image src="/images/figma/coach-avatar.png" alt="Sergeant" width={48} height={48} className="chat-message-avatar" />
                    )}
                    <div>
                      <div className={message.content || message.imageDataUrl ? "chat-message-bubble" : "chat-thinking"}>
                        {message.imageDataUrl && (
                          <a href={message.imageDataUrl} target="_blank" rel="noreferrer" style={{ display: 'block', marginBottom: message.content ? 8 : 0 }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={message.imageDataUrl}
                              alt="Uploaded attachment"
                              style={{ maxWidth: 240, maxHeight: 240, borderRadius: 10, display: 'block', objectFit: 'cover' }}
                            />
                          </a>
                        )}
                        {message.content ? (message.role === "assistant" ? <ChatMarkdown>{message.content}</ChatMarkdown> : message.content) : (!message.imageDataUrl && <TypingIndicator />)}
                      </div>
                      {(message.content || message.imageDataUrl) && <div className="chat-message-time">{formatCanadianTime(message.timestamp, canadianTimeZone)}</div>}
                    </div>
                  </div>
                ))}
                {voice.partialTranscript && (
                  <div className="chat-message user voice-live-transcript" aria-live="polite">
                    <div>
                      <div className="chat-message-bubble">
                        {voice.partialTranscript}
                        <span className="voice-live-label">Live</span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          <div className="chat-input-container">
            {showScrollDown && <button type="button" className="chat-scroll-latest" aria-label="Scroll to latest message" onClick={()=>{ isNearBottomRef.current = true; scrollToBottom('smooth'); }}>↓</button>}
            {imageError && (
              <div style={{ color: '#e11d48', fontSize: 12, marginBottom: 6, paddingLeft: 12 }}>{imageError}</div>
            )}
            {pendingImage && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 8, marginLeft: 8, padding: '6px 10px', borderRadius: 12, background: 'var(--color-surface-card, rgba(255,255,255,0.08))', border: '1px solid var(--color-border, rgba(148,163,184,0.28))' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pendingImage.dataUrl} alt={pendingImage.name} style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }} />
                <span style={{ fontSize: 12, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pendingImage.name}</span>
                <button
                  type="button"
                  aria-label="Remove image"
                  onClick={() => setPendingImage(null)}
                  style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: '2px 4px' }}
                >
                  ×
                </button>
              </div>
            )}
            <form onSubmit={handleSubmit} className="chat-input-wrapper">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageSelect}
                style={{ display: 'none' }}
              />
              <button
                type="button"
                className="chat-input-btn"
                title="Attach an image"
                aria-label="Attach an image"
                onClick={() => fileInputRef.current?.click()}
                disabled={voice.active}
                style={{ flexShrink: 0 }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="3" ry="3" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
              </button>
              <textarea
                ref={inputRef}
                className="chat-input"
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder={pendingImage ? 'Add a note about this image (optional)...' : 'Message your coach...'}
                rows={1}
                disabled={voice.active}
              />
              <div className="chat-input-actions">
                <button
                  type="button"
                  className={`chat-input-btn ${voice.muted ? 'is-muted' : ''}`}
                  title={voice.active ? (voice.muted ? 'Unmute microphone' : 'Mute microphone') : 'Start a call from the header'}
                  onClick={voice.toggleMute}
                  disabled={!voice.active}
                >
                  <UiIcon name="mic" />
                </button>
                <button type="submit" className="chat-send-btn" disabled={(!input.trim() && !pendingImage) || voice.active} title={isStreaming ? 'Send and restart response' : 'Send message'}>
                  <UiIcon name="send" />
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

function CallButton({
  active,
  disabled,
  onClick,
  status,
}: {
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  status: VoiceCallStatus;
}) {
  return (
      <button
        type="button"
        className={`coach-call-button v3-voice-call-pill ${active ? `is-active ${status}` : ''}`}
        disabled={disabled}
        onClick={onClick}
        title={active ? 'End voice call' : 'Start voice call'}
        aria-label={active ? 'End voice call' : 'Start voice call'}
      >
        <span>{active ? 'End call' : 'Voice call'}</span>
        <UiIcon name="phone" />
      </button>
  );
}

function getVoiceStatusLabel(status: VoiceCallStatus): string {
  if (status === 'connecting') return 'Connecting securely…';
  if (status === 'listening') return 'Listening';
  if (status === 'thinking') return 'BetterYou is thinking…';
  if (status === 'speaking') return 'BetterYou is speaking';
  if (status === 'error') return 'Voice call unavailable';
  if (status === 'ended') return 'Call ended';
  return 'Ready to call';
}

function TypingIndicator() {
  return <div className="chat-typing" role="status" aria-label="Coach is thinking"><div className="chat-typing-dot" /><div className="chat-typing-dot" /><div className="chat-typing-dot" /></div>;
}

function UiIcon({ name }: { name: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (name === 'phone') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M5.3 3.8 8 3l2 5-2.1 1.4a15 15 0 0 0 6.7 6.7L16 14l5 2-.8 2.7a3 3 0 0 1-3.2 2.1A16.2 16.2 0 0 1 3.2 7a3 3 0 0 1 2.1-3.2Z" /></svg>;
  if (name === 'mic') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="m21 3-7.5 18-3.3-7.2L3 10.5 21 3Z" /><path d="m10.2 13.8 4.3-4.3" /></svg>;
}

function prepareImageDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) return reject(new Error('empty_result'));
      if (file.type === 'image/gif' || file.size <= 900 * 1024) {
        return resolve(rawUrl);
      }
      const img = new window.Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(rawUrl);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
