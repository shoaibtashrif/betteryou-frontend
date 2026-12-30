'use client';

import MonthlyUsageCharts from '@/components/MonthlyUsageCharts';
import ProviderUsagePanel from '@/components/ProviderUsagePanel';
import PromptTester from '@/components/PromptTester';
import MasterPromptEditor, { ReadablePromptView } from '@/components/MasterPromptEditor';
import ModelLatencyPanel from '@/components/ModelLatencyPanel';
import SpeechAccountsPanel from '@/components/SpeechAccountsPanel';
import AdminAssistantPanel from '@/components/AdminAssistantPanel';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addProviderCredential,
  deleteProviderCredential,
  fetchAdminAiSettings,
  fetchAdminDashboard,
  fetchProviderModels,
  saveAdminAiSettings,
  updateProviderCredential,
  updateAdminUser,
  deleteAdminUser,
} from '@/lib/apiClient';
import {
  AdminAiSettingsPayload,
  AdminDashboardData,
  AdminUserSummary,
  AiSettings,
  SubscriptionTier,
  UserRole,
  UserStatus,
  AiProviderId,
  ProviderCredentialSummary,
} from '@/lib/types';
import { useAppContext } from '@/context/AppContext';

const numberFormatter = new Intl.NumberFormat('en-US');
const TECHNICAL_PROMPT_KEYS = new Set(['memoryExtraction', 'incompleteReply']);
const MASTER_MERGE_ORDER: Array<{ key: string; heading: string }> = [
  { key: 'contextRules', heading: 'CONTEXT AND MEMORY HANDLING' },
  { key: 'clockRules', heading: 'CLOCK AND GREETINGS' },
  { key: 'deliveryRules', heading: 'RESPONSE DELIVERY' },
  { key: 'chatRules', heading: 'CHAT GUIDANCE' },
  { key: 'reflectionRules', heading: 'REFLECTION FLOW' },
  { key: 'voiceRules', heading: 'VOICE CONVERSATIONS' },
  { key: 'voiceOpening', heading: 'SCHEDULED CALL OPENING' },
  { key: 'voiceInterruption', heading: 'VOICE INTERRUPTIONS' },
  { key: 'responseBudget', heading: 'TOKEN BUDGET GUIDANCE' },
];

function mergeCoachingTemplatesIntoMaster(
  masterPrompt: string,
  coachingRules: string,
  templates: Record<string, string>,
): { masterPrompt: string; promptTemplates: Record<string, string> } {
  const parts: string[] = [masterPrompt, coachingRules].map((s) => s.trim()).filter(Boolean);
  const nextTemplates: Record<string, string> = { ...templates };
  const morningQ = (templates.morningQuestions || '').trim();
  const eveningQ = (templates.eveningQuestions || '').trim();

  for (const { key, heading } of MASTER_MERGE_ORDER) {
    let raw = (templates[key] || '').trim();
    if (key === 'reflectionRules' && raw) {
      if (morningQ) raw = raw.replace(/\{\{morningQuestions\}\}/g, morningQ);
      if (eveningQ) raw = raw.replace(/\{\{eveningQuestions\}\}/g, eveningQ);
    }
    if (raw) {
      parts.push(`${heading}\n${raw}`);
    }
    nextTemplates[key] = '';
  }
  if (!((templates.reflectionRules || '').includes('{{morningQuestions}}')) && morningQ) {
    parts.push(`MORNING REFLECTION QUESTIONS\n${morningQ}`);
  }
  if (!((templates.reflectionRules || '').includes('{{eveningQuestions}}')) && eveningQ) {
    parts.push(`EVENING REFLECTION QUESTIONS\n${eveningQ}`);
  }
  nextTemplates.morningQuestions = '';
  nextTemplates.eveningQuestions = '';

  return { masterPrompt: parts.join('\n\n'), promptTemplates: nextTemplates };
}

