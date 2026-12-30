import {
  AdminDashboardData,
  AdminAiSettingsPayload,
  AiSettings,
  AppState,
  AuthUser,
  SubscriptionTier,
  UserRole,
  UserStatus,
  AiProviderId,
  OnboardingQuestion,
  ChatConversation,
  ChatMessage,
  CartesiaVoice,
} from './types';

const SESSION_TOKEN_KEY = 'sergeant_ai_session_token';
let saveQueue: Promise<void> = Promise.resolve();

export function apiUrl(path: string): string {
  // An empty public URL keeps browser requests on the frontend origin. Next.js
  // then proxies /api/v1 to the standalone backend over the private network.
  const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '')
    .replace(/\/$/, '');
  return `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

function readToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(SESSION_TOKEN_KEY);
}

function writeToken(token: string): void {
  localStorage.setItem(SESSION_TOKEN_KEY, token);
}

function storeAuthenticatedResponse(body: {
  token: string;
  user: AuthUser;
  state: AppState;
}): { user: AuthUser; state: AppState } {
  writeToken(body.token);
  return { user: body.user, state: body.state };
}

function clearToken(): void {
  localStorage.removeItem(SESSION_TOKEN_KEY);
}

async function requestState(token: string): Promise<AppState | null> {
  const response = await fetch(apiUrl('/api/v1/state'), {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Unable to load state (${response.status})`);
  const body = await response.json() as { state: AppState };
  return body.state;
}

export async function loadAuthenticatedSession(): Promise<{
  user: AuthUser;
  state: AppState;
} | null> {
  const token = readToken();
  if (!token) return null;

  const [meResponse, state] = await Promise.all([
    fetch(apiUrl('/api/v1/auth/me'), {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    }),
    requestState(token),
  ]);
  if (meResponse.status === 401 || !state) {
    clearToken();
    return null;
  }
  if (!meResponse.ok) throw new Error(`Unable to verify login (${meResponse.status})`);
  const body = await meResponse.json() as { user: AuthUser };
  return { user: body.user, state };
}

