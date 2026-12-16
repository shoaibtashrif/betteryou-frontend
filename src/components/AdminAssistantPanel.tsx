'use client';

import { ChangeEvent, ClipboardEvent, FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import ChatMarkdown from '@/components/ChatMarkdown';
import {
  AdminActionProposal,
  AdminToolTrace,
  executeAdminAssistantAction,
  fetchAdminAssistantHistory,
  saveAdminAssistantHistory,
  streamAdminAssistantMessage,
} from '@/lib/apiClient';

interface ProposalState {
  proposal: AdminActionProposal;
  status: 'pending' | 'approving' | 'approved' | 'rejected' | 'error';
  statusNote?: string;
}

interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  images?: string[];
  reasoning?: string;
  isStreaming?: boolean;
  activeTool?: string | null;
  modelUsed?: string;
  toolCalls?: AdminToolTrace[];
  proposals?: ProposalState[];
}

const QUICK_PROMPTS = [
  'Show real-time token usage & API costs per turn',
  'Check all Speech & AI provider credits and health',
  'Search the web to verify latest OpenAI & Claude pricing',
  'Explain our tech stack & voice pipeline',
];

async function compressImageToDataUrl(file: File, maxDim = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const STORAGE_KEY = 'sergeant_admin_assistant_history';

const WELCOME_MESSAGE: ChatMessageItem = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Hi! I am your **Admin Support Assistant**.\n\n' +
    '- Ask about **real-time token usage per turn, API costs, LLMs, TTS voices, STT, or live app operations**.\n' +
    '- Attach or paste **screenshots** to show me UI/error issues, or ask me to **verify facts online**.\n' +
    '- Propose changes (switching voices, models, or toggling Prompt Caching) with an **Approve / Reject** button.',
};

