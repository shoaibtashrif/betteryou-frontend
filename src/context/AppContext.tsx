'use client';
// =============================================
// AppContext — Global Shared State
// =============================================
// This is the KEY INTEGRATION LAYER. All features (Coach, Planner, Tracker,
// Profile, Subscription) share state through this context. When the user
// plans their day, the coach knows. When they log progress, the coach sees it.

import React, { createContext, useContext, useReducer, useEffect, useCallback, ReactNode } from 'react';
import {
  AppState,
  ChatMessage,
  PlannerDay,
  Priority,
  ScheduleItem,
  Goal,
  DayStatus,
  UserProfile,
  SubscriptionTier,
  MemoryStore,
  AuthUser,
  ChatConversation,
} from '@/lib/types';
import {
  createDefaultState,
  generateId,
  getToday,
} from '@/lib/storage';
import {
  loadAuthenticatedSession,
  loginWithEmail,
  logoutApiSession,
  saveRemoteState,
  saveOnboardingAnswers,
  verifyEmailCode,
  fetchChatConversations,
  createChatConversation,
  fetchConversationMessages,
  deleteChatConversation as deleteChatConversationApi,
  updateChatConversation as updateChatConversationApi,
} from '@/lib/apiClient';

// ----- Actions -----
type Action =
  | { type: 'SET_STATE'; payload: AppState }
  // Chat
  | { type: 'ADD_MESSAGE'; payload: ChatMessage }
  | { type: 'UPDATE_CHAT_MESSAGE'; payload: { id: string; content: string } }
  | { type: 'REMOVE_CHAT_MESSAGE'; payload: string }
  | { type: 'SET_CHAT_MESSAGES'; payload: ChatMessage[] }
  | { type: 'CLEAR_CHAT' }
  // Planner
  | { type: 'SET_DAILY_FOCUS'; payload: { date: string; focus: string } }
  | { type: 'SET_PLANNER_NOTES'; payload: { date: string; notes: string } }
  | { type: 'ADD_PRIORITY'; payload: { date: string; text: string } }
  | { type: 'TOGGLE_PRIORITY'; payload: { date: string; id: string } }
  | { type: 'REMOVE_PRIORITY'; payload: { date: string; id: string } }
  | { type: 'ADD_SCHEDULE_ITEM'; payload: { date: string; time: string; title: string } }
  | { type: 'TOGGLE_SCHEDULE_ITEM'; payload: { date: string; id: string } }
  | { type: 'REMOVE_SCHEDULE_ITEM'; payload: { date: string; id: string } }
  // Tracker
  | { type: 'ADD_GOAL'; payload: { name: string; color: string; icon?: string; preferredTime?: string; coachCheckIn?: boolean } }
  | { type: 'REMOVE_GOAL'; payload: string }
  | { type: 'SET_GOAL_STATUS'; payload: { goalId: string; date: string; status: DayStatus } }
  // Profile
  | { type: 'UPDATE_PROFILE'; payload: Partial<UserProfile> }
  // Subscription
  | { type: 'SET_SUBSCRIPTION_TIER'; payload: SubscriptionTier }
  | { type: 'INCREMENT_MESSAGES' }
  // Memory
  | { type: 'UPDATE_MEMORY'; payload: MemoryStore };