export async function loginWithEmail(email: string, password: string): Promise<{
  user: AuthUser;
  state: AppState;
}> {
  const response = await fetch(apiUrl('/api/v1/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const body = await response.json().catch(() => null) as {
    token?: string;
    user?: AuthUser;
    state?: AppState;
    error?: string;
  } | null;
  if (!response.ok || !body?.token || !body.user || !body.state) {
    throw new Error(body?.error || 'Unable to sign in');
  }
  return storeAuthenticatedResponse({ token: body.token, user: body.user, state: body.state });
}

export async function registerWithEmail(input: {
  name: string;
  phone?: string;
  gender?: string;
  birthday?: string;
  email: string;
  password: string;
}): Promise<{ email: string; resendAfterSeconds: number }> {
  return requestJson('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function verifyEmailCode(email: string, code: string): Promise<{
  user: AuthUser;
  state: AppState;
}> {
  const body = await requestJson<{
    token: string;
    user: AuthUser;
    state: AppState;
  }>('/api/v1/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  });
  return storeAuthenticatedResponse(body);
}

export async function resendVerificationCode(email: string): Promise<{
  resendAfterSeconds: number;
}> {
  return requestJson('/api/v1/auth/resend-verification', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function requestPasswordResetCode(email: string): Promise<{
  message: string;
  resendAfterSeconds: number;
}> {
  return requestJson('/api/v1/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPasswordWithCode(input: {
  email: string;
  code: string;
  password: string;
}): Promise<void> {
  await requestJson('/api/v1/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchOnboardingQuestions(version?: string): Promise<OnboardingQuestion[]> {
  const body = await requestJson<{ questions: OnboardingQuestion[] }>(
    '/api/v1/auth/onboarding/questions' + (version ? `?version=${encodeURIComponent(version)}` : ''),
    { cache: 'no-store' },
  );
  return body.questions;
}

export async function saveOnboardingAnswers(
  answers: Record<string, string>,
): Promise<AppState> {
  const body = await requestJson<{ state: AppState }>('/api/v1/auth/onboarding', {
    method: 'POST',
    headers: getAuthorizationHeaders(),
    body: JSON.stringify({ answers }),
  });
  return body.state;
}

export async function logoutApiSession(): Promise<void> {
  const token = readToken();
  try {
    if (token) {
      await fetch(apiUrl('/api/v1/auth/logout'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  } finally {
    clearToken();
  }
}

export async function deleteOwnAccount(password: string, confirmation: string): Promise<void> {
  const response = await fetch(apiUrl('/api/v1/auth/account'), {
    method:'DELETE', headers:{...getAuthorizationHeaders(),'Content-Type':'application/json'},
    body:JSON.stringify({password,confirmation}),
  });
  if(!response.ok) {
    const body=await response.json().catch(()=>null) as {error?:string}|null;
    throw new Error(body?.error || 'Could not delete your account. Please try again.');
  }
  clearToken();
}

export function getAuthorizationHeaders(): HeadersInit {
  const token = readToken();
  if (!token) throw new Error('No active API session');
  return { Authorization: `Bearer ${token}` };
}

export function saveRemoteState(state: AppState): Promise<void> {
  const snapshot = JSON.stringify({ state });
  saveQueue = saveQueue.catch(() => undefined).then(async () => {
    const response = await fetch(apiUrl('/api/v1/state'), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthorizationHeaders(),
      },
      body: snapshot,
    });
    if (!response.ok) throw new Error(`Unable to save state (${response.status})`);
  });
  return saveQueue;
}

export async function fetchChatConversations(): Promise<ChatConversation[]> {
  const body = await requestJson<{ conversations: ChatConversation[] }>(
    '/api/v1/chat/conversations',
    { headers: getAuthorizationHeaders(), cache: 'no-store' },
  );
  return body.conversations;
}

export async function createChatConversation(): Promise<ChatConversation> {
  const body = await requestJson<{ conversation: ChatConversation }>(
    '/api/v1/chat/conversations',
    { method: 'POST', headers: getAuthorizationHeaders() },
  );
  return body.conversation;
}

export async function fetchConversationMessages(conversationId: string): Promise<ChatMessage[]> {
  const body = await requestJson<{ messages: ChatMessage[] }>(
    `/api/v1/chat/conversations/${encodeURIComponent(conversationId)}/messages`,
    { headers: getAuthorizationHeaders(), cache: 'no-store' },
  );
  return body.messages;
}

export async function deleteChatConversation(conversationId: string): Promise<void> {
  const response = await fetch(
    apiUrl(`/api/v1/chat/conversations/${encodeURIComponent(conversationId)}`),
    { method: 'DELETE', headers: getAuthorizationHeaders() },
  );
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error || `Unable to delete chat (${response.status})`);
  }
}

export async function updateChatConversation(
  conversationId: string,
  updates: { title?: string; isPinned?: boolean; archived?: boolean },
): Promise<void> {
  await requestJson(`/api/v1/chat/conversations/${encodeURIComponent(conversationId)}`, {
    method: 'PATCH',
    headers: getAuthorizationHeaders(),
    body: JSON.stringify(updates),
  });
}

export async function fetchCartesiaVoices(): Promise<{
  voices: CartesiaVoice[];
  selectedVoiceId: string | null;
}> {
  return requestJson('/api/v1/voice/voices', {
    headers: getAuthorizationHeaders(),
    cache: 'no-store',
  });
}

export async function selectCartesiaVoice(voiceId: string): Promise<string> {
  const body = await requestJson<{ selectedVoiceId: string }>('/api/v1/voice/selection', {
    method: 'PUT',
    headers: getAuthorizationHeaders(),
    body: JSON.stringify({ voiceId }),
  });
  return body.selectedVoiceId;
}

export interface VoiceTicket {
  callId: string;
  conversationId: string;
  webSocketUrl: string;
  ticketExpiresInSeconds: number;
}

export async function createVoiceTicket(conversationId?: string, scheduleId?: string): Promise<VoiceTicket> {
  return requestJson<VoiceTicket>('/api/v1/voice/ticket', {
    method: 'POST',
    headers: getAuthorizationHeaders(),
    body: JSON.stringify({ conversationId, scheduleId }),
  });
}

export async function fetchAdminDashboard(): Promise<AdminDashboardData> {
  const response = await fetch(apiUrl('/api/v1/admin/dashboard'), {
    headers: getAuthorizationHeaders(),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Unable to load admin dashboard (${response.status})`);
  return response.json() as Promise<AdminDashboardData>;
}

export async function updateAdminUser(
  userId: string,
  updates: {
    role?: UserRole;
    status?: UserStatus;
    subscriptionTier?: SubscriptionTier;
  },
): Promise<void> {
  const response = await fetch(apiUrl(`/api/v1/admin/users/${encodeURIComponent(userId)}`), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthorizationHeaders(),
    },
    body: JSON.stringify(updates),
  });
  const body = await response.json().catch(() => null) as { error?: string } | null;
  if (!response.ok) throw new Error(body?.error || `Unable to update user (${response.status})`);
}

export async function deleteAdminUser(userId: string, confirmation: 'DELETE'): Promise<void> {
  const response = await fetch(apiUrl(`/api/v1/admin/users/${encodeURIComponent(userId)}`), {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', ...getAuthorizationHeaders() },
    body: JSON.stringify({ confirmation }),
  });
  const body = await response.json().catch(() => null) as { error?: string } | null;
  if (!response.ok) throw new Error(body?.error || `Unable to delete user (${response.status})`);
}

export async function fetchAdminAiSettings(): Promise<AdminAiSettingsPayload> {
  const response = await fetch(apiUrl('/api/v1/admin/ai-settings'), {
    headers: getAuthorizationHeaders(),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Unable to load AI settings (${response.status})`);
  return response.json() as Promise<AdminAiSettingsPayload>;
}

export async function saveAdminAiSettings(
  settings: Omit<AiSettings, 'updatedAt'>,
): Promise<AdminAiSettingsPayload> {
  const response = await fetch(apiUrl('/api/v1/admin/ai-settings'), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthorizationHeaders(),
    },
    body: JSON.stringify(settings),
  });
  const body = await response.json().catch(() => null) as
    (AdminAiSettingsPayload & { error?: string }) | null;
  if (!response.ok || !body) {
    throw new Error(body?.error || `Unable to save AI settings (${response.status})`);
  }
  return body;
}

export async function addProviderCredential(input: {
  provider: AiProviderId;
  label: string;
  apiKey: string;
  baseUrl?: string;
  fallback: boolean;
}): Promise<{ models: string[] }> {
  return requestJson('/api/v1/admin/ai-credentials', {
    method: 'POST',
    headers: getAuthorizationHeaders(),
    body: JSON.stringify(input),
  });
}

export async function updateProviderCredential(input: {
  credentialId: string;
  label?: string;
  apiKey?: string;
  baseUrl?: string;
}): Promise<{ models: string[] }> {
  return requestJson(`/api/v1/admin/ai-credentials/${encodeURIComponent(input.credentialId)}`, {
    method: 'PUT',
    headers: getAuthorizationHeaders(),
    body: JSON.stringify({ label: input.label, apiKey: input.apiKey, baseUrl: input.baseUrl }),
  });
}

export async function deleteProviderCredential(credentialId: string): Promise<void> {
  const response = await fetch(apiUrl(
    `/api/v1/admin/ai-credentials/${encodeURIComponent(credentialId)}`,
  ), {
    method: 'DELETE',
    headers: getAuthorizationHeaders(),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error || `Unable to delete API key (${response.status})`);
  }
}

export async function fetchProviderModels(
  provider: AiProviderId,
  credentialId?: string,
): Promise<string[]> {
  const query = credentialId ? `?credentialId=${encodeURIComponent(credentialId)}` : '';
  const body = await requestJson<{ models: string[] }>(
    `/api/v1/admin/ai-providers/${provider}/models${query}`,
    { headers: getAuthorizationHeaders(), cache: 'no-store' },
  );
  return body.models;
}

async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(apiUrl(path), { ...init, headers });
  const body = await response.json().catch(() => null) as (T & { error?: string }) | null;
  if (!response.ok || !body) {
    throw new Error(body?.error || `Request failed (${response.status})`);
  }
  return body;
}

export interface BillingPriceInfo {
  id: string;
  unitAmount: number;
  currency: string;
  interval: 'month' | 'year';
}

export interface BillingStatus {
  configured: boolean;
  managed?: boolean;
  hasAccess?: boolean;
  paid_until?: string | null;
  cancel_at_period_end?: boolean;
  status?: string;
  prices?: {
    month: BillingPriceInfo | null;
    year: BillingPriceInfo | null;
  };
  activeContract?: {
    interval: 'month' | 'year' | null;
    unitAmount: number | null;
    currency: string | null;
    activeSince: string | null;
    latestReceiptUrl: string | null;
  } | null;
  usage?: {
    messagesThisMonth: number;
    messagesLimit: number;
    voiceMinutesThisMonth: number;
    voiceMinutesLimit: number;
  };
}
export async function billingRequest<T>(
  action = '',
  method = 'GET',
  payload?: Record<string, unknown>,
): Promise<T> {
  const response = await fetch(apiUrl('/api/v1/billing' + (action ? '/' + action : '')), {
    method, headers: { Authorization: `Bearer ${readToken()}`, 'Content-Type': 'application/json' },
    ...(method === 'POST' ? { body: JSON.stringify(payload ?? {}) } : {}), cache: 'no-store',
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Unable to reach billing. Please try again.');
  return body as T;
}

export interface AdminToolTrace {
  name: string;
  args: Record<string, unknown>;
  summary: string;
  isAction: boolean;
}

export interface AdminActionProposal {
  id: string;
  toolName: 'set_speech_provider_or_voice' | 'update_ai_settings' | 'update_user_account';
  title: string;
  description: string;
  changes: Array<{ label: string; value: string }>;
  args: Record<string, unknown>;
}

export interface AdminAssistantResponse {
  reply: string;
  modelUsed: string;
  toolCalls: AdminToolTrace[];
  proposals?: AdminActionProposal[];
  stateModified: boolean;
}

export async function fetchAdminAssistantHistory(): Promise<{ messages: unknown[] }> {
  return requestJson<{ messages: unknown[] }>('/api/v1/admin/assistant/history', {
    headers: getAuthorizationHeaders(),
  });
}

export async function saveAdminAssistantHistory(messages: unknown[]): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/v1/admin/assistant/history', {
    method: 'PUT',
    headers: getAuthorizationHeaders(),
    body: JSON.stringify({ messages }),
  });
}

export async function sendAdminAssistantMessage(
  messages: Array<{ role: 'user' | 'assistant'; content: string; images?: string[] }>,
  preferredModel?: string,
): Promise<AdminAssistantResponse> {
  return requestJson<AdminAssistantResponse>('/api/v1/admin/assistant/chat', {
    method: 'POST',
    headers: getAuthorizationHeaders(),
    body: JSON.stringify({ messages, preferredModel }),
  });
}

export async function executeAdminAssistantAction(
  toolName: string,
  args: Record<string, unknown>,
): Promise<{ summary: string }> {
  return requestJson<{ summary: string }>('/api/v1/admin/assistant/execute-action', {
    method: 'POST',
    headers: getAuthorizationHeaders(),
    body: JSON.stringify({ toolName, args }),
  });
}

export type AdminAssistantStreamEvent =
  | { type: 'reasoning'; delta: string }
  | { type: 'content'; delta: string }
  | { type: 'tool_start'; name: string; args: Record<string, unknown> }
  | { type: 'tool_result'; toolCall: AdminToolTrace }
  | { type: 'action_proposal'; proposal: AdminActionProposal }
  | { type: 'done'; modelUsed: string; stateModified: boolean }
  | { type: 'error'; message: string };

export async function streamAdminAssistantMessage(
  messages: Array<{ role: 'user' | 'assistant'; content: string; images?: string[] }>,
  preferredModel: string | undefined,
  onEvent: (event: AdminAssistantStreamEvent) => void,
): Promise<void> {
  const response = await fetch(apiUrl('/api/v1/admin/assistant/chat'), {
    method: 'POST',
    headers: {
      ...getAuthorizationHeaders(),
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({ messages, preferredModel, stream: true }),
    cache: 'no-store',
  });

  if (!response.ok || !response.body) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error || `Request failed (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';
    for (const part of parts) {
      const line = part
        .split('\n')
        .find((l) => l.startsWith('data: '));
      if (!line) continue;
      try {
        const parsed = JSON.parse(line.slice(6)) as AdminAssistantStreamEvent;
        onEvent(parsed);
      } catch {
        // ignore partial JSON
      }
    }
  }
}