export default function AdminAssistantPanel({
  isOpen,
  onToggleOpen,
  onAdminStateChanged,
}: {
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  onAdminStateChanged?: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([WELCOME_MESSAGE]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [input, setInput] = useState('');
  const [pendingImages, setPendingImages] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [preferredModel, setPreferredModel] = useState('deepseek-ai/deepseek-v4.1-flash');
  const [showScrollDown, setShowScrollDown] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = useRef(true);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  // Cross-device history sync: load from Postgres (fallback/migrate localStorage)
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetchAdminAssistantHistory();
        if (cancelled) return;
        const dbMessages = Array.isArray(res.messages) ? (res.messages as ChatMessageItem[]) : [];
        if (dbMessages.length > 0) {
          setMessages(dbMessages.map((m) => ({ ...m, isStreaming: false, activeTool: null })));
          setHistoryLoaded(true);
          return;
        }
      } catch { /* fall back to localStorage */ }

      try {
        const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
        if (raw && !cancelled) {
          const parsed = JSON.parse(raw) as ChatMessageItem[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            const clean = parsed.map((m) => ({ ...m, isStreaming: false, activeTool: null }));
            setMessages(clean);
            void saveAdminAssistantHistory(clean).catch(() => undefined);
          }
        }
      } catch { /* ignore */ }
      if (!cancelled) setHistoryLoaded(true);
    })();
    return () => { cancelled = true; };
  }, []);

  // Persist history to Postgres + localStorage after updates (debounced when idle)
  useEffect(() => {
    if (!historyLoaded) return;
    const isAnyStreaming = messages.some((m) => m.isStreaming);
    const toStore = messages.slice(-40).map((m) => ({
      ...m,
      isStreaming: false,
      activeTool: null,
      // Keep text & metadata synced cleanly; strip huge base64 strings after 3 latest images
    }));
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch { /* ignore */ }
    if (isAnyStreaming) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void saveAdminAssistantHistory(toStore).catch(() => undefined);
    }, 400);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [messages, historyLoaded]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    shouldAutoScrollRef.current = true;
    setShowScrollDown(false);
    bottomRef.current?.scrollIntoView({ behavior, block: 'end' });
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    shouldAutoScrollRef.current = nearBottom;
    setShowScrollDown(!nearBottom);
  }, []);

  useEffect(() => {
    if (isOpen && shouldAutoScrollRef.current) {
      const id = window.setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
      }, 40);
      return () => window.clearTimeout(id);
    }
  }, [isOpen, messages]);

  const addImageFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, 3);
    if (!list.length) return;
    try {
      const encoded = await Promise.all(list.map((f) => compressImageToDataUrl(f)));
      setPendingImages((prev) => [...prev, ...encoded].slice(0, 3));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to attach image');
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) {
      void addImageFiles(event.target.files);
      event.target.value = '';
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const files: File[] = [];
    for (const item of Array.from(event.clipboardData?.items || [])) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length > 0) {
      event.preventDefault();
      void addImageFiles(files);
    }
  };

  const handleProposalDecision = async (
    messageId: string,
    proposalId: string,
    decision: 'approve' | 'reject',
    proposal: AdminActionProposal,
  ) => {
    if (decision === 'reject') {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                proposals: (m.proposals || []).map((p) =>
                  p.proposal.id === proposalId
                    ? { ...p, status: 'rejected', statusNote: 'Rejected by Admin — no changes were made.' }
                    : p,
                ),
              }
            : m,
        ),
      );
      return;
    }

    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              proposals: (m.proposals || []).map((p) =>
                p.proposal.id === proposalId ? { ...p, status: 'approving' } : p,
              ),
            }
          : m,
      ),
    );

    try {
      const res = await executeAdminAssistantAction(proposal.toolName, proposal.args);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                proposals: (m.proposals || []).map((p) =>
                  p.proposal.id === proposalId
                    ? { ...p, status: 'approved', statusNote: res.summary }
                    : p,
                ),
              }
            : m,
        ),
      );
      if (onAdminStateChanged) {
        onAdminStateChanged();
      }
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                proposals: (m.proposals || []).map((p) =>
                  p.proposal.id === proposalId
                    ? {
                        ...p,
                        status: 'error',
                        statusNote: err instanceof Error ? err.message : 'Failed to apply action',
                      }
                    : p,
                ),
              }
            : m,
        ),
      );
    }
  };

  const submitPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    const attachedImages = [...pendingImages];
    if ((!trimmed && attachedImages.length === 0) || busy) return;
    setError('');
    shouldAutoScrollRef.current = true;
    const userMsg: ChatMessageItem = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed || 'Please inspect this screenshot.',
      ...(attachedImages.length > 0 ? { images: attachedImages } : {}),
    };
    const assistantMsgId = `assistant-${Date.now() + 1}`;
    const placeholderAssistant: ChatMessageItem = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      reasoning: '',
      isStreaming: true,
      activeTool: null,
      toolCalls: [],
      proposals: [],
    };

    const historyForApi = [...messages, userMsg]
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({
        role: m.role,
        content: m.content,
        ...(m.images && m.images.length > 0 ? { images: m.images } : {}),
      }));

    setMessages((prev) => [...prev, userMsg, placeholderAssistant]);
    setInput('');
    setPendingImages([]);
    setBusy(true);

    try {
      await streamAdminAssistantMessage(historyForApi, preferredModel, (event) => {
        if (event.type === 'reasoning') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, reasoning: (m.reasoning || '') + event.delta }
                : m,
            ),
          );
        } else if (event.type === 'content') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, content: m.content + event.delta, activeTool: null }
                : m,
            ),
          );
        } else if (event.type === 'tool_start') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, activeTool: event.name } : m,
            ),
          );
        } else if (event.type === 'tool_result') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    activeTool: null,
                    toolCalls: [...(m.toolCalls || []), event.toolCall],
                  }
                : m,
            ),
          );
        } else if (event.type === 'action_proposal') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    proposals: [
                      ...(m.proposals || []),
                      { proposal: event.proposal, status: 'pending' },
                    ],
                  }
                : m,
            ),
          );
        } else if (event.type === 'done') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    isStreaming: false,
                    activeTool: null,
                    modelUsed: event.modelUsed,
                    content: m.content.trim() || 'Completed.',
                  }
                : m,
            ),
          );
          if (event.stateModified && onAdminStateChanged) {
            onAdminStateChanged();
          }
        } else if (event.type === 'error') {
          setError(event.message);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, isStreaming: false, activeTool: null }
                : m,
            ),
          );
        }
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Admin Assistant');
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId ? { ...m, isStreaming: false, activeTool: null } : m,
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitPrompt(input);
  };

  return (
    <>
      {/* Floating Circular Chatbot Icon Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onToggleOpen(true)}
          aria-label="Open Admin Tech Support Chat"
          title="Open Tech Support & Admin Agent"
          style={{
            position: 'fixed',
            right: '24px',
            bottom: '24px',
            zIndex: 1090,
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            border: '2px solid rgba(56, 189, 248, 0.55)',
            background: 'linear-gradient(135deg, #0f3d3e 0%, #145369 100%)',
            color: '#ffffff',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.5)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          <span
            style={{
              position: 'absolute',
              top: '2px',
              right: '2px',
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              background: '#34d399',
              border: '2px solid #0d191b',
            }}
          />
        </button>
      )}

      {/* Right-Side Slide-Over Sidebar Drawer */}
      {isOpen && (
        <aside
          aria-label="Admin Technical Support Sidebar"
          style={{
            position: 'fixed',
            top: 0,
            right: 0,
            bottom: 0,
            width: 'min(480px, 100vw)',
            zIndex: 1100,
            display: 'flex',
            flexDirection: 'column',
            background: '#0d191b',
            color: '#e6f1f2',
            borderLeft: '1px solid rgba(128, 128, 128, 0.28)',
            boxShadow: '-12px 0 36px rgba(0, 0, 0, 0.55)',
          }}
        >
          {/* Sidebar Header */}
          <div
            style={{
              padding: '14px 16px',
              borderBottom: '1px solid rgba(128, 128, 128, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              background: 'rgba(255, 255, 255, 0.02)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src="/images/figma/coach-avatar.png"
                  alt="BetterYou Support Agent"
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '1.5px solid rgba(56, 189, 248, 0.6)',
                  }}
                />
                <div>
                  <div style={{ fontSize: '0.68rem', letterSpacing: '0.07em', textTransform: 'uppercase', color: '#38bdf8', fontWeight: 700 }}>
                    NVIDIA · Read-Only + Approval-Gated
                  </div>
                  <h3 style={{ margin: '1px 0 0', fontSize: '1.02rem' }}>Tech Support &amp; Admin Agent</h3>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() =>
                    setMessages([
                      {
                        id: 'welcome',
                        role: 'assistant',
                        content:
                          'Chat cleared. Ask me any technical question about the app, credit usage, codebase (**read-only**), or propose an Admin setting change.',
                      },
                    ])
                  }
                  style={{
                    padding: '4px 9px',
                    borderRadius: '6px',
                    border: '1px solid rgba(128,128,128,0.35)',
                    background: 'transparent',
                    color: '#cbd5e1',
                    fontSize: '0.76rem',
                    cursor: 'pointer',
                  }}
                >
                  Clear
                </button>
                <button
                  type="button"
                  aria-label="Close sidebar"
                  onClick={() => onToggleOpen(false)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: '1px solid rgba(128,128,128,0.35)',
                    background: 'rgba(255,255,255,0.06)',
                    color: '#ffffff',
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.75rem', opacity: 0.75 }}>Model:</span>
              <select
                aria-label="Assistant model"
                value={preferredModel}
                onChange={(e) => setPreferredModel(e.target.value)}
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  borderRadius: '6px',
                  border: '1px solid rgba(128,128,128,0.35)',
                  background: '#132427',
                  color: '#e6f1f2',
                  fontSize: '0.78rem',
                }}
              >
                <option value="deepseek-ai/deepseek-v4.1-flash">deepseek-ai/deepseek-v4.1-flash (NVIDIA)</option>
                <option value="nvidia/nemotron-3.5-lightning-30b-a3b">nvidia/nemotron-3.5-lightning-30b-a3b</option>
                <option value="nvidia/nemotron-3-ultra-550b-a55b">nvidia/nemotron-3-ultra-550b-a55b</option>
              </select>
            </div>
          </div>

          {/* Quick Prompt Chips */}
          <div
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid rgba(128, 128, 128, 0.16)',
              display: 'flex',
              gap: '6px',
              overflowX: 'auto',
              whiteSpace: 'nowrap',
            }}
          >
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={busy}
                onClick={() => void submitPrompt(q)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '999px',
                  border: '1px solid rgba(128,128,128,0.32)',
                  background: 'rgba(255,255,255,0.04)',
                  color: '#dbeafe',
                  fontSize: '0.74rem',
                  cursor: busy ? 'not-allowed' : 'pointer',
                  flexShrink: 0,
                }}
              >
                {q}
              </button>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              style={{
                margin: '8px 14px 0',
                padding: '8px 12px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.18)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#fca5a5',
                fontSize: '0.8rem',
              }}
            >
              {error}
            </div>
          )}

          {/* Messages List */}
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            style={{
              flex: 1,
              position: 'relative',
              padding: '14px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '92%',
                  padding: '10px 13px',
                  borderRadius: '12px',
                  background:
                    msg.role === 'user'
                      ? 'linear-gradient(135deg, #155e63 0%, #114b5f 100%)'
                      : 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(128, 128, 128, 0.22)',
                  fontSize: '0.88rem',
                  lineHeight: 1.5,
                }}
              >
                {/* Compact ChatGPT / DeepSeek Style Streaming Reasoning Box */}
                {msg.reasoning && (
                  <details
                    open={Boolean(msg.isStreaming && !msg.content)}
                    style={{
                      marginBottom: '8px',
                      borderRadius: '8px',
                      background: 'rgba(0, 0, 0, 0.28)',
                      border: '1px solid rgba(128, 128, 128, 0.2)',
                      padding: '5px 9px',
                      fontSize: '0.75rem',
                      color: '#94a3b8',
                    }}
                  >
                    <summary
                      style={{
                        cursor: 'pointer',
                        fontWeight: 600,
                        userSelect: 'none',
                        color: '#cbd5e1',
                      }}
                    >
                      {msg.isStreaming && !msg.content ? '💭 Thinking...' : '💭 Thought process'}
                    </summary>
                    <div
                      style={{
                        marginTop: '6px',
                        whiteSpace: 'pre-wrap',
                        maxHeight: '150px',
                        overflowY: 'auto',
                        fontSize: '0.73rem',
                        lineHeight: 1.4,
                        opacity: 0.85,
                        borderLeft: '2px solid rgba(56, 189, 248, 0.4)',
                        paddingLeft: '8px',
                      }}
                    >
                      {msg.reasoning}
                    </div>
                  </details>
                )}

                {/* Executed Tool Badges */}
                {msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      marginBottom: '8px',
                      paddingBottom: '6px',
                      borderBottom: '1px solid rgba(128, 128, 128, 0.18)',
                      fontSize: '0.73rem',
                    }}
                  >
                    {msg.toolCalls.map((tc, idx) => (
                      <div
                        key={`${tc.name}-${idx}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}
                      >
                        <span
                          style={{
                            padding: '1px 5px',
                            borderRadius: '4px',
                            fontWeight: 700,
                            fontSize: '0.67rem',
                            background: 'rgba(56, 139, 253, 0.25)',
                          }}
                        >
                          {tc.name.startsWith('set_') || tc.name.startsWith('update_') ? 'PROPOSAL' : 'READ-ONLY'}
                        </span>
                        <code>{tc.name}</code>
                        <span style={{ opacity: 0.85 }}>— {tc.summary}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Interactive Approve / Reject Confirmation Cards */}
                {msg.proposals && msg.proposals.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
                    {msg.proposals.map((item) => (
                      <div
                        key={item.proposal.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '10px',
                          background: 'rgba(15, 61, 62, 0.42)',
                          border: '1px solid rgba(56, 189, 248, 0.45)',
                        }}
                      >
                        <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#38bdf8', fontWeight: 700 }}>
                          Approval Required
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', marginTop: '2px' }}>
                          {item.proposal.title}
                        </div>
                        <div style={{ fontSize: '0.78rem', opacity: 0.85, marginTop: '2px', marginBottom: '8px' }}>
                          {item.proposal.description}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '3px',
                            padding: '6px 8px',
                            borderRadius: '6px',
                            background: 'rgba(0,0,0,0.28)',
                            fontSize: '0.78rem',
                            marginBottom: '10px',
                          }}
                        >
                          {item.proposal.changes.map((c) => (
                            <div key={c.label}>
                              <strong>{c.label}:</strong> <code>{c.value}</code>
                            </div>
                          ))}
                        </div>

                        {item.status === 'pending' && (
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => void handleProposalDecision(msg.id, item.proposal.id, 'approve', item.proposal)}
                              style={{
                                flex: 1,
                                padding: '7px 12px',
                                borderRadius: '7px',
                                border: '1px solid rgba(52, 211, 153, 0.6)',
                                background: 'rgba(16, 185, 129, 0.28)',
                                color: '#d1fae5',
                                fontWeight: 700,
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                              }}
                            >
                              ✓ Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleProposalDecision(msg.id, item.proposal.id, 'reject', item.proposal)}
                              style={{
                                flex: 1,
                                padding: '7px 12px',
                                borderRadius: '7px',
                                border: '1px solid rgba(248, 113, 113, 0.5)',
                                background: 'rgba(239, 68, 68, 0.22)',
                                color: '#fee2e2',
                                fontWeight: 700,
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                              }}
                            >
                              ✕ Reject
                            </button>
                          </div>
                        )}

                        {item.status === 'approving' && (
                          <div style={{ fontSize: '0.78rem', color: '#7dd3fc' }}>Applying approved change...</div>
                        )}
                        {item.status === 'approved' && (
                          <div style={{ fontSize: '0.78rem', color: '#6ee7b7', fontWeight: 600 }}>
                            ✅ {item.statusNote || 'Approved & applied.'}
                          </div>
                        )}
                        {item.status === 'rejected' && (
                          <div style={{ fontSize: '0.78rem', color: '#fca5a5', fontWeight: 600 }}>
                            ✕ {item.statusNote || 'Rejected — no changes made.'}
                          </div>
                        )}
                        {item.status === 'error' && (
                          <div style={{ fontSize: '0.78rem', color: '#fca5a5' }}>
                            ⚠️ {item.statusNote}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Live Active Tool Indicator */}
                {msg.activeTool && (
                  <div
                    style={{
                      marginBottom: '6px',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      background: 'rgba(56, 189, 248, 0.12)',
                      fontSize: '0.75rem',
                      color: '#7dd3fc',
                    }}
                  >
                    ⚙️ Running <code>{msg.activeTool}</code>...
                  </div>
                )}

                {/* Attached Screenshots */}
                {msg.images && msg.images.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                    {msg.images.map((src, idx) => (
                      <img
                        key={`${msg.id}-img-${idx}`}
                        src={src}
                        alt={`Attached screenshot ${idx + 1}`}
                        style={{
                          maxWidth: '180px',
                          maxHeight: '140px',
                          borderRadius: '8px',
                          border: '1px solid rgba(255,255,255,0.22)',
                          objectFit: 'cover',
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Main Formatted Output (Real HTML Tables via ChatMarkdown) */}
                <div>
                  {msg.content && <ChatMarkdown>{msg.content}</ChatMarkdown>}
                  {msg.isStreaming && !msg.content && !msg.reasoning && !msg.activeTool && (
                    <span style={{ opacity: 0.7, fontSize: '0.82rem' }}>Connecting to Admin agent...</span>
                  )}
                </div>

                {msg.modelUsed && (
                  <div
                    style={{
                      marginTop: '6px',
                      fontSize: '0.69rem',
                      opacity: 0.6,
                    }}
                  >
                    Model: <code>{msg.modelUsed}</code> · Read-Only Code Access
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {showScrollDown && (
            <button
              type="button"
              onClick={() => scrollToBottom('smooth')}
              style={{
                alignSelf: 'center',
                margin: '4px 0',
                padding: '4px 12px',
                borderRadius: '999px',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                background: 'rgba(15, 36, 42, 0.92)',
                color: '#7dd3fc',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ↓ Jump to latest
            </button>
          )}

          {/* Pending Screenshot Previews */}
          {pendingImages.length > 0 && (
            <div
              style={{
                display: 'flex',
                gap: '8px',
                padding: '8px 14px 0',
                background: 'rgba(0, 0, 0, 0.2)',
                overflowX: 'auto',
              }}
            >
              {pendingImages.map((src, idx) => (
                <div key={`pending-${idx}`} style={{ position: 'relative', flexShrink: 0 }}>
                  <img
                    src={src}
                    alt={`Screenshot preview ${idx + 1}`}
                    style={{
                      width: '56px',
                      height: '56px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      border: '1px solid rgba(56, 189, 248, 0.5)',
                    }}
                  />
                  <button
                    type="button"
                    aria-label="Remove screenshot"
                    onClick={() => setPendingImages((prev) => prev.filter((_, i) => i !== idx))}
                    style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      border: 'none',
                      background: '#ef4444',
                      color: '#fff',
                      fontSize: '0.7rem',
                      lineHeight: 1,
                      cursor: 'pointer',
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Input Footer */}
          <form
            onSubmit={handleSubmit}
            style={{
              padding: '12px 14px',
              borderTop: '1px solid rgba(128, 128, 128, 0.22)',
              display: 'flex',
              gap: '8px',
              alignItems: 'center',
              background: 'rgba(0, 0, 0, 0.2)',
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={handleFileChange}
            />
            <button
              type="button"
              title="Attach screenshot (or paste directly)"
              aria-label="Attach screenshot"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy || pendingImages.length >= 3}
              style={{
                width: '36px',
                height: '36px',
                padding: 0,
                borderRadius: '10px',
                border: '1px solid rgba(148, 163, 184, 0.28)',
                background: 'rgba(255, 255, 255, 0.04)',
                color: '#94a3b8',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: busy || pendingImages.length >= 3 ? 'not-allowed' : 'pointer',
                opacity: busy || pendingImages.length >= 3 ? 0.45 : 1,
                flexShrink: 0,
                transition: 'color 0.15s ease, border-color 0.15s ease, background 0.15s ease',
              }}
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14.5 4h-5L7.7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.7L14.5 4Z" />
                <circle cx="12" cy="13" r="3.2" />
              </svg>
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPaste={handlePaste}
              placeholder={busy ? "Bot is replying — you can keep typing..." : "Ask tech questions, paste a screenshot, or propose a change..."}
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid rgba(128, 128, 128, 0.35)',
                background: '#132427',
                color: '#ffffff',
                fontSize: '0.88rem',
              }}
            />
            <button
              type="submit"
              className="admin-primary"
              disabled={busy || (!input.trim() && pendingImages.length === 0)}
              style={{ padding: '9px 14px', fontSize: '0.86rem' }}
            >
              {busy ? '...' : 'Send'}
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