export default function AdminPage() {
  const { authUser } = useAppContext();
  const [section, setSection] = useState('models');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const sections = [ ['models', 'Models & accounts'], ['speech', 'Voice & transcription'], ['prompts', 'Coaching prompts'], ['tester', 'Prompt tester'], ['users', 'Users'] ];
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [aiSettingsPayload, setAiSettingsPayload] = useState<AdminAiSettingsPayload | null>(null);
  const [aiDraft, setAiDraft] = useState<AiSettings | null>(null);
  const [error, setError] = useState('');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState('');
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [adminAvailableModels, setAdminAvailableModels] = useState<string[]>([]);
  const [routineAvailableModels, setRoutineAvailableModels] = useState<string[]>([]);
  const [eqAvailableModels, setEqAvailableModels] = useState<string[]>([]);
  const [keyTargetScope, setKeyTargetScope] = useState<'live' | 'admin'>('live');
  const [modelScope, setModelScope] = useState<'live' | 'admin'>('live');
  const [modelsLoading, setModelsLoading] = useState(false);
  const [credentialBusy, setCredentialBusy] = useState(false);
  const [editingCredential, setEditingCredential] = useState<ProviderCredentialSummary | null>(null);
  const [credentialDraft, setCredentialDraft] = useState({
    label: 'Primary key', apiKey: '', baseUrl: '', fallback: false,
  });
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'paid' | 'admin' | 'suspended'>('all');
  const [deleteTarget, setDeleteTarget] = useState<AdminUserSummary | null>(null);
  const [deletePhrase, setDeletePhrase] = useState('');
  const [deletingUser, setDeletingUser] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      setDashboard(await fetchAdminDashboard());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load dashboard');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchAdminDashboard()
      .then((dashboardData) => {
        if (!cancelled) setDashboard(dashboardData);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load dashboard');
        }
      });

    void fetchAdminAiSettings()
      .then((settingsData) => {
        if (cancelled) return;
        setAiSettingsPayload(settingsData);
        const hasLegacyTemplates = Object.entries(settingsData.settings.promptTemplates).some(
          ([key, val]) => !TECHNICAL_PROMPT_KEYS.has(key) && Boolean(val?.trim()),
        );
        if (hasLegacyTemplates) {
          const merged = mergeCoachingTemplatesIntoMaster(
            settingsData.settings.masterPrompt,
            settingsData.settings.coachingRules,
            settingsData.settings.promptTemplates,
          );
          setAiDraft({
            ...settingsData.settings,
            masterPrompt: merged.masterPrompt,
            coachingRules: '',
            promptTemplates: merged.promptTemplates,
          });
        } else {
          setAiDraft(settingsData.settings);
        }
        if (settingsData.settings.adminActiveProvider && settingsData.credentials.some((c) => c.provider === settingsData.settings.adminActiveProvider)) {
          void fetchProviderModels(settingsData.settings.adminActiveProvider)
            .then((models) => setAdminAvailableModels(models))
            .catch(() => setAdminAvailableModels([]));
        }
        if (settingsData.settings.routineProvider && settingsData.credentials.some((c) => c.provider === settingsData.settings.routineProvider)) {
          void fetchProviderModels(settingsData.settings.routineProvider)
            .then((models) => setRoutineAvailableModels(models))
            .catch(() => setRoutineAvailableModels([]));
        }
        if (settingsData.settings.eqProvider && settingsData.credentials.some((c) => c.provider === settingsData.settings.eqProvider)) {
          void fetchProviderModels(settingsData.settings.eqProvider)
            .then((models) => setEqAvailableModels(models))
            .catch(() => setEqAvailableModels([]));
        }
        if (settingsData.credentials.some(
          (credential) => credential.provider === settingsData.settings.activeProvider,
        )) {
          void fetchProviderModels(settingsData.settings.activeProvider)
            .then((models) => { if (!cancelled) setAvailableModels(models); })
            .catch(() => undefined);
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load AI settings');
        }
      });
    return () => { cancelled = true; };
  }, []);

  const saveSettings = async () => {
    if (!aiDraft) return;
    setSavingSettings(true);
    setSettingsNotice('');
    setError('');
    try {
      const payloadToSave = {
        promptTemplates: aiDraft.promptTemplates,
        promptRevision: aiDraft.promptRevision,
        masterPrompt: [aiDraft.masterPrompt, aiDraft.coachingRules].filter(Boolean).join('\n\n'),
        coachingRules: '',
        activeProvider: aiDraft.activeProvider,
        preferredModel: aiDraft.preferredModel || availableModels[0] || '',
        adminActiveProvider: aiDraft.adminActiveProvider || null,
        adminPreferredModel: aiDraft.adminActiveProvider ? (aiDraft.adminPreferredModel || adminAvailableModels[0] || null) : null,
        hybridRoutingEnabled: Boolean(aiDraft.hybridRoutingEnabled),
        routineProvider: aiDraft.routineProvider || null,
        routineModel: aiDraft.routineProvider ? (aiDraft.routineModel || routineAvailableModels[0] || null) : null,
        eqProvider: aiDraft.eqProvider || null,
        eqModel: aiDraft.eqProvider ? (aiDraft.eqModel || eqAvailableModels[0] || null) : null,
        adminHybridRoutingEnabled: Boolean(aiDraft.adminHybridRoutingEnabled),
        adminRoutineProvider: aiDraft.adminRoutineProvider || null,
        adminRoutineModel: aiDraft.adminRoutineProvider ? (aiDraft.adminRoutineModel || routineAvailableModels[0] || null) : null,
        adminEqProvider: aiDraft.adminEqProvider || null,
        adminEqModel: aiDraft.adminEqProvider ? (aiDraft.adminEqModel || eqAvailableModels[0] || null) : null,
        maxOutputTokens: aiDraft.maxOutputTokens,
        temperature: aiDraft.temperature,
        topP: aiDraft.topP,
        historyMessageLimit: aiDraft.historyMessageLimit,
        promptCachingEnabled: aiDraft.promptCachingEnabled ?? true,
      };
      if (!payloadToSave.preferredModel) {
        throw new Error('Choose an Active model before saving.');
      }
      let saved: AdminAiSettingsPayload;
      try {
        saved = await saveAdminAiSettings(payloadToSave);
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message : '';
        if (section === 'models' && /changed since you opened/i.test(msg)) {
          const fresh = await fetchAdminAiSettings();
          saved = await saveAdminAiSettings({
            ...payloadToSave,
            promptRevision: fresh.settings.promptRevision,
            promptTemplates: fresh.settings.promptTemplates,
            masterPrompt: [fresh.settings.masterPrompt, fresh.settings.coachingRules].filter(Boolean).join('\n\n'),
          });
        } else {
          throw firstErr;
        }
      }
      setAiSettingsPayload(saved);
      setAiDraft(saved.settings);
      setSettingsNotice(`Saved. Prompt revision ${saved.settings.promptRevision} applies to new chat and voice turns.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save AI settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const refreshAiPayload = useCallback(async () => {
    const payload = await fetchAdminAiSettings();
    setAiSettingsPayload(payload);
    return payload;
  }, []);

  const loadModels = useCallback(async (
    provider: AiProviderId,
    credentialId?: string,
  ) => {
    setModelsLoading(true);
    setError('');
    try {
      const models = await fetchProviderModels(provider, credentialId);
      setAvailableModels(models);
      if (models.length > 0) {
        setAiDraft((prev) =>
          prev && prev.activeProvider === provider && (!prev.preferredModel || !models.includes(prev.preferredModel))
            ? { ...prev, preferredModel: models[0] }
            : prev,
        );
      }
      return models;
    } catch (loadError) {
      setAvailableModels([]);
      setError(loadError instanceof Error ? loadError.message : 'Unable to retrieve models');
      return [];
    } finally {
      setModelsLoading(false);
    }
  }, []);

  const keyTargetProvider: AiProviderId =
    keyTargetScope === 'admin' && aiDraft?.adminActiveProvider
      ? aiDraft.adminActiveProvider
      : (aiDraft?.activeProvider || 'nvidia');

  const saveCredential = async () => {
    if (!aiDraft) return;
    setCredentialBusy(true);
    setError('');
    setSettingsNotice('');
    const targetProvider = keyTargetProvider;
    try {
      const result = editingCredential
        ? await updateProviderCredential({
          credentialId: editingCredential.id,
          label: credentialDraft.label,
          ...(credentialDraft.apiKey ? { apiKey: credentialDraft.apiKey } : {}),
          ...(targetProvider === 'custom' || targetProvider === 'ollama' ? { baseUrl: credentialDraft.baseUrl } : {}),
        })
        : await addProviderCredential({
          provider: targetProvider,
          label: credentialDraft.label,
          apiKey: credentialDraft.apiKey,
          ...(targetProvider === 'custom' || targetProvider === 'ollama' ? { baseUrl: credentialDraft.baseUrl } : {}),
          fallback: credentialDraft.fallback,
        });
      await refreshAiPayload();
      if (targetProvider === aiDraft.activeProvider) {
        setAvailableModels(result.models);
      }
      if (targetProvider === aiDraft.adminActiveProvider) {
        setAdminAvailableModels(result.models);
        if (result.models[0] && !aiDraft.adminPreferredModel) {
          setAiDraft((prev) => prev ? { ...prev, adminPreferredModel: result.models[0] } : prev);
        }
      }
      setCredentialDraft({ label: 'Primary key', apiKey: '', baseUrl: '', fallback: false });
      setEditingCredential(null);
      setSettingsNotice('API key verified and stored securely. Choose a model, then save AI settings.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save API key');
    } finally {
      setCredentialBusy(false);
    }
  };

  const removeCredential = async (credential: ProviderCredentialSummary) => {
    if (!window.confirm(`Delete “${credential.label}”? The app will no longer use this key.`)) return;
    setCredentialBusy(true);
    setError('');
    try {
      await deleteProviderCredential(credential.id);
      await refreshAiPayload();
      setSettingsNotice('API key deleted.');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete API key');
    } finally {
      setCredentialBusy(false);
    }
  };

  const updateUser = async (
    user: AdminUserSummary,
    updates: { role?: UserRole; status?: UserStatus; subscriptionTier?: SubscriptionTier },
  ) => {
    setBusyUserId(user.id);
    setError('');
    try {
      await updateAdminUser(user.id, updates);
      await loadDashboard();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Unable to update user');
    } finally {
      setBusyUserId(null);
    }
  };

  const adminInitials = (authUser?.name || authUser?.email || 'AD')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const visibleUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    return (dashboard?.users || []).filter((user) => {
      const matchesQuery = !query || `${user.name} ${user.email}`.toLowerCase().includes(query);
      const matchesFilter = userFilter === 'all'
        || (userFilter === 'paid' && user.subscriptionTier !== 'free')
        || (userFilter === 'admin' && user.role === 'admin')
        || (userFilter === 'suspended' && user.status === 'suspended');
      return matchesQuery && matchesFilter;
    });
  }, [dashboard?.users, userFilter, userSearch]);

  const confirmDeleteUser = async () => {
    if (!deleteTarget || deletePhrase !== 'DELETE') return;
    setDeletingUser(true);
    setError('');
    try {
      await deleteAdminUser(deleteTarget.id, 'DELETE');
      const deletedEmail = deleteTarget.email;
      setDeleteTarget(null);
      setDeletePhrase('');
      await loadDashboard();
      setSettingsNotice(`${deletedEmail} was deleted.`);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete user');
    } finally {
      setDeletingUser(false);
    }
  };

  return (
    <div className="admin-page v3-admin-page" data-section={section}>
      <header className="admin-header v3-admin-topbar">
        <div>
          <h1>Admin Command Center</h1>
          <p>Manage models, voice, prompts and users.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="privacy-lock">🔒 No chat access</span>
          <button
            type="button"
            className="v3-tech-support-pill"
            onClick={() => setAssistantOpen((o) => !o)}
          >
            💬 Ask Tech Support AI
          </button>
        </div>
      </header>

      {error && <div className="admin-error" role="alert">{error}</div>}

      <div className="v3-admin-shell">
        <aside className="v3-admin-rail" aria-label="Admin sections">
          <div className="v3-admin-profile">
            <span className="v3-admin-avatar" aria-hidden="true">{adminInitials}</span>
            <div>
              <strong>{authUser?.name || 'Administrator'}</strong>
              <small>Administrator · Owner</small>
            </div>
          </div>
          <div className="v3-admin-rail-label">ADMIN</div>
          <nav className="v3-admin-rail-nav">
            {sections.map(([id, label]) => (
              <button
                type="button"
                key={id}
                className={`v3-admin-rail-btn ${section === id ? 'is-active' : ''}`}
                aria-pressed={section === id}
                onClick={() => setSection(id)}
              >
                <span className="command-nav-icon" aria-hidden="true" style={{maskImage:`url(/images/figma/admin-${id === 'tester' ? 'prompts' : id}.svg)`}} /><span>{label}</span>
                {id === 'users' && dashboard && (
                  <span className="v3-admin-count-pill">{dashboard.totals.users}</span>
                )}
              </button>
            ))}
            <button
              type="button"
              className={`v3-admin-rail-btn ${assistantOpen ? 'is-active' : ''}`}
              aria-pressed={assistantOpen}
              onClick={() => setAssistantOpen((o) => !o)}
            >
              <span>Tech Support AI</span>
            </button>
          </nav>
        </aside>

        <div className="v3-admin-main">
          {!dashboard ? (
            <section className="admin-metrics" aria-label="Loading platform totals" aria-busy="true" hidden={section!=='models'}>
              {[0, 1, 2, 3].map((idx) => (
                <article className="admin-metric-card v3-skel-card" key={idx}>
                  <div className="v3-skel v3-skel-line-sm" />
                  <div className="v3-skel v3-skel-num" />
                  <div className="v3-skel v3-skel-pill" />
                </article>
              ))}
            </section>
          ) : (
            <section className="admin-metrics" aria-label="Platform totals" hidden={section!=='models'}>
              <Metric label="Registered users" value={dashboard.totals.users} tag="Total accounts" icon="users" />
              <Metric label="Paid users" value={dashboard.totals.paidUsers} tag={dashboard.totals.users ? `${Math.round((dashboard.totals.paidUsers / dashboard.totals.users) * 100)}% of users` : '0%'} icon="paid" />
              <Metric label="Tokens consumed" value={dashboard.totals.totalTokens} tag="Live tracked" icon="tokens" />
            </section>
          )}

          {!aiSettingsPayload && section !== 'users' && (
            <section className="admin-panel v3-skel-panel" aria-label="Loading configuration" aria-busy="true">
              <div className="v3-skel v3-skel-title" />
              <div className="v3-skel v3-skel-line-md" />
              <div className="v3-skel-grid-2">
                <div className="v3-skel v3-skel-input" />
                <div className="v3-skel v3-skel-input" />
              </div>
              <div className="v3-skel v3-skel-block" />
              <div className="v3-skel v3-skel-chart" />
            </section>
          )}

          {aiSettingsPayload && aiDraft && <div hidden={section!=='tester'}><PromptTester payload={aiSettingsPayload} draft={aiDraft}/></div>}

          {aiSettingsPayload && aiDraft && (
            <section className="admin-panel ai-settings-panel" hidden={section==='users'||section==='tester'}>
              <div className="admin-panel-heading">
                <div>
                  <h2>{sections.find(([id])=>id===section)?.[1]}</h2>
                  <p>{section === "speech" ? "Choose who listens and which voice speaks. Each service has its own active account." : section === "prompts" ? "Shape the coach’s personality and response rules. Save to apply changes." : "Choose your AI provider, preferred account and response model."}</p>
                </div>
                <span className="settings-live-badge">Live configuration</span>
              </div>

              <div className="ai-settings-body">
                <div hidden={section!=="models"} className="command-models">
                <section className="command-card command-model-config" aria-label="AI model">
                <div className="command-card-heading command-scope-header">
                  <div>
                    <h2>AI model</h2>
                    <p>{modelScope === 'live' ? 'Provider and model used for all regular users.' : 'Admin-only sandbox for testing LLMs without affecting live users.'}</p>
                  </div>
                  <div className="command-scope-tabs" role="tablist" aria-label="AI model scope">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={modelScope === 'live'}
                      className={modelScope === 'live' ? 'is-active' : ''}
                      onClick={() => { setModelScope('live'); setKeyTargetScope('live'); }}
                    >
                      Live Users
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={modelScope === 'admin'}
                      className={modelScope === 'admin' ? 'is-active' : ''}
                      onClick={() => { setModelScope('admin'); setKeyTargetScope('admin'); }}
                    >
                      Admin Testing
                    </button>
                  </div>
                </div>

                <div className={`command-scope-banner ${modelScope === 'admin' ? 'is-admin' : 'is-live'}`}>
                  <span className="command-scope-dot" aria-hidden="true" />
                  <span>
                    {modelScope === 'live'
                      ? aiDraft.hybridRoutingEnabled
                        ? `Live Users scope — Smart Hybrid Routing active (${aiDraft.routineModel || aiDraft.routineProvider || 'routine'} routine · ${aiDraft.eqModel || aiDraft.eqProvider || 'EQ'} emotional). Admin Testing stays independent.`
                        : `Live Users scope — active for all regular users (${aiDraft.activeProvider}${aiDraft.preferredModel ? ` · ${aiDraft.preferredModel}` : ''}).`
                      : aiDraft.adminHybridRoutingEnabled
                        ? `Admin Testing scope — Smart Hybrid Routing active for Admin accounts only (${aiDraft.adminRoutineModel || aiDraft.routineModel || 'routine'} routine · ${aiDraft.adminEqModel || aiDraft.eqModel || 'EQ'} emotional). Live Users stay untouched.`
                        : aiDraft.adminActiveProvider
                          ? `Admin Testing override active — only Admin accounts use ${aiDraft.adminActiveProvider}${aiDraft.adminPreferredModel ? ` · ${aiDraft.adminPreferredModel}` : ''}. Live Users stay untouched.`
                          : `Mirroring Live Users (${aiDraft.activeProvider}${aiDraft.preferredModel ? ` · ${aiDraft.preferredModel}` : ''}). Pick a provider or enable Admin Smart Hybrid Routing below.`}
                  </span>
                </div>

                {modelScope === 'live' ? (
                  <div className="provider-control-grid">
                    <label>
                      Live Users provider
                      <select
                        value={aiDraft.activeProvider}
                        onChange={(event) => {
                          const provider = event.target.value as AiProviderId;
                          setAiDraft({ ...aiDraft, activeProvider: provider, preferredModel: '' });
                          setAvailableModels([]);
                          setKeyTargetScope('live');
                          setEditingCredential(null);
                          setCredentialDraft({ label: 'Primary key', apiKey: '', baseUrl: '', fallback: false });
                          if (aiSettingsPayload.credentials.some((item) => item.provider === provider)) {
                            void loadModels(provider);
                          }
                        }}
                      >
                        {aiSettingsPayload.providers.map((provider) => (
                          <option key={provider.id} value={provider.id}>{provider.name}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Live Users model
                      <select
                        value={aiDraft.preferredModel}
                        onChange={(event) => setAiDraft({
                          ...aiDraft,
                          preferredModel: event.target.value,
                        })}
                      >
                        {!availableModels.includes(aiDraft.preferredModel) && aiDraft.preferredModel && (
                          <option value={aiDraft.preferredModel}>{aiDraft.preferredModel} (current)</option>
                        )}
                        {!aiDraft.preferredModel && <option value="">Choose a model</option>}
                        {availableModels.map((model) => (
                          <option key={model} value={model}>
                            {model}
                          </option>
                        ))}
                      </select>
                      <small>
                        Applies to all Live Users. Click &ldquo;Refresh models&rdquo; after adding an API key to populate this list.
                      </small>
                    </label>
                  </div>
                ) : (
                  <div className="provider-control-grid">
                    <label>
                      Admin Testing provider
                      <select
                        value={aiDraft.adminActiveProvider || ''}
                        onChange={(event) => {
                          const raw = event.target.value;
                          if (!raw) {
                            setAiDraft({ ...aiDraft, adminActiveProvider: null, adminPreferredModel: null });
                            setAdminAvailableModels([]);
                            return;
                          }
                          const provider = raw as AiProviderId;
                          setAiDraft({ ...aiDraft, adminActiveProvider: provider, adminPreferredModel: '' });
                          setAdminAvailableModels([]);
                          setKeyTargetScope('admin');
                          setEditingCredential(null);
                          setCredentialDraft({ label: 'Primary key', apiKey: '', baseUrl: '', fallback: false });
                          if (aiSettingsPayload.credentials.some((item) => item.provider === provider)) {
                            void fetchProviderModels(provider)
                              .then((models) => {
                                setAdminAvailableModels(models);
                                if (models[0]) {
                                  setAiDraft((prev) => prev && prev.adminActiveProvider === provider && !prev.adminPreferredModel
                                    ? { ...prev, adminPreferredModel: models[0] }
                                    : prev);
                                }
                              })
                              .catch(() => setAdminAvailableModels([]));
                          }
                        }}
                      >
                        <option value="">Same as Live Users</option>
                        {aiSettingsPayload.providers.map((provider) => (
                          <option key={provider.id} value={provider.id}>{provider.name}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Admin Testing model
                      <select
                        value={aiDraft.adminActiveProvider ? (aiDraft.adminPreferredModel || '') : aiDraft.preferredModel}
                        disabled={!aiDraft.adminActiveProvider}
                        onChange={(event) => setAiDraft({
                          ...aiDraft,
                          adminPreferredModel: event.target.value,
                        })}
                      >
                        {!aiDraft.adminActiveProvider ? (
                          <option value={aiDraft.preferredModel}>Same as Live Users ({aiDraft.preferredModel || 'default'})</option>
                        ) : (
                          <>
                            {!adminAvailableModels.includes(aiDraft.adminPreferredModel || '') && aiDraft.adminPreferredModel && (
                              <option value={aiDraft.adminPreferredModel}>{aiDraft.adminPreferredModel} (current)</option>
                            )}
                            {!aiDraft.adminPreferredModel && <option value="">Choose a model</option>}
                            {adminAvailableModels.map((model) => (
                              <option key={model} value={model}>{model}</option>
                            ))}
                          </>
                        )}
                      </select>
                    </label>
                  </div>
                )}

                {/* Smart Hybrid Routing — Independent per scope (Live Users vs Admin Testing) */}
                {(() => {
                  const isAdminScope = modelScope === 'admin';
                  const scopeHybridEnabled = isAdminScope
                    ? Boolean(aiDraft.adminHybridRoutingEnabled)
                    : Boolean(aiDraft.hybridRoutingEnabled);
                  const scopeRoutineProvider = isAdminScope
                    ? (aiDraft.adminRoutineProvider || '')
                    : (aiDraft.routineProvider || '');
                  const scopeRoutineModel = isAdminScope
                    ? (aiDraft.adminRoutineModel || '')
                    : (aiDraft.routineModel || '');
                  const scopeEqProvider = isAdminScope
                    ? (aiDraft.adminEqProvider || '')
                    : (aiDraft.eqProvider || '');
                  const scopeEqModel = isAdminScope
                    ? (aiDraft.adminEqModel || '')
                    : (aiDraft.eqModel || '');

                  return (
                <div className="command-routing-panel">
                  <div className="command-routing-head">
                    <div>
                      <h3>Smart Hybrid Routing — {isAdminScope ? 'Admin Testing' : 'Live Users'}</h3>
                      <p>
                        {isAdminScope
                          ? 'Applies to Admin accounts only. Turning this on or off never affects Live Users.'
                          : 'Applies to Live Users only. Routes routine check-ins to a fast model and escalates emotional turns to your flagship EQ model.'}
                      </p>
                    </div>
                    <label className="command-switch-wrap">
                      <input
                        type="checkbox"
                        className="command-switch-input"
                        checked={scopeHybridEnabled}
                        onChange={(e) => {
                          const enabled = e.target.checked;
                          if (isAdminScope) {
                            setAiDraft({
                              ...aiDraft,
                              adminHybridRoutingEnabled: enabled,
                              adminRoutineProvider: aiDraft.adminRoutineProvider ?? aiDraft.routineProvider ?? null,
                              adminRoutineModel: aiDraft.adminRoutineModel ?? aiDraft.routineModel ?? null,
                              adminEqProvider: aiDraft.adminEqProvider ?? aiDraft.eqProvider ?? null,
                              adminEqModel: aiDraft.adminEqModel ?? aiDraft.eqModel ?? null,
                            });
                          } else {
                            setAiDraft({ ...aiDraft, hybridRoutingEnabled: enabled });
                          }
                        }}
                      />
                      <span className="command-switch-track" aria-hidden="true" />
                      <span className="command-switch-label">{scopeHybridEnabled ? 'Enabled' : 'Disabled'}</span>
                    </label>
                  </div>

                  {scopeHybridEnabled && (
                    <div className="command-routing-bar-wrap" aria-label="Target 70/30 routing split">
                      <div className="command-routing-bar-legend">
                        <span><i style={{ background: '#1B4965' }} /> Routine · 70%</span>
                        <span><i style={{ background: '#2A9DBF' }} /> Emotional / EQ · 30%</span>
                      </div>
                      <div className="command-routing-bar-track">
                        <span className="command-routing-seg-routine" style={{ flex: '70 1 0%' }} />
                        <span className="command-routing-seg-eq" style={{ flex: '30 1 0%' }} />
                      </div>
                    </div>
                  )}

                  {scopeHybridEnabled && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div className="provider-control-grid">
                        <label>
                          Routine turns (~70%) provider
                          <select
                            value={scopeRoutineProvider}
                            onChange={(event) => {
                              const raw = event.target.value;
                              if (!raw) {
                                setAiDraft(isAdminScope
                                  ? { ...aiDraft, adminRoutineProvider: null, adminRoutineModel: null }
                                  : { ...aiDraft, routineProvider: null, routineModel: null });
                                setRoutineAvailableModels([]);
                                return;
                              }
                              const provider = raw as AiProviderId;
                              setAiDraft(isAdminScope
                                ? { ...aiDraft, adminRoutineProvider: provider, adminRoutineModel: '' }
                                : { ...aiDraft, routineProvider: provider, routineModel: '' });
                              setRoutineAvailableModels([]);
                              if (aiSettingsPayload.credentials.some((c) => c.provider === provider)) {
                                void fetchProviderModels(provider)
                                  .then((models) => {
                                    setRoutineAvailableModels(models);
                                    if (models[0]) {
                                      setAiDraft((prev) => {
                                        if (!prev) return prev;
                                        if (isAdminScope) {
                                          return prev.adminRoutineProvider === provider && !prev.adminRoutineModel
                                            ? { ...prev, adminRoutineModel: models[0] }
                                            : prev;
                                        }
                                        return prev.routineProvider === provider && !prev.routineModel
                                          ? { ...prev, routineModel: models[0] }
                                          : prev;
                                      });
                                    }
                                  })
                                  .catch(() => setRoutineAvailableModels([]));
                              }
                            }}
                          >
                            <option value="">Choose provider (e.g. Anthropic / Google)</option>
                            {aiSettingsPayload.providers.map((p) => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Routine turns model (e.g. Haiku / Flash)
                          <select
                            value={scopeRoutineModel}
                            onChange={(event) => setAiDraft(isAdminScope
                              ? { ...aiDraft, adminRoutineModel: event.target.value }
                              : { ...aiDraft, routineModel: event.target.value })}
                          >
                            {!routineAvailableModels.includes(scopeRoutineModel) && scopeRoutineModel && (
                              <option value={scopeRoutineModel}>{scopeRoutineModel} (current)</option>
                            )}
                            {!scopeRoutineModel && <option value="">Choose routine model</option>}
                            {routineAvailableModels.map((m) => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <div className="provider-control-grid">
                        <label>
                          Emotional / EQ turns (~30%) provider
                          <select
                            value={scopeEqProvider}
                            onChange={(event) => {
                              const raw = event.target.value;
                              if (!raw) {
                                setAiDraft(isAdminScope
                                  ? { ...aiDraft, adminEqProvider: null, adminEqModel: null }
                                  : { ...aiDraft, eqProvider: null, eqModel: null });
                                setEqAvailableModels([]);
                                return;
                              }
                              const provider = raw as AiProviderId;
                              setAiDraft(isAdminScope
                                ? { ...aiDraft, adminEqProvider: provider, adminEqModel: '' }
                                : { ...aiDraft, eqProvider: provider, eqModel: '' });
                              setEqAvailableModels([]);
                              if (aiSettingsPayload.credentials.some((c) => c.provider === provider)) {
                                void fetchProviderModels(provider)
                                  .then((models) => {
                                    setEqAvailableModels(models);
                                    if (models[0]) {
                                      setAiDraft((prev) => {
                                        if (!prev) return prev;
                                        if (isAdminScope) {
                                          return prev.adminEqProvider === provider && !prev.adminEqModel
                                            ? { ...prev, adminEqModel: models[0] }
                                            : prev;
                                        }
                                        return prev.eqProvider === provider && !prev.eqModel
                                          ? { ...prev, eqModel: models[0] }
                                          : prev;
                                      });
                                    }
                                  })
                                  .catch(() => setEqAvailableModels([]));
                              }
                            }}
                          >
                            <option value="">Choose provider (e.g. Anthropic)</option>
                            {aiSettingsPayload.providers.map((p) => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Emotional / EQ model (e.g. Sonnet / Opus)
                          <select
                            value={scopeEqModel}
                            onChange={(event) => setAiDraft(isAdminScope
                              ? { ...aiDraft, adminEqModel: event.target.value }
                              : { ...aiDraft, eqModel: event.target.value })}
                          >
                            {!eqAvailableModels.includes(scopeEqModel) && scopeEqModel && (
                              <option value={scopeEqModel}>{scopeEqModel} (current)</option>
                            )}
                            {!scopeEqModel && <option value="">Choose EQ model</option>}
                            {eqAvailableModels.map((m) => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
                  );
                })()}

                <details className="command-provider-info"><summary>Provider details</summary>
                  {(() => {
                    const provider = aiSettingsPayload.providers.find(
                      (item) => item.id === aiDraft.activeProvider,
                    );
                    return provider ? (
                      <div className="provider-summary">
                        <div>
                          <strong>{provider.name}</strong>
                          <span className={`provider-access ${provider.access}`}>
                            {formatProviderAccess(provider.access)}
                          </span>
                        </div>
                        <p>{provider.description}</p>
                        {provider.apiKeyUrl && (
                          <a href={provider.apiKeyUrl} target="_blank" rel="noreferrer">Get API key ↗</a>
                        )}
                      </div>
                    ) : null;
                  })()}
                </details>
                <div className="credential-manager">
                  <div className="credential-heading" style={{ flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <h3>
                        API keys — {aiSettingsPayload.providers.find((p) => p.id === keyTargetProvider)?.name || keyTargetProvider}
                      </h3>
                      <p>Keys are encrypted at rest. Only the final four characters are shown.</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {aiDraft.adminActiveProvider && (
                        <div style={{ display: 'inline-flex', borderRadius: '8px', border: '1px solid rgba(128,128,128,0.3)', overflow: 'hidden' }}>
                          <button
                            type="button"
                            onClick={() => { setKeyTargetScope('live'); setEditingCredential(null); }}
                            style={{ padding: '5px 10px', fontSize: '0.76rem', fontWeight: 600, border: 'none', cursor: 'pointer', background: keyTargetScope === 'live' ? '#2a9dbf' : 'transparent', color: keyTargetScope === 'live' ? '#fff' : 'inherit' }}
                          >Live Users</button>
                          <button
                            type="button"
                            onClick={() => { setKeyTargetScope('admin'); setEditingCredential(null); }}
                            style={{ padding: '5px 10px', fontSize: '0.76rem', fontWeight: 600, border: 'none', cursor: 'pointer', background: keyTargetScope === 'admin' ? '#2a9dbf' : 'transparent', color: keyTargetScope === 'admin' ? '#fff' : 'inherit' }}
                          >Admin Testing</button>
                        </div>
                      )}
                      <button
                        type="button" className="admin-refresh"
                        disabled={modelsLoading}
                        onClick={() => {
                          if (keyTargetScope === 'admin' && aiDraft.adminActiveProvider) {
                            setModelsLoading(true);
                            void fetchProviderModels(aiDraft.adminActiveProvider)
                              .then((models) => setAdminAvailableModels(models))
                              .catch((e) => setError(e instanceof Error ? e.message : 'Unable to refresh admin models'))
                              .finally(() => setModelsLoading(false));
                          } else {
                            void loadModels(aiDraft.activeProvider);
                          }
                        }}
                      >
                        {modelsLoading ? 'Checking…' : 'Refresh models'}
                      </button>
                    </div>
                  </div>

                  <div className="credential-list">
                    {aiSettingsPayload.credentials
                      .filter((credential) => credential.provider === keyTargetProvider)
                      .map((credential) => (
                        <article className="credential-card" key={credential.id}>
                          <div>
                            <strong>{credential.label}</strong>
                            <span>{credential.maskedKey}</span>
                            <small>
                              {credential.source === 'environment'
                                ? 'Managed on server'
                                : credential.priority === 0 ? 'Primary key' : 'Fallback key'}
                            </small>
                          </div>
                          <div className="credential-actions">
                            <button type="button" disabled={credentialBusy} onClick={async () => {
                              setCredentialBusy(true);
                              try {
                                const r = await fetch('/api/v1/admin/ai-account-selection', {method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.getItem('sergeant_ai_session_token')},body:JSON.stringify({id:credential.id})});
                                const body=await r.json(); if(!r.ok)throw new Error(body.error);
                                setAiDraft({...aiDraft,preferredCredentialId:credential.id});
                                setSettingsNotice('Account selected. Save the provider and model settings to use them for chat and calls.');
                              } catch(e) { setSettingsNotice(e instanceof Error?e.message:'Unable to select account'); }
                              finally {setCredentialBusy(false);}
                            }}>{aiDraft.preferredCredentialId === credential.id ? "Selected account" : "Use account"}</button>
                            <button
                              type="button" disabled={modelsLoading}
                              onClick={() => void loadModels(keyTargetProvider, credential.id)}
                            >Models</button>
                            {credential.source === 'database' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCredential(credential);
                                  setCredentialDraft({
                                    label: credential.label,
                                    apiKey: '',
                                    baseUrl: credential.baseUrl || '',
                                    fallback: credential.priority > 0,
                                  });
                                }}
                              >Update</button>
                            )}
                            {credential.canDelete && (
                              <button
                                type="button" className="danger-link" disabled={credentialBusy}
                                onClick={() => void removeCredential(credential)}
                              >Delete</button>
                            )}
                          </div>
                        </article>
                      ))}
                    {!aiSettingsPayload.credentials.some(
                      (credential) => credential.provider === keyTargetProvider,
                    ) && <p className="credential-empty">No API key configured for this provider.</p>}
                  </div>

                  <div className="credential-form">
                    <label>
                      Key label
                      <input
                        value={credentialDraft.label}
                        onChange={(event) => setCredentialDraft({
                          ...credentialDraft, label: event.target.value,
                        })}
                        placeholder="Production key"
                      />
                    </label>
                    {(keyTargetProvider === 'custom' || keyTargetProvider === 'ollama') && (
                      <label>
                        API base URL
                        <input
                          type="url" value={credentialDraft.baseUrl}
                          onChange={(event) => setCredentialDraft({
                            ...credentialDraft, baseUrl: event.target.value,
                          })}
                          placeholder={keyTargetProvider === 'ollama' ? "https://ollama.com/v1" : "https://provider.example.com/v1"}
                        />
                      </label>
                    )}
                    <label>
                      {editingCredential ? 'New API key (leave blank to keep current)' : keyTargetProvider === 'ollama' ? 'API key (required for cloud; optional for your server)' : 'API key'}
                      <input
                        type="password" autoComplete="new-password" value={credentialDraft.apiKey}
                        onChange={(event) => setCredentialDraft({
                          ...credentialDraft, apiKey: event.target.value,
                        })}
                        placeholder="Paste key securely"
                      />
                    </label>
                    {!editingCredential && (
                      <label className="fallback-checkbox">
                        <input
                          type="checkbox" checked={credentialDraft.fallback}
                          onChange={(event) => setCredentialDraft({
                            ...credentialDraft, fallback: event.target.checked,
                          })}
                        />
                        Add as fallback key
                      </label>
                    )}
                    <div className="credential-form-actions">
                      {editingCredential && (
                        <button
                          type="button" className="admin-refresh"
                          onClick={() => {
                            setEditingCredential(null);
                            setCredentialDraft({ label: 'Primary key', apiKey: '', baseUrl: '', fallback: false });
                          }}
                        >Cancel</button>
                      )}
                      <button
                        type="button" className="ai-settings-save"
                        disabled={credentialBusy || (!editingCredential && !credentialDraft.apiKey && keyTargetProvider !== 'ollama')}
                        onClick={() => void saveCredential()}
                      >
                        {credentialBusy ? 'Verifying…' : editingCredential ? 'Update key' : 'Verify and add key'}
                      </button>
                    </div>
                  </div>
                </div>

                </section>
                {section === "models" && <MonthlyUsageCharts/>}
                <ProviderUsagePanel key={aiDraft.activeProvider} provider={aiDraft.activeProvider} accounts={aiSettingsPayload.credentials} model={aiDraft.preferredModel} />
                <ModelLatencyPanel key={aiDraft.activeProvider+aiSettingsPayload.settings.updatedAt+aiSettingsPayload.settings.preferredCredentialId} provider={aiDraft.activeProvider} accounts={aiSettingsPayload.credentials} currentModel={aiDraft.preferredModel} providers={aiSettingsPayload.providers} />
                <section className="command-card command-response-settings"><div className="command-card-heading"><div><h2>Response settings</h2><p>Applies to chat and voice replies.</p></div><button type="button" className="ai-settings-save" onClick={() => void saveSettings()} disabled={savingSettings}>{savingSettings ? 'Saving…' : 'Save settings'}</button></div>
                <div className="ai-settings-grid">
                  <label>
                    Maximum response tokens
                    <input
                      type="number"
                      min={aiSettingsPayload.limits.maxOutputTokens.min}
                      max={aiSettingsPayload.limits.maxOutputTokens.max}
                      step={128}
                      value={aiDraft.maxOutputTokens}
                      onChange={(event) => setAiDraft({
                        ...aiDraft,
                        maxOutputTokens: Number(event.target.value),
                      })}
                    />
                    <input aria-label="Maximum response tokens slider"
                      type="range"
                      min={aiSettingsPayload.limits.maxOutputTokens.min}
                      max={aiSettingsPayload.limits.maxOutputTokens.max}
                      step={128}
                      value={aiDraft.maxOutputTokens}
                      onChange={(event) => setAiDraft({
                        ...aiDraft,
                        maxOutputTokens: Number(event.target.value),
                      })}
                    />
                    <small>Higher values allow longer responses and increase cost.</small>
                  </label>

                  <label>
                    Temperature
                    <input
                      type="number"
                      min={aiSettingsPayload.limits.temperature.min}
                      max={aiSettingsPayload.limits.temperature.max}
                      step={0.05}
                      value={aiDraft.temperature}
                      onChange={(event) => setAiDraft({
                        ...aiDraft,
                        temperature: Number(event.target.value),
                      })}
                    />
                    <input aria-label="Temperature slider"
                      type="range"
                      min={aiSettingsPayload.limits.temperature.min}
                      max={aiSettingsPayload.limits.temperature.max}
                      step={0.05}
                      value={aiDraft.temperature}
                      onChange={(event) => setAiDraft({
                        ...aiDraft,
                        temperature: Number(event.target.value),
                      })}
                    />
                    <small>Lower is stricter; higher is more varied.</small>
                  </label>

                  <label>
                    Top-p
                    <input
                      type="number"
                      min={aiSettingsPayload.limits.topP.min}
                      max={aiSettingsPayload.limits.topP.max}
                      step={0.05}
                      value={aiDraft.topP}
                      onChange={(event) => setAiDraft({
                        ...aiDraft,
                        topP: Number(event.target.value),
                      })}
                    />
                    <input aria-label="Top-p slider"
                      type="range"
                      min={aiSettingsPayload.limits.topP.min}
                      max={aiSettingsPayload.limits.topP.max}
                      step={0.05}
                      value={aiDraft.topP}
                      onChange={(event) => setAiDraft({
                        ...aiDraft,
                        topP: Number(event.target.value),
                      })}
                    />
                    <small>Controls the model’s response vocabulary range.</small>
                  </label>

                  <label>
                    Conversation history messages
                    <input
                      type="number"
                      min={aiSettingsPayload.limits.historyMessageLimit.min}
                      max={aiSettingsPayload.limits.historyMessageLimit.max}
                      step={2}
                      value={aiDraft.historyMessageLimit}
                      onChange={(event) => setAiDraft({
                        ...aiDraft,
                        historyMessageLimit: Number(event.target.value),
                      })}
                    />
                    <input aria-label="Conversation history messages slider"
                      type="range"
                      min={aiSettingsPayload.limits.historyMessageLimit.min}
                      max={aiSettingsPayload.limits.historyMessageLimit.max}
                      step={2}
                      value={aiDraft.historyMessageLimit}
                      onChange={(event) => setAiDraft({
                        ...aiDraft,
                        historyMessageLimit: Number(event.target.value),
                      })}
                    />
                    <small>More history improves context but consumes more input tokens.</small>
                  </label>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, justifyContent: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Prompt Caching</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={aiDraft.promptCachingEnabled !== false}
                        aria-label="Toggle Prompt Caching"
                        onClick={() => setAiDraft({
                          ...aiDraft,
                          promptCachingEnabled: !(aiDraft.promptCachingEnabled !== false),
                        })}
                        style={{
                          position: 'relative',
                          width: 48,
                          height: 26,
                          borderRadius: 999,
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          backgroundColor: aiDraft.promptCachingEnabled !== false ? '#0f766e' : '#64748b',
                          transition: 'background-color 0.2s ease',
                          flexShrink: 0,
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            top: 3,
                            left: aiDraft.promptCachingEnabled !== false ? 25 : 3,
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            backgroundColor: '#ffffff',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                            transition: 'left 0.2s ease',
                          }}
                        />
                      </button>
                      <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                        {aiDraft.promptCachingEnabled !== false ? 'Enabled (90% off cached reads)' : 'Disabled'}
                      </span>
                    </div>
                    <small style={{ opacity: 0.8 }}>
                      Controls Anthropic Claude cache_control (Opus/Sonnet/Haiku). OpenAI caches static prefixes automatically.
                    </small>
                  </div>
                </div>
                </section>
                </div>
                <div hidden={section!=="speech"}><SpeechAccountsPanel /></div>
                <div hidden={section!=="prompts"} className="prompt-editors">
                <details className="command-card comparison-details">
                  <summary>Prompt revision {aiSettingsPayload.settings.promptRevision} · How prompts are applied</summary>
                  <p>All coaching instructions, context/clock/delivery rules, chat & voice guidance, reflection flow & questions, and token budget live under this single Master Prompt. Save to apply changes across both chat and voice.</p>
                  <p>Name, live timezone clock, conversation history, planner, tracker and memories are supplied automatically as data. Supported dynamic placeholders: {'{{tokens}}'} and {'{{words}}'}.</p>
                </details>
                <MasterPromptEditor
                  value={[aiDraft.masterPrompt, aiDraft.coachingRules].filter(Boolean).join('\n\n')}
                  minLength={aiSettingsPayload.limits.masterPrompt.min}
                  maxLength={aiSettingsPayload.limits.masterPrompt.max}
                  onChange={(nextValue) => setAiDraft({
                    ...aiDraft,
                    masterPrompt: nextValue,
                    coachingRules: '',
                  })}
                />

                <details className="card" style={{padding:16,marginBottom:12}}>
                  <summary>Advanced technical template (Memory extraction JSON schema)</summary>
                  <p style={{marginTop:8,marginBottom:12,opacity:0.8,fontSize:'0.9rem'}}>Runs in the background outside the coach conversation to extract structured memory as JSON.</p>
                  {aiSettingsPayload.promptFields
                    .filter(field => field.key === 'memoryExtraction')
                    .map(field => (
                      <label key={field.key} className="master-prompt-field" style={{marginBottom:12}}>
                        <span>{field.label}</span>
                        <textarea rows={10} maxLength={30000}
                          value={aiDraft.promptTemplates[field.key] ?? ''}
                          onChange={event => setAiDraft({...aiDraft,promptTemplates:{...aiDraft.promptTemplates,[field.key]:event.target.value}})} />
                      </label>
                    ))}
                </details>

                <details className="card" style={{padding:16,marginBottom:16}}>
                  <summary>Prompt versions ({aiSettingsPayload.promptHistory.length})</summary>
                  <p>Review any previous prompt in readable format or load it into the editor to restore.</p>
                  {aiSettingsPayload.promptHistory.map(entry => {
                    const readable = mergeCoachingTemplatesIntoMaster(
                      entry.snapshot.masterPrompt,
                      entry.snapshot.coachingRules,
                      entry.snapshot.promptTemplates,
                    );
                    const memorySchema = entry.snapshot.promptTemplates?.memoryExtraction?.trim() || '';
                    return (
                      <details key={entry.revision} style={{marginTop:12, paddingTop:8, borderTop:'1px solid rgba(255,255,255,0.08)'}}>
                        <summary style={{cursor:'pointer', fontWeight:600}}>
                          Revision {entry.revision} · {new Date(entry.changed_at).toLocaleString()} · {entry.reason}
                        </summary>
                        <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:8, marginTop:8}}>
                          <small style={{opacity:0.8}}>
                            Changed by: {entry.changed_by || 'System migration'} · {numberFormatter.format(readable.masterPrompt.length)} chars
                          </small>
                          <button type="button" className="admin-refresh" onClick={() => {
                            setAiDraft({
                              ...aiDraft,
                              masterPrompt: readable.masterPrompt,
                              coachingRules: '',
                              promptTemplates: readable.promptTemplates,
                            });
                            setSettingsNotice(`Revision ${entry.revision} loaded into the unified Master Prompt. Review and save to activate; your active version has not changed.`);
                          }}>Load revision {entry.revision}</button>
                        </div>
                        <ReadablePromptView text={readable.masterPrompt} />
                        {memorySchema && (
                          <details style={{marginTop:8}}>
                            <summary style={{cursor:'pointer', fontSize:'0.85rem', opacity:0.75}}>Memory extraction JSON schema (technical)</summary>
                            <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',fontSize:'0.82rem',marginTop:6,opacity:0.8}}>{memorySchema}</pre>
                          </details>
                        )}
                      </details>
                    );
                  })}
                </details>


                </div>
                <div hidden={section==="speech"}>
                {error && <div className="admin-error" role="alert" style={{ marginBottom: 10 }}>{error}</div>}
                {settingsNotice && <div className="settings-notice">{settingsNotice}</div>}
                <div className="ai-settings-actions">
                  <button
                    type="button"
                    className="admin-refresh"
                    hidden={section!=="prompts"}
                    onClick={() => {
                      setAiDraft({
                        ...aiDraft,
                        masterPrompt: [aiSettingsPayload.defaultMasterPrompt, aiSettingsPayload.defaultCoachingRules].filter(Boolean).join('\n\n'),
                        coachingRules: '',
                      });
                      setSettingsNotice('Initial master prompt and response structure loaded together. Save to apply them.');
                    }}
                    disabled={savingSettings}
                  >
                    Restore initial combined prompt
                  </button>
                  <button
                    type="button"
                    className="ai-settings-save"
                    onClick={() => void saveSettings()}
                    disabled={savingSettings}
                  >
                    {savingSettings ? 'Saving…' : 'Save model & prompt settings'}
                  </button>
                </div>
              </div>
              </div>
            </section>
          )}

          {dashboard && (
          <section className="admin-panel" hidden={section!=="users"}>
            <div className="admin-panel-heading">
              <div>
                <h2>Users</h2>
                <p>Billing is manually controlled until Stripe is connected.</p>
              </div>
              <div className="admin-users-actions">
                <button type="button" className="admin-secondary" onClick={() => window.alert('Use the approved signup flow to invite a user. Share the signup link with them.')}>Invite user</button>
                <button type="button" className="admin-refresh" onClick={() => void loadDashboard()}>Refresh</button>
              </div>
            </div>

            <div className="admin-users-toolbar" role="search">
              <input aria-label="Search users" placeholder="Search name or email" value={userSearch} onChange={(event) => setUserSearch(event.target.value)} />
              <div className="admin-filter-pills" aria-label="Filter users">
                {(['all', 'paid', 'admin', 'suspended'] as const).map((filter) => (
                  <button key={filter} type="button" className={userFilter === filter ? 'is-active' : ''} onClick={() => setUserFilter(filter)}>
                    {filter === 'all' ? 'All' : filter[0].toUpperCase() + filter.slice(1)}
                  </button>
                ))}
              </div>
              <span className="admin-result-count">{visibleUsers.length} shown</span>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Plan</th>
                    <th>Status</th>
                    <th>Tokens</th>
                    <th>Requests</th>
                    <th>Last active</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((user) => {
                    const isSelf = user.id === authUser?.id;
                    const disabled = busyUserId === user.id;
                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="admin-user-name">{user.name || 'Unnamed user'}</div>
                          <div className="admin-user-email">{user.email}</div>
                        </td>
                        <td>
                          <select
                            aria-label={`Role for ${user.email}`}
                            value={user.role}
                            disabled={disabled || isSelf}
                            onChange={(event) => void updateUser(user, {
                              role: event.target.value as UserRole,
                            })}
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td>
                          <select
                            aria-label={`Plan for ${user.email}`}
                            value={user.subscriptionTier}
                            disabled={disabled}
                            onChange={(event) => void updateUser(user, {
                              subscriptionTier: event.target.value as SubscriptionTier,
                            })}
                          >
                            <option value="free">Recruit</option>
                            <option value="pro">Soldier</option>
                            <option value="elite">Commander</option>
                          </select>
                        </td>
                        <td>
                          <select
                            aria-label={`Status for ${user.email}`}
                            value={user.status}
                            disabled={disabled || isSelf}
                            onChange={(event) => void updateUser(user, {
                              status: event.target.value as UserStatus,
                            })}
                          >
                            <option value="active">Active</option>
                            <option value="suspended">Suspended</option>
                          </select>
                        </td>
                        <td>
                          <strong>{numberFormatter.format(user.totalTokens)}</strong>
                          <span className="token-breakdown">
                            {numberFormatter.format(user.inputTokens)} in ·{' '}
                            {numberFormatter.format(user.outputTokens)} out
                          </span>
                        </td>
                        <td>{numberFormatter.format(user.requestCount)}</td>
                        <td>{formatDate(user.lastActiveAt || user.lastLoginAt)}</td>
                        <td className="admin-row-actions">
                          {!isSelf && <button type="button" className="admin-row-menu" aria-label={`Actions for ${user.email}`} onClick={() => { setDeleteTarget(user); setDeletePhrase(''); }}>•••</button>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {deleteTarget && (
          <div className="admin-delete-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null); }}>
            <section className="admin-delete-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-user-title">
              <span className="admin-delete-icon" aria-hidden="true">!</span>
              <h2 id="delete-user-title">Delete {deleteTarget.name || deleteTarget.email}?</h2>
              <p>This permanently removes the account, conversations, memories, calls and subscription data. This cannot be undone.</p>
              <div className="admin-delete-impact"><span>×</span> Account and sign-in data</div>
              <div className="admin-delete-impact"><span>×</span> Coach history, memories and calls</div>
              <label htmlFor="delete-confirmation">Type DELETE to confirm</label>
              <input id="delete-confirmation" autoFocus value={deletePhrase} onChange={(event) => setDeletePhrase(event.target.value)} />
              <small>Only an authorized administrator can complete this action.</small>
              <div className="admin-delete-actions">
                <button type="button" className="admin-secondary" onClick={() => setDeleteTarget(null)} disabled={deletingUser}>Cancel</button>
                <button type="button" className="admin-danger-button" onClick={() => void confirmDeleteUser()} disabled={deletingUser || deletePhrase !== 'DELETE'}>{deletingUser ? 'Deleting…' : 'Delete user'}</button>
              </div>
            </section>
          </div>
        )}
        </div>
      </div>

      <AdminAssistantPanel
        isOpen={assistantOpen}
        onToggleOpen={setAssistantOpen}
        onAdminStateChanged={() => {
          void loadDashboard();
          void refreshAiPayload();
        }}
      />
    </div>
  );
}

function Metric({ label, value, tag, icon }: { label: string; value: number; tag?: string; icon?: string }) {
  return (
    <article className="admin-metric-card v3-metric-card">
      <div className="v3-metric-head">
        {icon && <span className="v3-metric-icon" aria-hidden="true"><i style={{maskImage:`url(/images/figma/admin-${icon}.svg)`}} /></span>}
        <span>{label}</span>
      </div>
      <strong>{numberFormatter.format(value)}</strong>
      {tag && <small className="v3-metric-pill">{tag}</small>}
    </article>
  );
}

function formatDate(value: string | null): string {
  if (!value) return 'Never';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(value));
}

function formatProviderAccess(access: 'paid' | 'limited-free' | 'provider-dependent'): string {
  if (access === 'paid') return 'Paid';
  if (access === 'limited-free') return 'Limited free tier';
  return 'Provider pricing';
}
