'use client';

import { BetterYouMark } from './V3AuthVisual';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { fetchConversationMessages } from '@/lib/apiClient';

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [deletingConversationId, setDeletingConversationId] = useState<string | null>(null);
  const [openChatMenuId, setOpenChatMenuId] = useState<string | null>(null);
  const [customOrder, setCustomOrder] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('sergeant_chat_order');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const {
    state, authUser, logout, chatConversations, activeConversationId,
    conversationsLoading, startNewChat, selectConversation, deleteConversation, updateConversation,
  } = useAppContext();

  const orderedConversations = useMemo(() => {
    if (!customOrder.length) return chatConversations;
    const rank = new Map(customOrder.map((id, idx) => [id, idx]));
    return [...chatConversations].sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id)! : Number.MAX_SAFE_INTEGER;
      const rb = rank.has(b.id) ? rank.get(b.id)! : Number.MAX_SAFE_INTEGER;
      if (ra !== rb) return ra - rb;
      return 0;
    });
  }, [chatConversations, customOrder]);

  const persistOrder = (nextIds: string[]) => {
    setCustomOrder(nextIds);
    try {
      window.localStorage.setItem('sergeant_chat_order', JSON.stringify(nextIds));
    } catch { /* ignore storage errors */ }
  };

  const moveConversation = (fromId: string, toIndex: number) => {
    const ids = orderedConversations.map((c) => c.id);
    const fromIdx = ids.indexOf(fromId);
    if (fromIdx < 0 || toIndex < 0 || toIndex >= ids.length || fromIdx === toIndex) return;
    ids.splice(fromIdx, 1);
    ids.splice(toIndex, 0, fromId);
    persistOrder(ids);
  };
  const displayName = authUser?.name || state.profile.name || authUser?.email || 'Account';
  const initials = displayName.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();

  const closeAccountMenu = () => { setMenuOpen(false); setMobileOpen(false); };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  useEffect(() => {
    if (!openChatMenuId) return;
    const closeMenu = (event?: Event) => {
      if(event?.target instanceof Element && event.target.closest('.sidebar-chat-menu, .sidebar-chat-more'))return;
      setOpenChatMenuId(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') closeMenu(); };
    document.addEventListener('pointerdown', closeMenu);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeMenu);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [openChatMenuId]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeMenu = (event?: Event) => {
      // Native document handlers can run before React's delegated pointer
      // handler. Check containment instead of relying on stopPropagation.
      if(event?.target instanceof Element && event.target.closest('.sidebar-account-wrap'))return;
      setMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') closeMenu(); };
    document.addEventListener('pointerdown', closeMenu);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeMenu);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [menuOpen]);

  const shareConversation = async (conversationId: string, title: string) => {
    const messages = await fetchConversationMessages(conversationId);
    const text = messages.map(message => `${message.role === 'user' ? 'You' : 'Sergeant'}: ${message.content}`).join('\n\n');
    if (navigator.share) {
      await navigator.share({ title, text: text || title });
      return;
    }
    await navigator.clipboard.writeText(text || title);
    window.alert('Chat copied to clipboard.');
  };

  const runChatAction = async (action: () => Promise<void>) => {
    setOpenChatMenuId(null);
    try { await action(); } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      window.alert(error instanceof Error ? error.message : 'Unable to update chat');
    }
  };

  return (
    <>
      {collapsed && (
        <button
          type="button"
          className="sidebar-reopen"
          onClick={() => setCollapsed(false)}
          aria-label="Open sidebar"
          aria-controls="coach-sidebar"
        >
          <SidebarIcon name="menu" />
        </button>
      )}
      <button
        type="button"
        className={`sidebar-mobile-trigger ${mobileOpen ? 'is-open' : ''}`}
        onClick={() => setMobileOpen(value => !value)}
        aria-label={mobileOpen ? 'Close chat sidebar' : 'Open chat sidebar'}
        aria-expanded={mobileOpen}
        aria-controls="coach-sidebar"
      >
        <SidebarIcon name="menu" />
      </button>
      <aside id="coach-sidebar" className={`sidebar coach-sidebar ${collapsed ? 'is-hidden' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="v3-sidebar-header">
        <Link href="/coach" className="v3-sidebar-brand-link" onClick={() => setMobileOpen(false)}>
          <BetterYouMark size={24} />
          <span className="v3-sidebar-wordmark">BetterYou</span>
        </Link>
        <button
          type="button"
          className="v3-sidebar-collapse-btn"
          onClick={() => setCollapsed(true)}
          aria-label="Close sidebar"
          aria-controls="coach-sidebar"
          title="Collapse sidebar"
        >
          ‹
        </button>
      </div>

      <nav className="sidebar-main-nav" aria-label="Main navigation">
        <Link
          href="/coach"
          className={`sidebar-nav-link ${pathname === '/coach' ? 'active' : ''}`}
          onClick={() => setMobileOpen(false)}
        >
          <SidebarIcon name="chat" />
          <span>Coach</span>
        </Link>
        <Link
          href="/planner"
          className={`sidebar-nav-link ${pathname === '/planner' ? 'active' : ''}`}
          onClick={() => setMobileOpen(false)}
        >
          <SidebarIcon name="calendar" />
          <span>Planner</span>
        </Link>
        <Link
          href="/tracker"
          className={`sidebar-nav-link ${pathname === '/tracker' ? 'active' : ''}`}
          onClick={() => setMobileOpen(false)}
        >
          <SidebarIcon name="tracker" />
          <span>Tracker</span>
        </Link>
        <Link
          href="/calls"
          className={`sidebar-nav-link ${pathname === '/calls' ? 'active' : ''}`}
          onClick={() => setMobileOpen(false)}
        >
          <SidebarIcon name="phone" />
          <span>Accountability Calls</span>
        </Link>
      </nav>

      <button
        type="button"
        className="sidebar-new-chat-primary"
        onClick={() => void startNewChat().then(() => { setMobileOpen(false); router.push('/coach'); })}
        disabled={conversationsLoading}
      >
        <SidebarIcon name="chat" />
        <span>New Chat</span>
        <SidebarIcon name="plus" />
      </button>

      <section className="sidebar-recents" aria-label="Recent chats">
        <div className="sidebar-recents-heading">Recent chats</div>
        <div className="sidebar-recent-list">
          {orderedConversations.map((conversation, index) => (
            <div
              key={conversation.id}
              draggable
              onDragStart={() => setDraggingId(conversation.id)}
              onDragOver={(e) => { e.preventDefault(); }}
              onDrop={(e) => {
                e.preventDefault();
                if (draggingId && draggingId !== conversation.id) {
                  moveConversation(draggingId, index);
                }
                setDraggingId(null);
              }}
              onDragEnd={() => setDraggingId(null)}
              className={`sidebar-recent-row ${conversation.id === activeConversationId ? 'active' : ''}`}
              style={draggingId === conversation.id ? { opacity: 0.5 } : undefined}
              title="Drag to reorder chats"
            >
              <button
                type="button"
                className="sidebar-recent-chat"
                onClick={() => {
                  setMobileOpen(false);
                  if (conversation.id === activeConversationId) return router.push('/coach');
                  void selectConversation(conversation.id).then(() => router.push('/coach'));
                }}
              >
                <SidebarIcon name={conversation.isPinned ? 'pin' : 'chat'} />
                <span>{conversation.title}</span>
              </button>
              <button
                type="button"
                className="sidebar-chat-more"
                aria-label={`Options for ${conversation.title}`}
                aria-haspopup="menu"
                aria-expanded={openChatMenuId === conversation.id}
                onPointerDown={event => event.stopPropagation()}
                onClick={() => {
                  setMenuOpen(false);
                  setOpenChatMenuId(current => current === conversation.id ? null : conversation.id);
                }}
              >
                <SidebarIcon name="more" />
              </button>
              {openChatMenuId === conversation.id && (
                <div className="sidebar-chat-menu" role="menu" onPointerDown={event => event.stopPropagation()}>
                  <button role="menuitem" type="button" onClick={() => void runChatAction(() => shareConversation(conversation.id, conversation.title))}><SidebarIcon name="share" /><span>Share</span></button>
                  <button role="menuitem" type="button" onClick={() => {
                    setOpenChatMenuId(null);
                    const title = window.prompt('Rename chat', conversation.title)?.trim();
                    if (title && title !== conversation.title) void runChatAction(() => updateConversation(conversation.id, { title }));
                  }}><SidebarIcon name="edit" /><span>Rename</span></button>
                  <button role="menuitem" type="button" onClick={() => void runChatAction(() => updateConversation(conversation.id, { isPinned: !conversation.isPinned }))}><SidebarIcon name="pin" /><span>{conversation.isPinned ? 'Unpin chat' : 'Pin chat'}</span></button>
                  {index > 0 && (
                    <button role="menuitem" type="button" onClick={() => { setOpenChatMenuId(null); moveConversation(conversation.id, index - 1); }}><span>↑ Move up</span></button>
                  )}
                  {index < orderedConversations.length - 1 && (
                    <button role="menuitem" type="button" onClick={() => { setOpenChatMenuId(null); moveConversation(conversation.id, index + 1); }}><span>↓ Move down</span></button>
                  )}
                  <button role="menuitem" type="button" onClick={() => void runChatAction(async () => { await updateConversation(conversation.id, { archived: true }); router.push('/coach'); })}><SidebarIcon name="archive" /><span>Archive</span></button>
                  <span className="sidebar-chat-menu-divider" />
                  <button role="menuitem" type="button" className="danger" disabled={deletingConversationId === conversation.id} onClick={() => {
                    if (!window.confirm(`Delete “${conversation.title}”? This cannot be undone.`)) return;
                    setDeletingConversationId(conversation.id);
                    void runChatAction(async () => { await deleteConversation(conversation.id); router.push('/coach'); }).finally(() => setDeletingConversationId(null));
                  }}><SidebarIcon name="trash" /><span>Delete</span></button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="sidebar-account-wrap" onPointerDown={event => event.stopPropagation()}>
        {menuOpen && (
          <div className="sidebar-account-menu">
            <div className="sidebar-account-menu-heading"><strong>{displayName}</strong><small>{authUser?.email}</small></div>
            <Link onClick={closeAccountMenu} href="/profile"><SidebarIcon name="profile" /><span>Profile</span></Link>
            <Link onClick={closeAccountMenu} href="/settings"><SidebarIcon name="settings" /><span>Settings</span></Link>
            {authUser?.role === 'admin' && (
              <Link onClick={closeAccountMenu} className="sidebar-admin-entry" href="/admin"><SidebarIcon name="admin" /><span>Admin settings</span></Link>
            )}
            <Link onClick={closeAccountMenu} href="/subscribe"><SidebarIcon name="subscription" /><span>Subscription</span></Link>
            <Link onClick={closeAccountMenu} href="/help"><SidebarIcon name="help" /><span>Help &amp; Support</span></Link>
            <span className="sidebar-menu-divider" />
            <button type="button" onClick={handleLogout}><SidebarIcon name="signout" /><span>Sign out</span></button>

          </div>
        )}

        <button type="button" className="sidebar-account" onClick={() => {
          setOpenChatMenuId(null);
          setMenuOpen(value => !value);
        }} aria-expanded={menuOpen}>
          <span className="sidebar-account-avatar">{initials || 'U'}</span>
          <span className="sidebar-account-copy">
            <strong>{displayName}</strong>
            <small>{formatTier(state.subscription.tier)} Plan</small>
          </span>
          <span className="sidebar-account-chevron">⌄</span>
        </button>
      </div>
      </aside>
      {mobileOpen && <button type="button" className="sidebar-mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close chat sidebar" />}
    </>
  );
}

function SidebarIcon({ name }: { name: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (name === 'menu') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M5 7h14M5 12h14M5 17h14" /></svg>;
  if (name === 'chat') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M21 11.5a8.4 8.4 0 0 1-9 8.3 9.6 9.6 0 0 1-3.8-.9L3 20l1.4-4.1A8.1 8.1 0 0 1 3 11.5a8.4 8.4 0 0 1 9-8.3 8.4 8.4 0 0 1 9 8.3Z" /></svg>;
  if (name === 'plus') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M12 5v14M5 12h14" /></svg>;
  if (name === 'profile') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="7" r="4" /><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2" /></svg>;
  if (name === 'settings') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></svg>;
  if (name === 'subscription') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="m4 8 3 9h10l3-9-5 4-3-6-3 6-5-4Z" /><path d="M7 20h10" /></svg>;
  if (name === 'phone') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M5.3 3.8 8 3l2 5-2.1 1.4a15 15 0 0 0 6.7 6.7L16 14l5 2-.8 2.7a3 3 0 0 1-3.2 2.1A16.2 16.2 0 0 1 3.2 7a3 3 0 0 1 2.1-3.2Z" /></svg>;
  if (name === 'calendar') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18" /></svg>;
  if (name === 'tracker') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><rect x="3" y="3" width="18" height="18" rx="3" /><path d="m7 12 3 3 7-8" /></svg>;
  if (name === 'admin') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M12 3 20 6v5c0 5-3.4 8.2-8 10-4.6-1.8-8-5-8-10V6l8-3Z" /><path d="m9 12 2 2 4-5" /></svg>;
  if (name === 'help') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="12" r="9" /><path d="M9.8 9a2.4 2.4 0 1 1 3.5 2.2c-.9.5-1.3 1-1.3 2M12 17h.01" /></svg>;
  if (name === 'trash') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" /></svg>;
  if (name === 'more') return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" /></svg>;
  if (name === 'share') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M12 16V3m0 0L7 8m5-5 5 5M5 13v7h14v-7" /></svg>;
  if (name === 'edit') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="m4 20 4.2-1 10.6-10.6a2.1 2.1 0 0 0-3-3L5.2 16 4 20Z" /><path d="m14.5 6.5 3 3" /></svg>;
  if (name === 'pin') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="m14 4 6 6-3 1-4 4-1 5-2-2-4-4-2-2 5-1 4-4 1-3Z" /></svg>;
  if (name === 'archive') return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 7h16v13H4V7Zm-1-4h18v4H3V3Z" /><path d="M9 12h6" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M10 4H4v16h6M14 8l4 4-4 4M8 12h10" /></svg>;
}

function formatTier(tier: string): string {
  return tier.charAt(0).toUpperCase() + tier.slice(1);
}
