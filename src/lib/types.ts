// =============================================
// Sergeant AI Coach — Type Definitions
// =============================================

// ----- Chat -----
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  imageDataUrl?: string;
}

export interface ChatConversation {
  id: string;
  title: string;
  preview: string;
  messageCount: number;
  createdAt: number;
  updatedAt: number;
  isPinned: boolean;
}

// ----- Planner -----
export interface PlannerDay {
  date: string; // YYYY-MM-DD
  dailyFocus: string;
  notes?: string;
  priorities: Priority[];
  schedule: ScheduleItem[];
}

export interface Priority {
  id: string;
  text: string;
  completed: boolean;
  order: number;
}

export interface ScheduleItem {
  id: string;
  time: string; // "06:00 AM"
  title: string;
  completed: boolean;
}

// ----- Tracker -----
export interface Goal {
  icon?: string;
  preferredTime?: string;
  coachCheckIn?: boolean;
  id: string;
  name: string;
  createdAt: number;
  color: string; // hex color for progress bar
}

export type DayStatus = 'yes' | 'no' | 'skip' | 'none';

export interface GoalDayEntry {
  goalId: string;
  date: string; // YYYY-MM-DD
  status: DayStatus;
}

// ----- User Profile -----
export interface UserProfile {
  name: string;
  gender?: string;
  pronouns?: string;
  birthday?: string;
  avatar?: string;
  values: string[];
  longTermGoals: string[];
  coachingPreferences: string;
  timezone: string;
  voiceId?: string;
  fontSize?: 'small' | 'medium' | 'large';
}

export interface CartesiaVoice {
  id: string;
  name: string;
  description: string;
  country: string | null;
  provider?: string;
  isFree?: boolean;
}

// ----- Subscription -----
export type SubscriptionTier = 'free' | 'pro' | 'elite';
export type UserRole = 'admin' | 'user';
export type UserStatus = 'active' | 'suspended';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  onboardingCompleted: boolean;
}

export interface AdminUserSummary extends AuthUser {
  subscriptionTier: SubscriptionTier;
  messagesUsedToday: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  requestCount: number;
  createdAt: string;
  lastLoginAt: string | null;
  lastActiveAt: string | null;
}

export interface AdminDashboardData {
  totals: {
    users: number;
    paidUsers: number;
    totalTokens: number;
    requests: number;
  };
  users: AdminUserSummary[];
}

export interface AiSettings {
  promptTemplates: Record<string,string>;
  promptRevision: number;
  masterPrompt: string;
  coachingRules: string;
  preferredCredentialId?: string | null;
  activeProvider: AiProviderId;
  preferredModel: string;
  adminActiveProvider?: AiProviderId | null;
  adminPreferredModel?: string | null;
  hybridRoutingEnabled?: boolean;
  routineProvider?: AiProviderId | null;
  routineModel?: string | null;
  eqProvider?: AiProviderId | null;
  eqModel?: string | null;
  adminHybridRoutingEnabled?: boolean;
  adminRoutineProvider?: AiProviderId | null;
  adminRoutineModel?: string | null;
  adminEqProvider?: AiProviderId | null;
  adminEqModel?: string | null;
  maxOutputTokens: number;
  temperature: number;
  topP: number;
  historyMessageLimit: number;
  promptCachingEnabled?: boolean;
  updatedAt: string | null;
}

export type AiProviderId = 'nvidia' | 'openai' | 'groq' | 'custom' | 'ollama' | 'anthropic' | 'google';
export type ProviderAccess = 'paid' | 'limited-free' | 'provider-dependent';

export interface AiProviderDefinition {
  id: AiProviderId;
  name: string;
  description: string;
  baseUrl: string | null;
  access: ProviderAccess;
  supportsCustomBaseUrl: boolean;
  apiKeyUrl: string | null;
}

export interface ProviderCredentialSummary {
  id: string;
  provider: AiProviderId;
  label: string;
  maskedKey: string;
  baseUrl: string | null;
  priority: number;
  source: 'database' | 'environment';
  canDelete: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AdminAiSettingsPayload {
  adminHybridAccess?: boolean;
  promptFields: Array<{key:string;label:string}>;
  promptHistory: Array<{revision:number;changed_at:string;changed_by:string|null;reason:string;snapshot:{masterPrompt:string;coachingRules:string;promptTemplates:Record<string,string>}}>;
  settings: AiSettings;
  defaultMasterPrompt: string;
  defaultCoachingRules: string;
  providers: AiProviderDefinition[];
  credentials: ProviderCredentialSummary[];
  limits: {
    masterPrompt: { min: number; max: number };
    coachingRules: { min: number; max: number };
    maxOutputTokens: { min: number; max: number };
    temperature: { min: number; max: number };
    topP: { min: number; max: number };
    historyMessageLimit: { min: number; max: number };
  };
}

export interface OnboardingQuestion {
  id: string;
  question: string;
  options: Array<{ id: string; label: string; description?: string }>;
}

export interface Subscription {
  tier: SubscriptionTier;
  startDate: number;
  messagesUsedToday: number;
  lastMessageDate: string; // YYYY-MM-DD for daily reset
}

// ----- Memory -----
export interface FactMemory {
  key: string;
  value: string;
  topic: MemoryTopic;
  createdAt: number;
  updatedAt: number;
  sourceMessageId?: string;
}

export interface DynamicMemory {
  key: string;
  value: string;
  topic: MemoryTopic;
  updatedAt: number;
  sourceMessageId?: string;
}

export type MemoryEventType =
  | 'goal_started'
  | 'commitment_made'
  | 'commitment_changed'
  | 'commitment_completed'
  | 'commitment_missed'
  | 'setback'
  | 'milestone'
  | 'priority_changed'
  | 'general';

export interface TemporalMemory {
  id: string;
  eventType: MemoryEventType;
  topic: MemoryTopic;
  summary: string;
  occurredAt: number;
  sourceMessageId?: string;
}

export interface Commitment {
  id: string;
  description: string;
  commitDate: number;
  deadline?: number;
  completionCriteria?: string;
  topic: MemoryTopic;
  status: 'pending' | 'completed' | 'missed' | 'changed' | 'cancelled';
  completionDate?: number;
  missReason?: string;
  correctiveAction?: string;
  sourceMessageId?: string;
}

export type MemoryTopic =
  | 'career'
  | 'business'
  | 'fitness'
  | 'health'
  | 'relationships'
  | 'finances'
  | 'personal_development'
  | 'spirituality'
  | 'habits'
  | 'education'
  | 'general';

export interface MemoryStore {
  facts: FactMemory[];
  dynamic: DynamicMemory[];
  temporal: TemporalMemory[];
  commitments: Commitment[];
}

// ----- App State -----
export interface AppState {
  profile: UserProfile;
  subscription: Subscription;
  chatMessages: ChatMessage[];
  plannerDays: Record<string, PlannerDay>;
  goals: Goal[];
  goalEntries: GoalDayEntry[];
  memory: MemoryStore;
}