function ensurePlannerDay(state: AppState, date: string): PlannerDay {
  return state.plannerDays[date] || {
    date,
    dailyFocus: '',
    priorities: [],
    schedule: [],
  };
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_STATE':
      return action.payload;

    // ----- Chat -----
    case 'ADD_MESSAGE':
      return { ...state, chatMessages: [...state.chatMessages, action.payload] };

    case 'UPDATE_CHAT_MESSAGE':
      return {
        ...state,
        chatMessages: state.chatMessages.map((message) => message.id === action.payload.id
          ? { ...message, content: action.payload.content }
          : message),
      };

    case 'REMOVE_CHAT_MESSAGE':
      return {
        ...state,
        chatMessages: state.chatMessages.filter((message) => message.id !== action.payload),
      };

    case 'SET_CHAT_MESSAGES':
      return { ...state, chatMessages: action.payload };

    case 'CLEAR_CHAT':
      return { ...state, chatMessages: [] };

    // ----- Planner -----
    case 'SET_DAILY_FOCUS': {
      const day = ensurePlannerDay(state, action.payload.date);
      return {
        ...state,
        plannerDays: {
          ...state.plannerDays,
          [action.payload.date]: { ...day, dailyFocus: action.payload.focus },
        },
      };
    }

    case 'SET_PLANNER_NOTES': {
      const day = ensurePlannerDay(state, action.payload.date);
      return {
        ...state,
        plannerDays: {
          ...state.plannerDays,
          [action.payload.date]: { ...day, notes: action.payload.notes },
        },
      };
    }

    case 'ADD_PRIORITY': {
      const day = ensurePlannerDay(state, action.payload.date);
      const newPriority: Priority = {
        id: generateId(),
        text: action.payload.text,
        completed: false,
        order: day.priorities.length,
      };
      return {
        ...state,
        plannerDays: {
          ...state.plannerDays,
          [action.payload.date]: {
            ...day,
            priorities: [...day.priorities, newPriority],
          },
        },
      };
    }

    case 'TOGGLE_PRIORITY': {
      const day = ensurePlannerDay(state, action.payload.date);
      return {
        ...state,
        plannerDays: {
          ...state.plannerDays,
          [action.payload.date]: {
            ...day,
            priorities: day.priorities.map(p =>
              p.id === action.payload.id ? { ...p, completed: !p.completed } : p
            ),
          },
        },
      };
    }

    case 'REMOVE_PRIORITY': {
      const day = ensurePlannerDay(state, action.payload.date);
      return {
        ...state,
        plannerDays: {
          ...state.plannerDays,
          [action.payload.date]: {
            ...day,
            priorities: day.priorities.filter(p => p.id !== action.payload.id),
          },
        },
      };
    }

    case 'ADD_SCHEDULE_ITEM': {
      const { date, time, title } = action.payload;
      const day = ensurePlannerDay(state, date);
      const newItem: ScheduleItem = {
        id: generateId(),
        time,
        title,
        completed: false,
      };
      return {
        ...state,
        plannerDays: {
          ...state.plannerDays,
          [date]: {
            ...day,
            schedule: [...day.schedule, newItem].sort((a, b) => a.time.localeCompare(b.time)),
          },
        },
      };
    }

    case 'TOGGLE_SCHEDULE_ITEM': {
      const day = ensurePlannerDay(state, action.payload.date);
      return {
        ...state,
        plannerDays: {
          ...state.plannerDays,
          [action.payload.date]: {
            ...day,
            schedule: day.schedule.map(s =>
              s.id === action.payload.id ? { ...s, completed: !s.completed } : s
            ),
          },
        },
      };
    }

    case 'REMOVE_SCHEDULE_ITEM': {
      const day = ensurePlannerDay(state, action.payload.date);
      return {
        ...state,
        plannerDays: {
          ...state.plannerDays,
          [action.payload.date]: {
            ...day,
            schedule: day.schedule.filter(s => s.id !== action.payload.id),
          },
        },
      };
    }

    // ----- Tracker -----
    case 'ADD_GOAL': {
      const newGoal: Goal = {
        id: generateId(),
        name: action.payload.name,
        createdAt: Date.now(),
        color: action.payload.color,
        icon: action.payload.icon,
        preferredTime: action.payload.preferredTime,
        coachCheckIn: action.payload.coachCheckIn,
      };
      return { ...state, goals: [...state.goals, newGoal] };
    }

    case 'REMOVE_GOAL':
      return {
        ...state,
        goals: state.goals.filter(g => g.id !== action.payload),
        goalEntries: state.goalEntries.filter(e => e.goalId !== action.payload),
      };

    case 'SET_GOAL_STATUS': {
      const { goalId, date, status } = action.payload;
      const existingIdx = state.goalEntries.findIndex(
        e => e.goalId === goalId && e.date === date
      );
      if (status === 'none') {
        // Erase
        return {
          ...state,
          goalEntries: state.goalEntries.filter(
            e => !(e.goalId === goalId && e.date === date)
          ),
        };
      }
      if (existingIdx >= 0) {
        const entries = [...state.goalEntries];
        entries[existingIdx] = { goalId, date, status };
        return { ...state, goalEntries: entries };
      }
      return {
        ...state,
        goalEntries: [...state.goalEntries, { goalId, date, status }],
      };
    }

    // ----- Profile -----
    case 'UPDATE_PROFILE':
      return { ...state, profile: { ...state.profile, ...action.payload } };

    // ----- Subscription -----
    case 'SET_SUBSCRIPTION_TIER':
      return {
        ...state,
        subscription: { ...state.subscription, tier: action.payload, startDate: Date.now() },
      };

    case 'INCREMENT_MESSAGES': {
      const today = getToday();
      const sub = state.subscription;
      return {
        ...state,
        subscription: {
          ...sub,
          messagesUsedToday: sub.lastMessageDate === today ? sub.messagesUsedToday + 1 : 1,
          lastMessageDate: today,
        },
      };
    }

    // ----- Memory -----
    case 'UPDATE_MEMORY':
      return { ...state, memory: action.payload };

    default:
      return state;
  }
}

