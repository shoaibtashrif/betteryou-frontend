// =============================================
// LocalStorage Persistence Layer
// =============================================
import {
  AppState,
  UserProfile,
  Subscription,
  MemoryStore,
} from './types';

const STORAGE_KEY = 'sergeant_ai_coach';

export function createDefaultState(timezone = 'UTC'): AppState {
  const defaultProfile: UserProfile = {
    name: '',
    values: [],
    longTermGoals: [],
    coachingPreferences: '',
    timezone,
    fontSize: 'medium',
  };

  const defaultSubscription: Subscription = {
    tier: 'free',
    startDate: Date.now(),
    messagesUsedToday: 0,
    lastMessageDate: new Date().toISOString().split('T')[0],
  };

  const defaultMemory: MemoryStore = {
    facts: [],
    dynamic: [],
    temporal: [],
    commitments: [],
  };

  return {
    profile: defaultProfile,
    subscription: defaultSubscription,
    chatMessages: [],
    plannerDays: {},
    goals: [],
    goalEntries: [],
    memory: defaultMemory,
  };
}

export function loadState(): AppState {
  const timezone = typeof window === 'undefined'
    ? 'UTC'
    : Intl.DateTimeFormat().resolvedOptions().timeZone;
  const defaultState = createDefaultState(timezone);
  if (typeof window === 'undefined') return defaultState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...defaultState,
      ...parsed,
      memory: {
        ...defaultState.memory,
        ...(parsed.memory || {}),
      },
    };
  } catch {
    return defaultState;
  }
}

export function hasMeaningfulState(state: AppState): boolean {
  return Boolean(
    state.profile.name || state.profile.values.length || state.profile.longTermGoals.length ||
    state.profile.coachingPreferences || state.chatMessages.length || state.goals.length ||
    state.goalEntries.length || Object.keys(state.plannerDays).length ||
    state.memory.facts.length || state.memory.dynamic.length || state.memory.temporal.length ||
    state.memory.commitments.length,
  );
}

export function saveState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save state:', e);
  }
}

// Convenience helpers
export function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

export function getTimestamp(): number {
  return Date.now();
}

export function formatTime12(hour: number, minute: number = 0): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h = hour % 12 || 12;
  const m = minute.toString().padStart(2, '0');
  return `${h}:${m} ${period}`;
}

export function getDayOfWeek(dateStr: string): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[new Date(dateStr + 'T00:00:00').getDay()];
}

export function getWeekDates(centerDate: string): string[] {
  const center = new Date(centerDate + 'T00:00:00');
  const dayOfWeek = center.getDay(); // 0 = Sunday
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(center);
    d.setDate(center.getDate() - dayOfWeek + i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

export function formatDateDisplay(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  const months = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