// ----- Context -----
interface AppContextType {
  saveStatus: 'saving' | 'saved' | 'error';
  state: AppState;
  dispatch: React.Dispatch<Action>;
  getTodayPlanner: () => PlannerDay | null;
  authUser: AuthUser | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  verifyRegistration: (email: string, code: string) => Promise<AuthUser>;
  completeOnboarding: (answers: Record<string, string>) => Promise<void>;
  logout: () => Promise<void>;
  chatConversations: ChatConversation[];
  activeConversationId: string | null;
  conversationsLoading: boolean;
  startNewChat: () => Promise<void>;
  selectConversation: (conversationId: string) => Promise<void>;
  deleteConversation: (conversationId: string) => Promise<void>;
  updateConversation: (conversationId: string, updates: { title?: string; isPinned?: boolean; archived?: boolean }) => Promise<void>;
  refreshChatConversations: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

function pickMostRecentConversation(conversations: ChatConversation[]): ChatConversation {
  return conversations.reduce((latest, current) =>
    current.updatedAt > latest.updatedAt ? current : latest,
  );
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, createDefaultState());
  const [authUser, setAuthUser] = React.useState<AuthUser | null>(null);
  const [chatConversations, setChatConversations] = React.useState<ChatConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = React.useState<string | null>(null);
  const [conversationsLoading, setConversationsLoading] = React.useState(false);
  const conversationRequest = React.useRef(0);

  const [hydrated, setHydrated] = React.useState(false);
  const [saveStatus,setSaveStatus]=React.useState<'saving'|'saved'|'error'>('saved');
  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      try {
        const session = await loadAuthenticatedSession();
        if (!cancelled && session) {
          setAuthUser(session.user);
          dispatch({ type: 'SET_STATE', payload: session.state });
        }
      } catch (error) {
        console.error('Login session initialization failed:', error);
      } finally {
        if (!cancelled) setHydrated(true);
      }
    }

    void hydrate();
    return () => { cancelled = true; };
  }, []);

  const selectConversation = useCallback(async (conversationId: string): Promise<void> => {
    const requestId = ++conversationRequest.current;
    setActiveConversationId(conversationId);
    dispatch({ type: 'SET_CHAT_MESSAGES', payload: [] });
    setConversationsLoading(true);
    try {
      const messages = await fetchConversationMessages(conversationId);
      if (requestId === conversationRequest.current) {
        dispatch({ type: 'SET_CHAT_MESSAGES', payload: messages });
      }
    } finally {
      if (requestId === conversationRequest.current) setConversationsLoading(false);
    }
  }, []);

  const refreshChatConversations = useCallback(async (): Promise<void> => {
    const conversations = await fetchChatConversations();
    setChatConversations(conversations);
  }, []);

  const startNewChat = useCallback(async (): Promise<void> => {
    const conversation = await createChatConversation();
    setChatConversations((current) => [conversation, ...current]);
    await selectConversation(conversation.id);
  }, [selectConversation]);

  const deleteConversation = useCallback(async (conversationId: string): Promise<void> => {
    setConversationsLoading(true);
    try {
      await deleteChatConversationApi(conversationId);
      let conversations = await fetchChatConversations();
      if (conversations.length === 0) {
        conversations = [await createChatConversation()];
      }
      setChatConversations(conversations);
      if (conversationId === activeConversationId) {
        await selectConversation(pickMostRecentConversation(conversations).id);
      }
    } finally {
      setConversationsLoading(false);
    }
  }, [activeConversationId, selectConversation]);

  const updateConversation = useCallback(async (
    conversationId: string,
    updates: { title?: string; isPinned?: boolean; archived?: boolean },
  ): Promise<void> => {
    setConversationsLoading(true);
    try {
      await updateChatConversationApi(conversationId, updates);
      let conversations = await fetchChatConversations();
      if (conversations.length === 0) conversations = [await createChatConversation()];
      setChatConversations(conversations);
      if (updates.archived && conversationId === activeConversationId) {
        await selectConversation(pickMostRecentConversation(conversations).id);
      }
    } finally {
      setConversationsLoading(false);
    }
  }, [activeConversationId, selectConversation]);

  useEffect(() => {
    if (!authUser) return;
    let cancelled = false;
    void (async () => {
      setConversationsLoading(true);
      try {
        let conversations = await fetchChatConversations();
        if (conversations.length === 0) {
          conversations = [await createChatConversation()];
        }
        if (cancelled) return;
        setChatConversations(conversations);
        await selectConversation(pickMostRecentConversation(conversations).id);
      } catch (error) {
        if (!cancelled) console.error('Chat history initialization failed:', error);
      } finally {
        if (!cancelled) setConversationsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [authUser, selectConversation]);

  // Sync font size preference with HTML root data attribute
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const pref = state.profile?.fontSize || localStorage.getItem('preferred-font-size') || 'medium';
    document.documentElement.setAttribute('data-font-size', pref);
  }, [state.profile?.fontSize]);

  // Debounce writes to the authenticated user's PostgreSQL-backed state.
  useEffect(() => {
    if (!hydrated || !authUser) return;
    let current=true;
    setSaveStatus('saving');
    const timeout = window.setTimeout(() => {
      void saveRemoteState(state).then(()=>{if(current)setSaveStatus('saved');}).catch((error) => {
        if(current)setSaveStatus('error');
        console.error('PostgreSQL state sync failed:', error);
      });
    }, 400);
    return () => {current=false;window.clearTimeout(timeout);};
  }, [state, hydrated, authUser]);

  const login = useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const session = await loginWithEmail(email, password);
    dispatch({ type: 'SET_STATE', payload: session.state });
    setAuthUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    await logoutApiSession();
    conversationRequest.current += 1;
    setChatConversations([]);
    setActiveConversationId(null);
    setConversationsLoading(false);
    setAuthUser(null);
    dispatch({ type: 'SET_STATE', payload: createDefaultState() });
  }, []);

  const verifyRegistration = useCallback(async (
    email: string,
    code: string,
  ): Promise<AuthUser> => {
    const session = await verifyEmailCode(email, code);
    dispatch({ type: 'SET_STATE', payload: session.state });
    setAuthUser(session.user);
    return session.user;
  }, []);

  const completeOnboarding = useCallback(async (
    answers: Record<string, string>,
  ): Promise<void> => {
    const nextState = await saveOnboardingAnswers(answers);
    dispatch({ type: 'SET_STATE', payload: nextState });
    setAuthUser((current) => current ? { ...current, onboardingCompleted: true } : current);
  }, []);

  const getTodayPlanner = useCallback((): PlannerDay | null => {
    const today = getToday();
    return state.plannerDays[today] || null;
  }, [state.plannerDays]);

  if (!hydrated) {
    return null; // Don't render until hydrated to avoid mismatch
  }

  return (
    <AppContext.Provider value={{
      saveStatus,
      state,
      dispatch,
      getTodayPlanner,
      authUser,
      login,
      verifyRegistration,
      completeOnboarding,
      logout,
      chatConversations,
      activeConversationId,
      conversationsLoading,
      startNewChat,
      selectConversation,
      deleteConversation,
      updateConversation,
      refreshChatConversations,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}
