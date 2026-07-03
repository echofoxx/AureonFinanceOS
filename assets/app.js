/* Aureon Finance OS v0.9.2-cashflow-reconciliation
   Branched from WealthPath v0.6.0 into a next-generation, local-first household finance OS.
   Architecture: drilldown-first command center, traceable calculations, editable data workspace, planning, AI-style recommendations. */
(function () {
  'use strict';

  const APP_NAME = 'Aureon Finance OS';
  const APP_VERSION = '0.9.2-cashflow-reconciliation';
  const STORAGE_KEY = 'aureon-finance-os-v0.8.0';
  const THEMES = [
    { id: 'light', label: 'Light', icon: '☀️', colors: ['#ffffff', '#0f8b5f', '#19b8a6'] },
    { id: 'dark', label: 'Dark', icon: '🌙', colors: ['#0a1020', '#34d399', '#22d3ee'] },
    { id: 'aurora', label: 'Aurora', icon: '🟢', colors: ['#071a16', '#3ee8b5', '#7c3aed'] },
    { id: 'nebula', label: 'Nebula', icon: '🟣', colors: ['#14091f', '#a78bfa', '#22d3ee'] },
    { id: 'solar', label: 'Solar', icon: '🟠', colors: ['#fff7ed', '#ea580c', '#f59e0b'] },
    { id: 'graphite', label: 'Graphite', icon: '⚫', colors: ['#111827', '#94a3b8', '#f8fafc'] },
    { id: 'cosmic-artistry', label: 'Cosmic Artistry', icon: '🪐', colors: ['#212A31', '#2E3944', '#124E66', '#748D92', '#D3D9D4'] },
    { id: 'deep-vintage', label: 'Deep Vintage Mood', icon: '🏜️', colors: ['#244855', '#E64833', '#874F41', '#90AEAD', '#FBE9D0'] },
    { id: 'metallic-chic', label: 'Metallic Chic', icon: '💎', colors: ['#3D52A0', '#7091E6', '#8697C4', '#ADBBDA', '#EDE8F5'] }
  ];
  const DEFAULT_THEME = 'light';
  const COMMAND_PANEL_DEFAULTS = [
    ['kpiNetWorth', 1], ['kpiCashFlow', 1], ['kpiTspGoal', 1], ['kpiEmergency', 1], ['kpiDebtToIncome', 1],
    ['nextBestDollar', 1], ['topRecommendations', 1], ['budgetPressure', 1],
    ['netWorthTrend', 3], ['tspProjection', 3], ['tspMarket', 2],
    ['cashFlowSummary', 2], ['purchaseGoals', 2], ['assetAllocation', 2], ['spendingBreakdown', 2], ['equitySnapshot', 4]
  ];
  const COMMAND_PANEL_FLEX_START = 'netWorthTrend';
  const COMMAND_PANEL_DEFAULT_SIZE = Object.fromEntries(COMMAND_PANEL_DEFAULTS);
  const COMMAND_PANEL_DEFAULT_ORDER = COMMAND_PANEL_DEFAULTS.map(([id]) => id);
  const COMMAND_PANEL_FLEX_INDEX = COMMAND_PANEL_DEFAULT_ORDER.indexOf(COMMAND_PANEL_FLEX_START);
  const COMMAND_PANEL_FIXED_IDS = COMMAND_PANEL_DEFAULT_ORDER.slice(0, COMMAND_PANEL_FLEX_INDEX);
  const COMMAND_PANEL_FLEX_IDS = COMMAND_PANEL_DEFAULT_ORDER.slice(COMMAND_PANEL_FLEX_INDEX);
  const COMMAND_PANEL_FLEX_SET = new Set(COMMAND_PANEL_FLEX_IDS);
  const PRIOR_STORAGE_KEYS = ['aureon-finance-os-v0.7.0', 'wealthpath-command-center-v0.3.0']; // migrate old Aureon/WealthPath local edits once
  const today = new Date(); // Real current date — was previously hard-coded, which silently staled projections
  const seed = window.AUREON_SEED || window.WEALTHPATH_SEED || {};
  let state = loadState();
  let currentUser = { name: 'Offline User', username: 'offline', role: 'admin', roleLabel: 'Admin' };
  let activeView = 'dashboard';
  let activeDataSection = 'incomeStreams';
  let selectedNodeId = null;
  let dashboardAnimationsRan = false;
  let mapPopupKeyHandler = null;
  let transactionImportPreview = [];

  const NODE_W = 184;
  const NODE_H = 74;
  const NODE_FILLS = {
    income: 'rgba(37,99,235,.14)',
    core: 'rgba(124,58,237,.14)',
    expense: 'rgba(217,119,6,.14)',
    debt: 'rgba(220,38,38,.13)',
    investment: 'rgba(6,182,212,.15)',
    asset: 'rgba(22,163,74,.13)',
    goal: 'rgba(37,99,235,.1)',
    good: 'rgba(22,163,74,.14)',
    bad: 'rgba(220,38,38,.13)'
  };
  const NODE_TYPE_LABELS = [
    ['income', 'Income'],
    ['core', 'Control point'],
    ['expense', 'Fixed / variable spend'],
    ['debt', 'Debt'],
    ['investment', 'Investing'],
    ['asset', 'Assets'],
    ['goal', 'Goal / target'],
    ['good', 'Positive position']
  ];

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return normalizeState(JSON.parse(stored));
      for (const legacyKey of PRIOR_STORAGE_KEYS) {
        const legacy = localStorage.getItem(legacyKey);
        if (legacy) {
          const migrated = normalizeState(JSON.parse(legacy));
          migrated.version = APP_VERSION;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
          return migrated;
        }
      }
    } catch (error) {
      console.warn('Could not load local state. Falling back to seed.', error);
    }
    return normalizeState(clone(seed));
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value || {}));
  }

  function normalizeState(data) {
    const safe = data && typeof data === 'object' ? data : {};
    safe.profile = safe.profile || {};
    safe.tsp = safe.tsp || {};
    safe.incomeStreams = safe.incomeStreams || [];
    safe.budgetCategories = safe.budgetCategories || [];
    safe.discretionaryFunds = safe.discretionaryFunds || [];
    safe.bills = safe.bills || [];
    safe.debts = safe.debts || [];
    safe.assets = safe.assets || [];
    safe.largePurchases = safe.largePurchases || [];
    safe.allocation = safe.allocation || [];
    safe.creditAccounts = safe.creditAccounts || [];
    safe.transactions = safe.transactions || [];
    safe.transactionRules = safe.transactionRules || [];
    safe.creditReport = safe.creditReport || {};
    safe.aiSettings = safe.aiSettings || { provider: 'local', baseUrl: '', model: '', apiKey: '', temperature: 0.3 };
    safe.auditLog = safe.auditLog || [];
    safe.netWorthHistory = safe.netWorthHistory || [];
    safe.scenarioBoard = safe.scenarioBoard || [];
    safe.savedScenarios = safe.savedScenarios || [];
    safe.recommendationActions = safe.recommendationActions || {};
    safe.recommendationHistory = safe.recommendationHistory || [];
    safe.ui = safe.ui || {};
    safe.ui.reportingPeriod = safe.ui.reportingPeriod || 'current-month';
    safe.ui.cashFlowMode = safe.ui.cashFlowMode || 'actual_remaining';
    safe.ui.commandLayout = normalizeCommandLayout(safe.ui.commandLayout);
    migrateRecordLinks(safe);
    return safe;
  }


  function commandPanelIsFlexible(panelId) {
    return COMMAND_PANEL_FLEX_SET.has(panelId);
  }

  function normalizeCommandLayout(layout) {
    const source = layout && typeof layout === 'object' ? layout : {};
    const sourceOrder = Array.isArray(source.order) ? source.order : [];
    const flexOrder = [];
    sourceOrder.forEach(id => {
      if (commandPanelIsFlexible(id) && !flexOrder.includes(id)) flexOrder.push(id);
    });
    COMMAND_PANEL_FLEX_IDS.forEach(id => { if (!flexOrder.includes(id)) flexOrder.push(id); });

    const order = COMMAND_PANEL_FIXED_IDS.concat(flexOrder);
    const sizes = Object.assign({}, source.sizes || {});
    COMMAND_PANEL_DEFAULTS.forEach(([id, defaultSize]) => {
      if (!commandPanelIsFlexible(id)) {
        sizes[id] = defaultSize;
        return;
      }
      const n = Number(sizes[id]);
      sizes[id] = Number.isFinite(n) && n >= 1 && n <= 4 ? Math.round(n) : defaultSize;
    });
    return { order, sizes, savedAt: source.savedAt || '' };
  }

  function userCanEdit() {
    return !currentUser || currentUser.role !== 'view_only';
  }

  function userIsAdmin() {
    return currentUser && currentUser.role === 'admin';
  }

  function roleLabel(role) {
    return ({ admin: 'Admin', power_user: 'Power User', basic_user: 'Basic User', view_only: 'View-Only' })[role] || 'Basic User';
  }

  function roleClass(role) {
    return role === 'admin' ? 'good' : role === 'power_user' ? 'info' : role === 'view_only' ? 'warn' : '';
  }

  // One-time, idempotent migration for records saved by earlier versions:
  // - back-fills a stable id on any record missing one
  // - marks the TSP retirement asset row as synced from the TSP profile balance
  //   (single source of truth, so it can never drift out of sync)
  // - converts legacy free-text name matching (asset.linkedDebt / debt.securedBy)
  //   into explicit debt.securedByAssetId relations, without ever merging two
  //   differently-named records into one another
  function migrateRecordLinks(safe) {
    ['incomeStreams', 'bills', 'budgetCategories', 'discretionaryFunds', 'debts', 'assets', 'largePurchases', 'allocation', 'creditAccounts', 'transactions', 'transactionRules'].forEach(key => {
      (safe[key] || []).forEach(row => {
        if (row && !row.id) row.id = idFromName(row.name || row.fund || row.creditor || row.merchant || row.category || 'record', key.slice(0, 5));
      });
    });

    (safe.assets || []).forEach(asset => {
      if (asset.locked && !asset.syncSource && /tsp|retirement/i.test((asset.name || '') + ' ' + (asset.category || ''))) {
        asset.syncSource = 'tsp';
      }
    });

    const byNameAsset = name => (safe.assets || []).find(a => String(a.name || '').trim().toLowerCase() === String(name || '').trim().toLowerCase());
    const byNameDebt = name => (safe.debts || []).find(d => String(d.name || '').trim().toLowerCase() === String(name || '').trim().toLowerCase());

    (safe.debts || []).forEach(debt => {
      if (!debt.securedByAssetId && debt.securedBy) {
        const match = byNameAsset(debt.securedBy);
        if (match) debt.securedByAssetId = match.id;
      }
    });
    (safe.assets || []).forEach(asset => {
      if (!asset.linkedDebt) return;
      const match = byNameDebt(asset.linkedDebt);
      // Only migrate if that debt isn't already explicitly linked elsewhere —
      // never overwrite an existing, deliberate link.
      if (match && !match.securedByAssetId) match.securedByAssetId = asset.id;
    });
  }

  const API_BASE = '/api';
  let saveDebounceTimer = null;
  let saveRetryTimer = null;
  let saveRetryCount = 0;
  let pendingSync = false; // true whenever local edits exist that the API hasn't confirmed
  const MAX_SAVE_RETRIES = 3;

  function apiFetch(path, options = {}) {
    return fetch(API_BASE + path, {
      credentials: 'include',
      headers: Object.assign({ 'Content-Type': 'application/json' }, options.headers || {}),
      ...options,
    });
  }

  function saveState() {
    if (!userCanEdit()) {
      showDataStatus('View-Only role · changes are not saved');
      return;
    }
    state.version = APP_VERSION;
    recordNetWorthSnapshot(metrics());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    showDataStatus('Saving…');
    pendingSync = true;
    saveRetryCount = 0;
    if (saveDebounceTimer) clearTimeout(saveDebounceTimer);
    if (saveRetryTimer) clearTimeout(saveRetryTimer);
    saveDebounceTimer = setTimeout(syncStateToApi, 600);
  }

  async function syncStateToApi() {
    try {
      const res = await apiFetch('/state', { method: 'PUT', body: JSON.stringify(state) });
      if (res.ok) {
        pendingSync = false;
        saveRetryCount = 0;
        showDataStatus('Synced · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        return;
      }
      if (res.status === 400) {
        // Validation error from the backend (e.g. bad relation) — retrying the
        // identical payload won't help, so say so instead of pretending.
        let detail = '';
        try { detail = (await res.json()).detail || ''; } catch (e) { /* ignore */ }
        showDataStatus('Not saved — server rejected the data' + (detail ? ': ' + String(detail).slice(0, 120) : '') + ' (kept locally)');
        return;
      }
      if (res.status === 401) {
        showDataStatus('Session expired — saved locally. Log in again to sync.');
        return;
      }
      scheduleSaveRetry('Save failed');
    } catch (error) {
      scheduleSaveRetry(navigator.onLine === false ? 'Offline' : 'Server unreachable');
    }
  }

  function scheduleSaveRetry(reasonLabel) {
    if (saveRetryCount >= MAX_SAVE_RETRIES) {
      showDataStatus(reasonLabel + ' · saved locally, will sync when connection returns');
      return;
    }
    saveRetryCount += 1;
    const delay = 2000 * saveRetryCount;
    showDataStatus(`${reasonLabel} · saved locally, retrying (${saveRetryCount}/${MAX_SAVE_RETRIES})…`);
    if (saveRetryTimer) clearTimeout(saveRetryTimer);
    saveRetryTimer = setTimeout(syncStateToApi, delay);
  }

  // Resync automatically when the browser regains connectivity, and be honest
  // in the status pill the moment it drops.
  window.addEventListener('online', () => {
    if (pendingSync) {
      saveRetryCount = 0;
      showDataStatus('Back online · syncing…');
      syncStateToApi();
    } else {
      showDataStatus('Back online');
    }
  });
  window.addEventListener('offline', () => {
    showDataStatus('Offline · changes saved locally, will sync when connection returns');
  });

  function resetState() {
    if (!confirm('Reset all local edits and reload the built-in seed data? Your database copy will be overwritten on the next save.')) return;
    localStorage.removeItem(STORAGE_KEY);
    state = normalizeState(clone(seed));
    saveState();
    renderAll();
  }

  function number(value, fallback = 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function currency(value, options = {}) {
    const digits = options.digits ?? 0;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: digits,
      minimumFractionDigits: digits
    }).format(number(value));
  }

  function compactCurrency(value) {
    const n = number(value);
    if (Math.abs(n) >= 1_000_000) return '$' + (n / 1_000_000).toFixed(2) + 'M';
    if (Math.abs(n) >= 1_000) return '$' + (n / 1_000).toFixed(0) + 'K';
    return currency(n);
  }

  function percent(value, digits = 1) {
    return number(value).toFixed(digits) + '%';
  }

  function formatAnimatedValue(value, format) {
    if (format === 'currency') return currency(value);
    if (format === 'currency1') return currency(value, { digits: 1 });
    if (format === 'compactCurrency') return compactCurrency(value);
    if (format === 'percent') return percent(value, 1);
    if (format === 'percent0') return percent(value, 0);
    if (format === 'months') return number(value).toFixed(1) + ' months';
    if (format === 'integer') return Math.round(number(value)).toLocaleString('en-US');
    return String(value ?? '');
  }

  function animatedNumber(value, format = 'currency', className = '') {
    const safeValue = number(value);
    return `<span class="js-count ${escapeHtml(className)}" data-animate-number data-value="${safeValue}" data-format="${escapeHtml(format)}">${escapeHtml(formatAnimatedValue(safeValue, format))}</span>`;
  }

  function progressFill(pct) {
    const safePct = Math.max(0, Math.min(100, number(pct)));
    return `<span class="js-bar" data-animate-bar data-width="${safePct}" style="width:${safePct}%"></span>`;
  }

  function sum(list, field) {
    return (list || []).reduce((total, item) => total + number(item[field]), 0);
  }

  function monthsBetween(start, end) {
    const s = new Date(start);
    const e = new Date(end);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 0;
    return Math.max(0, (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()) + 1);
  }



  function safeDate(value) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return d;
  }

  function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function endOfDay(date) {
    const d = new Date(date);
    d.setHours(23, 59, 59, 999);
    return d;
  }

  function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  function addMonths(date, months) {
    const d = new Date(date);
    d.setMonth(d.getMonth() + months);
    return d;
  }

  function monthStart(date = today) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  function monthEnd(date = today) {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
  }

  function dateKey(date) {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  }

  function selectedReportingPeriodKey() {
    return (state.ui && state.ui.reportingPeriod) || 'current-month';
  }

  function reportingPeriodOptions() {
    return [
      ['current-month', 'This Month'],
      ['last-month', 'Last Month'],
      ['last-30', 'Last 30 Days'],
      ['last-90', 'Last 90 Days'],
      ['ytd', 'Year to Date'],
      ['all', 'All Transactions']
    ];
  }

  function selectedReportingPeriod() {
    const key = selectedReportingPeriodKey();
    const now = today;
    let start = monthStart(now);
    let end = monthEnd(now);
    if (key === 'last-month') {
      const last = addMonths(monthStart(now), -1);
      start = monthStart(last);
      end = monthEnd(last);
    } else if (key === 'last-30') {
      start = startOfDay(addDays(now, -29));
      end = endOfDay(now);
    } else if (key === 'last-90') {
      start = startOfDay(addDays(now, -89));
      end = endOfDay(now);
    } else if (key === 'ytd') {
      start = new Date(now.getFullYear(), 0, 1);
      end = endOfDay(now);
    } else if (key === 'all') {
      start = new Date('1900-01-01T00:00:00');
      end = new Date('2999-12-31T23:59:59');
    }
    const labels = Object.fromEntries(reportingPeriodOptions());
    const days = Math.max(1, Math.round((end - start) / 86400000) + 1);
    const months = key === 'current-month' || key === 'last-month' ? 1 : key === 'last-30' ? 1 : key === 'last-90' ? 3 : key === 'ytd' ? Math.max(1, now.getMonth() + 1) : Math.max(1, days / 30.4375);
    return { key, label: labels[key] || 'This Month', start, end, startKey: dateKey(start), endKey: dateKey(end), days, months };
  }

  function reportingControls({ includeMode = true, compact = false } = {}) {
    const period = selectedReportingPeriod();
    const mode = (state.ui && state.ui.cashFlowMode) || 'actual_remaining';
    const options = reportingPeriodOptions().map(([key, label]) => `<option value="${escapeHtml(key)}" ${key === period.key ? 'selected' : ''}>${escapeHtml(label)}</option>`).join('');
    const modeOptions = [
      ['actual_remaining', 'Actual + Planned Remaining'],
      ['actual', 'Actual Only'],
      ['planned', 'Planned Only'],
      ['average', 'Period Average']
    ].map(([key, label]) => `<option value="${escapeHtml(key)}" ${key === mode ? 'selected' : ''}>${escapeHtml(label)}</option>`).join('');
    return `<div class="reconcile-toolbar no-print ${compact ? 'compact' : ''}"><label><span>Period</span><select data-reporting-period>${options}</select></label>${includeMode ? `<label><span>Cash-flow mode</span><select data-cashflow-mode>${modeOptions}</select></label>` : ''}<button type="button" class="ghost-button" data-node-id="cashflowReconciliation">Explain reconciliation</button></div>`;
  }
  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function idFromName(name, prefix) {
    return prefix + '-' + String(name || 'new').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Math.random().toString(36).slice(2, 6);
  }

  function metrics() {
    const plannedIncome = sum(state.incomeStreams, 'netMonthly');
    const grossIncome = sum(state.incomeStreams, 'grossMonthly');
    const plannedBillsTotal = sum(state.bills, 'amount');
    const optionalBills = (state.bills || []).filter(b => !b.essential).reduce((t, b) => t + number(b.amount), 0);
    const budgetLimit = sum(state.budgetCategories, 'limit');
    const plannedBudgetSpent = sum(state.budgetCategories, 'spent');
    const fundAllocationPlanned = sum(state.discretionaryFunds, 'allocation');
    const fundUsed = sum(state.discretionaryFunds, 'used');
    const billNames = new Set((state.bills || []).map(b => String(b.name || '').trim().toLowerCase()));
    const plannedStandaloneDebtPayment = (state.debts || [])
      .filter(d => !billNames.has(String(d.name || '').trim().toLowerCase()))
      .reduce((t, d) => t + number(d.minimumPayment), 0);
    const txActuals = transactionActuals();
    const cashFlowModel = reconciledCashFlowModel({
      income: plannedIncome,
      billsTotal: plannedBillsTotal,
      standaloneDebtPayment: plannedStandaloneDebtPayment,
      budgetSpent: plannedBudgetSpent,
      fundAllocation: fundAllocationPlanned,
      txActuals
    });
    const income = cashFlowModel.income;
    const billsTotal = cashFlowModel.billsTotal;
    const standaloneDebtPayment = cashFlowModel.standaloneDebtPayment;
    const budgetSpent = cashFlowModel.budgetSpent;
    const fundAllocation = cashFlowModel.fundAllocation;
    const budgetOver = (state.budgetCategories || []).reduce((t, b) => t + Math.max(0, budgetActualForCategory(b) - number(b.limit)), 0);
    const debtMinimum = sum(state.debts, 'minimumPayment');
    const debtTotal = sum(state.debts, 'balance');
    const assetTotal = (state.assets || []).reduce((t, a) => t + liveAssetValue(a), 0);
    const cashAssets = (state.assets || []).filter(a => a.liquid || a.category === 'Cash').reduce((t, a) => t + liveAssetValue(a), 0);
    const retirementAssets = (state.assets || []).filter(a => /retirement|tsp|401|ira/i.test((a.category || '') + ' ' + (a.name || ''))).reduce((t, a) => t + liveAssetValue(a), 0);
    const netWorth = assetTotal - debtTotal;
    const monthlyOutflow = billsTotal + standaloneDebtPayment + budgetSpent + fundAllocation;
    const monthlySurplus = income - monthlyOutflow;
    const expenseBase = billsTotal + standaloneDebtPayment + budgetSpent;
    const emergencyMonths = expenseBase > 0 ? cashAssets / expenseBase : 0;
    const tspMonthly = (number(state.tsp.employeeContributionAnnual) + number(state.tsp.catchUpAnnual)) / 12;
    const matchMonthly = number(state.tsp.salary) * number(state.tsp.agencyMatchPercent) / 12;
    const savingsRate = income > 0 ? (tspMonthly + fundAllocation + Math.max(0, monthlySurplus)) / income * 100 : 0;
    const targetGoal = number(state.tsp.targetGoal, 1_000_000);
    const tspBalance = number(state.tsp.currentBalance);
    const goalProgress = targetGoal > 0 ? tspBalance / targetGoal * 100 : 0;
    const projections = projectionSeries('moderate');
    const goalHit = projections.find(p => p.balance >= targetGoal);
    const totalEquity = equityRecords().reduce((t, item) => t + item.equity, 0);
    const nextPurchase = nextPurchaseGoal();
    const dtiBasis = grossIncome > 0 ? grossIncome : income;
    const debtToIncome = dtiBasis > 0 ? debtMinimum / dtiBasis * 100 : 0;

    return {
      income,
      plannedIncome,
      grossIncome,
      billsTotal,
      plannedBillsTotal,
      optionalBills,
      budgetLimit,
      budgetSpent,
      plannedBudgetSpent,
      budgetOver,
      fundAllocation,
      fundAllocationPlanned,
      fundUsed,
      standaloneDebtPayment,
      plannedStandaloneDebtPayment,
      debtMinimum,
      debtTotal,
      debtToIncome,
      assetTotal,
      cashAssets,
      retirementAssets,
      netWorth,
      monthlyOutflow,
      monthlySurplus,
      emergencyMonths,
      tspMonthly,
      matchMonthly,
      savingsRate,
      targetGoal,
      tspBalance,
      goalProgress,
      goalHit,
      projections,
      totalEquity,
      nextPurchase,
      transactionActuals: txActuals,
      reconciliation: cashFlowModel,
      reportingPeriod: txActuals.period
    };
  }

  function normalizedText(value) {
    return String(value || '').toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function plannedTokens(value) {
    const stop = new Set(['THE','AND','FOR','PAYMENT','BILL','LOAN','CARD','AUTO','MONTHLY','PRIMARY']);
    return normalizedText(value).split(' ').filter(w => w.length >= 4 && !stop.has(w));
  }

  function amountClose(actualAbs, expected, tolerancePct = .18) {
    const a = Math.abs(number(actualAbs));
    const e = Math.abs(number(expected));
    if (!e) return false;
    return Math.abs(a - e) <= Math.max(25, e * tolerancePct);
  }

  function dueDayClose(tx, dueDay, windowDays = 7) {
    const d = safeDate(tx && tx.date);
    if (!d || !dueDay) return true;
    return Math.abs(d.getDate() - Number(dueDay)) <= windowDays;
  }

  function transactionText(tx) {
    return normalizedText([tx.merchant, tx.normalizedMerchant, tx.category, tx.notes, tx.account, tx.type].join(' '));
  }

  function matchesPlannedLabel(tx, planned) {
    const text = transactionText(tx);
    const tokens = plannedTokens([planned.name, planned.category, planned.type].join(' '));
    if (!tokens.length) return false;
    return tokens.some(token => text.includes(token));
  }

  function isLikelyCreditCardPayment(tx) {
    const text = transactionText(tx);
    return /CREDIT CARD|CARD PAYMENT|PAYMENT RECEIVED|AUTOPAY PAYMENT|CC PAYMENT|VISA PAYMENT|MASTERCARD PAYMENT|AMEX PAYMENT|WELLS FARGO CARD|USAA CREDIT CARD|DISCOVER PAYMENT|CHASE CARD/.test(text);
  }

  function isInternalTransfer(tx) {
    const text = transactionText(tx);
    return /TRANSFER|XFER|SAVINGS TRANSFER|ONLINE TRANSFER|TO SAVINGS|FROM SAVINGS|BETWEEN ACCOUNTS|INTERNAL TRANSFER/.test(text) || /transfer/i.test(tx.type || '') || /transfer/i.test(tx.category || '');
  }

  function matchBillTransaction(bill, txRows) {
    return txRows.find(tx => {
      if (number(tx.amount) >= 0) return false;
      const treatment = transactionTreatment(tx, { skipPlannedMatch: true });
      if (['transfer','goal_contribution','credit_card_payment','debt_payment','exclude'].includes(treatment)) return false;
      const categoryMatch = normalizedText(tx.category).includes(normalizedText(bill.category)) || normalizedText(bill.category).includes(normalizedText(tx.category));
      return (matchesPlannedLabel(tx, bill) || categoryMatch) && amountClose(tx.amount, bill.amount) && dueDayClose(tx, bill.dueDay, 8);
    });
  }

  function matchDebtTransaction(debt, txRows) {
    return txRows.find(tx => {
      if (number(tx.amount) >= 0) return false;
      const text = transactionText(tx);
      return (/DEBT PAYMENT|LOAN|MORTGAGE|PAYMENT/.test(text) || matchesPlannedLabel(tx, debt)) && amountClose(tx.amount, debt.minimumPayment, .35);
    });
  }

  function matchIncomeTransaction(stream, txRows) {
    return txRows.find(tx => {
      if (number(tx.amount) <= 0) return false;
      return (matchesPlannedLabel(tx, stream) || /PAYROLL|SALARY|DIRECT DEP|DEPOSIT|DFAS|CLIENT|PROJECT|DIVIDEND|INTEREST/.test(transactionText(tx))) && amountClose(tx.amount, stream.netMonthly, .35);
    });
  }

  function transactionTreatment(tx, options = {}) {
    const status = String(tx.status || 'Posted');
    if (/ignored|exclude/i.test(status)) return 'exclude';
    const amount = number(tx.amount);
    const text = transactionText(tx);
    if (isInternalTransfer(tx)) return /savings|goal/i.test(tx.category || tx.normalizedMerchant || tx.merchant || '') ? 'goal_contribution' : 'transfer';
    if (isLikelyCreditCardPayment(tx)) return 'credit_card_payment';
    if (amount >= 0 || /income/i.test(tx.type || '') || /income/i.test(tx.category || '')) return 'income';
    if (/DEBT PAYMENT|LOAN PAYMENT|AUTO LOAN|MORTGAGE PAYMENT|PRINCIPAL PAYMENT/.test(text) || /debt payment/i.test(tx.category || '')) return 'debt_payment';
    if (!options.skipPlannedMatch) {
      if ((state.bills || []).some(b => matchBillTransaction(b, [tx]))) return 'bill_payment';
    }
    return 'expense';
  }

  function transactionActuals(periodOverride = null) {
    const period = periodOverride || selectedReportingPeriod();
    const rows = (state.transactions || [])
      .filter(t => !/ignored/i.test(t.status || ''))
      .filter(t => {
        const d = safeDate(t.date);
        if (!d) return false;
        const day = startOfDay(d);
        return day >= startOfDay(period.start) && day <= endOfDay(period.end);
      })
      .map(t => ({ ...t, treatment: transactionTreatment(t) }));
    const incomeRows = rows.filter(t => t.treatment === 'income');
    const variableExpenseRows = rows.filter(t => t.treatment === 'expense');
    const billPaymentRows = rows.filter(t => t.treatment === 'bill_payment');
    const debtPaymentRows = rows.filter(t => t.treatment === 'debt_payment');
    const transferRows = rows.filter(t => ['transfer','goal_contribution','credit_card_payment'].includes(t.treatment));
    const cashOutflowRows = [...variableExpenseRows, ...billPaymentRows, ...debtPaymentRows];
    const byCategory = {};
    const byMerchant = {};
    variableExpenseRows.forEach(t => {
      const amount = Math.abs(number(t.amount));
      const cat = t.category || 'Other';
      const merch = t.normalizedMerchant || normalizeMerchant(t.merchant);
      byCategory[cat] = (byCategory[cat] || 0) + amount;
      byMerchant[merch] = (byMerchant[merch] || 0) + amount;
    });
    const divisor = Math.max(1, number(period.months, 1));
    const total = list => list.reduce((t, r) => t + Math.abs(number(r.amount)), 0);
    const incomeTotal = incomeRows.reduce((t, r) => t + Math.max(0, number(r.amount)), 0);
    const expenseTotal = total(variableExpenseRows);
    const billPaymentTotal = total(billPaymentRows);
    const debtPaymentTotal = total(debtPaymentRows);
    const cashOutflowTotal = expenseTotal + billPaymentTotal + debtPaymentTotal;
    return {
      hasTransactions: rows.length > 0,
      rows,
      period,
      divisor,
      incomeRows,
      expenseRows: variableExpenseRows,
      variableExpenseRows,
      billPaymentRows,
      debtPaymentRows,
      transferRows,
      cashOutflowRows,
      incomeTotal,
      expenseTotal,
      variableExpenseTotal: expenseTotal,
      billPaymentTotal,
      debtPaymentTotal,
      cashOutflowTotal,
      incomeMonthly: incomeTotal / divisor,
      expenseMonthly: expenseTotal / divisor,
      variableExpenseMonthly: expenseTotal / divisor,
      billPaymentMonthly: billPaymentTotal / divisor,
      debtPaymentMonthly: debtPaymentTotal / divisor,
      cashOutflowMonthly: cashOutflowTotal / divisor,
      byCategory,
      byMerchant,
    };
  }

  function reconciliationMatches(txActuals = transactionActuals()) {
    const rows = txActuals.rows || [];
    const billMatches = new Map();
    const debtMatches = new Map();
    const incomeMatches = new Map();
    (state.bills || []).forEach(b => {
      const match = matchBillTransaction(b, rows);
      if (match) billMatches.set(b.id || b.name, match);
    });
    const billNames = new Set((state.bills || []).map(b => String(b.name || '').trim().toLowerCase()));
    (state.debts || []).filter(d => !billNames.has(String(d.name || '').trim().toLowerCase())).forEach(d => {
      const match = matchDebtTransaction(d, rows);
      if (match) debtMatches.set(d.id || d.name, match);
    });
    (state.incomeStreams || []).forEach(stream => {
      const match = matchIncomeTransaction(stream, rows);
      if (match) incomeMatches.set(stream.id || stream.name, match);
    });
    return { billMatches, debtMatches, incomeMatches };
  }

  function reconciledCashFlowModel(planned = {}) {
    const txActuals = planned.txActuals || transactionActuals();
    const period = txActuals.period || selectedReportingPeriod();
    const mode = (state.ui && state.ui.cashFlowMode) || 'actual_remaining';
    const matches = reconciliationMatches(txActuals);
    const currentMonthMode = period.key === 'current-month' || period.key === 'last-month';
    const plannedIncome = number(planned.income);
    const plannedBills = number(planned.billsTotal);
    const plannedStandaloneDebt = number(planned.standaloneDebtPayment);
    const plannedBudget = number(planned.budgetSpent);
    const plannedFunds = number(planned.fundAllocation);
    if (!txActuals.hasTransactions || mode === 'planned') {
      return {
        period, mode: 'planned', useActuals: false,
        income: plannedIncome, billsTotal: plannedBills, standaloneDebtPayment: plannedStandaloneDebt,
        budgetSpent: plannedBudget, fundAllocation: plannedFunds,
        matchedBills: 0, unmatchedBills: (state.bills || []).length,
        matchedDebts: 0, unmatchedDebts: (state.debts || []).length,
        matchedIncome: 0, unmatchedIncome: (state.incomeStreams || []).length,
        transactionActuals: txActuals,
        note: 'No current-period transactions are being used, so planned records drive cash flow.'
      };
    }
    if (mode === 'actual' || mode === 'average' || !currentMonthMode) {
      return {
        period, mode: mode === 'actual_remaining' ? 'period_average' : mode, useActuals: true,
        income: txActuals.incomeMonthly || plannedIncome,
        billsTotal: txActuals.billPaymentMonthly,
        standaloneDebtPayment: txActuals.debtPaymentMonthly,
        budgetSpent: txActuals.variableExpenseMonthly,
        fundAllocation: mode === 'actual' ? 0 : plannedFunds,
        matchedBills: matches.billMatches.size,
        unmatchedBills: Math.max(0, (state.bills || []).length - matches.billMatches.size),
        matchedDebts: matches.debtMatches.size,
        unmatchedDebts: 0,
        matchedIncome: matches.incomeMatches.size,
        unmatchedIncome: 0,
        transactionActuals: txActuals,
        note: 'Using period transactions monthlyized so a multi-month import does not count as one month.'
      };
    }
    const unmatchedIncome = (state.incomeStreams || []).filter(r => !matches.incomeMatches.has(r.id || r.name)).reduce((t, r) => t + number(r.netMonthly), 0);
    const unmatchedBills = (state.bills || []).filter(r => !matches.billMatches.has(r.id || r.name)).reduce((t, r) => t + number(r.amount), 0);
    const billNames = new Set((state.bills || []).map(b => String(b.name || '').trim().toLowerCase()));
    const standaloneDebts = (state.debts || []).filter(d => !billNames.has(String(d.name || '').trim().toLowerCase()));
    const unmatchedDebt = standaloneDebts.filter(r => !matches.debtMatches.has(r.id || r.name)).reduce((t, r) => t + number(r.minimumPayment), 0);
    return {
      period, mode: 'actual_remaining', useActuals: true,
      income: txActuals.incomeTotal + unmatchedIncome,
      billsTotal: txActuals.billPaymentTotal + unmatchedBills,
      standaloneDebtPayment: txActuals.debtPaymentTotal + unmatchedDebt,
      budgetSpent: txActuals.variableExpenseTotal || plannedBudget,
      fundAllocation: plannedFunds,
      matchedBills: matches.billMatches.size,
      unmatchedBills: (state.bills || []).length - matches.billMatches.size,
      matchedDebts: matches.debtMatches.size,
      unmatchedDebts: standaloneDebts.length - matches.debtMatches.size,
      matchedIncome: matches.incomeMatches.size,
      unmatchedIncome: (state.incomeStreams || []).length - matches.incomeMatches.size,
      transactionActuals: txActuals,
      note: 'Transactions are truth for posted activity; planned records fill only unmatched items for the selected month.'
    };
  }

  function budgetActualForCategory(categoryRow) {
    const actuals = transactionActuals();
    if (!actuals.hasTransactions) return number(categoryRow.spent);
    return number(actuals.byCategory[categoryRow.name || categoryRow.category] || 0);
  }

  function topMerchants(limit = 5) {
    const actuals = transactionActuals();
    return Object.entries(actuals.byMerchant)
      .map(([merchant, amount]) => ({ merchant, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, limit);
  }

  function transactionCategoryRows() {
    const actuals = transactionActuals();
    return Object.entries(actuals.byCategory)
      .map(([category, amount]) => ({ category, amount, pct: actuals.expenseTotal > 0 ? amount / actuals.expenseTotal * 100 : 0 }))
      .sort((a, b) => b.amount - a.amount);
  }

  function projectionSeries(kind = 'moderate', extraMonthlyContribution = 0) {
    const tsp = state.tsp || {};
    const startAge = number(state.profile.currentAge, 47);
    const endAge = number(tsp.projectionEndAge, 67);
    const salaryGrowth = number(tsp.salaryGrowthRate, 0.02);
    const returns = tsp.returns || {};
    const annualReturn = number(returns[kind], returns.moderate || 0.08);
    let salary = number(tsp.salary, 155000);
    let balance = number(tsp.currentBalance);
    const rows = [];
    for (let age = startAge; age <= endAge; age += 1) {
      const employee = number(tsp.employeeContributionAnnual) + number(tsp.catchUpAnnual) + extraMonthlyContribution * 12;
      const match = salary * number(tsp.agencyMatchPercent, 0.05);
      const contributions = employee + match;
      if (age !== startAge) {
        balance = balance * (1 + annualReturn) + contributions;
        salary *= (1 + salaryGrowth);
      }
      rows.push({ age, year: today.getFullYear() + (age - startAge), balance, contributions, salary });
    }
    return rows;
  }

  // Estimated TSP history, modeled backward from today's actual balance using the
  // same return/contribution assumptions the forward projection uses (contributions
  // de-grown by salary growth). Purpose: give the projection chart an earlier date
  // range so the "Now" marker lands inside the plot instead of pinned to the left
  // axis. This is clearly labeled as an estimate on the chart — it is context for
  // the curve's shape, not a record of actual past balances.
  function projectionHistorySeries(yearsBack = 6, kind = 'moderate') {
    const tsp = state.tsp || {};
    const startAge = number(state.profile.currentAge, 47);
    const returns = tsp.returns || {};
    const annualReturn = number(returns[kind], returns.moderate || 0.08);
    const salaryGrowth = number(tsp.salaryGrowthRate, 0.02);
    let balance = number(tsp.currentBalance);
    let salary = number(tsp.salary, 155000);
    const employeeNow = number(tsp.employeeContributionAnnual) + number(tsp.catchUpAnnual);
    const rows = [];
    for (let back = 1; back <= yearsBack; back += 1) {
      const priorSalary = salary / (1 + salaryGrowth);
      const priorEmployee = employeeNow / Math.pow(1 + salaryGrowth, back); // scale contributions with salary history
      const priorContrib = priorEmployee + priorSalary * number(tsp.agencyMatchPercent, 0.05);
      const prior = (balance - priorContrib) / (1 + annualReturn);
      if (!Number.isFinite(prior) || prior <= 0) break;
      balance = prior;
      salary = priorSalary;
      rows.unshift({
        age: startAge - back,
        year: today.getFullYear() - back,
        balance,
        estimated: true
      });
    }
    return rows;
  }

  function debtBalanceAfterMonths(debt, monthsFromNow, extraMonthly = 0) {
    const balance = number(debt.balance);
    if (balance <= 0) return 0;
    const payment = number(debt.minimumPayment) + extraMonthly;
    if (payment <= 0) return balance;
    const r = number(debt.apr) / 100 / 12;
    if (r <= 0) return Math.max(0, balance - payment * monthsFromNow);
    if (payment <= balance * r) return balance; // payment doesn't cover interest — won't amortize down
    const growth = Math.pow(1 + r, monthsFromNow);
    return Math.max(0, balance * growth - payment * ((growth - 1) / r));
  }

  function monthsToPayoff(debt, extraMonthly = 0) {
    const balance = number(debt.balance);
    if (balance <= 0) return 0;
    const payment = number(debt.minimumPayment) + extraMonthly;
    if (payment <= 0) return Infinity;
    const r = number(debt.apr) / 100 / 12;
    if (r <= 0) return balance / payment;
    if (payment <= balance * r) return Infinity;
    return Math.log(payment / (payment - balance * r)) / Math.log(1 + r);
  }

  function netWorthProjection(m) {
    const startAge = number(state.profile.currentAge, 47);
    const endAge = number(state.tsp.projectionEndAge, 67);
    const years = Math.max(1, Math.min(15, endAge - startAge));
    const tspRows = projectionSeries('moderate');
    const tspByYear = Object.fromEntries(tspRows.map(r => [r.year, r.balance]));
    const startYear = today.getFullYear();
    const nonTspAssets = (state.assets || []).filter(a => !(a.locked && a.syncSource === 'tsp'));
    const debts = state.debts || [];
    const rows = [];
    for (let i = 0; i <= years; i += 1) {
      const year = startYear + i;
      const monthsFromNow = i * 12;
      const otherAssets = nonTspAssets.reduce((t, a) => t + liveAssetValue(a) * Math.pow(1 + number(a.growthRate) / 100, i), 0);
      const tspVal = tspByYear[year] !== undefined ? tspByYear[year] : (tspRows.length ? tspRows[tspRows.length - 1].balance : m.tspBalance);
      const debtVal = debts.reduce((t, d) => t + debtBalanceAfterMonths(d, monthsFromNow), 0);
      rows.push({ year, netWorth: otherAssets + tspVal - debtVal, assets: otherAssets + tspVal, debt: debtVal });
    }
    return rows;
  }

  function recordNetWorthSnapshot(m) {
    const monthKey = new Date().toISOString().slice(0, 7);
    state.netWorthHistory = state.netWorthHistory || [];
    const existing = state.netWorthHistory.find(h => h.month === monthKey);
    if (existing) { existing.netWorth = m.netWorth; existing.ts = nowIso(); }
    else state.netWorthHistory.push({ month: monthKey, netWorth: m.netWorth, ts: nowIso() });
    state.netWorthHistory.sort((a, b) => a.month.localeCompare(b.month));
    if (state.netWorthHistory.length > 60) state.netWorthHistory = state.netWorthHistory.slice(-60);
  }

  function liveAssetValue(asset) {
    if (asset && asset.locked && asset.syncSource === 'tsp') return number(state.tsp.currentBalance);
    return number(asset && asset.value);
  }

  function debtsSecuredByAsset(assetId) {
    return (state.debts || []).filter(d => d.securedByAssetId === assetId);
  }

  function assetAllocationBreakdown() {
    const groups = {};
    (state.assets || []).forEach(a => {
      const key = a.category || 'Other';
      groups[key] = (groups[key] || 0) + liveAssetValue(a);
    });
    const total = Object.values(groups).reduce((t, v) => t + v, 0);
    return Object.entries(groups)
      .map(([category, value]) => ({ category, value, pct: total > 0 ? value / total * 100 : 0 }))
      .filter(g => g.value > 0)
      .sort((a, b) => b.value - a.value);
  }

  function spendingBreakdown(m) {
    const groups = {};
    (state.bills || []).forEach(b => {
      const key = b.category || 'Other';
      groups[key] = (groups[key] || 0) + number(b.amount);
    });
    (state.budgetCategories || []).forEach(b => {
      const key = b.name || 'Discretionary';
      groups[key] = (groups[key] || 0) + budgetActualForCategory(b);
    });
    const total = Object.values(groups).reduce((t, v) => t + v, 0) || (m.billsTotal + m.budgetSpent);
    return Object.entries(groups)
      .map(([label, value]) => ({ label, value, pct: total > 0 ? value / total * 100 : 0 }))
      .filter(g => g.value > 0)
      .sort((a, b) => b.value - a.value);
  }

  function equityRecords() {
    return (state.assets || []).map(asset => {
      const linkedDebts = debtsSecuredByAsset(asset.id);
      const debt = linkedDebts.reduce((t, d) => t + number(d.balance), 0);
      const value = liveAssetValue(asset);
      return { asset, linkedDebts, value, debt, equity: value - debt, equityRatio: value > 0 ? (value - debt) / value * 100 : 0 };
    });
  }

  function nextPurchaseGoal() {
    const purchases = (state.largePurchases || []).map(p => {
      const remaining = Math.max(0, number(p.cost) - number(p.saved));
      const months = monthsBetween(today, p.targetDate);
      const requiredMonthly = months > 0 ? remaining / months : remaining;
      return { ...p, remaining, months, requiredMonthly };
    }).sort((a, b) => new Date(a.targetDate) - new Date(b.targetDate));
    return purchases[0] || null;
  }

  function scoreHealth(m) {
    let score = 100;
    if (m.monthlySurplus < 0) score -= 25;
    if (m.emergencyMonths < 1) score -= 20;
    else if (m.emergencyMonths < 3) score -= 10;
    if (m.budgetOver > 0) score -= Math.min(15, m.budgetOver / 40);
    if (m.debtTotal > 0 && m.debtMinimum / Math.max(1, m.income) > 0.35) score -= 10;
    if (m.goalProgress < 30) score -= 5;
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  function recommendationActionState(id) {
    const actions = state.recommendationActions || {};
    return actions[id] || null;
  }

  function recommendationSuppressed(id) {
    const action = recommendationActionState(id);
    if (!action || action.status === 'accepted') return false;
    const at = new Date(action.at || 0).getTime();
    const ageDays = Number.isFinite(at) && at > 0 ? (today - at) / (1000 * 60 * 60 * 24) : 0;
    if (action.status === 'dismissed') return ageDays < 30;
    if (action.status === 'snoozed') return ageDays < 7;
    return false;
  }

  function recommendationStatusLabel(id) {
    const action = recommendationActionState(id);
    if (!action) return '';
    const label = action.status === 'accepted' ? 'Accepted' : action.status === 'dismissed' ? 'Dismissed' : action.status === 'snoozed' ? 'Snoozed' : action.status;
    return label + (action.at ? ' · ' + formatAuditTime(action.at) : '');
  }

  function makeRecommendation(config) {
    const sevScore = config.severity === 'bad' ? 90 : config.severity === 'warn' ? 65 : 35;
    const urgency = number(config.urgency, 0);
    const priority = Math.max(1, Math.min(100, Math.round(number(config.priority, sevScore + urgency))));
    return {
      id: config.id || idFromName(config.title || 'recommendation', 'reco'),
      severity: config.severity || 'warn',
      category: config.category || 'General',
      nodeId: config.nodeId || 'budget',
      title: config.title || 'Recommendation',
      impact: config.impact || '',
      body: config.body || '',
      why: config.why || config.body || '',
      nextAction: config.nextAction || 'Open the related workspace and review the source records before acting.',
      formula: config.formula || '',
      confidence: config.confidence || 'Medium',
      effort: config.effort || 'Medium',
      timeframe: config.timeframe || 'This month',
      priority,
      sourceSections: config.sourceSections || []
    };
  }

  function nextBestDollarRoutes(m = metrics()) {
    const monthly = Math.max(0, number(m.monthlySurplus));
    const routes = [];
    if (monthly <= 0) {
      return [{ label: 'Close cash-flow gap', amount: Math.abs(number(m.monthlySurplus)), nodeId: 'budget', reason: 'A deficit has to be resolved before surplus can be assigned.', priority: 100 }];
    }
    const expenseBase = m.billsTotal + m.standaloneDebtPayment + m.budgetSpent;
    const emergencyGap = Math.max(0, expenseBase * 3 - m.cashAssets);
    const highAprDebt = (state.debts || []).filter(d => number(d.apr) >= 10 && number(d.balance) > 0).sort((a, b) => number(b.apr) - number(a.apr))[0];
    const deferralLimit = number(state.tsp.annualLimit, 24500);
    const tspHeadroomAnnual = Math.max(0, deferralLimit - number(state.tsp.employeeContributionAnnual));
    const next = m.nextPurchase;
    let remaining = monthly;
    const push = (label, targetAmount, nodeId, reason, priority) => {
      if (remaining <= 0 || targetAmount <= 0) return;
      const amount = Math.min(remaining, targetAmount);
      routes.push({ label, amount, nodeId, reason, priority });
      remaining -= amount;
    };
    push('Emergency fund', Math.min(monthly * .5, emergencyGap / Math.max(1, Math.min(12, Math.ceil(emergencyGap / monthly)))), 'emergencyFund', 'Build toward 3 months of core expenses before taking on new obligations.', 95);
    if (highAprDebt) push(`High-APR debt · ${highAprDebt.name}`, monthly * .4, `node-debt-${highAprDebt.id}`, `${percent(number(highAprDebt.apr))} APR is a guaranteed avoided-interest return.`, 90);
    push('TSP deferral increase', Math.min(monthly * .35, tspHeadroomAnnual / 12), 'tspContrib', 'Use remaining elective-deferral headroom while preserving cash-flow safety.', 78);
    if (next) push(`Goal funding · ${next.name}`, Math.min(monthly * .25, next.requiredMonthly), 'purchaseGoals', 'Fund priority purchases intentionally instead of letting them become debt.', 62);
    if (remaining > 1) routes.push({ label: 'Flexible surplus reserve', amount: remaining, nodeId: 'surplus', reason: 'Keep a flexible buffer for seasonal expenses or additional investing.', priority: 40 });
    return routes.filter(r => r.amount > 0).sort((a, b) => b.priority - a.priority);
  }

  function recommendations(includeSuppressed = false) {
    const m = metrics();
    const recos = [];
    const add = cfg => recos.push(makeRecommendation(cfg));

    if (m.monthlySurplus < 0) {
      add({
        id: 'reco-cashflow-gap', severity: 'bad', category: 'Cash Flow', nodeId: 'budget',
        title: 'Close the monthly cash-flow gap', impact: currency(Math.abs(m.monthlySurplus)) + '/mo gap',
        body: 'Current modeled outflows exceed net income. Freeze large purchases and review variable spending until the gap is closed.',
        why: `Income is ${currency(m.income)} while modeled outflow is ${currency(m.monthlyOutflow)}.`,
        formula: 'Net income − bills − debt payments − budget spend − sinking funds',
        nextAction: 'Open Cash Flow, review the largest outflows, and move at least one spending or bill reduction into the Scenario Lab.',
        confidence: 'High', effort: 'Medium', timeframe: 'Immediately', priority: 98, sourceSections: ['incomeStreams', 'bills', 'budgetCategories', 'debts']
      });
    } else {
      const topRoute = nextBestDollarRoutes(m)[0];
      add({
        id: 'reco-route-surplus', severity: 'good', category: 'Next Best Dollar', nodeId: topRoute ? topRoute.nodeId : 'surplus',
        title: 'Assign the monthly surplus', impact: currency(m.monthlySurplus) + '/mo available',
        body: topRoute ? `Primary route: ${topRoute.label} at about ${currency(topRoute.amount)}/mo. Unassigned surplus tends to disappear.` : 'Assign surplus deliberately to emergency fund, debt, retirement, or goals.',
        why: `The model shows positive monthly cash flow after bills, debt payments, category spending, and sinking funds.`,
        formula: 'Available surplus = income − modeled outflows',
        nextAction: 'Use the Next Best Dollar plan, then save a scenario so the decision is traceable.',
        confidence: 'Medium', effort: 'Low', timeframe: 'This month', priority: 55, sourceSections: ['incomeStreams', 'bills', 'budgetCategories', 'discretionaryFunds']
      });
    }

    const overspent = (state.budgetCategories || []).filter(b => budgetActualForCategory(b) > number(b.limit)).sort((a, b) => (budgetActualForCategory(b) - number(b.limit)) - (number(a.spent) - number(a.limit)));
    if (overspent.length) {
      const top = overspent[0];
      const over = number(top.spent) - number(top.limit);
      add({
        id: 'reco-budget-' + String(top.id || top.name || 'overspend').replace(/[^a-z0-9]+/gi, '-').toLowerCase(), severity: 'warn', category: 'Budget', nodeId: 'discretionary',
        title: 'Correct spending limit breach', impact: currency(over) + ' over',
        body: `${top.name} is over limit. Lower the next month burn rate or move money from a lower-priority category.`,
        why: `${currency(number(top.spent))} spent against a ${currency(number(top.limit))} plan.`,
        formula: 'Category overage = actual spend − planned limit',
        nextAction: 'Open Budget, inspect the category, then create a watchlist or reduction scenario.',
        confidence: 'High', effort: 'Low', timeframe: 'Next 7 days', priority: Math.min(95, 70 + over / 50), sourceSections: ['budgetCategories']
      });
    }

    const highApr = (state.debts || []).filter(d => number(d.apr) >= 10 && number(d.balance) > 0).sort((a, b) => number(b.apr) - number(a.apr))[0];
    if (highApr) {
      add({
        id: 'reco-high-apr-' + String(highApr.id || highApr.name).replace(/[^a-z0-9]+/gi, '-').toLowerCase(), severity: 'bad', category: 'Debt', nodeId: `node-debt-${highApr.id}`,
        title: 'Prioritize high-interest debt', impact: percent(number(highApr.apr)) + ' APR',
        body: `Extra payments toward ${highApr.name} create a guaranteed return through avoided interest.`,
        why: `${highApr.name} has a ${currency(number(highApr.balance))} balance at ${percent(number(highApr.apr))} APR.`,
        formula: 'Avoided-interest return ≈ debt APR on every extra principal dollar',
        nextAction: 'Open Debt Center and compare avalanche vs snowball with an extra-payment scenario.',
        confidence: 'High', effort: 'Medium', timeframe: 'This month', priority: Math.min(100, 82 + number(highApr.apr)), sourceSections: ['debts']
      });
    }

    if (m.emergencyMonths < 3) {
      const expenseBase = m.billsTotal + m.standaloneDebtPayment + m.budgetSpent;
      const target = expenseBase * 3;
      const gap = Math.max(0, target - m.cashAssets);
      add({
        id: 'reco-emergency-fund', severity: m.emergencyMonths < 1 ? 'bad' : 'warn', category: 'Risk', nodeId: 'emergencyFund',
        title: 'Build emergency coverage', impact: m.emergencyMonths.toFixed(1) + ' months',
        body: `Build toward a 3-month minimum emergency target. Current estimated gap is ${currency(gap)}.`,
        why: `${currency(m.cashAssets)} liquid cash divided by ${currency(expenseBase)} monthly expense base equals ${m.emergencyMonths.toFixed(1)} months.`,
        formula: 'Emergency months = liquid cash ÷ monthly essential expense base',
        nextAction: 'Route part of monthly surplus to cash reserves before adding new major obligations.',
        confidence: 'Medium', effort: 'Medium', timeframe: '90 days', priority: m.emergencyMonths < 1 ? 94 : 78, sourceSections: ['assets', 'bills', 'budgetCategories']
      });
    }

    const staleBills = (state.bills || []).filter(b => {
      const reviewed = new Date(b.lastReviewed || '2020-01-01');
      return (today - reviewed) / (1000 * 60 * 60 * 24) > 270;
    });
    if (staleBills.length) {
      add({
        id: 'reco-stale-bills', severity: 'warn', category: 'Bills', nodeId: 'bills',
        title: 'Review stale bills', impact: staleBills.length + ' bills',
        body: 'Insurance, internet, cell phone, and subscriptions often have savings opportunities when reviewed annually.',
        why: `${staleBills.length} recurring bill record(s) have not been reviewed in the last 9 months.`,
        formula: 'Stale bill = lastReviewed older than 270 days or missing',
        nextAction: 'Open Data → Bills, refresh the last-reviewed dates, and mark negotiable services.',
        confidence: 'High', effort: 'Low', timeframe: '30 days', priority: 58, sourceSections: ['bills']
      });
    }

    const deferralLimit = number(state.tsp.annualLimit, 24500);
    const employeeAnnual = number(state.tsp.employeeContributionAnnual);
    if (employeeAnnual > deferralLimit) {
      add({
        id: 'reco-tsp-over-limit', severity: 'bad', category: 'Retirement', nodeId: 'tspContrib',
        title: 'Verify TSP contribution limit', impact: currency(employeeAnnual - deferralLimit) + ' over',
        body: 'Modeled regular contributions are above the configured elective deferral limit. Verify the limit and payroll settings.',
        why: `${currency(employeeAnnual)} annual employee contribution vs ${currency(deferralLimit)} configured annual limit.`,
        formula: 'Deferral headroom = configured annual limit − employee annual contribution',
        nextAction: 'Open Data → Profile and TSP assumptions and verify current-year contribution limits.',
        confidence: 'High', effort: 'Low', timeframe: 'Immediately', priority: 96, sourceSections: ['tsp']
      });
    } else if (employeeAnnual < deferralLimit) {
      add({
        id: 'reco-tsp-headroom', severity: 'warn', category: 'Retirement', nodeId: 'tspContrib',
        title: 'Use TSP deferral headroom intentionally', impact: currency(deferralLimit - employeeAnnual) + ' headroom',
        body: 'There is room to increase regular TSP contributions under the configured annual limit while preserving match pacing.',
        why: `${currency(deferralLimit - employeeAnnual)} annual elective-deferral headroom remains in the model.`,
        formula: 'Headroom = annual limit − modeled annual contribution',
        nextAction: 'Open Retirement or Scenarios and test a small monthly TSP increase before changing payroll.',
        confidence: 'Medium', effort: 'Low', timeframe: 'This pay cycle', priority: 63, sourceSections: ['tsp', 'allocation']
      });
    }

    const drift = (state.allocation || [])
      .map(a => ({ fund: a.fund, drift: number(a.current) - number(a.target) }))
      .filter(a => Math.abs(a.drift) >= 5)
      .sort((a, b) => Math.abs(b.drift) - Math.abs(a.drift));
    if (drift.length) {
      const top = drift[0];
      add({
        id: 'reco-allocation-drift', severity: 'warn', category: 'Retirement', nodeId: 'tspAsset',
        title: 'Review allocation drift', impact: `${top.fund} ${top.drift > 0 ? '+' : ''}${top.drift.toFixed(0)} pts`,
        body: `${drift.length} fund${drift.length === 1 ? ' is' : 's are'} 5+ points off target. Rebalancing restores the intended risk mix.`,
        why: `Largest drift is ${top.fund}: ${top.drift > 0 ? '+' : ''}${top.drift.toFixed(1)} percentage points from target.`,
        formula: 'Allocation drift = current percentage − target percentage',
        nextAction: 'Open Retirement → Allocation drift, then verify whether the target allocation still matches your plan.',
        confidence: 'Medium', effort: 'Low', timeframe: 'Monthly review', priority: 66, sourceSections: ['allocation']
      });
    }

    const next = m.nextPurchase;
    if (next && next.requiredMonthly > Math.max(0, m.monthlySurplus)) {
      add({
        id: 'reco-purchase-pressure', severity: 'warn', category: 'Goals', nodeId: 'purchaseGoals',
        title: 'Resolve large-purchase pressure', impact: currency(next.requiredMonthly) + '/mo needed',
        body: `${next.name} needs more monthly savings than current surplus supports. Delay, reduce scope, or fund from targeted cuts.`,
        why: `${next.name} has ${currency(next.remaining)} remaining over ${next.months} month(s), requiring ${currency(next.requiredMonthly)}/mo.`,
        formula: 'Required monthly savings = remaining cost ÷ months until target',
        nextAction: 'Open Goals or Scenarios and test a delay, reduced cost, or offsetting spending cut.',
        confidence: 'High', effort: 'Medium', timeframe: 'Before commitment', priority: 72, sourceSections: ['largePurchases']
      });
    }

    const issues = dataHealthIssues(m).filter(i => i.severity !== 'good');
    if (issues.length) {
      const bad = issues.filter(i => i.severity === 'bad').length;
      add({
        id: 'reco-data-health', severity: bad ? 'bad' : 'warn', category: 'Data Trust', nodeId: issues[0].nodeId || 'data',
        title: 'Fix data health issues', impact: issues.length + ' active',
        body: 'Financial recommendations are only as reliable as the records feeding them. Fix the highest-severity data health issues first.',
        why: `${issues.length} active data health item(s), including ${bad} blocking issue(s).`,
        formula: 'Recommendation confidence degrades when required fields are missing, stale, duplicated, or invalid.',
        nextAction: 'Open Settings → Data Health and use the linked source record fixes.',
        confidence: bad ? 'Low' : 'Medium', effort: 'Medium', timeframe: 'This week', priority: bad ? 99 : 70, sourceSections: ['data']
      });
    }

    return recos
      .sort((a, b) => b.priority - a.priority)
      .filter(r => includeSuppressed || !recommendationSuppressed(r.id))
      .slice(0, includeSuppressed ? 20 : 10);
  }

  function getTheme(themeId) {
    return THEMES.find(theme => theme.id === themeId) || THEMES[0];
  }

  function storedThemeId() {
    const saved = localStorage.getItem('aureon-theme');
    return THEMES.some(theme => theme.id === saved) ? saved : DEFAULT_THEME;
  }

  function applyTheme(themeId) {
    const theme = getTheme(themeId);
    document.documentElement.dataset.theme = theme.id;
    localStorage.setItem('aureon-theme', theme.id);
    const btn = $('#themeToggle');
    if (btn) {
      btn.dataset.theme = theme.id;
      btn.setAttribute('aria-label', `Theme: ${theme.label}. Click to switch theme.`);
      btn.setAttribute('title', `Theme: ${theme.label}`);
      btn.innerHTML = `<span class="theme-icon" aria-hidden="true">${theme.icon}</span><span class="theme-swatch" aria-hidden="true">${theme.colors.map(color => `<i style="background:${color}"></i>`).join('')}</span><span class="theme-label">${escapeHtml(theme.label)}</span>`;
    }
  }

  function nextThemeId() {
    const current = document.documentElement.dataset.theme || DEFAULT_THEME;
    const index = THEMES.findIndex(theme => theme.id === current);
    return THEMES[(index + 1 + THEMES.length) % THEMES.length].id;
  }

  function init() {
    applyTheme(storedThemeId());
    ensureMapOverlay();
    $$('.nav-tab[data-view], .nav-menu-item[data-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeNavMenus();
        showView(btn.dataset.view);
      });
    });
    $$('.nav-menu-trigger').forEach(btn => {
      btn.addEventListener('click', event => {
        event.stopPropagation();
        const group = btn.closest('.nav-group');
        const isOpen = group && group.classList.contains('open');
        closeNavMenus();
        if (group && !isOpen) {
          group.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
    document.addEventListener('click', event => {
      if (!event.target.closest('.nav-group')) closeNavMenus();
    });
    $('#themeToggle').addEventListener('click', () => applyTheme(nextThemeId()));
    document.addEventListener('change', event => {
      const period = event.target.closest && event.target.closest('[data-reporting-period]');
      if (period) {
        state.ui = state.ui || {};
        state.ui.reportingPeriod = period.value || 'current-month';
        saveState();
        renderAll();
        showDataStatus('Reporting period set to ' + selectedReportingPeriod().label);
        return;
      }
      const mode = event.target.closest && event.target.closest('[data-cashflow-mode]');
      if (mode) {
        state.ui = state.ui || {};
        state.ui.cashFlowMode = mode.value || 'actual_remaining';
        saveState();
        renderAll();
        showDataStatus('Cash-flow mode updated');
      }
    });
    renderAll();
  }

  function closeNavMenus() {
    $$('.nav-group.open').forEach(group => {
      group.classList.remove('open');
      const trigger = group.querySelector('.nav-menu-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    });
  }

  function showView(view) {
    if (!view) return;
    activeView = view;
    $$('.nav-tab[data-view], .nav-menu-item[data-view]').forEach(tab => tab.classList.toggle('active', tab.dataset.view === view));
    $$('.nav-group').forEach(group => {
      const hasActiveChild = !!group.querySelector(`.nav-menu-item[data-view="${view}"]`);
      const trigger = group.querySelector('.nav-menu-trigger');
      if (trigger) trigger.classList.toggle('active', hasActiveChild);
    });
    $$('.view').forEach(section => section.classList.toggle('active-view', section.id === view));
    renderView(view);
  }

  function renderView(view) {
    if (view === 'dashboard') renderDashboard();
    if (view === 'topology') renderTopology();
    if (view === 'cashflow') renderCashFlowWorkspace();
    if (view === 'budget') renderBudgetWorkspace();
    if (view === 'debt') renderDebtWorkspace();
    if (view === 'goals') renderGoalsWorkspace();
    if (view === 'retirement') renderRetirementWorkspace();
    if (view === 'forecast') renderForecastWorkspace();
    if (view === 'transactions') renderTransactionsWorkspace();
    if (view === 'data') renderDataEntry();
    if (view === 'planning') renderPlanning();
    if (view === 'coach') renderCoach();
    if (view === 'reports') renderReports();
    if (view === 'settings') renderSettingsWorkspace();
  }

  function renderAll() {
    renderDashboard();
    renderTopology();
    renderCashFlowWorkspace();
    renderBudgetWorkspace();
    renderDebtWorkspace();
    renderGoalsWorkspace();
    renderRetirementWorkspace();
    renderForecastWorkspace();
    renderTransactionsWorkspace();
    renderDataEntry();
    renderPlanning();
    renderCoach();
    renderReports();
    renderSettingsWorkspace();
  }

  const COMMAND_PANEL_LABELS = {
    kpiNetWorth: 'Net Worth', kpiCashFlow: 'Cash Flow', kpiTspGoal: 'TSP Goal', kpiEmergency: 'Emergency Fund', kpiDebtToIncome: 'Debt-to-Income',
    nextBestDollar: 'Next Best Dollar', topRecommendations: 'Top Recommendations', budgetPressure: 'Budget Pressure',
    netWorthTrend: 'Net Worth Trend', tspProjection: 'TSP Projection', tspMarket: 'TSP Market', cashFlowSummary: 'Cash Flow Summary',
    purchaseGoals: 'Purchase Goals', assetAllocation: 'Asset Allocation', spendingBreakdown: 'Spending Breakdown', equitySnapshot: 'Equity Snapshot'
  };

  function saveCommandLayout({ silent = false } = {}) {
    state.ui = state.ui || {};
    state.ui.commandLayout = normalizeCommandLayout(state.ui.commandLayout);
    state.ui.commandLayout.savedAt = new Date().toISOString();
    saveState();
    if (!silent) showDataStatus('Command layout saved · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  }

  function resetCommandLayout() {
    state.ui = state.ui || {};
    state.ui.commandLayout = normalizeCommandLayout({});
    saveCommandLayout({ silent: true });
    renderDashboard();
    showDataStatus('Command layout reset');
  }

  function resizeCommandPanel(panelId, size) {
    if (!commandPanelIsFlexible(panelId) || !userCanEdit()) return;
    state.ui = state.ui || {};
    state.ui.commandLayout = normalizeCommandLayout(state.ui.commandLayout);
    state.ui.commandLayout.sizes[panelId] = Math.max(1, Math.min(4, Number(size) || 1));
    saveCommandLayout({ silent: true });
    renderDashboard();
  }

  function moveCommandPanel(panelId, direction) {
    if (!commandPanelIsFlexible(panelId) || !userCanEdit()) return;
    state.ui = state.ui || {};
    const layout = state.ui.commandLayout = normalizeCommandLayout(state.ui.commandLayout);
    const flexOrder = layout.order.filter(commandPanelIsFlexible);
    const index = flexOrder.indexOf(panelId);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= flexOrder.length) return;
    const [item] = flexOrder.splice(index, 1);
    flexOrder.splice(next, 0, item);
    layout.order = COMMAND_PANEL_FIXED_IDS.concat(flexOrder);
    saveCommandLayout({ silent: true });
    renderDashboard();
  }

  function commandPanelControls(panelId, size) {
    if (!commandPanelIsFlexible(panelId) || !userCanEdit()) return '';
    const labels = { 1: '1×', 2: '2×', 3: '3×', 4: 'Full' };
    return `<div class="panel-controls no-print" aria-label="Panel controls for ${escapeHtml(COMMAND_PANEL_LABELS[panelId] || panelId)}">
      <span class="panel-drag-handle" title="Drag to reorder">⋮⋮</span>
      <button class="panel-control" data-panel-action="up" data-panel-id="${panelId}" title="Move left/up">↑</button>
      <button class="panel-control" data-panel-action="down" data-panel-id="${panelId}" title="Move right/down">↓</button>
      ${[1,2,3,4].map(n => `<button class="panel-control ${Number(size)===n?'active':''}" data-panel-action="size" data-size="${n}" data-panel-id="${panelId}" title="Resize to ${labels[n]}">${labels[n]}</button>`).join('')}
    </div>`;
  }

  function commandPanel(panelId, content, size) {
    const flexible = commandPanelIsFlexible(panelId);
    const draggable = flexible && userCanEdit() ? 'true' : 'false';
    return `<section class="command-panel size-${size} ${flexible ? 'is-flexible' : 'is-fixed'}" data-panel-id="${panelId}" data-layout-flex="${flexible ? 'true' : 'false'}" draggable="${draggable}">
      ${commandPanelControls(panelId, size)}
      ${content}
    </section>`;
  }

  function renderCommandPanel(panelId, m) {
    const goalYear = m.goalHit ? m.goalHit.year : 'Beyond plan';
    const dtiClass = m.debtToIncome > 36 ? 'negative' : m.debtToIncome > 20 ? 'warning' : 'positive';
    const panels = {
      kpiNetWorth: () => kpi('Net Worth', animatedNumber(m.netWorth, 'currency'), `${animatedNumber(m.assetTotal, 'currency')} assets · ${animatedNumber(m.debtTotal, 'currency')} debt`, '', 'assetsRoot'),
      kpiCashFlow: () => kpi('Monthly Cash Flow', animatedNumber(m.monthlySurplus, 'currency', m.monthlySurplus >= 0 ? 'positive' : 'negative'), `${animatedNumber(m.income, 'currency')} income · ${animatedNumber(m.monthlyOutflow, 'currency')} outflow`, '', 'budget'),
      kpiTspGoal: () => kpi('TSP Goal Progress', animatedNumber(m.goalProgress, 'percent'), `${animatedNumber(m.tspBalance, 'currency')} of ${animatedNumber(m.targetGoal, 'currency')} · Goal: ${goalYear}`, '', 'tspAsset'),
      kpiEmergency: () => kpi('Emergency Fund', animatedNumber(m.emergencyMonths, 'months', m.emergencyMonths >= 3 ? 'positive' : 'warning'), `${animatedNumber(m.cashAssets, 'currency')} liquid cash coverage`, '', 'emergencyFund'),
      kpiDebtToIncome: () => kpi('Debt-to-Income', animatedNumber(m.debtToIncome, 'percent', dtiClass), `${animatedNumber(m.debtMinimum, 'currency')}/mo debt of ${animatedNumber(m.grossIncome || m.income, 'currency')} gross`, '', 'debtPayments'),
      netWorthTrend: () => `<div class="card chart-card"><div class="card-header"><div><h3>Net worth trend</h3><p>Recorded history where available, then projected net worth, assets, and debt.</p></div><span class="tag">Today: ${currency(m.netWorth)}</span></div>${netWorthChart(m)}</div>`,
      tspProjection: () => `<div class="card chart-card"><div class="card-header"><div><h3>TSP projection curve</h3><p>Estimated history, current position, and the moderate scenario to planned retirement age.</p></div><span class="tag">Projected ${compactCurrency(m.targetGoal)}: ${goalYear}</span></div>${projectionChart(m.projections, m.targetGoal, projectionHistorySeries())}</div>`,
      tspMarket: () => `<div class="card chart-card" id="tspMarketCard"><div class="card-header"><div><h3>TSP fund performance</h3><p>Official TSP.gov share prices, with major market events marked.</p></div></div><p class="muted">Loading TSP market data…</p></div>`,
      cashFlowSummary: () => `<div class="card"><div class="card-header"><div><h3>Cash-flow summary</h3><p>Income split into bills, debt, discretionary spending, sinking funds, and surplus. Click a row for details.</p></div></div>${cashFlowBars(m)}</div>`,
      purchaseGoals: () => `<div class="card"><div class="card-header"><div><h3>Upcoming purchase goals</h3><p>Required monthly savings based on target date and saved amount. Click a row to open the Scenario Lab.</p></div></div>${purchaseSummaryTable()}</div>`,
      assetAllocation: () => `<div class="card"><div class="card-header"><div><h3>Asset allocation</h3><p>Household asset mix by category. Click a category for details.</p></div></div>${assetAllocationChart(m)}</div>`,
      spendingBreakdown: () => `<div class="card"><div class="card-header"><div><h3>Spending breakdown</h3><p>Monthly bills and discretionary spending by category. Click a row for details.</p></div></div>${spendingBreakdownBars(m)}</div>`,
      equitySnapshot: () => `<div class="card"><div class="card-header"><div><h3>Net worth and equity snapshot</h3><p>Assets linked to liabilities to show household equity. Click a row for details.</p></div></div>${equityTable(false)}</div>`,
      nextBestDollar: () => `<div class="card sentinel-mini"><div class="card-header"><div><h3>Next Best Dollar</h3><p>Aureon Sentinel routing plan for the next monthly surplus dollar.</p></div><span class="tag">v0.8</span></div>${nextBestDollarPanel(m)}</div>`,
      topRecommendations: () => `<div class="card"><div class="card-header"><div><h3>Top recommendations</h3><p>Prioritized, source-linked local rules from budget, debt, TSP, data health, and goals.</p></div></div>${recommendationList(recommendations().slice(0, 5), { dense: true })}</div>`,
      budgetPressure: () => `<div class="card"><div class="card-header"><div><h3>Budget pressure</h3><p>Current spending against limits.</p></div></div>${budgetPressureList()}</div>`
    };
    return panels[panelId] ? panels[panelId]() : '';
  }

  function wireCommandLayoutControls() {
    const root = $('#dashboard');
    if (!root) return;
    root.querySelectorAll('[data-panel-action]').forEach(btn => {
      btn.addEventListener('click', event => {
        event.stopPropagation();
        const id = btn.dataset.panelId;
        if (btn.dataset.panelAction === 'up') moveCommandPanel(id, -1);
        if (btn.dataset.panelAction === 'down') moveCommandPanel(id, 1);
        if (btn.dataset.panelAction === 'size') resizeCommandPanel(id, btn.dataset.size);
      });
    });
    const saveBtn = $('#saveCommandLayout');
    if (saveBtn) saveBtn.addEventListener('click', () => saveCommandLayout());
    const resetBtn = $('#resetCommandLayout');
    if (resetBtn) resetBtn.addEventListener('click', resetCommandLayout);

    let draggedId = '';
    root.querySelectorAll('.command-panel[data-layout-flex="true"]').forEach(panel => {
      panel.addEventListener('dragstart', event => {
        draggedId = panel.dataset.panelId;
        panel.classList.add('dragging');
        if (event.dataTransfer) event.dataTransfer.setData('text/plain', draggedId);
      });
      panel.addEventListener('dragend', () => panel.classList.remove('dragging'));
      panel.addEventListener('dragover', event => { if (userCanEdit()) event.preventDefault(); });
      panel.addEventListener('drop', event => {
        event.preventDefault();
        if (!userCanEdit()) return;
        const targetId = panel.dataset.panelId;
        const sourceId = (event.dataTransfer && event.dataTransfer.getData('text/plain')) || draggedId;
        if (!sourceId || sourceId === targetId || !commandPanelIsFlexible(sourceId) || !commandPanelIsFlexible(targetId)) return;
        const layout = state.ui.commandLayout = normalizeCommandLayout(state.ui.commandLayout);
        const flexOrder = layout.order.filter(commandPanelIsFlexible);
        const sourceIndex = flexOrder.indexOf(sourceId);
        const targetIndex = flexOrder.indexOf(targetId);
        if (sourceIndex < 0 || targetIndex < 0) return;
        const [item] = flexOrder.splice(sourceIndex, 1);
        flexOrder.splice(targetIndex, 0, item);
        layout.order = COMMAND_PANEL_FIXED_IDS.concat(flexOrder);
        saveCommandLayout({ silent: true });
        renderDashboard();
      });
    });
  }

  function renderDashboard() {
    const m = metrics();
    const health = scoreHealth(m);
    const healthClass = health >= 80 ? 'good' : health >= 65 ? 'warn' : 'bad';
    const goalYear = m.goalHit ? m.goalHit.year : 'Beyond plan';
    const dtiClass = m.debtToIncome > 36 ? 'negative' : m.debtToIncome > 20 ? 'warning' : 'positive';
    const d = $('#dashboard');
    const readOnly = !userCanEdit() ? `<div class="readonly-banner">View-Only mode: you can inspect drilldowns, reports, and source records, but changes are disabled by role policy.</div>` : '';
    d.innerHTML = `
      <div class="hero-row">
        <div>
          <div class="eyebrow">Command Center · Reconciled cash flow</div>
          <h2 id="dashboardTitle">Aureon Command Center</h2>
          <p>Transactions are now reconciled against planned income, bills, and debt payments so imported activity does not double-count the model. ${escapeHtml(m.reportingPeriod.label)} is active.</p>
          ${reportingControls({ compact: true })}
        </div>
        <div class="health-pill ${healthClass}">Financial Health Score · ${health}</div>
      </div>
      ${readOnly}

      <div class="grid kpi-grid">
        ${kpi('Net Worth', animatedNumber(m.netWorth, 'currency'), `${animatedNumber(m.assetTotal, 'currency')} assets · ${animatedNumber(m.debtTotal, 'currency')} debt`, '', 'assetsRoot')}
        ${kpi('Monthly Cash Flow', animatedNumber(m.monthlySurplus, 'currency', m.monthlySurplus >= 0 ? 'positive' : 'negative'), `${animatedNumber(m.income, 'currency')} income · ${animatedNumber(m.monthlyOutflow, 'currency')} outflow`, '', 'budget')}
        ${kpi('TSP Goal Progress', animatedNumber(m.goalProgress, 'percent'), `${animatedNumber(m.tspBalance, 'currency')} of ${animatedNumber(m.targetGoal, 'currency')} · Goal: ${goalYear}`, '', 'tspAsset')}
        ${kpi('Emergency Fund', animatedNumber(m.emergencyMonths, 'months', m.emergencyMonths >= 3 ? 'positive' : 'warning'), `${animatedNumber(m.cashAssets, 'currency')} liquid cash coverage`, '', 'emergencyFund')}
        ${kpi('Debt-to-Income', animatedNumber(m.debtToIncome, 'percent', dtiClass), `${animatedNumber(m.debtMinimum, 'currency')}/mo debt of ${animatedNumber(m.grossIncome || m.income, 'currency')} gross`, '', 'debtPayments')}
      </div>

      <div class="grid main-layout" style="margin-top:16px;">
        <div class="grid">
          <div class="card chart-card">
            <div class="card-header">
              <div><h3>Net worth trend</h3><p>Recorded history where available, then projected net worth, assets, and debt.</p></div>
              <span class="tag">Today: ${currency(m.netWorth)}</span>
            </div>
            ${netWorthChart(m)}
          </div>
          <div class="card chart-card">
            <div class="card-header">
              <div><h3>TSP projection curve</h3><p>Estimated history, current position, and the moderate scenario to planned retirement age.</p></div>
              <span class="tag">Projected ${compactCurrency(m.targetGoal)}: ${goalYear}</span>
            </div>
            ${projectionChart(m.projections, m.targetGoal, projectionHistorySeries())}
          </div>
          <div class="card chart-card" id="tspMarketCard">
            <div class="card-header">
              <div><h3>TSP fund performance</h3><p>Official TSP.gov share prices, with major market events marked.</p></div>
            </div>
            <p class="muted">Loading TSP market data…</p>
          </div>
          <div class="grid two-col">
            <div class="card">
              <div class="card-header"><div><h3>Cash-flow summary</h3><p>Income split into bills, debt, discretionary spending, sinking funds, and surplus. Click a row for details.</p></div></div>
              ${cashFlowBars(m)}
            </div>
            <div class="card">
              <div class="card-header"><div><h3>Upcoming purchase goals</h3><p>Required monthly savings based on target date and saved amount. Click a row to open the Scenario Lab.</p></div></div>
              ${purchaseSummaryTable()}
            </div>
          </div>
          <div class="grid two-col">
            <div class="card">
              <div class="card-header"><div><h3>Asset allocation</h3><p>Household asset mix by category. Click a category for details.</p></div></div>
              ${assetAllocationChart(m)}
            </div>
            <div class="card">
              <div class="card-header"><div><h3>Spending breakdown</h3><p>Monthly bills and discretionary spending by category. Click a row for details.</p></div></div>
              ${spendingBreakdownBars(m)}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><div><h3>Net worth and equity snapshot</h3><p>Assets linked to liabilities to show household equity. Click a row for details.</p></div></div>
            ${equityTable(false)}
          </div>
        </div>

        <aside class="grid">
          <div class="card sentinel-mini">
            <div class="card-header"><div><h3>Next Best Dollar</h3><p>Aureon Sentinel routing plan for the next monthly surplus dollar.</p></div><span class="tag">v0.8</span></div>
            ${nextBestDollarPanel(m)}
          </div>
          <div class="card">
            <div class="card-header"><div><h3>Top recommendations</h3><p>Prioritized, source-linked local rules from budget, debt, TSP, data health, and goals.</p></div></div>
            ${recommendationList(recommendations().slice(0, 5), { dense: true })}
          </div>
          <div class="card">
            <div class="card-header"><div><h3>Budget pressure</h3><p>Current spending against limits.</p></div></div>
            ${budgetPressureList()}
          </div>
        </aside>
      </div>
    `;
    scheduleDashboardAnimations();
    loadTspMarketCard();
  }

  async function loadTspMarketCard() {
    const card = $('#tspMarketCard');
    if (!card) return;
    const market = await fetchTspMarketData();
    // Guard against the user having navigated away (or dashboard re-rendered)
    // while the fetch was in flight.
    const stillPresent = $('#tspMarketCard');
    if (!stillPresent) return;
    const body = market
      ? tspMarketChart(market)
      : '<p class="muted">Could not load TSP market data (requires the database backend — see README). Local-only mode shows this section as unavailable.</p>';
    stillPresent.innerHTML = `<div class="card-header"><div><h3>TSP fund performance</h3><p>Official TSP.gov share prices, with major market events marked.</p></div></div>${body}`;
  }

  function kpi(label, valueHtml, metaHtml, stateClass = '', nodeId = null) {
    const linkAttrs = nodeId ? ` data-node-id="${escapeHtml(nodeId)}" tabindex="0" role="button" aria-label="${escapeHtml(label)} — view details"` : '';
    const linkClass = nodeId ? ' kpi-linked' : '';
    return `<div class="card kpi refresh-card${linkClass}"${linkAttrs}><div class="kpi-label">${escapeHtml(label)}</div><div class="kpi-value ${stateClass}">${valueHtml}</div><div class="kpi-meta">${metaHtml}</div>${nodeId ? '<span class="kpi-link-hint">View details →</span>' : ''}</div>`;
  }

  function scheduleDashboardAnimations() {
    const dashboard = $('#dashboard');
    if (!dashboard) return;

    if (dashboardAnimationsRan) {
      setDashboardFinalValues(dashboard);
      return;
    }

    dashboardAnimationsRan = true;
    dashboard.classList.add('dashboard-refresh');
    requestAnimationFrame(() => {
      animateDashboardNumbers(dashboard);
      animateDashboardBars(dashboard);
      animateDashboardChart(dashboard);
      window.setTimeout(() => {
        finalizeDashboardChart(dashboard);
        dashboard.classList.remove('dashboard-refresh');
      }, 1500);
    });
  }

  function setDashboardFinalValues(root) {
    $$('[data-animate-number]', root).forEach(el => {
      el.textContent = formatAnimatedValue(number(el.dataset.value), el.dataset.format);
    });
    $$('[data-animate-bar]', root).forEach(el => {
      el.style.width = number(el.dataset.width) + '%';
    });
    finalizeDashboardChart(root);
  }

  function animateDashboardNumbers(root) {
    $$('[data-animate-number]', root).forEach((el, index) => {
      const target = number(el.dataset.value);
      const format = el.dataset.format || 'currency';
      const duration = 760 + Math.min(260, index * 14);
      const startTime = performance.now();
      const easeOut = t => 1 - Math.pow(1 - t, 3);
      const step = now => {
        const t = Math.min(1, (now - startTime) / duration);
        const value = target * easeOut(t);
        el.textContent = formatAnimatedValue(value, format);
        if (t < 1) requestAnimationFrame(step);
        else el.textContent = formatAnimatedValue(target, format);
      };
      el.textContent = formatAnimatedValue(0, format);
      requestAnimationFrame(step);
    });
  }

  function animateDashboardBars(root) {
    $$('[data-animate-bar]', root).forEach((el, index) => {
      const target = number(el.dataset.width);
      el.style.width = '0%';
      window.setTimeout(() => {
        el.style.width = target + '%';
      }, 80 + index * 45);
    });
  }

  function animateDashboardChart(root) {
    const line = $('.chart-line-animated', root);
    const areaClip = $('.chart-area-clip-rect', root);
    const runner = $('.chart-current-runner', root);

    if (line && typeof line.getTotalLength === 'function') {
      const len = line.getTotalLength();
      line.style.transition = 'none';
      line.style.opacity = '1';
      line.style.strokeDasharray = String(len);
      line.style.strokeDashoffset = String(len);
      line.getBoundingClientRect();
      requestAnimationFrame(() => {
        line.style.transition = 'stroke-dashoffset 1180ms cubic-bezier(.18,.95,.22,1)';
        line.style.strokeDashoffset = '0';
      });
    }

    if (areaClip) {
      const fullWidth = number(areaClip.dataset.fullWidth);
      areaClip.setAttribute('width', '0');
      animateSvgAttribute(areaClip, 'width', 0, fullWidth, 1120, 140);
    }

    if (runner) {
      const sx = number(runner.dataset.startX);
      const sy = number(runner.dataset.startY);
      const ex = number(runner.dataset.endX);
      const ey = number(runner.dataset.endY);
      runner.classList.remove('is-live');
      runner.style.opacity = '1';
      runner.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
      animateSvgTransform(runner, sx, sy, ex, ey, 1050, 220, () => {
        runner.classList.add('is-live');
      });
    }
  }

  function animateSvgAttribute(el, attr, from, to, duration = 1000, delay = 0) {
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const startAt = performance.now() + delay;
    function step(now) {
      if (now < startAt) {
        requestAnimationFrame(step);
        return;
      }
      const t = Math.min(1, (now - startAt) / duration);
      const value = from + (to - from) * easeOut(t);
      el.setAttribute(attr, value.toFixed(1));
      if (t < 1) requestAnimationFrame(step);
      else el.setAttribute(attr, String(to));
    }
    requestAnimationFrame(step);
  }

  function animateSvgTransform(el, sx, sy, ex, ey, duration = 1000, delay = 0, done) {
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const startAt = performance.now() + delay;
    function step(now) {
      if (now < startAt) {
        requestAnimationFrame(step);
        return;
      }
      const t = Math.min(1, (now - startAt) / duration);
      const e = easeOut(t);
      const x = sx + (ex - sx) * e;
      const y = sy + (ey - sy) * e;
      el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      if (t < 1) requestAnimationFrame(step);
      else {
        el.setAttribute('transform', `translate(${ex.toFixed(1)} ${ey.toFixed(1)})`);
        if (done) done();
      }
    }
    requestAnimationFrame(step);
  }

  function finalizeDashboardChart(root) {
    const runner = $('.chart-current-runner', root);
    if (runner) {
      const ex = number(runner.dataset.endX);
      const ey = number(runner.dataset.endY);
      runner.setAttribute('transform', `translate(${ex.toFixed(1)} ${ey.toFixed(1)})`);
      runner.style.opacity = '1';
      runner.classList.add('is-live');
    }
    const line = $('.chart-line-animated', root);
    if (line) {
      line.style.transition = 'none';
      line.style.opacity = '1';
      line.style.strokeDasharray = 'none';
      line.style.strokeDashoffset = '0';
    }
    const areaClip = $('.chart-area-clip-rect', root);
    if (areaClip) {
      areaClip.setAttribute('width', String(number(areaClip.dataset.fullWidth)));
    }
    const area = $('.chart-area', root);
    if (area) {
      area.style.opacity = '.96';
      area.style.transform = 'none';
    }
  }

  function projectionChart(rows, target, historyRows = []) {
    if (!rows.length) return '<p class="muted">No projection data. Set a current balance and ages under Data → Profile and TSP assumptions.</p>';
    const w = 880;
    const h = 270;
    const pad = 40;
    // Cap estimated history at ~35% of the horizontal span so the forward
    // projection always dominates the chart while "Now" still lands inside it.
    const maxHistoryYears = Math.max(0, Math.round((rows[rows.length - 1].year - rows[0].year) * 0.55));
    const history = (historyRows || []).slice(-Math.min(historyRows.length, maxHistoryYears));
    const combined = [...history, ...rows];
    const maxY = Math.max(target * 1.08, ...combined.map(r => r.balance)) || 1;
    const minYear = combined[0].year;
    const maxYear = combined[combined.length - 1].year;
    const x = year => pad + (year - minYear) / Math.max(1, (maxYear - minYear)) * (w - pad * 2);
    const y = balance => h - pad - balance / maxY * (h - pad * 2);
    const coords = rows.map(r => ({ year: r.year, age: r.age, balance: r.balance, x: x(r.year), y: y(r.balance) }));
    const histCoords = history.map(r => ({ year: r.year, age: r.age, balance: r.balance, x: x(r.year), y: y(r.balance) }));
    const linePath = coords.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    // History line connects into the projection's first vertex so the curve is continuous.
    const histLinePath = histCoords.length
      ? [...histCoords, coords[0]].map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      : '';
    const areaPath = `M ${coords[0].x.toFixed(1)} ${h-pad} L ${coords.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ')} L ${(w-pad).toFixed(1)} ${h-pad} Z`;
    const targetY = y(target);
    // "current" is always coords[0]: the first row of the projection is this-year's actual
    // balance at the household's current age, so it always sits exactly on the curve's
    // starting vertex (same x/y used to draw the line's "M" point) — never off-slope.
    // With the estimated-history segment to its left, that vertex now lands inside the
    // plot instead of being pinned to the left axis.
    const current = coords[0];
    const progressRatio = Math.min(1, Math.max(0, current.balance / target));
    const labelText = `Now · ${currency(current.balance)} · ${percent(progressRatio * 100)} to ${compactCurrency(target)}`;
    const labelWidth = Math.round(Math.min(360, 26 + labelText.length * 6.4));
    const labelBelow = current.y < 46;
    let labelX = current.x + 16;
    if (labelX + labelWidth > w - pad) labelX = w - pad - labelWidth;
    if (labelX < pad) labelX = pad;
    const labelY = labelBelow ? current.y + 14 : Math.max(pad - 6, current.y - 34);
    const goalLabelText = `Goal · ${compactCurrency(target)}`;
    const goalLabelWidth = Math.round(26 + goalLabelText.length * 6.6);
    const goalLabelBelowLine = targetY < pad + 16;
    const goalLabelY = goalLabelBelowLine ? targetY + 8 : targetY - 30;
    const clipId = `areaClip${Math.random().toString(36).slice(2, 8)}`;
    const labelYears = combined.filter((_, i) => i % 3 === 0 || i === combined.length - 1);
    const labels = labelYears.map(r => `<text x="${x(r.year)}" y="${h - 10}" text-anchor="middle" class="chart-label">${r.year}</text>`).join('');
    const historyZoneLabel = histCoords.length >= 2
      ? `<text x="${((histCoords[0].x + current.x) / 2).toFixed(1)}" y="${pad + 14}" text-anchor="middle" class="chart-label chart-history-label">estimated history</text>`
      : '';
    return `
      <svg class="svg-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="TSP projection chart with estimated history before today and projected growth after">
        <defs>
          <clipPath id="${clipId}">
            <rect class="chart-area-clip-rect" data-full-width="${w - pad * 2}" x="${pad}" y="0" width="${w - pad * 2}" height="${h}" />
          </clipPath>
        </defs>
        <line class="chart-axis" x1="${pad}" y1="${h-pad}" x2="${w-pad}" y2="${h-pad}" />
        <line class="chart-axis" x1="${pad}" y1="${pad}" x2="${pad}" y2="${h-pad}" />
        <path class="chart-area" d="${areaPath}" clip-path="url(#${clipId})" />
        <line class="chart-goal-line" x1="${pad}" y1="${targetY.toFixed(1)}" x2="${w-pad}" y2="${targetY.toFixed(1)}" stroke-dasharray="9 6" />
        ${histLinePath ? `<path class="chart-line chart-line-history" d="${histLinePath}" stroke-dasharray="2 6" />` : ''}
        ${historyZoneLabel}
        <path class="chart-line chart-line-animated" d="${linePath}" />
        ${histCoords.map(p => `<circle class="chart-point chart-point-history" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.6"><title>Age ${p.age} · ${p.year}: ~${currency(p.balance)} (estimated from current assumptions)</title></circle>`).join('')}
        ${coords.map((p, i) => `<circle class="chart-point" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2" style="--point-delay:${(0.34 + i * 0.035).toFixed(2)}s"><title>Age ${p.age} · ${p.year}: ${currency(p.balance)}</title></circle>`).join('')}
        <g class="chart-goal-label-group" transform="translate(${(w - pad - goalLabelWidth).toFixed(1)} ${goalLabelY.toFixed(1)})">
          <rect class="chart-goal-label-bg" x="0" y="0" width="${goalLabelWidth}" height="22" rx="11"></rect>
          <text x="11" y="15" text-anchor="start" class="chart-label chart-goal-label">${goalLabelText}</text>
        </g>
        <line class="chart-current-guide" x1="${current.x.toFixed(1)}" y1="${current.y.toFixed(1)}" x2="${current.x.toFixed(1)}" y2="${(h-pad).toFixed(1)}" stroke-dasharray="3 4" />
        <g class="chart-current-runner" data-start-x="${pad.toFixed(1)}" data-start-y="${(h-pad).toFixed(1)}" data-end-x="${current.x.toFixed(1)}" data-end-y="${current.y.toFixed(1)}" transform="translate(${current.x.toFixed(1)} ${current.y.toFixed(1)})">
          <circle class="chart-current-ping" cx="0" cy="0" r="9"></circle>
          <circle class="chart-current-ping chart-current-ping-delay" cx="0" cy="0" r="9"></circle>
          <circle class="chart-current-dot" cx="0" cy="0" r="7"><title>Now · Age ${current.age} · ${current.year}: ${currency(current.balance)} · ${percent(progressRatio * 100)} to goal</title></circle>
        </g>
        <g class="chart-current-label-group" transform="translate(${labelX.toFixed(1)} ${labelY.toFixed(1)})">
          <rect class="chart-current-label-bg" x="0" y="0" width="${labelWidth}" height="22" rx="11"></rect>
          <text x="11" y="15" text-anchor="start" class="chart-label chart-current-label">${labelText}</text>
        </g>
        ${labels}
        <text x="${pad}" y="22" class="chart-label">${compactCurrency(maxY)}</text>
        <text x="${pad}" y="${h-pad-6}" class="chart-label">$0</text>
      </svg>
      ${histCoords.length ? `<p class="editor-note" style="margin-top:6px;">Left of the “Now” marker: balance history estimated backward from today's actual balance using your current return and contribution assumptions — context for the curve, not a record. Right of it: the moderate-scenario projection.</p>` : ''}`;
  }

  const ALLOCATION_COLORS = ['var(--primary)', 'var(--accent)', 'var(--info)', 'var(--good)', 'var(--warn)', 'var(--bad)'];

  function netWorthChart(m) {
    const rows = netWorthProjection(m);
    if (rows.length < 2) return '<p class="muted">Add at least one asset or debt (Data → Assets / Debt Accounts) to build a net worth trend.</p>';
    const w = 880, h = 240, pad = 40;
    const currentYear = today.getFullYear();
    const currentMonthKey = today.toISOString().slice(0, 7);
    // Real recorded snapshots (logged on every save) strictly before this month —
    // the "actual" segment. This month / today is represented by the live number.
    const history = (state.netWorthHistory || [])
      .filter(hh => hh.month && hh.month < currentMonthKey && Number.isFinite(Number(hh.netWorth)))
      .map(hh => ({ t: monthKeyToTime(hh.month), label: hh.month, netWorth: number(hh.netWorth), actual: true }));
    const projPoints = rows.map(r => ({ t: new Date(r.year, 6, 1).getTime(), label: String(r.year), netWorth: r.netWorth, assets: r.assets, debt: r.debt }));
    projPoints[0] = { ...projPoints[0], t: today.getTime(), label: 'Today' };
    const all = [...history, ...projPoints];
    const values = all.map(p => p.netWorth).concat(projPoints.map(p => p.assets), projPoints.map(p => -p.debt));
    const minVal = Math.min(0, ...values);
    const maxVal = Math.max(...values, 1) * 1.08;
    const range = Math.max(1, maxVal - minVal);
    const minT = all[0].t, maxT = all[all.length - 1].t;
    const x = t => pad + (t - minT) / Math.max(1, (maxT - minT)) * (w - pad * 2);
    const y = val => h - pad - (val - minVal) / range * (h - pad * 2);
    const histCoords = history.map(p => ({ ...p, x: x(p.t), y: y(p.netWorth) }));
    const projCoords = projPoints.map(p => ({ ...p, x: x(p.t), y: y(p.netWorth) }));
    const current = projCoords[0];
    const histLine = histCoords.length
      ? [...histCoords, current].map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      : '';
    const projLine = projCoords.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const assetsLine = projCoords.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${y(p.assets).toFixed(1)}`).join(' ');
    const debtLine = projCoords.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${y(-p.debt).toFixed(1)}`).join(' ');
    const zeroY = y(0);
    const areaPath = `M ${current.x.toFixed(1)} ${zeroY.toFixed(1)} L ${projCoords.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ')} L ${(w-pad).toFixed(1)} ${zeroY.toFixed(1)} Z`;
    // Horizontal gridlines at quarter steps with dollar labels — the old chart only labeled the max.
    const gridSteps = [0.25, 0.5, 0.75, 1].map(f => minVal + range * f);
    const grid = gridSteps.map(v => `<g><line class="chart-grid-line" x1="${pad}" y1="${y(v).toFixed(1)}" x2="${w-pad}" y2="${y(v).toFixed(1)}" /><text x="${pad + 2}" y="${(y(v) - 4).toFixed(1)}" class="chart-label chart-grid-label">${compactCurrency(v)}</text></g>`).join('');
    const yearLabels = projCoords.filter((_, i) => i > 0 && i % Math.max(1, Math.ceil(projCoords.length / 6)) === 0).map(p => `<text x="${p.x.toFixed(1)}" y="${h - 10}" text-anchor="middle" class="chart-label">${p.label}</text>`).join('');
    const histStartLabel = histCoords.length ? `<text x="${histCoords[0].x.toFixed(1)}" y="${h - 10}" text-anchor="middle" class="chart-label">${histCoords[0].label}</text>` : '';
    const labelText = `Today · ${currency(current.netWorth)}`;
    const labelWidth = Math.round(Math.min(320, 24 + labelText.length * 6.3));
    let labelX = current.x + 14;
    if (labelX + labelWidth > w - pad) labelX = w - pad - labelWidth;
    if (labelX < pad) labelX = pad;
    const labelY = current.y < pad + 30 ? current.y + 16 : current.y - 30;
    const legend = `
      <div class="donut-legend" style="flex-direction:row;flex-wrap:wrap;gap:14px;margin-top:8px;">
        ${histCoords.length ? '<span class="donut-legend-item" style="cursor:default;"><span class="donut-dot" style="background:var(--good)"></span><span class="donut-legend-label">Recorded net worth (actual)</span></span>' : ''}
        <span class="donut-legend-item" style="cursor:default;"><span class="donut-dot" style="background:var(--accent)"></span><span class="donut-legend-label">Projected net worth</span></span>
        <span class="donut-legend-item" style="cursor:default;"><span class="donut-dot" style="background:var(--primary)"></span><span class="donut-legend-label">Projected assets</span></span>
        <span class="donut-legend-item" style="cursor:default;"><span class="donut-dot" style="background:var(--bad)"></span><span class="donut-legend-label">Projected debt (below zero)</span></span>
      </div>`;
    return `<svg class="svg-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Net worth trend: recorded history where available, then projected net worth, assets, and debt">
      <line class="chart-axis" x1="${pad}" y1="${zeroY.toFixed(1)}" x2="${w-pad}" y2="${zeroY.toFixed(1)}" />
      <line class="chart-axis" x1="${pad}" y1="${pad}" x2="${pad}" y2="${h-pad}" />
      ${grid}
      <path class="chart-area alt-area" d="${areaPath}"></path>
      <path class="chart-line chart-line-assets" d="${assetsLine}" stroke-dasharray="1 5"></path>
      <path class="chart-line chart-line-debt" d="${debtLine}" stroke-dasharray="1 5"></path>
      ${histLine ? `<path class="chart-line chart-line-networth-history" d="${histLine}"></path>` : ''}
      <path class="chart-line alt" d="${projLine}"></path>
      ${histCoords.map(p => `<circle class="chart-point chart-point-actual" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2"><title>${p.label} (recorded): ${currency(p.netWorth)}</title></circle>`).join('')}
      ${projCoords.map(p => `<circle class="chart-point alt-point" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3"><title>${p.label}: ${currency(p.netWorth)} net · ${currency(p.assets)} assets · ${currency(p.debt)} debt</title></circle>`).join('')}
      <line class="chart-current-guide" x1="${current.x.toFixed(1)}" y1="${current.y.toFixed(1)}" x2="${current.x.toFixed(1)}" y2="${(h-pad).toFixed(1)}" stroke-dasharray="3 4" />
      <circle class="chart-current-dot" cx="${current.x.toFixed(1)}" cy="${current.y.toFixed(1)}" r="6"></circle>
      <g transform="translate(${labelX.toFixed(1)} ${labelY.toFixed(1)})">
        <rect class="chart-current-label-bg" x="0" y="0" width="${labelWidth}" height="22" rx="11"></rect>
        <text x="10" y="15" class="chart-label chart-current-label">${labelText}</text>
      </g>
      ${histStartLabel}${yearLabels}
    </svg>
    ${legend}
    <p class="editor-note" style="margin-top:6px;">Solid line left of “Today” = real snapshots recorded each time you save data (builds up over months of use). Right of it = projection from TSP growth assumptions, per-asset growth rates (Data → Assets), and real debt amortization — a model, not a guarantee.</p>`;
  }

  function monthKeyToTime(monthKey) {
    const [yy, mm] = String(monthKey).split('-').map(Number);
    return new Date(yy || today.getFullYear(), (mm || 1) - 1, 15).getTime();
  }

  function assetAllocationChart(m) {
    const groups = assetAllocationBreakdown();
    if (!groups.length) return '<p class="muted">No assets entered.</p>';
    let cursor = 0;
    const stops = groups.map((g, i) => {
      const start = cursor;
      cursor += g.pct;
      return `${ALLOCATION_COLORS[i % ALLOCATION_COLORS.length]} ${start.toFixed(2)}% ${cursor.toFixed(2)}%`;
    }).join(', ');
    const legend = groups.map((g, i) => `<div class="donut-legend-item" data-nav-view="data" data-nav-section="assets" tabindex="0"><span class="donut-dot" style="background:${ALLOCATION_COLORS[i % ALLOCATION_COLORS.length]}"></span><span class="donut-legend-label">${escapeHtml(g.category)}</span><span class="donut-legend-value">${currency(g.value)} · ${percent(g.pct)}</span></div>`).join('');
    return `<div class="donut-wrap">
      <div class="donut-chart" style="background: conic-gradient(${stops});"><div class="donut-hole"><div class="donut-hole-label">Total assets</div><div class="donut-hole-value">${currency(m.assetTotal)}</div></div></div>
      <div class="donut-legend">${legend}</div>
    </div>`;
  }

  function spendingBreakdownBars(m) {
    const groups = spendingBreakdown(m);
    if (!groups.length) return '<p class="muted">No bills or budget spending entered.</p>';
    const max = Math.max(...groups.map(g => g.value), 1);
    return `<div class="progress-wrap">${groups.slice(0, 8).map(g => {
      const pct = Math.min(100, g.value / max * 100);
      return `<div class="progress-row-link" data-nav-view="data" data-nav-section="bills" tabindex="0"><div class="progress-row"><span>${escapeHtml(g.label)}</span><span>${currency(g.value)}</span></div><div class="progress">${progressFill(pct)}</div></div>`;
    }).join('')}</div>
    <div class="editor-note" style="margin-top:8px;">Bills total ${currency(m.billsTotal)} + budget spend ${currency(m.budgetSpent)} = ${currency(m.billsTotal + m.budgetSpent)}/month.</div>`;
  }
  function cashFlowBars(m) {
    const rows = [
      ['Income', m.income, m.income, 'good', 'income'],
      ['Bills', m.billsTotal, m.income, '', 'bills'],
      ['Debt payments', m.standaloneDebtPayment, m.income, 'warn', 'debtPayments'],
      ['Budget spend', m.budgetSpent, m.income, 'warn', 'discretionary'],
      ['Sinking funds', m.fundAllocation, m.income, '', 'funds'],
      ['Surplus', Math.max(0, m.monthlySurplus), m.income, m.monthlySurplus >= 0 ? 'good' : 'bad', 'surplus']
    ];
    return `<div class="progress-wrap">${rows.map(([label, value, denom, cls, nodeId]) => {
      const pct = denom ? Math.min(100, value / denom * 100) : 0;
      return `<div class="progress-row-link" data-node-id="${nodeId}"><div class="progress-row"><span>${label}</span><span>${animatedNumber(value, 'currency')}</span></div><div class="progress ${cls}">${progressFill(pct)}</div></div>`;
    }).join('')}</div>`;
  }

  function budgetPressureList() {
    return `<div class="progress-wrap">${(state.budgetCategories || []).map(b => {
      const limit = number(b.limit);
      const spent = budgetActualForCategory(b);
      const pct = limit > 0 ? Math.min(140, spent / limit * 100) : 0;
      const cls = pct > 110 ? 'bad' : pct > 95 ? 'warn' : 'good';
      return `<div><div class="progress-row"><span>${escapeHtml(b.name)}</span><span>${animatedNumber(spent, 'currency')} / ${animatedNumber(limit, 'currency')}</span></div><div class="progress ${cls}">${progressFill(Math.min(100, pct))}</div></div>`;
    }).join('')}</div>`;
  }

  function recommendationList(list, options = {}) {
    if (!list.length) return '<p class="muted">No active recommendations yet.</p>';
    const dense = !!options.dense;
    return `<div class="reco-list ${dense ? 'reco-list-dense' : ''}">${list.map(r => {
      const status = recommendationStatusLabel(r.id);
      const statusHtml = status ? `<span class="reco-status">${escapeHtml(status)}</span>` : '';
      const meta = `<div class="reco-meta"><span>${escapeHtml(r.category || 'General')}</span><span>Priority ${escapeHtml(r.priority)}</span><span>${escapeHtml(r.effort || 'Medium')} effort</span><span>${escapeHtml(r.timeframe || 'This month')}</span><span>${escapeHtml(r.confidence || 'Medium')} confidence</span></div>`;
      const actions = options.actions === false ? '' : `<div class="reco-actions no-print"><button class="mini-button" data-reco-action="accepted" data-reco-id="${escapeHtml(r.id)}">Accept</button><button class="mini-button" data-reco-action="snoozed" data-reco-id="${escapeHtml(r.id)}">Snooze</button><button class="mini-button danger-button" data-reco-action="dismissed" data-reco-id="${escapeHtml(r.id)}">Dismiss</button></div>`;
      return `<div class="reco-item" data-reco-id="${escapeHtml(r.id)}" data-node-id="${escapeHtml(r.nodeId || 'budget')}" tabindex="0"><div class="reco-top"><div><div class="reco-title ${r.severity === 'bad' ? 'negative' : r.severity === 'warn' ? 'warning' : 'positive'}">${escapeHtml(r.title)}</div>${meta}</div><div class="reco-impact">${escapeHtml(r.impact)}${statusHtml}</div></div><div class="reco-body">${escapeHtml(r.body)}</div>${actions}<span class="kpi-link-hint">Inspect recommendation →</span></div>`;
    }).join('')}</div>`;
  }

  function nextBestDollarPanel(m = metrics()) {
    const routes = nextBestDollarRoutes(m);
    return `<div class="routing-stack">${routes.map((r, idx) => `<div class="route-row" data-node-id="${escapeHtml(r.nodeId)}" tabindex="0"><div class="route-rank">${idx + 1}</div><div><strong>${escapeHtml(r.label)}</strong><small>${escapeHtml(r.reason)}</small></div><b>${currency(r.amount)}/mo</b></div>`).join('')}</div>`;
  }

  function recommendationHistoryPanel(limit = 6) {
    const hist = state.recommendationHistory || [];
    if (!hist.length) return '<p class="muted">No recommendation actions recorded yet.</p>';
    return `<div class="source-list">${hist.slice(0, limit).map(h => `<button type="button" class="source-row" data-reco-id="${escapeHtml(h.id)}"><span><strong>${escapeHtml(h.title || h.id)}</strong><small>${escapeHtml(h.status)} · ${escapeHtml(formatAuditTime(h.at))}</small></span><span>Open →</span></button>`).join('')}</div>`;
  }

  function recommendationCenterPanel(m = metrics()) {
    const active = recommendations();
    const all = recommendations(true);
    const critical = active.filter(r => r.severity === 'bad').length;
    const accepted = Object.values(state.recommendationActions || {}).filter(a => a.status === 'accepted').length;
    return `<div class="card sentinel-card">
      <div class="card-header"><div><h3>Aureon Sentinel recommendation center</h3><p>Prioritized local rules with source links, formula explanations, and action tracking.</p></div><span class="tag">${active.length} active · ${critical} critical</span></div>
      <div class="grid three-col sentinel-metrics">
        <div class="scenario-outcome"><span>Active recommendations</span><b>${active.length}</b></div>
        <div class="scenario-outcome"><span>Accepted actions</span><b>${accepted}</b></div>
        <div class="scenario-outcome"><span>Rules evaluated</span><b>${all.length}</b></div>
      </div>
      <div class="grid two-col" style="margin-top:14px;">
        <div><h4>Next Best Dollar</h4>${nextBestDollarPanel(m)}</div>
        <div><h4>Recent recommendation actions</h4>${recommendationHistoryPanel()}</div>
      </div>
    </div>`;
  }

  function purchaseSummaryTable() {
    const purchases = (state.largePurchases || []).map(p => {
      const remaining = Math.max(0, number(p.cost) - number(p.saved));
      const months = monthsBetween(today, p.targetDate);
      const requiredMonthly = months > 0 ? remaining / months : remaining;
      return { ...p, remaining, months, requiredMonthly };
    });
    if (!purchases.length) return '<p class="muted">No purchase goals entered.</p>';
    return `<div class="table-wrap"><table><thead><tr><th>Goal</th><th>Remaining</th><th>Monthly Need</th><th>Priority</th></tr></thead><tbody>${purchases.map(p => `<tr class="row-link" data-nav-view="planning" tabindex="0"><td>${escapeHtml(p.name)}</td><td class="amount">${currency(p.remaining)}</td><td class="amount">${currency(p.requiredMonthly)}</td><td>${escapeHtml(p.priority)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function equityRowLinkId(asset) {
    if (asset.category === 'Cash') return 'cashAssets';
    if (asset.locked) return 'tspAsset';
    return `node-equity-${asset.id}`;
  }

  function equityTable(limit = true) {
    const records = equityRecords();
    const rows = limit ? records.slice(0, 5) : records;
    if (!rows.length) return '<p class="muted">No assets entered.</p>';
    return `<div class="table-wrap"><table><thead><tr><th>Asset</th><th>Value</th><th>Linked debt</th><th>Equity</th><th>Ratio</th></tr></thead><tbody>${rows.map(r => `<tr class="row-link" data-node-id="${escapeHtml(equityRowLinkId(r.asset))}" tabindex="0"><td>${escapeHtml(r.asset.name)}</td><td class="amount">${animatedNumber(r.value, 'currency')}</td><td>${r.linkedDebts.length ? r.linkedDebts.map(d => escapeHtml(d.name)).join(' + ') + ' · ' + animatedNumber(r.debt, 'currency') : '<span class="muted">None</span>'}</td><td class="amount ${r.equity >= 0 ? 'positive' : 'negative'}">${animatedNumber(r.equity, 'currency')}</td><td>${animatedNumber(r.equityRatio, 'percent')}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function renderTopology() {
    const container = $('#topology');
    const m = metrics();
    const graph = topologyGraph(m);
    container.innerHTML = `
      <div class="hero-row">
        <div>
          <div class="eyebrow">Money Map · Financial graph</div>
          <h2 id="topologyTitle">Financial relationship map</h2>
          <p>Income flows into the budget, branches into bills, debt, discretionary spend, and sinking funds, then routes surplus into investing and payoff. A separate lane tracks how each asset and every debt secured against it resolve into equity — an asset with two liens (e.g. a first and second mortgage) shows both debts feeding one combined equity figure. Click any node to open its full detail; the background dims to keep focus on that node and its dependencies.</p>
        </div>
        <span class="tag">Click a node to inspect it</span>
      </div>
      <div class="card map-card">
        <div class="map-legend">${legendHtml()}</div>
        <div class="map-frame" id="mapFrame">
          ${topologySvg(graph.nodes, graph.links, graph.laneSplitY)}
        </div>
      </div>`;
    ensureMapOverlay();
    if (selectedNodeId) {
      $$('.map-node', container).forEach(el => el.classList.toggle('selected', el.dataset.nodeId === selectedNodeId));
    }
  }

  function ensureMapOverlay() {
    if ($('#mapOverlay')) return;
    const el = document.createElement('div');
    el.className = 'map-overlay';
    el.id = 'mapOverlay';
    el.innerHTML = `
      <div class="map-overlay-backdrop" id="mapBackdrop"></div>
      <div class="map-popup" id="mapPopup" role="dialog" aria-modal="true" aria-labelledby="mapPopupTitle">
        <button class="map-popup-close" id="mapPopupClose" type="button" aria-label="Close">&times;</button>
        <div id="mapPopupBody"></div>
      </div>`;
    document.body.appendChild(el);
    $('#mapBackdrop').addEventListener('click', closeNodePopup);
    $('#mapPopupClose').addEventListener('click', closeNodePopup);
  }

  function legendHtml() {
    return NODE_TYPE_LABELS.map(([type, label]) =>
      `<span class="map-legend-item"><span class="map-legend-dot" style="background:${NODE_FILLS[type]}"></span>${escapeHtml(label)}</span>`
    ).join('');
  }

  function openNodePopup(id) {
    ensureMapOverlay();
    const m = metrics();
    const graph = topologyGraph(m);
    const nodeById = Object.fromEntries(graph.nodes.map(n => [n.id, n]));
    const node = nodeById[id] || { id, label: id };
    selectedNodeId = id;
    const topologyContainer = $('#topology');
    if (topologyContainer) {
      $$('.map-node', topologyContainer).forEach(el => el.classList.toggle('selected', el.dataset.nodeId === id));
    }
    const details = nodeDetails(id, m);
    const upstream = graph.links.filter(l => l[1] === id).map(l => nodeById[l[0]]).filter(Boolean);
    const downstream = graph.links.filter(l => l[0] === id).map(l => nodeById[l[1]]).filter(Boolean);
    const body = $('#mapPopupBody');
    const onMoneyMap = activeView === 'topology';
    body.innerHTML = `
      <div class="drawer-kicker"><span class="tag">Traceable Detail</span><span class="tag">${escapeHtml(APP_NAME)}</span></div>
      <h3 id="mapPopupTitle">${escapeHtml(details.title)}</h3>
      <p class="popup-subtitle">${escapeHtml(details.subtitle)}</p>
      <div>${details.metrics.map(([label, value, cls]) => `<div class="detail-metric"><span>${escapeHtml(label)}</span><span class="${cls || ''}">${escapeHtml(value)}</span></div>`).join('')}</div>
      <div class="callout" style="margin-top:14px;"><strong>Insight</strong><p class="muted" style="margin:0;">${escapeHtml(details.insight)}</p></div>
      ${calculationBox(id, m)}
      <div class="drawer-section"><h4>Source records</h4>${sourceRecordCards(id)}</div>
      <div class="drawer-section"><h4>Related records</h4>${connectionsHtml('Upstream · flows in', upstream)}${connectionsHtml('Downstream · flows to', downstream)}</div>
      <div class="drawer-section"><h4>Recommended next actions</h4>${relatedActionsHtml(id)}</div>
      ${onMoneyMap ? '' : `<div class="map-connections"><button type="button" class="conn-chip conn-chip-primary" data-nav-view="topology" data-node-id="${escapeHtml(id)}">View in Money Map →</button></div>`}
    `;
    $('#mapOverlay').classList.add('open');
    if (mapPopupKeyHandler) document.removeEventListener('keydown', mapPopupKeyHandler);
    mapPopupKeyHandler = e => { if (e.key === 'Escape') closeNodePopup(); };
    document.addEventListener('keydown', mapPopupKeyHandler);
  }


  function openRecommendationPopup(recoId) {
    ensureMapOverlay();
    const m = metrics();
    const reco = recommendations(true).find(r => r.id === recoId);
    if (!reco) return openNodePopup('budget');
    selectedNodeId = reco.nodeId || 'budget';
    const body = $('#mapPopupBody');
    const actionState = recommendationStatusLabel(reco.id);
    body.innerHTML = `
      <div class="drawer-kicker"><span class="tag">Aureon Sentinel</span><span class="tag">Priority ${escapeHtml(reco.priority)}</span><span class="tag">${escapeHtml(reco.confidence)} confidence</span></div>
      <h3 id="mapPopupTitle">${escapeHtml(reco.title)}</h3>
      <p class="popup-subtitle">${escapeHtml(reco.category)} · ${escapeHtml(reco.timeframe)} · ${escapeHtml(reco.effort)} effort${actionState ? ' · ' + escapeHtml(actionState) : ''}</p>
      <div class="callout" style="margin-top:14px;"><strong>Recommendation</strong><p class="muted" style="margin:0;">${escapeHtml(reco.body)}</p></div>
      <div class="drawer-section"><h4>Why this was generated</h4><p class="muted">${escapeHtml(reco.why)}</p></div>
      <div class="drawer-section"><h4>Decision logic</h4><div class="calc-box"><div class="calc-head"><span class="tag">Rule</span><strong>${escapeHtml(reco.impact)}</strong></div><p>${escapeHtml(reco.formula || 'Local deterministic rule evaluated against source records.')}</p><div class="detail-metric"><span>Priority score</span><span>${escapeHtml(reco.priority)}</span></div><div class="detail-metric"><span>Confidence</span><span>${escapeHtml(reco.confidence)}</span></div><div class="detail-metric"><span>Timeframe</span><span>${escapeHtml(reco.timeframe)}</span></div></div></div>
      ${calculationBox(reco.nodeId || 'budget', m)}
      <div class="drawer-section"><h4>Source records</h4>${sourceRecordCards(reco.nodeId || 'budget')}</div>
      <div class="drawer-section"><h4>Recommended next action</h4><p class="muted">${escapeHtml(reco.nextAction)}</p><div class="action-row no-print"><button class="primary-button" data-reco-action="accepted" data-reco-id="${escapeHtml(reco.id)}">Accept action</button><button class="ghost-button" data-reco-action="snoozed" data-reco-id="${escapeHtml(reco.id)}">Snooze 7 days</button><button class="danger-button" data-reco-action="dismissed" data-reco-id="${escapeHtml(reco.id)}">Dismiss 30 days</button></div></div>
      <div class="drawer-section"><h4>Navigate</h4>${relatedActionsHtml(reco.nodeId || 'budget')}</div>
    `;
    $('#mapOverlay').classList.add('open');
    if (mapPopupKeyHandler) document.removeEventListener('keydown', mapPopupKeyHandler);
    mapPopupKeyHandler = e => { if (e.key === 'Escape') closeNodePopup(); };
    document.addEventListener('keydown', mapPopupKeyHandler);
  }

  function setRecommendationAction(recoId, status) {
    const reco = recommendations(true).find(r => r.id === recoId) || { id: recoId, title: recoId };
    state.recommendationActions = state.recommendationActions || {};
    state.recommendationHistory = state.recommendationHistory || [];
    const entry = { status, at: new Date().toISOString(), title: reco.title, category: reco.category || 'General' };
    state.recommendationActions[recoId] = entry;
    state.recommendationHistory.unshift({ id: recoId, ...entry });
    if (state.recommendationHistory.length > 50) state.recommendationHistory.length = 50;
    logAudit('recommendations', status, 1, reco.title || recoId);
    saveState();
    closeNodePopup();
    renderAll();
    showDataStatus(`Recommendation ${status} · saved locally`);
  }

  function connectionsHtml(label, list) {
    if (!list.length) return '';
    return `<div class="map-connections"><div class="conn-group">${escapeHtml(label)}</div>${list.map(n => `<button type="button" class="conn-chip" data-node-id="${escapeHtml(n.id)}">${escapeHtml(n.label)}</button>`).join('')}</div>`;
  }

  function closeNodePopup() {
    const overlay = $('#mapOverlay');
    if (overlay) overlay.classList.remove('open');
    if (mapPopupKeyHandler) { document.removeEventListener('keydown', mapPopupKeyHandler); mapPopupKeyHandler = null; }
  }

  // Global, delegated interaction wiring for "linked to details" affordances used
  // across Dashboard, Reports, and the Money Map itself: any element carrying
  // data-node-id opens that node's detail popup (dimmed background) regardless of
  // which view is currently showing; data-nav-view switches tabs, and — combined
  // with data-node-id on the same element — reopens the popup after the switch.
  document.addEventListener('click', function (event) {
    const recoActionEl = event.target.closest('[data-reco-action]');
    if (recoActionEl) {
      event.preventDefault();
      event.stopPropagation();
      setRecommendationAction(recoActionEl.dataset.recoId, recoActionEl.dataset.recoAction);
      return;
    }
    const navEl = event.target.closest('[data-nav-view]');
    if (navEl) {
      if (navEl.dataset.navSection) activeDataSection = navEl.dataset.navSection;
      showView(navEl.dataset.navView);
      if (navEl.dataset.recoId) {
        window.setTimeout(() => openRecommendationPopup(navEl.dataset.recoId), 0);
      } else if (navEl.dataset.nodeId) {
        window.setTimeout(() => openNodePopup(navEl.dataset.nodeId), 0);
      }
      return;
    }
    const recoEl = event.target.closest('[data-reco-id]');
    if (recoEl) {
      openRecommendationPopup(recoEl.dataset.recoId);
      return;
    }
    const nodeEl = event.target.closest('[data-node-id]');
    if (nodeEl) {
      openNodePopup(nodeEl.dataset.nodeId);
    }
  });

  const CASH_LANE_BOTTOM = 615;

  function topologyGraph(m) {
    const cashNodes = [
      { id: 'income', label: 'Income', sub: currency(m.income) + '/mo', x: 40, y: 330, type: 'income', amount: m.income },
      { id: 'budget', label: 'Budget Core', sub: 'Monthly control point', x: 330, y: 330, type: 'core', amount: m.monthlyOutflow },
      { id: 'bills', label: 'Household Bills', sub: currency(m.billsTotal), x: 630, y: 60, type: 'expense', amount: m.billsTotal },
      { id: 'debtPayments', label: 'Debt Payments', sub: currency(m.standaloneDebtPayment), x: 630, y: 200, type: 'debt', amount: m.standaloneDebtPayment },
      { id: 'discretionary', label: 'Discretionary', sub: currency(m.budgetSpent), x: 630, y: 340, type: 'expense', amount: m.budgetSpent },
      { id: 'funds', label: 'Sinking Funds', sub: currency(m.fundAllocation), x: 630, y: 480, type: 'goal', amount: m.fundAllocation },
      { id: 'surplus', label: 'Surplus', sub: currency(m.monthlySurplus), x: 930, y: 270, type: m.monthlySurplus >= 0 ? 'good' : 'bad', amount: m.monthlySurplus },
      { id: 'tspContrib', label: 'TSP Contributions', sub: currency(m.tspMonthly) + '/mo', x: 1230, y: 40, type: 'investment', amount: m.tspMonthly },
      { id: 'extraDebt', label: 'Extra Debt Payoff', sub: 'Next best dollar', x: 1230, y: 270, type: 'debt', amount: Math.max(0, m.monthlySurplus * .4) },
      { id: 'purchaseGoals', label: 'Purchase Goals', sub: m.nextPurchase ? m.nextPurchase.name : 'None', x: 1230, y: 500, type: 'goal', amount: m.nextPurchase ? m.nextPurchase.requiredMonthly : 0 },
      { id: 'tspAsset', label: 'TSP Asset', sub: currency(m.tspBalance), x: 1530, y: 40, type: 'investment', amount: m.tspBalance },
      { id: 'tspGoal', label: '$1M Goal', sub: percent(m.goalProgress), x: 1830, y: 40, type: 'goal', amount: m.targetGoal }
    ];
    const cashLinks = [
      ['income', 'budget', 'strong'],
      ['budget', 'bills', ''],
      ['budget', 'debtPayments', ''],
      ['budget', 'discretionary', m.budgetOver > 0 ? 'warn' : ''],
      ['budget', 'funds', ''],
      ['budget', 'surplus', m.monthlySurplus < 0 ? 'warn' : 'strong'],
      ['surplus', 'tspContrib', 'strong'],
      ['surplus', 'extraDebt', ''],
      ['surplus', 'purchaseGoals', m.nextPurchase && m.nextPurchase.requiredMonthly > Math.max(0, m.monthlySurplus) ? 'warn' : ''],
      ['tspContrib', 'tspAsset', 'strong'],
      ['tspAsset', 'tspGoal', 'strong']
    ];

    // Balance sheet lane: fully dynamic, driven by state.assets / state.debts via
    // debt.securedByAssetId. An asset can have zero, one, or many secured debts
    // (e.g. a first AND second mortgage on the same home) — each is its own node,
    // and equity always nets out ALL debts secured by that specific asset, so a
    // "Second Mortgage" or "Secondary Residence" can never blend into another
    // asset's numbers the way free-text name matching used to allow.
    const colRoot = 40, colAsset = 340, colDebt = 660, colEquity = 960;
    const rowStep = NODE_H + 40;
    const laneTop = CASH_LANE_BOTTOM + 40;
    const assetsForLane = (state.assets || []).filter(a => a.category !== 'Cash' && !a.locked);

    let cursor = laneTop;
    const blocks = assetsForLane.map(asset => {
      const linked = debtsSecuredByAsset(asset.id);
      const rows = Math.max(1, linked.length);
      const blockTop = cursor;
      cursor += rows * rowStep + 24;
      return { asset, linked, blockTop, rows };
    });
    const cashRowTop = cursor;
    cursor += rowStep + 24;
    const retirementAssets = (state.assets || []).filter(a => a.locked && a.category !== 'Cash');
    const retirementRowTop = cursor;
    if (retirementAssets.length) cursor += rowStep + 24;
    const laneBottom = cursor;

    const visibleAssetsTotal = blocks.reduce((t, b) => t + liveAssetValue(b.asset), 0) + m.cashAssets + retirementAssets.reduce((t, a) => t + liveAssetValue(a), 0);

    const bsNodes = [
      { id: 'assetsRoot', label: 'Assets', sub: currency(visibleAssetsTotal), x: colRoot, y: (laneTop + laneBottom) / 2 - NODE_H / 2, type: 'asset', amount: visibleAssetsTotal }
    ];
    const bsLinks = [];

    blocks.forEach(block => {
      const assetY = block.blockTop + ((block.rows - 1) * rowStep) / 2;
      const val = liveAssetValue(block.asset);
      const totalDebt = block.linked.reduce((t, d) => t + number(d.balance), 0);
      const equity = val - totalDebt;
      bsNodes.push({ id: `node-asset-${block.asset.id}`, label: block.asset.name, sub: currency(val), x: colAsset, y: assetY, type: 'asset', amount: val });
      bsLinks.push(['assetsRoot', `node-asset-${block.asset.id}`, '']);
      if (!block.linked.length) {
        bsNodes.push({ id: `node-equity-${block.asset.id}`, label: `${block.asset.name} Equity`, sub: currency(equity), x: colEquity, y: assetY, type: equity >= 0 ? 'good' : 'bad', amount: equity });
        bsLinks.push([`node-asset-${block.asset.id}`, `node-equity-${block.asset.id}`, '']);
      } else {
        block.linked.forEach((debt, i) => {
          const dy = block.blockTop + i * rowStep;
          bsNodes.push({ id: `node-debt-${debt.id}`, label: debt.name, sub: currency(number(debt.balance)), x: colDebt, y: dy, type: 'debt', amount: number(debt.balance) });
          bsLinks.push([`node-asset-${block.asset.id}`, `node-debt-${debt.id}`, 'warn']);
          bsLinks.push([`node-debt-${debt.id}`, `node-equity-${block.asset.id}`, '']);
        });
        bsNodes.push({ id: `node-equity-${block.asset.id}`, label: `${block.asset.name} Equity`, sub: currency(equity), x: colEquity, y: assetY, type: equity >= 0 ? 'good' : 'bad', amount: equity });
      }
    });

    bsNodes.push({ id: 'cashAssets', label: 'Cash Assets', sub: currency(m.cashAssets), x: colAsset, y: cashRowTop, type: 'asset', amount: m.cashAssets });
    bsLinks.push(['assetsRoot', 'cashAssets', '']);
    bsNodes.push({ id: 'emergencyFund', label: 'Emergency Fund', sub: m.emergencyMonths.toFixed(1) + ' months', x: colDebt, y: cashRowTop, type: 'goal', amount: m.cashAssets });
    bsLinks.push(['cashAssets', 'emergencyFund', 'strong']);

    // Locked/system-synced retirement rows (e.g. the TSP balance) are already the
    // focal point of the cash-flow lane's TSP nodes, so here they only get a thin
    // reference branch off Assets — enough to keep the Assets total traceable to
    // its visible children, without duplicating the full TSP node.
    retirementAssets.forEach((asset, i) => {
      const val = liveAssetValue(asset);
      const y = retirementRowTop + i * rowStep;
      bsNodes.push({ id: `node-asset-${asset.id}`, label: asset.name, sub: currency(val) + ' · see TSP Asset above', x: colAsset, y, type: 'investment', amount: val });
      bsLinks.push(['assetsRoot', `node-asset-${asset.id}`, '']);
    });

    return { nodes: [...cashNodes, ...bsNodes], links: [...cashLinks, ...bsLinks], laneSplitY: CASH_LANE_BOTTOM };
  }



  function topologySvg(nodes, links, laneSplitY) {
    const nodeById = Object.fromEntries(nodes.map(n => [n.id, n]));
    const linkSvg = links.map(([from, to, cls]) => {
      const a = nodeById[from];
      const b = nodeById[to];
      if (!a || !b) return '';
      const startX = a.x + NODE_W;
      const startY = a.y + NODE_H / 2;
      const endX = b.x;
      const endY = b.y + NODE_H / 2;
      const dx = Math.max(40, (endX - startX) * 0.5);
      return `<path class="map-link ${cls}" d="M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX} ${endY}" />`;
    }).join('');
    const nodeSvg = nodes.map(n => nodeShape(n)).join('');
    const split = laneSplitY || CASH_LANE_BOTTOM;
    const width = Math.max(2060, ...nodes.map(n => n.x + NODE_W)) + 40;
    const height = Math.max(split + 200, ...nodes.map(n => n.y + NODE_H)) + 40;
    return `<svg class="money-map-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMinYMin meet" role="img" aria-label="Money topology dependency graph">
      <defs>
        <marker id="arrowhead" markerWidth="12" markerHeight="9" refX="10" refY="4.5" orient="auto">
          <polygon points="0 0, 12 4.5, 0 9" fill="var(--muted)" opacity=".75"></polygon>
        </marker>
      </defs>
      <rect class="map-lane-band cashflow" x="15" y="15" width="${width - 30}" height="${split - 15}" rx="28"></rect>
      <rect class="map-lane-band balance" x="15" y="${split}" width="${width - 30}" height="${height - split - 15}" rx="28"></rect>
      <text class="map-lane-label" x="36" y="45">Monthly Cash Flow</text>
      <text class="map-lane-label" x="36" y="${split + 30}">Balance Sheet &amp; Equity</text>
      ${linkSvg}
      ${nodeSvg}
    </svg>`;
  }

  function nodeShape(n) {
    const selected = n.id === selectedNodeId ? ' selected' : '';
    return `<g class="map-node${selected}" data-node-id="${escapeHtml(n.id)}" transform="translate(${n.x}, ${n.y})" tabindex="0" role="button" aria-label="${escapeHtml(n.label)}">
      <rect width="${NODE_W}" height="${NODE_H}" rx="18" fill="${NODE_FILLS[n.type] || 'var(--surface-solid)'}"></rect>
      <circle class="node-type-dot" cx="${NODE_W - 16}" cy="16" r="5" fill="${NODE_FILLS[n.type] || 'var(--muted)'}"></circle>
      <text x="16" y="29" font-size="14">${escapeHtml(n.label)}</text>
      <text x="16" y="52" class="node-sub">${escapeHtml(n.sub)}</text>
    </g>`;
  }

  function nodeDetails(id, m) {
    const highDebt = (state.debts || []).sort((a,b) => number(b.apr)-number(a.apr))[0];
    const purchase = m.nextPurchase;

    if (id.startsWith('node-asset-')) {
      const assetId = id.slice('node-asset-'.length);
      const asset = (state.assets || []).find(a => a.id === assetId);
      if (asset) {
        const linked = debtsSecuredByAsset(asset.id);
        const totalDebt = linked.reduce((t, d) => t + number(d.balance), 0);
        const val = liveAssetValue(asset);
        return {
          title: asset.name,
          subtitle: `${asset.category || 'Asset'}${asset.liquid ? ' · Liquid' : ''}`,
          metrics: [
            ['Value', currency(val)],
            ['Linked debts', linked.length ? linked.map(d => d.name).join(' + ') : 'None'],
            ['Total secured debt', currency(totalDebt)],
            ['Equity', currency(val - totalDebt), (val - totalDebt) >= 0 ? 'positive' : 'negative']
          ],
          insight: linked.length > 1
            ? `This asset secures ${linked.length} separate debts (for example a first and second mortgage). Equity always nets out every debt linked to this exact asset, so it can never blend into another asset's numbers.`
            : linked.length === 1
              ? `${linked[0].name} is the only debt secured by this asset. Extra payments there increase this asset's equity directly.`
              : 'No debt is currently secured by this asset, so equity equals its full value.'
        };
      }
    }
    if (id.startsWith('node-debt-')) {
      const debtId = id.slice('node-debt-'.length);
      const debt = (state.debts || []).find(d => d.id === debtId);
      if (debt) {
        const asset = (state.assets || []).find(a => a.id === debt.securedByAssetId);
        return {
          title: debt.name,
          subtitle: `${debt.type || 'Debt'}${asset ? ' · secured by ' + asset.name : ' · Unsecured'}`,
          metrics: [
            ['Balance', currency(debt.balance)],
            ['APR', percent(number(debt.apr))],
            ['Minimum payment', currency(debt.minimumPayment)],
            ['Secured by', asset ? asset.name : 'Not linked to an asset']
          ],
          insight: asset
            ? `Extra payments here reduce ${asset.name}'s attached debt and increase its equity directly — set "Secured By Asset" on the Debt Accounts tab to change this link.`
            : 'This debt has no "Secured By Asset" link, so it is treated as unsecured and excluded from any equity calculation.'
        };
      }
    }
    if (id.startsWith('node-equity-')) {
      const assetId = id.slice('node-equity-'.length);
      const rec = equityRecords().find(r => r.asset.id === assetId);
      if (rec) {
        return {
          title: `${rec.asset.name} Equity`,
          subtitle: 'Asset value minus every debt secured by this specific asset.',
          metrics: [
            ['Asset value', currency(rec.value)],
            ['Linked debts', rec.linkedDebts.length ? rec.linkedDebts.map(d => `${d.name} (${currency(d.balance)})`).join(', ') : 'None'],
            ['Total secured debt', currency(rec.debt)],
            ['Equity', currency(rec.equity), rec.equity >= 0 ? 'positive' : 'negative'],
            ['Equity ratio', percent(rec.equityRatio)]
          ],
          insight: 'Equity strengthens net worth but is not liquid unless accessed through sale, refinance, or a home equity line.'
        };
      }
    }

    const defaults = {
      income: ['Income', 'Net household money entering the monthly plan.', [['Net monthly income', currency(m.income)], ['Gross monthly income', currency(m.grossIncome)], ['Income streams', String(state.incomeStreams.length)]], 'Income is the source node. Every budget route depends on this number being current and realistic.'],
      budget: ['Budget Core', 'The control point for reconciled cash flow.', [['Reconciled outflow', currency(m.monthlyOutflow)], ['Surplus', currency(m.monthlySurplus), m.monthlySurplus >= 0 ? 'positive' : 'negative'], ['Period', m.reportingPeriod.label]], 'This node reconciles planned records with posted transactions so income, bills, debt payments, and spending are not counted twice.'],
      cashflowReconciliation: ['Cash-flow Reconciliation', 'How Aureon blends posted transactions with planned records.', [['Mode', (m.reconciliation || {}).mode || 'planned'], ['Transactions used', String(((m.transactionActuals || {}).rows || []).length)], ['Matched bills', `${number((m.reconciliation || {}).matchedBills)}/${(state.bills || []).length}`], ['Matched income', `${number((m.reconciliation || {}).matchedIncome)}/${(state.incomeStreams || []).length}`], ['Matched debts', String(number((m.reconciliation || {}).matchedDebts))]], (m.reconciliation || {}).note || 'Transactions are truth for posted activity; planned records fill only unmatched remaining items.'],
      bills: ['Household Bills', 'Recurring obligations and subscriptions.', [['Monthly bills', currency(m.billsTotal)], ['Optional bills', currency(m.optionalBills)], ['Bill records', String(state.bills.length)]], 'Review stale bills and optional services first when you need fast monthly savings.'],
      debtPayments: ['Debt Payments', 'Minimum payments not already represented as recurring bills.', [['Standalone debt payments', currency(m.standaloneDebtPayment)], ['Total debt minimums', currency(m.debtMinimum)], ['Total debt balance', currency(m.debtTotal)]], highDebt ? `${highDebt.name} has the highest APR at ${percent(highDebt.apr)}. Extra payments there usually beat new taxable investing.` : 'No debts modeled.'],
      discretionary: ['Discretionary Spending', 'Variable budget categories and spending limits.', [['Budget limit', currency(m.budgetLimit)], ['Actual spending', currency(m.budgetSpent)], ['Over limit', currency(m.budgetOver), m.budgetOver > 0 ? 'negative' : 'positive']], 'This is usually the fastest controllable area for finding investment dollars.'],
      funds: ['Sinking Funds', 'Discretionary funds and planned reserves.', [['Monthly allocation', currency(m.fundAllocation)], ['Used this month', currency(m.fundUsed)], ['Funds', String(state.discretionaryFunds.length)]], 'Sinking funds prevent large predictable expenses from turning into debt.'],
      surplus: ['Surplus', 'Money remaining after current modeled outflows.', [['Surplus amount', currency(m.monthlySurplus), m.monthlySurplus >= 0 ? 'positive' : 'negative'], ['Suggested debt route', currency(Math.max(0, m.monthlySurplus * .4))], ['Suggested invest route', currency(Math.max(0, m.monthlySurplus * .4))]], 'Assign surplus before it leaks into unplanned spending. The next-best-dollar engine can route it to debt, TSP, emergency fund, or purchases.'],
      tspContrib: ['TSP Contributions', 'Modeled employee contribution plus catch-up.', [['Employee monthly', currency(m.tspMonthly)], ['Agency match monthly', currency(m.matchMonthly)], ['Annual employee + catch-up', currency(number(state.tsp.employeeContributionAnnual) + number(state.tsp.catchUpAnnual))]], 'Contribution pacing matters. Avoid maxing too early if it risks missing end-of-year matching contributions.'],
      extraDebt: ['Extra Debt Payoff', 'Potential route for monthly surplus.', [['Candidate extra payment', currency(Math.max(0, m.monthlySurplus * .4))], ['Highest APR debt', highDebt ? highDebt.name : 'None'], ['APR', highDebt ? percent(highDebt.apr) : 'n/a']], 'High-interest debt payoff can be treated as a guaranteed return equal to avoided interest.'],
      purchaseGoals: ['Purchase Goals', 'Large purchases competing for surplus.', [['Next goal', purchase ? purchase.name : 'None'], ['Required monthly', purchase ? currency(purchase.requiredMonthly) : '$0'], ['Months remaining', purchase ? String(purchase.months) : '0']], purchase ? 'If the required monthly savings exceeds surplus, resize the purchase, delay it, or find offsetting cuts.' : 'No purchase pressure modeled.'],
      assetsRoot: ['Assets', 'Everything owned by the household.', [['Total assets', currency(m.assetTotal)], ['Liquid assets', currency(m.cashAssets)], ['Retirement assets', currency(m.retirementAssets)]], 'Each asset below tracks its own linked debts and equity independently — nothing is merged by name.'],
      tspAsset: ['TSP Asset', 'Current retirement account value.', [['Current balance', currency(m.tspBalance)], ['Target', currency(m.targetGoal)], ['Progress', percent(m.goalProgress)]], 'This is the core long-term wealth engine in the model. Contributions, match, and return assumptions drive the curve.'],
      tspGoal: ['$1M TSP Goal', 'Target retirement milestone.', [['Target amount', currency(m.targetGoal)], ['Projected goal year', m.goalHit ? String(m.goalHit.year) : 'Beyond plan'], ['Progress', percent(m.goalProgress)]], 'Small monthly increases can have large long-term effects because they compound over multiple years.'],
      transactions: ['Transaction Center', 'Transaction-level source records, merchant trends, categories, treatment, and import status.', [['Transactions in period', String(transactionActuals().rows.length)], ['Variable expense actuals', currency(transactionActuals().expenseTotal)], ['Transfers excluded', String(transactionActuals().transferRows.length)], ['Top merchant', (topMerchants(1)[0] || {}).merchant || '—']], 'Transactions are classified before they feed cash flow. Transfers and credit-card payments are not counted as normal spending.'],
      forecast: ['Forecast Lab', 'Forward-looking cash runway and calendar based on current source records.', [['Horizon', forecastHorizonMonths() === 1 ? '30 days' : forecastHorizonMonths() === 3 ? '90 days' : '12 months'], ['Starting cash', currency(m.cashAssets)], ['Modeled monthly net', currency(forecastRows(1)[0] ? forecastRows(1)[0].surplus : m.monthlySurplus), (forecastRows(1)[0] && forecastRows(1)[0].surplus >= 0) ? 'positive' : 'negative']], 'Forecast Lab lets you see shortfalls, low-cash months, bill timing, and goal-funding pressure before they become urgent.'],
      fixedExpenseRatio: ['Fixed Expense Ratio', 'How much of net income is already committed to recurring bills and debt.', [['Fixed costs', currency(m.billsTotal + m.debtMinimum)], ['Net income', currency(m.income)], ['Ratio', m.income ? percent((m.billsTotal + m.debtMinimum) / m.income * 100) : 'n/a']], 'Lower fixed-cost pressure creates more flexibility for saving, investing, and absorbing shocks.'],
      creditUtilization: ['Credit Utilization', 'Revolving balance pressure from credit-report accounts.', [['Utilization', percent(creditUtilization())], ['Credit accounts', String((state.creditAccounts || []).length)], ['Target range', '< 30%']], 'Lower utilization can improve borrowing flexibility and reduce interest pressure.'],
      cashAssets: ['Cash Assets', 'Checking and emergency savings.', [['Cash total', currency(m.cashAssets)], ['Emergency months', m.emergencyMonths.toFixed(1)], ['Target minimum', '3 months']], 'Cash is the shock absorber that keeps emergencies from becoming high-interest debt.'],
      emergencyFund: ['Emergency Fund Goal', 'Coverage based on monthly expenses.', [['Coverage', m.emergencyMonths.toFixed(1) + ' months'], ['Cash assets', currency(m.cashAssets)], ['Expense base', currency(m.billsTotal + m.standaloneDebtPayment + m.budgetSpent)]], 'Build toward 3 months, then 6 months if income reliability or household risk requires it.']
    };
    const item = defaults[id] || defaults.income;
    return { title: item[0], subtitle: item[1], metrics: item[2], insight: item[3] };
  }

  const CATEGORY_OPTIONS = {
    incomeType: ['Salary', 'Bonus', 'Side Income', 'Dividends', 'Rental Income', 'Pension', 'Other'],
    billCategory: ['Housing', 'Utilities', 'Insurance', 'Subscriptions', 'Transportation', 'Debt Payment', 'Childcare', 'Healthcare', 'Other'],
    billFrequency: ['Monthly', 'Biweekly', 'Weekly', 'Quarterly', 'Semiannual', 'Annual'],
    budgetType: ['Fixed', 'Variable', 'Discretionary', 'Savings'],
    transactionType: ['Expense', 'Income', 'Transfer', 'Adjustment'],
    transactionCategory: ['Housing', 'Utilities', 'Groceries', 'Dining Out', 'Fuel & Transit', 'Shopping / Household', 'Family / Kids', 'Healthcare', 'Subscriptions', 'Debt Payment', 'Savings', 'Income', 'Transfer', 'Other'],
    debtType: ['Mortgage', 'Home Equity / Second Mortgage', 'Auto Loan', 'Student Loan', 'Credit Card', 'Personal Loan', 'Medical', 'Other'],
    assetCategory: ['Real Estate', 'Vehicle', 'Cash', 'Retirement', 'Investment', 'Other'],
    purchasePriority: ['High', 'Medium', 'Low'],
    tspFund: ['G Fund', 'F Fund', 'C Fund', 'S Fund', 'I Fund', 'L Income', 'L 2030', 'L 2035', 'L 2040', 'L 2045', 'L 2050', 'L 2055', 'L 2060', 'L 2065', 'L 2070'],
    creditAccountType: ['Revolving', 'Installment', 'Mortgage', 'Auto Loan', 'Student Loan', 'Collections', 'Other'],
    creditStatus: ['Open', 'Closed', 'Paid', 'Delinquent', 'In Collections']
  };

  const dataSections = [
    { id: 'incomeStreams', label: 'Income', title: 'Income Streams', desc: 'Edit salary, side income, dividends, and other monthly income sources.', fields: [
      ['name','Name','text'], ['type','Type','select', CATEGORY_OPTIONS.incomeType], ['netMonthly','Net Monthly','number'], ['grossMonthly','Gross Monthly','number'], ['reliability','Reliability %','number']
    ]},
    { id: 'bills', label: 'Bills', title: 'Household Bills', desc: 'Edit recurring bills, due dates, autopay, and review status.', fields: [
      ['name','Bill','text'], ['category','Category','select', CATEGORY_OPTIONS.billCategory], ['amount','Amount','number'], ['dueDay','Due Day','number'], ['frequency','Frequency','select', CATEGORY_OPTIONS.billFrequency], ['essential','Essential','boolean'], ['autopay','Autopay','boolean'], ['lastReviewed','Last Reviewed','date']
    ]},
    { id: 'budgetCategories', label: 'Budget', title: 'Budget Categories', desc: 'Set spending limits and actual spending for current month.', fields: [
      ['name','Category','text'], ['type','Type','select', CATEGORY_OPTIONS.budgetType], ['limit','Limit','number'], ['spent','Spent','number']
    ]},

    { id: 'transactions', label: 'Transactions', title: 'Transaction Ledger', desc: 'Transaction-level source records that feed actual spending, merchant analytics, budget status, and Sentinel recommendations.', fields: [
      ['date','Date','date'], ['merchant','Merchant','text'], ['normalizedMerchant','Normalized Merchant','text'], ['account','Account','text'], ['category','Category','select', CATEGORY_OPTIONS.transactionCategory], ['type','Type','select', CATEGORY_OPTIONS.transactionType], ['amount','Amount','number'], ['status','Status','select', ['Posted','Pending','Ignored']], ['notes','Notes','text']
    ]},
    { id: 'discretionaryFunds', label: 'Funds', title: 'Discretionary / Sinking Funds', desc: 'Create controlled spending funds for predictable and no-guilt spending.', fields: [
      ['name','Fund','text'], ['allocation','Monthly Allocation','number'], ['used','Used','number'], ['purpose','Purpose','text']
    ]},
    { id: 'debts', label: 'Debt', title: 'Debt Accounts', desc: 'Track balances, APRs, and payments. "Secured By Asset" is the single source of truth linking a debt to an asset — an asset can have more than one secured debt (e.g. a first and second mortgage on the same home), and each is tracked separately.', fields: [
      ['name','Debt','text'], ['type','Type','select', CATEGORY_OPTIONS.debtType], ['balance','Balance','number'], ['apr','APR %','number'], ['minimumPayment','Minimum Payment','number'], ['securedByAssetId','Secured By Asset','relation', { source: 'assets' }]
    ]},
    { id: 'assets', label: 'Assets', title: 'Assets & Equity', desc: 'Track what you own. Equity and linked debts are computed automatically from the Debt Accounts tab — set "Secured By Asset" there, not here.', fields: [
      ['name','Asset','text'], ['category','Category','select', CATEGORY_OPTIONS.assetCategory], ['value','Value','number'], ['growthRate','Growth Rate %','number'], ['liquid','Liquid','boolean']
    ]},
    { id: 'largePurchases', label: 'Purchases', title: 'Large Purchases', desc: 'Plan cars, home projects, vacations, repairs, and other major purchases.', fields: [
      ['name','Purchase','text'], ['cost','Cost','number'], ['saved','Saved','number'], ['targetDate','Target Date','date'], ['priority','Priority','select', CATEGORY_OPTIONS.purchasePriority]
    ]},
    { id: 'allocation', label: 'Allocation', title: 'TSP Allocation', desc: 'Track current versus target allocation percentages.', fields: [
      ['fund','Fund','select', CATEGORY_OPTIONS.tspFund], ['current','Current %','number'], ['target','Target %','number']
    ]},
    { id: 'creditAccounts', label: 'Credit Report', title: 'Credit Report Accounts', desc: 'Tradelines imported or entered from a credit report / monitoring export. Use these as the source of truth when setting up or refreshing Debt Accounts.', fields: [
      ['creditor','Creditor','text'], ['accountType','Type','select', CATEGORY_OPTIONS.creditAccountType], ['balance','Balance','number'], ['creditLimit','Limit / Orig. Loan','number'], ['apr','APR %','number'], ['minimumPayment','Min Payment','number'], ['status','Status','select', CATEGORY_OPTIONS.creditStatus], ['openedDate','Opened','date']
    ]}
  ];


  function dataHealthIssues(m = metrics()) {
    const issues = [];
    const add = (severity, title, body, nodeId = 'data') => issues.push({ severity, title, body, nodeId });
    if (!state.incomeStreams.length) add('bad', 'No income records', 'Add at least one income source so cash-flow, DTI, forecast, and savings-rate calculations are meaningful.', 'income');
    if (!state.assets.length) add('bad', 'No asset records', 'Add cash, property, vehicle, investment, and retirement assets to calculate net worth.', 'assetsRoot');
    if ((state.assets || []).some(a => !a.name || number(liveAssetValue(a)) < 0)) add('warn', 'Asset records need cleanup', 'One or more assets have missing names or invalid negative values.', 'assetsRoot');
    if ((state.debts || []).some(d => !d.name || number(d.balance) < 0 || number(d.minimumPayment) < 0)) add('warn', 'Debt records need cleanup', 'One or more debts have missing names, negative balances, or negative payment values.', 'debtPayments');
    const missingSecured = (state.debts || []).filter(d => /mortgage|auto|vehicle|home|equity|heloc/i.test(d.type || d.name || '') && !d.securedByAssetId);
    if (missingSecured.length) add('warn', 'Secured debt not linked', `${missingSecured.length} secured debt record(s) are not linked to an asset, so equity and loan-to-value may be incomplete.`, 'debtPayments');
    const staleBills = (state.bills || []).filter(b => {
      const reviewed = new Date(b.lastReviewed || '2020-01-01');
      return (today - reviewed) / (1000 * 60 * 60 * 24) > 270;
    });
    if (staleBills.length) add('warn', 'Bills are stale', `${staleBills.length} recurring bill(s) have not been reviewed in the last 9 months.`, 'bills');
    const uncategorized = (state.budgetCategories || []).filter(b => !b.name || number(b.limit) < 0 || budgetActualForCategory(b) < 0);
    if (uncategorized.length) add('warn', 'Budget records need cleanup', `${uncategorized.length} budget category record(s) have missing names or invalid values.`, 'discretionary');
    const goalsNoDate = (state.largePurchases || []).filter(p => !p.targetDate);
    if (goalsNoDate.length) add('warn', 'Goals missing target dates', `${goalsNoDate.length} goal(s) need target dates for forecast and monthly required savings.`, 'purchaseGoals');
    const allocTotal = (state.allocation || []).reduce((t, a) => t + number(a.current), 0);
    if (state.allocation.length && Math.abs(allocTotal - 100) > 2) add('warn', 'Allocation does not total 100%', `Current TSP allocation totals ${percent(allocTotal)}. Recheck fund percentages.`, 'tspAsset');
    if (!Number.isFinite(m.netWorth) || !Number.isFinite(m.monthlySurplus) || !Number.isFinite(m.emergencyMonths)) add('bad', 'Calculation error detected', 'A core calculation returned an invalid number. Review missing or invalid source records.', 'data');
    if (!issues.length) add('good', 'Data health looks good', 'No blocking issues detected. Continue refreshing balances and reviewing recurring items monthly.', 'assetsRoot');
    if ((state.transactions || []).some(t => !t.category || !t.date || !t.merchant)) add('warn', 'Incomplete transactions', 'Some transactions are missing date, merchant, or category. Open Transaction Center to normalize them.', 'transactions');
    return issues;
  }

  function severityClass(sev) {
    return sev === 'bad' ? 'negative' : sev === 'warn' ? 'warning' : 'positive';
  }

  function dataHealthPanel(limit = 5) {
    const issues = dataHealthIssues();
    return `<div class="reco-list">${issues.slice(0, limit).map(issue => `<div class="reco-item" data-node-id="${escapeHtml(issue.nodeId)}" tabindex="0"><div class="reco-top"><div class="reco-title ${severityClass(issue.severity)}">${escapeHtml(issue.title)}</div><div class="reco-impact">${escapeHtml(issue.severity.toUpperCase())}</div></div><div class="reco-body">${escapeHtml(issue.body)}</div></div>`).join('')}</div>`;
  }

  function formulaForNode(id, m) {
    const util = creditUtilization();
    const fixedExpenseRatio = m.income > 0 ? (m.billsTotal + m.debtMinimum) / m.income * 100 : 0;
    const library = {
      assetsRoot: { label: 'Net Worth', formula: 'Total live asset value − total debt balance', result: currency(m.netWorth), inputs: [['Assets', currency(m.assetTotal)], ['Debts', currency(m.debtTotal)]] },
      budget: { label: 'Reconciled Cash Flow', formula: 'Reconciled income − reconciled bills − reconciled standalone debt payments − variable transaction spend − sinking fund allocations', result: currency(m.monthlySurplus), inputs: [['Income', currency(m.income)], ['Bills', currency(m.billsTotal)], ['Debt payments', currency(m.standaloneDebtPayment)], ['Variable spend', currency(m.budgetSpent)], ['Sinking funds', currency(m.fundAllocation)], ['Period', m.reportingPeriod.label]] },
      cashflowReconciliation: { label: 'Actual vs Planned Reconciliation', formula: 'Use actual transactions where matched; use planned records only for unmatched remaining items; monthlyize multi-month periods', result: currency(m.monthlySurplus), inputs: [['Cash-flow mode', (m.reconciliation || {}).mode || 'planned'], ['Transactions used', String(((m.transactionActuals || {}).rows || []).length)], ['Matched bills', String(number((m.reconciliation || {}).matchedBills))], ['Unmatched bills', String(number((m.reconciliation || {}).unmatchedBills))], ['Matched income', String(number((m.reconciliation || {}).matchedIncome))], ['Matched debt payments', String(number((m.reconciliation || {}).matchedDebts))]] },
      income: { label: 'Monthly Income', formula: 'Sum of net monthly income streams', result: currency(m.income), inputs: [['Income streams', String(state.incomeStreams.length)], ['Gross income', currency(m.grossIncome || m.income)]] },
      bills: { label: 'Recurring Bills', formula: 'Sum of monthly recurring bill amounts', result: currency(m.billsTotal), inputs: [['Bill records', String(state.bills.length)], ['Optional bills', currency(m.optionalBills)]] },
      debtPayments: { label: 'Debt-to-Income', formula: 'Total debt minimum payments ÷ gross monthly income', result: percent(m.debtToIncome), inputs: [['Debt minimums', currency(m.debtMinimum)], ['Gross income', currency(m.grossIncome || m.income)]] },
      discretionary: { label: 'Budget Pressure', formula: 'Actual category spending vs planned category limit', result: currency(m.budgetOver) + ' over', inputs: [['Budget limit', currency(m.budgetLimit)], ['Actual spending', currency(m.budgetSpent)]] },
      funds: { label: 'Sinking Funds', formula: 'Monthly allocations reserved for planned expenses', result: currency(m.fundAllocation), inputs: [['Allocated', currency(m.fundAllocation)], ['Used', currency(m.fundUsed)]] },
      surplus: { label: 'Unassigned Surplus', formula: 'Positive remaining cash flow after modeled outflows', result: currency(m.monthlySurplus), inputs: [['Monthly surplus', currency(m.monthlySurplus)], ['Suggested next-dollar route', currency(Math.max(0, m.monthlySurplus * .4))]] },
      cashAssets: { label: 'Liquid Net Worth', formula: 'Assets marked liquid or cash category', result: currency(m.cashAssets), inputs: [['Cash assets', currency(m.cashAssets)], ['All assets', currency(m.assetTotal)]] },
      emergencyFund: { label: 'Emergency Fund Months', formula: 'Liquid cash ÷ monthly essential expense base', result: m.emergencyMonths.toFixed(1) + ' months', inputs: [['Liquid cash', currency(m.cashAssets)], ['Expense base', currency(m.billsTotal + m.standaloneDebtPayment + m.budgetSpent)]] },
      tspAsset: { label: 'Path to $1M', formula: 'Current TSP balance compounded with employee contributions, catch-up, agency match, and selected return assumption', result: percent(m.goalProgress), inputs: [['Current TSP', currency(m.tspBalance)], ['Target', currency(m.targetGoal)], ['Monthly employee', currency(m.tspMonthly)], ['Agency match monthly', currency(m.matchMonthly)]] },
      tspContrib: { label: 'Contribution Pacing', formula: 'Annual employee contribution ÷ configured annual limit', result: currency(number(state.tsp.employeeContributionAnnual) + number(state.tsp.catchUpAnnual)), inputs: [['Employee annual', currency(number(state.tsp.employeeContributionAnnual))], ['Catch-up annual', currency(number(state.tsp.catchUpAnnual))], ['Pay periods', String(number(state.tsp.payPeriods, 26))]] },
      tspGoal: { label: 'Retirement Goal Year', formula: 'First projected year when balance exceeds target goal', result: m.goalHit ? String(m.goalHit.year) : 'Beyond plan', inputs: [['Target', currency(m.targetGoal)], ['Return assumption', percent(number((state.tsp.returns || {}).moderate || 0.08) * 100)]] },
      purchaseGoals: { label: 'Required Goal Savings', formula: '(Goal cost − saved) ÷ months until target date', result: m.nextPurchase ? currency(m.nextPurchase.requiredMonthly) + '/mo' : '$0/mo', inputs: [['Next goal', m.nextPurchase ? m.nextPurchase.name : 'None'], ['Remaining', m.nextPurchase ? currency(m.nextPurchase.remaining) : '$0'], ['Months', m.nextPurchase ? String(m.nextPurchase.months) : '0']] },
      forecast: { label: 'Forecasted Cash Balance', formula: 'Starting liquid cash + monthly income − recurring bills − standalone debt payments − budget envelopes − sinking fund allocations', result: currency((forecastRows(forecastHorizonMonths()).slice(-1)[0] || {}).balance || m.cashAssets), inputs: [['Starting liquid cash', currency(m.cashAssets)], ['Monthly income', currency(m.income)], ['Bills', currency(m.billsTotal)], ['Debt payments', currency(standaloneDebtForecastRecords().reduce((t,d)=>t+number(d.minimumPayment),0))], ['Budget envelopes', currency(m.budgetLimit)], ['Sinking funds', currency(m.fundAllocation)]] },
      creditUtilization: { label: 'Credit Utilization', formula: 'Revolving balances ÷ revolving limits', result: percent(util), inputs: [['Utilization', percent(util)], ['Credit accounts', String((state.creditAccounts || []).length)]] },
      fixedExpenseRatio: { label: 'Fixed Expense Ratio', formula: '(Bills + debt minimums) ÷ net monthly income', result: percent(fixedExpenseRatio), inputs: [['Bills + debt', currency(m.billsTotal + m.debtMinimum)], ['Net income', currency(m.income)]] }
    };
    if (String(id || '').startsWith('node-asset-') || String(id || '').startsWith('node-equity-')) {
      const assetId = id.replace('node-asset-', '').replace('node-equity-', '');
      const asset = (state.assets || []).find(a => a.id === assetId);
      const linked = asset ? debtsSecuredByAsset(asset.id) : [];
      const debt = linked.reduce((t, d) => t + number(d.balance), 0);
      const value = asset ? liveAssetValue(asset) : 0;
      return { label: 'Asset Equity', formula: 'Asset value − all debts secured by this asset', result: currency(value - debt), inputs: [['Asset value', currency(value)], ['Linked debts', currency(debt)], ['Loan-to-value', value > 0 ? percent(debt / value * 100) : 'n/a']] };
    }
    if (String(id || '').startsWith('node-debt-')) {
      const debtId = id.replace('node-debt-', '');
      const debt = (state.debts || []).find(d => d.id === debtId);
      const months = debt ? monthsToPayoff(debt) : Infinity;
      return { label: 'Debt Payoff', formula: 'Amortized payoff based on balance, APR, and payment', result: Number.isFinite(months) ? Math.ceil(months) + ' months' : 'Not amortizing', inputs: debt ? [['Balance', currency(debt.balance)], ['APR', percent(number(debt.apr))], ['Payment', currency(debt.minimumPayment)]] : [] };
    }
    return library[id] || { label: 'Linked Financial Detail', formula: 'This node is calculated from linked source records.', result: '', inputs: [] };
  }

  function sourceRecordsForNode(id) {
    const all = [];
    const addRows = (rows, type, nameField, amountField, section) => (rows || []).forEach(r => all.push({ type, label: r[nameField] || r.fund || r.creditor || r.category || r.id, amount: amountField ? number(r[amountField]) : null, meta: r.category || r.type || r.status || r.priority || '', section, id: r.id }));
    if (id === 'income') addRows(state.incomeStreams, 'Income', 'name', 'netMonthly', 'incomeStreams');
    else if (id === 'forecast') {
      addRows(state.incomeStreams, 'Forecast Income', 'name', 'netMonthly', 'incomeStreams');
      addRows(state.bills, 'Forecast Bill', 'name', 'amount', 'bills');
      addRows(standaloneDebtForecastRecords(), 'Forecast Debt', 'name', 'minimumPayment', 'debts');
      addRows(state.budgetCategories, 'Forecast Budget', 'name', 'limit', 'budgetCategories');
      addRows(state.transactions, 'Actual Transaction', 'merchant', 'amount', 'transactions');
      addRows(state.discretionaryFunds, 'Forecast Fund', 'name', 'allocation', 'discretionaryFunds');
      addRows(state.largePurchases, 'Goal Pressure', 'name', 'cost', 'largePurchases');
    }
    else if (id === 'bills') addRows(state.bills, 'Bill', 'name', 'amount', 'bills');
    else if (id === 'debtPayments' || id === 'extraDebt') addRows(state.debts, 'Debt', 'name', 'balance', 'debts');
    else if (id === 'discretionary') addRows(state.budgetCategories, 'Budget', 'name', 'spent', 'budgetCategories');
    else if (id === 'funds') addRows(state.discretionaryFunds, 'Fund', 'name', 'allocation', 'discretionaryFunds');
    else if (id === 'purchaseGoals') addRows(state.largePurchases, 'Goal', 'name', 'cost', 'largePurchases');
    else if (id === 'tspAsset' || id === 'tspContrib' || id === 'tspGoal') {
      all.push({ type: 'TSP', label: state.tsp.planName || 'TSP profile', amount: number(state.tsp.currentBalance), meta: 'Retirement assumptions', section: 'allocation', id: 'tsp' });
      addRows(state.allocation, 'Allocation', 'fund', null, 'allocation');
    } else if (id === 'cashAssets' || id === 'emergencyFund') {
      addRows((state.assets || []).filter(a => a.liquid || a.category === 'Cash'), 'Cash Asset', 'name', 'value', 'assets');
      addRows(state.bills, 'Expense Source', 'name', 'amount', 'bills');
    } else if (id === 'assetsRoot') addRows(state.assets, 'Asset', 'name', 'value', 'assets');
    else if (String(id || '').startsWith('node-asset-') || String(id || '').startsWith('node-equity-')) {
      const assetId = id.replace('node-asset-', '').replace('node-equity-', '');
      const asset = (state.assets || []).find(a => a.id === assetId);
      if (asset) all.push({ type: 'Asset', label: asset.name, amount: liveAssetValue(asset), meta: asset.category || '', section: 'assets', id: asset.id });
      addRows(asset ? debtsSecuredByAsset(asset.id) : [], 'Linked Debt', 'name', 'balance', 'debts');
    } else if (String(id || '').startsWith('node-debt-')) {
      const debtId = id.replace('node-debt-', '');
      const debt = (state.debts || []).find(d => d.id === debtId);
      if (debt) all.push({ type: 'Debt', label: debt.name, amount: number(debt.balance), meta: debt.type || '', section: 'debts', id: debt.id });
    } else {
      addRows(state.assets, 'Asset', 'name', 'value', 'assets');
      addRows(state.debts, 'Debt', 'name', 'balance', 'debts');
    }
    return all.slice(0, 12);
  }

  function sourceRecordCards(id) {
    const records = sourceRecordsForNode(id);
    if (!records.length) return '<p class="muted">No source records are linked yet.</p>';
    return `<div class="source-list">${records.map(r => `<button type="button" class="source-row" data-nav-view="data" data-nav-section="${escapeHtml(r.section || 'incomeStreams')}"><span><strong>${escapeHtml(r.label)}</strong><small>${escapeHtml(r.type)}${r.meta ? ' · ' + escapeHtml(r.meta) : ''}</small></span><span>${r.amount === null || r.amount === undefined ? 'Open →' : currency(r.amount)}</span></button>`).join('')}</div>`;
  }

  function calculationBox(id, m = metrics()) {
    const calc = formulaForNode(id, m);
    return `<div class="calc-box"><div class="calc-head"><span class="tag">Explain Calculation</span><strong>${escapeHtml(calc.result || calc.label)}</strong></div><p><strong>${escapeHtml(calc.label)}</strong>: ${escapeHtml(calc.formula)}</p><div>${(calc.inputs || []).map(([label, value]) => `<div class="detail-metric"><span>${escapeHtml(label)}</span><span>${escapeHtml(value)}</span></div>`).join('')}</div><p class="editor-note">Confidence: medium/high when all source records are fresh. Warnings appear in Data Health when source data is stale, missing, or invalid.</p></div>`;
  }

  function relatedActionsHtml(id) {
    const actions = [
      ['data', 'Open source records', 'data'],
      ['planning', 'Run scenario', 'planning'],
      ['reports', 'View report', 'reports']
    ];
    if (/debt|extraDebt|node-debt/i.test(id)) actions.splice(1, 0, ['debt', 'Open Debt Center', 'debt']);
    if (/tsp|retirement/i.test(id)) actions.splice(1, 0, ['retirement', 'Open Retirement', 'retirement']);
    if (/budget|discretionary|bills|income|surplus/i.test(id)) actions.splice(1, 0, ['cashflow', 'Open Cash Flow', 'cashflow']);
    if (/transaction|merchant|budget/i.test(id)) actions.splice(1, 0, ['transactions', 'Open Transactions', 'transactions']);
    return `<div class="action-row no-print">${actions.slice(0,5).map(a => `<button type="button" class="ghost-button" data-nav-view="${a[2]}">${escapeHtml(a[1])}</button>`).join('')}</div>`;
  }

  function sankeyCashFlowChart(m) {
    const w = 960, h = 360;
    const income = Math.max(1, m.income);
    const flows = [
      { id: 'bills', label: 'Bills', value: m.billsTotal, color: 'var(--warn)', y: 32 },
      { id: 'debtPayments', label: 'Debt', value: m.standaloneDebtPayment, color: 'var(--bad)', y: 106 },
      { id: 'discretionary', label: 'Spending', value: m.budgetSpent, color: 'var(--info)', y: 180 },
      { id: 'funds', label: 'Sinking funds', value: m.fundAllocation, color: 'var(--primary)', y: 254 },
      { id: 'surplus', label: 'Surplus', value: Math.max(0, m.monthlySurplus), color: 'var(--good)', y: 304 }
    ].filter(f => f.value > 0);
    const scale = v => Math.max(10, Math.min(88, v / income * 120));
    const paths = flows.map(f => {
      const thick = scale(f.value);
      const x1 = 240, x2 = 650, y1 = 180, y2 = f.y;
      return `<path class="sankey-path" data-node-id="${f.id}" d="M ${x1} ${y1} C 390 ${y1}, 455 ${y2}, ${x2} ${y2}" stroke="${f.color}" stroke-width="${thick}" opacity=".22" fill="none"><title>${escapeHtml(f.label)} ${currency(f.value)}</title></path>`;
    }).join('');
    const labels = flows.map(f => `<g class="sankey-node" data-node-id="${f.id}" tabindex="0" transform="translate(690 ${f.y - 20})"><rect width="220" height="46" rx="15"></rect><text x="14" y="19">${escapeHtml(f.label)}</text><text x="14" y="36" class="muted-svg">${currency(f.value)} · ${percent(f.value / income * 100)}</text></g>`).join('');
    return `<svg class="svg-chart sankey-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Cash-flow Sankey map">
      <g class="sankey-node" data-node-id="income" tabindex="0" transform="translate(30 140)"><rect width="190" height="84" rx="18"></rect><text x="16" y="30">Income</text><text x="16" y="56" class="muted-svg">${currency(m.income)}/mo</text></g>
      <g class="sankey-node" data-node-id="budget" tabindex="0" transform="translate(300 140)"><rect width="190" height="84" rx="18"></rect><text x="16" y="30">Budget Core</text><text x="16" y="56" class="muted-svg">${currency(m.monthlyOutflow)} out</text></g>
      <path class="sankey-path" data-node-id="budget" d="M 220 182 C 245 182, 270 182, 300 182" stroke="var(--accent)" stroke-width="74" opacity=".22" fill="none"></path>
      ${paths}
      ${labels}
    </svg>`;
  }

  function forecastHorizonMonths() {
    const saved = number(state.ui && state.ui.forecastMonths, 12);
    return [1, 3, 12].includes(saved) ? saved : 12;
  }

  function monthLabel(date, long = false) {
    return date.toLocaleString('en-US', { month: long ? 'long' : 'short', year: 'numeric' });
  }

  function eventDateForMonth(monthDate, dueDay = 1) {
    const last = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
    return new Date(monthDate.getFullYear(), monthDate.getMonth(), Math.max(1, Math.min(last, number(dueDay, 1))));
  }

  function standaloneDebtForecastRecords() {
    const billNames = new Set((state.bills || []).map(b => String(b.name || '').trim().toLowerCase()));
    return (state.debts || []).filter(d => !billNames.has(String(d.name || '').trim().toLowerCase()) && number(d.minimumPayment) > 0);
  }

  function monthlyGoalFundingNeed() {
    return (state.largePurchases || []).reduce((total, goal) => {
      const remaining = Math.max(0, number(goal.cost) - number(goal.saved));
      const months = monthsBetween(today, goal.targetDate);
      return total + (months > 0 ? remaining / months : remaining);
    }, 0);
  }

  function forecastEventRows(months = 12) {
    const events = [];
    for (let i = 0; i < months; i += 1) {
      const monthDate = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const month = monthLabel(monthDate);
      const push = (partial) => {
        const date = eventDateForMonth(monthDate, partial.day || 1);
        events.push({ month, date, dateLabel: date.toLocaleString('en-US', { month: 'short', day: 'numeric' }), ...partial });
      };
      (state.incomeStreams || []).forEach(row => {
        if (number(row.netMonthly) > 0) push({ type: 'Income', label: row.name || 'Income', amount: number(row.netMonthly), direction: 'in', day: 1, nodeId: 'income', section: 'incomeStreams' });
      });
      (state.bills || []).forEach(row => {
        if (number(row.amount) > 0) push({ type: row.essential ? 'Essential bill' : 'Optional bill', label: row.name || 'Bill', amount: -number(row.amount), direction: 'out', day: number(row.dueDay, 15), nodeId: 'bills', section: 'bills' });
      });
      standaloneDebtForecastRecords().forEach(row => {
        push({ type: 'Debt payment', label: row.name || 'Debt', amount: -number(row.minimumPayment), direction: 'out', day: 15, nodeId: `node-debt-${row.id}`, section: 'debts' });
      });
      const budgetPlan = sum(state.budgetCategories, 'limit');
      if (budgetPlan > 0) push({ type: 'Budget plan', label: 'Variable spending envelope', amount: -budgetPlan, direction: 'out', day: 16, nodeId: 'discretionary', section: 'budgetCategories' });
      const funds = sum(state.discretionaryFunds, 'allocation');
      if (funds > 0) push({ type: 'Sinking funds', label: 'Planned reserves', amount: -funds, direction: 'out', day: 5, nodeId: 'funds', section: 'discretionaryFunds' });
      const goalNeed = monthlyGoalFundingNeed();
      if (goalNeed > 0) push({ type: 'Goal pressure', label: 'Goal funding need', amount: -goalNeed, direction: 'advisory', day: 10, nodeId: 'purchaseGoals', section: 'largePurchases', advisory: true });
    }
    return events.sort((a, b) => a.date - b.date || Math.abs(b.amount) - Math.abs(a.amount));
  }

  function forecastRows(months = 12) {
    const events = forecastEventRows(months);
    const rows = [];
    let balance = metrics().cashAssets;
    for (let i = 0; i < months; i += 1) {
      const date = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const month = monthLabel(date);
      const monthEvents = events.filter(e => e.month === month && !e.advisory);
      const advisoryEvents = events.filter(e => e.month === month && e.advisory);
      const income = monthEvents.filter(e => e.amount > 0).reduce((t, e) => t + e.amount, 0);
      const outflow = Math.abs(monthEvents.filter(e => e.amount < 0).reduce((t, e) => t + e.amount, 0));
      const surplus = income - outflow;
      balance += surplus;
      rows.push({
        month,
        monthLong: monthLabel(date, true),
        income,
        outflow,
        surplus,
        balance,
        events: monthEvents,
        advisoryEvents,
        goalNeed: Math.abs(advisoryEvents.reduce((t, e) => t + e.amount, 0)),
        eventCount: monthEvents.length
      });
    }
    return rows;
  }

  function forecastStats(rows, m = metrics()) {
    const ending = rows.length ? rows[rows.length - 1].balance : m.cashAssets;
    const minimum = rows.length ? rows.reduce((min, r) => r.balance < min.balance ? r : min, rows[0]) : null;
    const firstNegative = rows.find(r => r.balance < 0);
    const monthlyNet = rows.length ? rows[0].surplus : m.monthlySurplus;
    const monthsToZero = monthlyNet < 0 ? Math.max(0, m.cashAssets / Math.abs(monthlyNet)) : Infinity;
    const runwayLabel = Number.isFinite(monthsToZero) ? monthsToZero.toFixed(1) + ' mo' : 'Building';
    const goalNeed = monthlyGoalFundingNeed();
    const goalGap = Math.max(0, goalNeed - Math.max(0, monthlyNet));
    return { ending, minimum, firstNegative, monthlyNet, monthsToZero, runwayLabel, goalNeed, goalGap };
  }

  function forecastLineChart(rows) {
    if (!rows.length) return '';
    const w = 900, h = 280, pad = 42;
    const vals = rows.flatMap(r => [r.balance, 0]);
    let min = Math.min(...vals), max = Math.max(...vals, 1);
    if (min === max) max += 1;
    const band = max - min;
    max += band * .08;
    min -= band * .08;
    const x = i => pad + i / Math.max(1, rows.length - 1) * (w - pad * 2);
    const y = v => h - pad - (v - min) / (max - min) * (h - pad * 2);
    const path = rows.map((r, i) => `${i ? 'L' : 'M'} ${x(i).toFixed(1)} ${y(r.balance).toFixed(1)}`).join(' ');
    const zeroY = y(0);
    return `<svg class="svg-chart forecast-lab-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Projected cash balance forecast">
      <line class="chart-axis" x1="${pad}" y1="${h-pad}" x2="${w-pad}" y2="${h-pad}" />
      <line class="chart-axis" x1="${pad}" y1="${pad}" x2="${pad}" y2="${h-pad}" />
      <line class="chart-grid-line" x1="${pad}" y1="${zeroY.toFixed(1)}" x2="${w-pad}" y2="${zeroY.toFixed(1)}" />
      <path class="chart-area" d="${path} L ${x(rows.length-1).toFixed(1)} ${h-pad} L ${pad} ${h-pad} Z"></path>
      <path class="chart-line" d="${path}"></path>
      ${rows.map((r,i) => `<circle class="chart-point ${r.balance < 0 ? 'chart-point-risk' : ''}" data-node-id="forecast" cx="${x(i).toFixed(1)}" cy="${y(r.balance).toFixed(1)}" r="4"><title>${r.month}: ${currency(r.balance)} projected cash · ${currency(r.surplus)} net</title></circle>`).join('')}
      <text x="${pad}" y="22" class="chart-label">${currency(max)}</text>
      <text x="${pad + 6}" y="${Math.max(18, zeroY - 6).toFixed(1)}" class="chart-label">$0 line</text>
      <text x="${pad}" y="${h-8}" class="chart-label">${rows[0].month}</text>
      <text x="${w-pad}" y="${h-8}" text-anchor="end" class="chart-label">${rows[rows.length-1].month}</text>
    </svg>`;
  }

  function forecastRiskPanel(rows, m = metrics()) {
    const stats = forecastStats(rows, m);
    const risks = [];
    if (stats.firstNegative) risks.push({ severity: 'bad', title: 'Cash shortfall projected', body: `${stats.firstNegative.month} falls below zero at ${currency(stats.firstNegative.balance)}.` });
    if (stats.minimum && stats.minimum.balance < m.monthlyOutflow) risks.push({ severity: 'warn', title: 'Low cash cushion', body: `${stats.minimum.month} is the lowest projected cash month at ${currency(stats.minimum.balance)}.` });
    if (stats.goalGap > 0) risks.push({ severity: 'warn', title: 'Goal funding gap', body: `Large-purchase goals need about ${currency(stats.goalNeed)}/mo; current forecast leaves a ${currency(stats.goalGap)}/mo gap.` });
    if (stats.monthlyNet < 0) risks.push({ severity: 'bad', title: 'Negative monthly plan', body: `Modeled monthly net is ${currency(stats.monthlyNet)}. Reduce planned spend, delay goals, or increase income.` });
    if (!risks.length) risks.push({ severity: 'good', title: 'Forecast stable', body: 'No projected negative-cash month in the selected horizon.' });
    return `<div class="forecast-risk-list">${risks.map(r => `<div class="forecast-risk ${escapeHtml(r.severity)}" data-node-id="forecast" tabindex="0"><strong>${escapeHtml(r.title)}</strong><p>${escapeHtml(r.body)}</p></div>`).join('')}</div>`;
  }

  function forecastAssumptionPanel(rows, m = metrics()) {
    const budgetPlan = sum(state.budgetCategories, 'limit');
    const standaloneDebt = standaloneDebtForecastRecords().reduce((t, d) => t + number(d.minimumPayment), 0);
    return `<div class="calc-box"><div class="calc-head"><span class="tag">Forecast assumptions</span><strong>${rows.length} month horizon</strong></div>
      <p>The lab starts with liquid cash and applies scheduled monthly inflows and planned outflows. Goal funding appears as pressure unless it is already represented in sinking funds.</p>
      <div class="detail-metric"><span>Starting liquid cash</span><span>${currency(m.cashAssets)}</span></div>
      <div class="detail-metric"><span>Monthly income</span><span>${currency(m.income)}</span></div>
      <div class="detail-metric"><span>Bills</span><span>${currency(m.billsTotal)}</span></div>
      <div class="detail-metric"><span>Standalone debt payments</span><span>${currency(standaloneDebt)}</span></div>
      <div class="detail-metric"><span>Budget plan</span><span>${currency(budgetPlan)}</span></div>
      <div class="detail-metric"><span>Sinking funds</span><span>${currency(m.fundAllocation)}</span></div>
      <p class="editor-note">Forecasts are planning estimates. They do not pull live bank transactions and should be checked against actual statements before decisions.</p></div>`;
  }

  function forecastEventList(events, limit = 18) {
    const visible = events.slice(0, limit);
    if (!visible.length) return '<p class="muted">No forecast events are modeled yet.</p>';
    return `<div class="forecast-event-list">${visible.map(e => `<button type="button" class="forecast-event ${e.amount >= 0 ? 'inflow' : e.advisory ? 'advisory' : 'outflow'}" data-node-id="${escapeHtml(e.nodeId || 'forecast')}" tabindex="0"><span><strong>${escapeHtml(e.dateLabel)} · ${escapeHtml(e.label)}</strong><small>${escapeHtml(e.type)}${e.advisory ? ' · advisory pressure' : ''}</small></span><b>${e.advisory ? 'Need ' : ''}${currency(Math.abs(e.amount))}</b></button>`).join('')}</div>`;
  }

  function forecastCalendarTable(rows) {
    return `<div class="table-wrap"><table><thead><tr><th>Month</th><th>Events</th><th>Income</th><th>Outflow</th><th>Net</th><th>Goal pressure</th><th>Projected cash</th></tr></thead><tbody>${rows.map(r=>`<tr class="row-link" data-node-id="forecast"><td>${escapeHtml(r.month)}</td><td>${escapeHtml(r.eventCount)}</td><td class="amount">${currency(r.income)}</td><td class="amount">${currency(r.outflow)}</td><td class="amount ${r.surplus>=0?'positive':'negative'}">${currency(r.surplus)}</td><td class="amount ${r.goalNeed>Math.max(0,r.surplus)?'warning':'positive'}">${currency(r.goalNeed)}</td><td class="amount ${r.balance>=0?'positive':'negative'}">${currency(r.balance)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function debtStrategyRows(extra = 0, strategy = 'avalanche') {
    return [...(state.debts || [])]
      .filter(d => number(d.balance) > 0)
      .sort((a, b) => strategy === 'snowball' ? number(a.balance) - number(b.balance) : number(b.apr) - number(a.apr))
      .map((d, idx) => {
        const appliedExtra = idx === 0 ? extra : 0;
        const months = monthsToPayoff(d, appliedExtra);
        return { debt: d, appliedExtra, months };
      });
  }

  function renderCashFlowWorkspace() {
    const c = $('#cashflow'); if (!c) return;
    const m = metrics();
    c.innerHTML = `<div class="hero-row"><div><div class="eyebrow">Cash Flow · Reconciled money movement</div><h2 id="cashflowTitle">Income, bills, spending, and surplus</h2><p>Transactions are actuals. Income, bills, debts, and budgets are the plan. Aureon reconciles them so the same event is counted once.</p>${reportingControls()}</div><span class="tag">${escapeHtml(m.reportingPeriod.label)} · ${percent(m.savingsRate)} savings rate</span></div>
      <div class="grid kpi-grid">
        ${kpi('Income', animatedNumber(m.income, 'currency'), `${state.incomeStreams.length} income records`, '', 'income')}
        ${kpi('Expenses', animatedNumber(m.monthlyOutflow, 'currency'), `${currency(m.billsTotal)} bills · ${currency(m.budgetSpent)} spending`, '', 'budget')}
        ${kpi('Net Cash Flow', animatedNumber(m.monthlySurplus, 'currency', m.monthlySurplus >= 0 ? 'positive' : 'negative'), `${percent(m.savingsRate)} savings rate`, '', 'surplus')}
        ${kpi('Fixed Expense Ratio', animatedNumber(m.income ? (m.billsTotal + m.debtMinimum) / m.income * 100 : 0, 'percent'), 'Bills + debt minimums ÷ income', '', 'fixedExpenseRatio')}
      </div>
      <div class="grid main-layout" style="margin-top:16px;"><div class="grid">
        <div class="card chart-card"><div class="card-header"><div><h3>Cash-flow map</h3><p>Income moves through the budget core into bills, debt, spending, sinking funds, and surplus.</p></div><button class="ghost-button" data-node-id="budget">Explain</button></div>${sankeyCashFlowChart(m)}</div>
        <div class="card"><div class="card-header"><div><h3>Spending breakdown</h3><p>Click a row to inspect the source records.</p></div></div>${spendingBreakdownBars(m)}</div>
      </div><aside class="grid"><div class="card"><div class="card-header"><div><h3>Cash-flow summary</h3><p>Traceable reconciled operating picture.</p></div></div>${cashFlowBars(m)}</div><div class="card">${reconciliationSummaryPanel(m)}</div><div class="card">${calculationBox('budget', m)}</div></aside></div>`;
  }

  function reconciliationSummaryPanel(m) {
    const rec = m.reconciliation || {};
    const tx = rec.transactionActuals || transactionActuals();
    const modeLabel = { actual_remaining: 'Actual + planned remaining', actual: 'Actual only', planned: 'Planned only', average: 'Period average', period_average: 'Period average' }[rec.mode] || rec.mode || 'Planned';
    return `<div class="card-header"><div><h3>Reconciliation</h3><p>Prevents imported transactions from double-counting planned income, bills, and debt payments.</p></div><span class="tag">${escapeHtml(modeLabel)}</span></div>
      <div class="detail-metric"><span>Selected period</span><span>${escapeHtml((tx.period || selectedReportingPeriod()).label)}</span></div>
      <div class="detail-metric"><span>Transactions used</span><span>${tx.rows ? tx.rows.length : 0}</span></div>
      <div class="detail-metric"><span>Matched bills</span><span>${number(rec.matchedBills)}/${(state.bills || []).length}</span></div>
      <div class="detail-metric"><span>Matched debt payments</span><span>${number(rec.matchedDebts)}</span></div>
      <div class="detail-metric"><span>Matched income streams</span><span>${number(rec.matchedIncome)}/${(state.incomeStreams || []).length}</span></div>
      <p class="editor-note">${escapeHtml(rec.note || 'Transactions are truth for posted activity. Planned records fill only missing future/remaining items.')}</p>`;
  }

  function renderBudgetWorkspace() {
    const c = $('#budget'); if (!c) return;
    const m = metrics();
    const left = Math.max(0, m.budgetLimit - m.budgetSpent);
    c.innerHTML = `<div class="hero-row"><div><div class="eyebrow">Budget · Spending plan</div><h2 id="budgetTitle">Simple and zero-based budget control</h2><p>Track planned vs actual spending, rollover pressure, watchlists, and dollars left to assign. Budget actuals use variable transaction spending for the selected period.</p>${reportingControls({ includeMode: false, compact: true })}</div><span class="tag">Left to spend ${currency(left)}</span></div>
      <div class="grid kpi-grid">
        ${kpi('Budget Limit', animatedNumber(m.budgetLimit, 'currency'), 'Planned category spend', '', 'discretionary')}
        ${kpi('Actual Spend', animatedNumber(m.budgetSpent, 'currency'), `${currency(m.budgetOver)} over`, m.budgetOver > 0 ? 'negative' : 'positive', 'discretionary')}
        ${kpi('Left to Spend', animatedNumber(left, 'currency'), 'Simple spending plan', '', 'discretionary')}
        ${kpi('Unassigned Surplus', animatedNumber(m.monthlySurplus, 'currency'), 'Available for goals/debt/TSP', '', 'surplus')}
      </div>
      <div class="grid two-col" style="margin-top:16px;"><div class="card"><div class="card-header"><div><h3>Category budget</h3><p>Planned vs actual, sorted by pressure.</p></div><button class="ghost-button" data-nav-view="data" data-nav-section="budgetCategories">Edit categories</button></div>${budgetCategoryTable()}</div><div class="card"><div class="card-header"><div><h3>Watchlists</h3><p>Categories close to or above limit.</p></div></div>${budgetWatchlists()}</div></div>`;
  }

  function budgetCategoryTable() {
    const rows = [...(state.budgetCategories || [])].sort((a,b) => (budgetActualForCategory(b)/Math.max(1, number(b.limit))) - (number(a.spent)/Math.max(1, number(a.limit))));
    if (!rows.length) return '<p class="muted">No budget categories entered.</p>';
    return `<div class="table-wrap"><table><thead><tr><th>Category</th><th>Planned</th><th>Actual</th><th>Left</th><th>Status</th></tr></thead><tbody>${rows.map(r => { const limit=number(r.limit), spent=budgetActualForCategory(r), left=limit-spent; const pct=limit>0?spent/limit*100:0; return `<tr class="row-link" data-nav-view="data" data-nav-section="budgetCategories"><td>${escapeHtml(r.name)}</td><td class="amount">${currency(limit)}</td><td class="amount">${currency(spent)}</td><td class="amount ${left>=0?'positive':'negative'}">${currency(left)}</td><td>${pct>100?'Over':pct>90?'Watch':'OK'}</td></tr>`; }).join('')}</tbody></table></div>`;
  }

  function budgetWatchlists() {
    const rows = (state.budgetCategories || []).filter(r => number(r.limit) > 0 && budgetActualForCategory(r) / number(r.limit) >= .8);
    if (!rows.length) return '<p class="muted">No categories above 80% of plan.</p>';
    return `<div class="reco-list">${rows.map(r => { const pct=budgetActualForCategory(r)/Math.max(1,number(r.limit))*100; return `<div class="reco-item" data-node-id="discretionary"><div class="reco-top"><div class="reco-title ${pct>100?'negative':'warning'}">${escapeHtml(r.name)}</div><div class="reco-impact">${percent(pct,0)}</div></div><div class="reco-body">${currency(budgetActualForCategory(r))} spent against ${currency(number(r.limit))} planned.</div></div>`; }).join('')}</div>`;
  }

  function renderDebtWorkspace() {
    const c = $('#debt'); if (!c) return;
    const m = metrics();
    const extra = Math.max(0, m.monthlySurplus * .4);
    c.innerHTML = `<div class="hero-row"><div><div class="eyebrow">Debt Center · Payoff intelligence</div><h2 id="debtTitle">Debt payoff, DTI, and secured equity</h2><p>Compare avalanche and snowball priority, see payoff timelines, and trace secured debts back to assets.</p></div><span class="tag">Extra-payment model ${currency(extra)}/mo</span></div>
      <div class="grid kpi-grid">
        ${kpi('Total Debt', animatedNumber(m.debtTotal, 'currency'), `${state.debts.length} debt accounts`, '', 'debtPayments')}
        ${kpi('Debt-to-Income', animatedNumber(m.debtToIncome, 'percent', m.debtToIncome > 36 ? 'negative' : 'positive'), 'Minimum payments ÷ gross income', '', 'debtPayments')}
        ${kpi('Credit Utilization', animatedNumber(creditUtilization(), 'percent'), 'Revolving credit balances', '', 'creditUtilization')}
        ${kpi('Monthly Debt Payments', animatedNumber(m.debtMinimum, 'currency'), 'All modeled minimums', '', 'debtPayments')}
      </div>
      <div class="grid two-col" style="margin-top:16px;"><div class="card"><div class="card-header"><div><h3>Debt accounts</h3><p>Balances, APRs, payoff estimates, and linked assets.</p></div><button class="ghost-button" data-nav-view="data" data-nav-section="debts">Edit debts</button></div>${debtTable()}</div><div class="card"><div class="card-header"><div><h3>Strategy comparison</h3><p>Avalanche targets highest APR first; snowball targets smallest balance first.</p></div></div>${debtStrategyTable(extra)}</div></div>`;
  }

  function debtTable() {
    const rows = state.debts || [];
    if (!rows.length) return '<p class="muted">No debt accounts entered.</p>';
    return `<div class="table-wrap"><table><thead><tr><th>Debt</th><th>Balance</th><th>APR</th><th>Payment</th><th>Payoff</th><th>Secured by</th></tr></thead><tbody>${rows.map(d => { const months=monthsToPayoff(d); const asset=(state.assets||[]).find(a=>a.id===d.securedByAssetId); return `<tr class="row-link" data-node-id="node-debt-${escapeHtml(d.id)}"><td>${escapeHtml(d.name)}</td><td class="amount">${currency(d.balance)}</td><td>${percent(number(d.apr))}</td><td class="amount">${currency(d.minimumPayment)}</td><td>${Number.isFinite(months)?Math.ceil(months)+' mo':'Not amortizing'}</td><td>${asset?escapeHtml(asset.name):'<span class="muted">Unlinked</span>'}</td></tr>`; }).join('')}</tbody></table></div>`;
  }

  function debtStrategyTable(extra) {
    const avalanche = debtStrategyRows(extra, 'avalanche');
    const snowball = debtStrategyRows(extra, 'snowball');
    const render = (title, rows) => `<h4>${title}</h4><div class="source-list">${rows.slice(0,4).map((r,i)=>`<button class="source-row" data-node-id="node-debt-${escapeHtml(r.debt.id)}"><span><strong>${i+1}. ${escapeHtml(r.debt.name)}</strong><small>${percent(number(r.debt.apr))} APR · ${r.appliedExtra?currency(r.appliedExtra)+' extra/mo':'minimum only'}</small></span><span>${Number.isFinite(r.months)?Math.ceil(r.months)+' mo':'∞'}</span></button>`).join('')}</div>`;
    return `${render('Avalanche', avalanche)}${render('Snowball', snowball)}<p class="editor-note">This is a directional simulator; actual payoff depends on exact statement cycles, fees, rate changes, and payment posting.</p>`;
  }

  function renderGoalsWorkspace() {
    const c = $('#goals'); if (!c) return;
    const goals = (state.largePurchases || []).map(p => ({ ...p, remaining: Math.max(0, number(p.cost)-number(p.saved)), months: monthsBetween(today,p.targetDate), pct: number(p.cost)>0?number(p.saved)/number(p.cost)*100:0 }));
    c.innerHTML = `<div class="hero-row"><div><div class="eyebrow">Goals · Purchases and milestones</div><h2 id="goalsTitle">Emergency fund, large purchases, and milestones</h2><p>Connect goals to the surplus, forecast, and scenario simulator so each purchase has an affordability path.</p></div><button class="ghost-button" data-nav-view="data" data-nav-section="largePurchases">Edit goals</button></div>
      <div class="grid kpi-grid">${kpi('Emergency Coverage', animatedNumber(metrics().emergencyMonths, 'months'), `${currency(metrics().cashAssets)} liquid cash`, '', 'emergencyFund')}${kpi('Next Purchase Need', goals[0]?currency(goals[0].remaining):'$0', goals[0]?`${goals[0].months} months remaining`:'No goals entered', '', 'purchaseGoals')}${kpi('Available Surplus', animatedNumber(metrics().monthlySurplus,'currency'), 'Can fund goals or debt', '', 'surplus')}</div>
      <div class="grid three-col" style="margin-top:16px;">${goals.length?goals.map(g=>`<div class="card kpi-linked" data-node-id="purchaseGoals" tabindex="0"><div class="card-header"><div><h3>${escapeHtml(g.name)}</h3><p>${escapeHtml(g.priority || 'Medium')} priority · target ${escapeHtml(g.targetDate || 'not set')}</p></div><span class="tag">${percent(g.pct,0)}</span></div><div class="kpi-value">${currency(g.remaining)}</div><div class="kpi-meta">${currency(g.months>0?g.remaining/g.months:g.remaining)}/mo required</div><div class="progress good" style="margin-top:12px;">${progressFill(Math.min(100,g.pct))}</div></div>`).join(''):'<div class="card"><p class="muted">No goals entered yet.</p></div>'}</div>`;
  }

  function renderRetirementWorkspace() {
    const c = $('#retirement'); if (!c) return;
    const m = metrics();
    const drift = (state.allocation || []).map(a => ({ ...a, drift: number(a.current)-number(a.target) })).sort((a,b)=>Math.abs(b.drift)-Math.abs(a.drift));
    c.innerHTML = `<div class="hero-row"><div><div class="eyebrow">Retirement · TSP path</div><h2 id="retirementTitle">Path to ${currency(m.targetGoal)}</h2><p>Contribution pacing, allocation drift, and scenario-ready projection intelligence for the retirement engine.</p></div><span class="tag">Goal year ${m.goalHit?m.goalHit.year:'Beyond plan'}</span></div>
      <div class="grid kpi-grid">${kpi('TSP Balance', animatedNumber(m.tspBalance,'currency'), `${percent(m.goalProgress)} of target`, '', 'tspAsset')}${kpi('Monthly Contribution', animatedNumber(m.tspMonthly,'currency'), `${currency(m.matchMonthly)} agency match/mo`, '', 'tspContrib')}${kpi('Projected Goal Year', m.goalHit?String(m.goalHit.year):'Beyond', 'Moderate return scenario', '', 'tspGoal')}</div>
      <div class="grid main-layout" style="margin-top:16px;"><div class="card chart-card"><div class="card-header"><div><h3>TSP projection</h3><p>Estimated history, current balance, and projected path.</p></div><button class="ghost-button" data-node-id="tspAsset">Explain</button></div>${projectionChart(m.projections, m.targetGoal, projectionHistorySeries())}</div><aside class="grid"><div>${contributionPacingPanel()}</div><div class="card"><div class="card-header"><div><h3>Allocation drift</h3><p>Target vs current percentage points.</p></div><button class="ghost-button" data-nav-view="data" data-nav-section="allocation">Edit</button></div>${allocationDriftTable(drift)}</div></aside></div>`;
  }

  function allocationDriftTable(rows) {
    if (!rows.length) return '<p class="muted">No allocation records entered.</p>';
    return `<div class="table-wrap"><table><thead><tr><th>Fund</th><th>Current</th><th>Target</th><th>Drift</th></tr></thead><tbody>${rows.map(a=>`<tr class="row-link" data-node-id="tspAsset"><td>${escapeHtml(a.fund)}</td><td>${percent(number(a.current))}</td><td>${percent(number(a.target))}</td><td class="${Math.abs(a.drift)>=5?'warning':'positive'}">${a.drift>0?'+':''}${a.drift.toFixed(1)} pts</td></tr>`).join('')}</tbody></table></div>`;
  }

  function renderForecastWorkspace() {
    const c = $('#forecast'); if (!c) return;
    const horizon = forecastHorizonMonths();
    const rows = forecastRows(horizon);
    const events = forecastEventRows(horizon);
    const m = metrics();
    const stats = forecastStats(rows, m);
    const low = stats.firstNegative || (stats.minimum && stats.minimum.balance < m.monthlyOutflow ? stats.minimum : null);
    const horizonLabel = horizon === 1 ? '30-day' : horizon === 3 ? '90-day' : '12-month';
    c.innerHTML = `<div class="hero-row"><div><div class="eyebrow">Forecast Lab · Aureon Horizon</div><h2 id="forecastTitle">${horizonLabel} cash runway and household calendar</h2><p>Projects income, recurring bills, standalone debt payments, budget envelopes, sinking funds, and goal pressure before the money moves.</p></div><span class="tag">${low?'Watch: '+low.month:'No cash shortfall'}</span></div>
      <div class="forecast-toolbar no-print"><div class="horizon-switch" role="group" aria-label="Forecast horizon"><button class="mini-button ${horizon===1?'active':''}" data-forecast-horizon="1">30 days</button><button class="mini-button ${horizon===3?'active':''}" data-forecast-horizon="3">90 days</button><button class="mini-button ${horizon===12?'active':''}" data-forecast-horizon="12">12 months</button></div><button class="ghost-button" data-node-id="forecast">Explain Forecast</button><button class="ghost-button" data-nav-view="data" data-nav-section="bills">Edit bills</button></div>
      <div class="grid kpi-grid">
        ${kpi('Ending Cash', animatedNumber(stats.ending, 'currency', stats.ending >= 0 ? 'positive' : 'negative'), `${horizonLabel} projected balance`, '', 'forecast')}
        ${kpi('Lowest Month', stats.minimum ? animatedNumber(stats.minimum.balance, 'currency', stats.minimum.balance >= 0 ? 'positive' : 'negative') : '$0', stats.minimum ? stats.minimum.month : 'No forecast rows', '', 'forecast')}
        ${kpi('Cash Runway', stats.runwayLabel, stats.monthlyNet >= 0 ? 'Cash position is building' : `${currency(stats.monthlyNet)}/mo modeled net`, '', 'emergencyFund')}
        ${kpi('Goal Gap', animatedNumber(stats.goalGap, 'currency', stats.goalGap > 0 ? 'warning' : 'positive'), `${currency(stats.goalNeed)}/mo total goal pressure`, '', 'purchaseGoals')}
      </div>
      <div class="grid main-layout" style="margin-top:16px;"><div class="card chart-card"><div class="card-header"><div><h3>Projected cash balance</h3><p>Starts with liquid cash and applies source-linked forecast events.</p></div><span class="tag">${events.filter(e=>!e.advisory).length} modeled events</span></div>${forecastLineChart(rows)}</div><aside class="grid"><div class="card"><div class="card-header"><div><h3>Forecast risks</h3><p>Signals that need attention before they hit cash.</p></div></div>${forecastRiskPanel(rows, m)}</div><div class="card">${forecastAssumptionPanel(rows, m)}</div></aside></div>
      <div class="grid two-col" style="margin-top:16px;"><div class="card"><div class="card-header"><div><h3>Upcoming money calendar</h3><p>Source-linked events in date order. Click an item for traceability.</p></div><span class="tag">${horizonLabel}</span></div>${forecastEventList(events)}</div><div class="card"><div class="card-header"><div><h3>Monthly forecast table</h3><p>Income, outflow, net cash, goal pressure, and projected ending cash.</p></div></div>${forecastCalendarTable(rows)}</div></div>`;
    $$('[data-forecast-horizon]', c).forEach(btn => btn.addEventListener('click', () => {
      state.ui = state.ui || {};
      state.ui.forecastMonths = number(btn.dataset.forecastHorizon, 12);
      if (userCanEdit()) saveState();
      renderForecastWorkspace();
    }));
  }



  function renderTransactionsWorkspace() {
    const c = $('#transactions');
    if (!c) return;
    const actuals = transactionActuals();
    const merchants = topMerchants(6);
    const cats = transactionCategoryRows();
    const search = ((state.ui || {}).transactionSearch || '').toLowerCase();
    const rows = (state.transactions || []).filter(t => {
      const blob = [t.date, t.merchant, t.normalizedMerchant, t.account, t.category, t.amount, t.notes].join(' ').toLowerCase();
      return !search || blob.includes(search);
    }).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    c.innerHTML = `<div class="hero-row"><div><div class="eyebrow">Transaction Center · Aureon Ledger</div><h2 id="transactionsTitle">Transaction-level financial intelligence</h2><p>Search, inspect, normalize, categorize, classify, and import transactions. Only ${escapeHtml(actuals.period.label)} transactions feed current actuals.</p>${reportingControls({ includeMode: false, compact: true })}</div><span class="tag">${actuals.rows.length} in period · ${(state.transactions || []).length} total</span></div>
      <div class="grid kpi-grid">
        ${kpi('Actual Spending', currency(actuals.expenseTotal), `${actuals.expenseRows.length} expense transactions`, '', 'transactions')}
        ${kpi('Transaction Income', currency(actuals.incomeTotal), `${actuals.incomeRows.length} income transactions`, '', 'transactions')}
        ${kpi('Top Merchant', merchants[0] ? escapeHtml(merchants[0].merchant) : '—', merchants[0] ? currency(merchants[0].amount) : 'No spending yet', '', 'transactions')}
        ${kpi('Budget Actuals', currency(actuals.expenseTotal), actuals.hasTransactions ? 'Using transaction ledger' : 'Using budget-category entered actuals', '', 'budget')}
      </div>
      <div class="grid main-layout" style="margin-top:16px;"><div class="grid">
        <div class="card"><div class="card-header"><div><h3>Transaction ledger</h3><p>Filter records, then click a row to inspect source details in the drilldown drawer.</p></div><button class="ghost-button" data-nav-view="data" data-nav-section="transactions">Edit transactions</button></div>
          <div class="forecast-toolbar no-print"><input id="transactionSearch" type="search" placeholder="Search merchant, account, category, notes…" value="${escapeHtml((state.ui || {}).transactionSearch || '')}" /><button class="ghost-button" data-nav-view="data" data-nav-section="transactions">Import CSV</button></div>
          ${transactionLedgerTable(rows)}
        </div>
        <div class="grid two-col"><div class="card"><div class="card-header"><div><h3>Spending by category</h3><p>Transaction-backed actuals used by Budget Planner when ledger data exists.</p></div></div>${transactionCategoryTable(cats)}</div><div class="card"><div class="card-header"><div><h3>Top merchants</h3><p>Normalized merchant names combine noisy statement descriptions.</p></div></div>${merchantTrendTable(merchants)}</div></div>
      </div><aside class="grid"><div class="card"><div class="card-header"><div><h3>Import workflow</h3><p>Preview before apply, duplicate check, rollback-safe save.</p></div></div><ol class="workflow-list"><li>Paste/upload CSV in Data → Transactions.</li><li>Preview normalized rows and duplicate flags.</li><li>Apply clean records to the household ledger.</li><li>Budget, Cash Flow, Forecast, and Sentinel refresh from the same source records.</li></ol><button class="primary-button" data-nav-view="data" data-nav-section="transactions">Open import</button></div><div class="card"><div class="card-header"><div><h3>Category rules</h3><p>Built-in merchant rules auto-suggest common categories.</p></div></div>${categoryRulePanel()}</div></aside></div>`;
    const searchBox = $('#transactionSearch');
    if (searchBox) searchBox.addEventListener('input', () => { state.ui = state.ui || {}; state.ui.transactionSearch = searchBox.value; renderTransactionsWorkspace(); });
  }

  function transactionLedgerTable(rows) {
    if (!rows.length) return '<p class="muted">No matching transactions yet. Import a CSV from Data → Transactions.</p>';
    return `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Merchant</th><th>Account</th><th>Category</th><th>Treatment</th><th>Amount</th><th>Status</th></tr></thead><tbody>${rows.slice(0, 60).map(r => `<tr class="row-link" data-node-id="transactions" tabindex="0"><td>${escapeHtml(r.date)}</td><td><strong>${escapeHtml(r.normalizedMerchant || normalizeMerchant(r.merchant))}</strong><small>${escapeHtml(r.merchant || '')}</small></td><td>${escapeHtml(r.account || '')}</td><td>${escapeHtml(r.category || 'Other')}</td><td><span class="tag">${escapeHtml((r.treatment || transactionTreatment(r)).replaceAll('_',' '))}</span></td><td class="amount ${number(r.amount) >= 0 ? 'positive' : 'negative'}">${currency(number(r.amount))}</td><td>${escapeHtml(r.status || 'Posted')}</td></tr>`).join('')}</tbody></table>${rows.length > 60 ? `<p class="editor-note">Showing 60 of ${rows.length} matching transactions.</p>` : ''}</div>`;
  }

  function transactionCategoryTable(rows) {
    if (!rows.length) return '<p class="muted">Category trends appear after transactions are imported.</p>';
    return `<div class="progress-list">${rows.map(r => `<button type="button" class="progress-row-link" data-nav-view="budget"><div class="progress-row"><span>${escapeHtml(r.category)}</span><span>${currency(r.amount)} · ${percent(r.pct)}</span></div><div class="progress">${progressFill(r.pct)}</div></button>`).join('')}</div>`;
  }

  function merchantTrendTable(rows) {
    if (!rows.length) return '<p class="muted">Merchant trends appear after expense transactions are imported.</p>';
    return `<div class="table-wrap"><table><thead><tr><th>Merchant</th><th>Spend</th><th>Share</th></tr></thead><tbody>${rows.map(r => `<tr class="row-link" data-node-id="transactions" tabindex="0"><td>${escapeHtml(r.merchant)}</td><td class="amount">${currency(r.amount)}</td><td>${percent(transactionActuals().expenseTotal ? r.amount / transactionActuals().expenseTotal * 100 : 0)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function categoryRulePanel() {
    const rules = [['Walmart / grocery stores','Groceries'],['Shell / Exxon / BP / Wawa','Fuel & Transit'],['Netflix / Hulu / Spotify','Subscriptions'],['DoorDash / restaurants','Dining Out'],['Amazon / Target / Home Depot','Shopping / Household']];
    return `<div class="source-list">${rules.map(([match, cat]) => `<div class="source-row"><span><strong>${escapeHtml(match)}</strong><small>Auto-suggested category</small></span><span>${escapeHtml(cat)}</span></div>`).join('')}</div>`;
  }

  function renderSettingsWorkspace() {
    const c = $('#settings'); if (!c) return;
    const m = metrics();
    const issues = dataHealthIssues(m);
    c.innerHTML = `<div class="hero-row"><div><div class="eyebrow">Settings · Admin and ownership</div><h2 id="settingsTitle">Aureon control panel</h2><p>Configure onboarding, privacy, backup/restore, security, dashboard defaults, and data-health cleanup.</p></div><span class="tag">Version ${APP_VERSION}</span></div>
      <div class="grid two-col"><div class="card"><div class="card-header"><div><h3>Onboarding profile</h3><p>Rerun setup anytime to change the dashboard focus.</p></div></div>${onboardingPanel()}</div><div class="card"><div class="card-header"><div><h3>Backup / restore</h3><p>Own your data with JSON export and restore.</p></div></div><div class="action-row no-print"><button class="primary-button" id="settingsExportJson">Export JSON backup</button><label class="ghost-button" for="settingsImportJson" style="cursor:pointer;">Restore JSON</label><input id="settingsImportJson" type="file" accept="application/json" hidden /><button class="danger-button" id="settingsResetData">Reset seed</button></div><p class="editor-note">Exports include records, assumptions, scenarios, AI settings metadata, audit history, and net-worth snapshots.</p></div></div>
      <div class="grid two-col" style="margin-top:16px;"><div class="card"><div class="card-header"><div><h3>Security and privacy</h3><p>Local-first by default. Optional AI provider mode must be configured by the user.</p></div></div>${tspProfileSecurityPanel()}</div><div class="card"><div class="card-header"><div><h3>Data Health</h3><p>${issues.length} active item(s). Click an issue to inspect the affected source.</p></div></div>${dataHealthPanel(10)}</div></div>
      <div class="card" style="margin-top:16px;"><div class="card-header"><div><h3>Users and roles</h3><p>Multi-user household access with Admin, Power User, Basic User, and View-Only roles.</p></div><span class="tag">${escapeHtml(roleLabel(currentUser && currentUser.role))}</span></div><div id="userManagementPanel">Loading users…</div></div>`;
    const exp = $('#settingsExportJson'); if (exp) exp.addEventListener('click', exportJson);
    const imp = $('#settingsImportJson'); if (imp) imp.addEventListener('change', importJson);
    const reset = $('#settingsResetData'); if (reset) reset.addEventListener('click', resetState);
    const passBtn = $('#settingsChangePassphraseBtn'); if (passBtn) passBtn.addEventListener('click', handleChangePassphrase);
    loadUserManagementPanel();
    $$('.onboarding-choice', c).forEach(btn => btn.addEventListener('click', () => { state.settings = state.settings || {}; state.settings.focus = btn.dataset.focus; logAudit('settings','saved',1,'onboarding focus changed'); saveState(); renderSettingsWorkspace(); }));
  }

  function onboardingPanel() {
    const focus = (state.settings || {}).focus || 'command';
    const options = [['command','View all finances'],['budget','Manage budget'],['debt','Pay down debt'],['goals','Save for goals'],['retirement','Path to $1M'],['forecast','Forecast finances'],['transactions','Track transactions']];
    return `<div class="onboarding-grid">${options.map(([id,label]) => `<button type="button" class="onboarding-choice ${focus===id?'active':''}" data-focus="${id}"><strong>${escapeHtml(label)}</strong><small>${id==='retirement'?'Retirement/TSP priority':'Sets dashboard emphasis'}</small></button>`).join('')}</div>`;
  }

  function tspProfileSecurityPanel() {
    return `<p class="muted">Financial records stay in your local database by default. The AI Coach runs local deterministic rules unless you configure a provider in AI Coach.</p><div class="form-grid">${field('currentPassphrase', 'Current passphrase', '', 'password')}${field('newPassphrase', 'New passphrase', '', 'password')}</div><div class="action-row no-print"><button class="ghost-button" id="settingsChangePassphraseBtn">Change passphrase</button><span class="editor-note" id="passphraseStatus">Use a long, unique passphrase for real household data.</span></div>`;
  }

  async function loadUserManagementPanel() {
    const panel = $('#userManagementPanel');
    if (!panel) return;
    if (!userIsAdmin()) {
      panel.innerHTML = `<p class="muted">You are signed in as <strong>${escapeHtml(roleLabel(currentUser && currentUser.role))}</strong>. Only Admin users can create, edit, deactivate, or delete household users.</p>`;
      return;
    }
    try {
      const res = await apiFetch('/users');
      if (!res.ok) throw new Error('Users endpoint returned ' + res.status);
      const data = await res.json();
      renderUserManagementPanel(data.users || []);
    } catch (error) {
      panel.innerHTML = `<p class="muted">Could not load users. The API may be offline. ${escapeHtml(error.message || '')}</p>`;
    }
  }

  function renderUserManagementPanel(users) {
    const panel = $('#userManagementPanel');
    if (!panel) return;
    const roles = [['admin','Admin'], ['power_user','Power User'], ['basic_user','Basic User'], ['view_only','View-Only']];
    const roleSelect = (id, value, disabled='') => `<select data-user-field="role" data-user-id="${id}" ${disabled}>${roles.map(([v,l]) => `<option value="${v}" ${value===v?'selected':''}>${l}</option>`).join('')}</select>`;
    panel.innerHTML = `
      <div class="table-wrap"><table class="user-table"><thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${users.map(u => `<tr data-user-row="${escapeHtml(u.id)}">
          <td><input data-user-field="name" data-user-id="${escapeHtml(u.id)}" value="${escapeHtml(u.name || '')}" /></td>
          <td><input data-user-field="username" data-user-id="${escapeHtml(u.id)}" value="${escapeHtml(u.username || '')}" /></td>
          <td>${roleSelect(escapeHtml(u.id), u.role || 'basic_user')}</td>
          <td><label class="toggle-line"><input type="checkbox" data-user-field="isActive" data-user-id="${escapeHtml(u.id)}" ${u.isActive===false?'':'checked'} /> Active</label></td>
          <td><div class="action-row"><button class="ghost-button" data-user-action="save" data-user-id="${escapeHtml(u.id)}">Save</button><button class="ghost-button" data-user-action="reset-pass" data-user-id="${escapeHtml(u.id)}">Reset passphrase</button>${u.id === (currentUser && currentUser.id) ? '' : `<button class="danger-button" data-user-action="delete" data-user-id="${escapeHtml(u.id)}">Delete</button>`}</div></td>
        </tr>`).join('')}
      </tbody></table></div>
      <div class="card" style="margin-top:14px;background:var(--surface-2);">
        <h4>Add household user</h4>
        <div class="form-grid">
          <label><span>Name</span><input id="newUserName" placeholder="Taylor" /></label>
          <label><span>Username</span><input id="newUserUsername" placeholder="taylor" /></label>
          <label><span>Role</span><select id="newUserRole">${roles.map(([v,l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
          <label><span>Temporary passphrase</span><input id="newUserPassphrase" type="password" placeholder="temporary passphrase" /></label>
        </div>
        <div class="action-row"><button class="primary-button" id="createUserBtn">Create user</button><span class="editor-note" id="userMgmtStatus">Admin creates users; each user can change their passphrase after first login.</span></div>
      </div>`;
    wireUserManagementPanel();
  }

  function collectUserRow(userId) {
    const row = document.querySelector(`[data-user-row="${String(userId).replace(/"/g, '\\"')}"]`);
    if (!row) return null;
    const val = field => {
      const el = row.querySelector(`[data-user-field="${field}"]`);
      return el && el.type === 'checkbox' ? el.checked : (el ? el.value : '');
    };
    return { name: val('name'), username: val('username'), role: val('role'), is_active: val('isActive') };
  }

  function setUserMgmtStatus(text) {
    const el = $('#userMgmtStatus');
    if (el) el.textContent = text;
  }

  function wireUserManagementPanel() {
    const createBtn = $('#createUserBtn');
    if (createBtn) createBtn.addEventListener('click', async () => {
      const body = {
        name: ($('#newUserName') || {}).value || '',
        username: ($('#newUserUsername') || {}).value || '',
        role: ($('#newUserRole') || {}).value || 'basic_user',
        passphrase: ($('#newUserPassphrase') || {}).value || ''
      };
      try {
        const res = await apiFetch('/users', { method: 'POST', body: JSON.stringify(body) });
        if (!res.ok) throw new Error((await res.json()).detail || 'Create failed');
        setUserMgmtStatus('User created.');
        await loadUserManagementPanel();
      } catch (error) { setUserMgmtStatus('Could not create user: ' + error.message); }
    });
    document.querySelectorAll('[data-user-action]').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.dataset.userId;
      const action = btn.dataset.userAction;
      try {
        if (action === 'save') {
          const body = collectUserRow(id);
          const res = await apiFetch('/users/' + encodeURIComponent(id), { method: 'PUT', body: JSON.stringify(body) });
          if (!res.ok) throw new Error((await res.json()).detail || 'Save failed');
          setUserMgmtStatus('User saved.');
        }
        if (action === 'reset-pass') {
          const passphrase = prompt('Enter a new temporary passphrase for this user:');
          if (!passphrase) return;
          const res = await apiFetch('/users/' + encodeURIComponent(id), { method: 'PUT', body: JSON.stringify({ passphrase }) });
          if (!res.ok) throw new Error((await res.json()).detail || 'Reset failed');
          setUserMgmtStatus('Passphrase reset.');
        }
        if (action === 'delete') {
          if (!confirm('Delete this user? This does not delete household financial data.')) return;
          const res = await apiFetch('/users/' + encodeURIComponent(id), { method: 'DELETE' });
          if (!res.ok) throw new Error((await res.json()).detail || 'Delete failed');
          setUserMgmtStatus('User deleted.');
        }
        await loadUserManagementPanel();
      } catch (error) { setUserMgmtStatus('User action failed: ' + error.message); }
    }));
  }

  function renderDataEntry() {
    const c = $('#data');
    const section = dataSections.find(s => s.id === activeDataSection) || dataSections[0];
    const isCredit = section.id === 'creditAccounts';
    const isAllocation = section.id === 'allocation';
    const isTransactions = section.id === 'transactions';
    c.innerHTML = `
      <div class="hero-row">
        <div>
          <div class="eyebrow">Data Workspace · Editable source of truth</div>
          <h2 id="dataTitle">Source records and financial graph</h2>
          <p>Manage the records that feed every dashboard number, chart, recommendation, forecast, and report. The command views stay clean while this workspace remains the source of truth.</p>
        </div>
        <div class="action-row no-print" style="margin-top:0;">
          <button class="ghost-button" data-nav-view="topology">View Money Map</button>
          <button class="ghost-button" id="exportJson">Export JSON</button>
          <label class="ghost-button" for="importJson" style="cursor:pointer;">Import JSON</label>
          <input id="importJson" type="file" accept="application/json" hidden />
          <button class="danger-button" id="resetData">Reset seed</button>
        </div>
      </div>
      <div class="card">
        <div class="section-tabs no-print">${dataSections.map(s => `<button class="section-tab ${s.id === section.id ? 'active' : ''}" data-section="${s.id}">${escapeHtml(s.label)}</button>`).join('')}</div>
        ${isCredit ? creditReportEditor() : tspProfileEditor()}
      </div>
      ${isAllocation ? `<div class="card" style="margin-top:16px;">${tspMarketImportPanel()}</div>` : ''}
      ${isTransactions ? `<div class="card" style="margin-top:16px;">${transactionImportPanel()}</div>` : ''}
      <div class="card" style="margin-top:16px;">
        <div class="card-header"><div><h3>${escapeHtml(section.title)}</h3><p>${escapeHtml(section.desc)}</p></div><button class="primary-button no-print" id="addRow">Add record</button></div>
        ${editableTable(section)}
        <div class="action-row no-print"><button class="primary-button" id="saveSection">Save ${escapeHtml(section.label)}</button><span class="editor-note">Changes sync to the household database and are included in JSON export.</span></div>
      </div>
      <div class="card" style="margin-top:16px;">
        <div class="card-header"><div><h3>Activity log</h3><p>Traceability for every add, edit, and delete made in this browser — most recent first.</p></div></div>
        ${auditLogPanel()}
      </div>`;

    $$('.section-tab', c).forEach(btn => btn.addEventListener('click', () => { activeDataSection = btn.dataset.section; renderDataEntry(); }));
    $('#saveSection').addEventListener('click', () => saveEditableSection(section));
    $('#addRow').addEventListener('click', () => { addRow(section); renderDataEntry(); });
    $('#exportJson').addEventListener('click', exportJson);
    $('#importJson').addEventListener('change', importJson);
    $('#resetData').addEventListener('click', resetState);
    if (isCredit) {
      $('#saveCreditReport').addEventListener('click', saveFieldInputs);
      $('#parseCreditImport').addEventListener('click', handleCreditImportText);
      $('#creditImportFile').addEventListener('change', handleCreditImportFile);
      $('#applyCreditToDebts').addEventListener('click', () => {
        const applied = applyCreditAccountsToDebts();
        saveState();
        renderAll();
        showDataStatus(`Applied ${applied} credit account${applied === 1 ? '' : 's'} to Debt Accounts. New mortgage/auto/HELOC entries still need "Secured By Asset" set on the Debt tab.`);
      });
    } else {
      $('#saveTspProfile').addEventListener('click', saveFieldInputs);
      const passBtn = $('#changePassphraseBtn');
      if (passBtn) passBtn.addEventListener('click', handleChangePassphrase);
    }
    if (isAllocation) {
      const importBtn = $('#tspMarketImportBtn');
      if (importBtn) importBtn.addEventListener('click', handleTspMarketImport);
    }
    if (isTransactions) wireTransactionImportControls();
  }

  function tspMarketImportPanel() {
    return `<div class="card-header"><div><h3>TSP fund price history</h3><p>Official TSP.gov data, imported by CSV since the live page is not scriptable from a server. Download it from <a href="https://www.tsp.gov/share-price-history/" target="_blank" rel="noopener">tsp.gov/share-price-history</a> ("Download results"), then paste it below.</p></div></div>
      <textarea id="tspMarketCsv" rows="4" placeholder="Date,G Fund,F Fund,C Fund,S Fund,I Fund&#10;2026-06-30,17.25,20.10,95.50,88.20,45.30" style="width:100%;border:1px solid var(--border-strong);border-radius:12px;background:var(--surface-solid);color:var(--text);padding:10px;font:inherit;"></textarea>
      <div class="action-row no-print">
        <button class="primary-button" id="tspMarketImportBtn">Import CSV</button>
        <span class="editor-note" id="tspMarketStatus">Feeds the Dashboard's TSP Fund Performance chart.</span>
      </div>`;
  }


  function transactionImportPanel() {
    const preview = transactionImportPreview || [];
    return `<div class="card-header"><div><h3>CSV transaction import</h3><p>Paste or upload a bank/card CSV, preview the normalized rows, then apply only clean records. Duplicate detection uses date + merchant + amount + account. Preview also classifies cash-flow treatment so transfers and credit-card payments do not double-count spending.</p></div><button class="ghost-button" data-nav-view="transactions">Open Transaction Center</button></div>
      <div class="transaction-import-grid">
        <div>
          <textarea id="transactionCsv" rows="6" placeholder="Date,Description,Amount,Account,Category&#10;2026-07-02,WALMART SUPERCENTER,-86.42,Checking,Groceries" style="width:100%;border:1px solid var(--border-strong);border-radius:12px;background:var(--surface-solid);color:var(--text);padding:10px;font:inherit;"></textarea>
          <div class="action-row no-print"><button class="ghost-button" id="transactionPreviewBtn">Preview CSV</button><label class="ghost-button" for="transactionImportFile" style="cursor:pointer;">Upload CSV</label><input id="transactionImportFile" type="file" accept=".csv,text/csv" hidden /><button class="primary-button" id="transactionApplyBtn" ${preview.length ? '' : 'disabled'}>Apply ${preview.length ? preview.length : ''} transaction${preview.length === 1 ? '' : 's'}</button><span class="editor-note" id="transactionImportStatus">Supported headers include date, description/merchant, amount, account, category, type, notes.</span></div>
        </div>
        <div>${transactionImportPreviewTable(preview)}</div>
      </div>`;
  }

  function wireTransactionImportControls() {
    const previewBtn = $('#transactionPreviewBtn');
    if (previewBtn) previewBtn.addEventListener('click', handleTransactionPreview);
    const applyBtn = $('#transactionApplyBtn');
    if (applyBtn) applyBtn.addEventListener('click', handleTransactionApply);
    const file = $('#transactionImportFile');
    if (file) file.addEventListener('change', handleTransactionImportFile);
  }

  function handleTransactionPreview() {
    try {
      const text = ($('#transactionCsv') || {}).value || '';
      const rows = parseTransactionCsv(text);
      transactionImportPreview = rows;
      showDataStatus(`Previewed ${rows.length} transaction${rows.length === 1 ? '' : 's'}.`);
      renderDataEntry();
    } catch (error) {
      transactionImportPreview = [];
      showDataStatus('Transaction import failed: ' + error.message);
      renderDataEntry();
    }
  }

  function handleTransactionImportFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const textarea = $('#transactionCsv');
      if (textarea) textarea.value = String(reader.result || '');
      handleTransactionPreview();
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  function handleTransactionApply() {
    const rows = transactionImportPreview || [];
    if (!rows.length) { showDataStatus('Preview transactions before applying.'); return; }
    const existingKeys = new Set((state.transactions || []).map(transactionKey));
    const clean = [];
    let dupes = 0;
    rows.forEach(row => {
      const key = transactionKey(row);
      if (existingKeys.has(key)) { dupes += 1; return; }
      clean.push(row);
      existingKeys.add(key);
    });
    state.transactions = [...(state.transactions || []), ...clean];
    transactionImportPreview = [];
    logAudit('transactions', 'added', clean.length, dupes ? `${dupes} duplicate${dupes === 1 ? '' : 's'} skipped during CSV import` : 'CSV import');
    saveState();
    renderAll();
    showDataStatus(`Imported ${clean.length} transaction${clean.length === 1 ? '' : 's'}${dupes ? ` · skipped ${dupes} duplicate${dupes === 1 ? '' : 's'}` : ''}.`);
  }

  function transactionImportPreviewTable(rows) {
    if (!rows || !rows.length) return '<p class="muted">Preview rows appear here before they are written to the household ledger.</p>';
    const dupes = new Set((state.transactions || []).map(transactionKey));
    return `<div class="table-wrap"><table class="compact-table"><thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th>Treatment</th><th>Amount</th><th>Status</th></tr></thead><tbody>${rows.slice(0,8).map(r => `<tr><td>${escapeHtml(r.date)}</td><td>${escapeHtml(r.normalizedMerchant || r.merchant)}</td><td>${escapeHtml(r.category)}</td><td><span class="tag">${escapeHtml(transactionTreatment(r).replaceAll('_',' '))}</span></td><td class="amount ${number(r.amount) >= 0 ? 'positive' : 'negative'}">${currency(number(r.amount))}</td><td>${dupes.has(transactionKey(r)) ? '<span class="tag warn">Duplicate</span>' : '<span class="tag good">Clean</span>'}</td></tr>`).join('')}</tbody></table>${rows.length > 8 ? `<p class="editor-note">Showing first 8 of ${rows.length} preview rows.</p>` : ''}</div>`;
  }

  function parseTransactionCsv(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) throw new Error('Paste CSV text or upload a CSV file first.');
    const lines = trimmed.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) throw new Error('CSV needs a header row plus at least one transaction row.');
    const headers = splitCsvLine(lines[0]).map(h => h.trim().toLowerCase());
    return lines.slice(1).map((line, i) => {
      const cells = splitCsvLine(line);
      const raw = {};
      headers.forEach((h, idx) => { raw[h] = cells[idx] ?? ''; });
      return normalizeTransactionRow(raw, i);
    }).filter(Boolean);
  }

  function splitCsvLine(line) {
    const cells = [];
    let current = '';
    let quoted = false;
    for (let i = 0; i < String(line).length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') { current += '"'; i += 1; }
        else quoted = !quoted;
      } else if (ch === ',' && !quoted) {
        cells.push(current.trim());
        current = '';
      } else current += ch;
    }
    cells.push(current.trim());
    return cells;
  }

  function normalizeTransactionRow(raw, index = 0) {
    const date = raw.date || raw.posted || raw['transaction date'] || raw['posting date'] || raw.datetime || '';
    const merchant = raw.merchant || raw.description || raw.name || raw.payee || raw.memo || `Imported transaction ${index + 1}`;
    const amountRaw = raw.amount ?? raw.debit ?? raw.credit ?? raw.value ?? 0;
    let amount = number(String(amountRaw).replace(/[$,()]/g, match => match === '(' || match === ')' ? '-' : ''));
    if (raw.debit && !raw.credit) amount = -Math.abs(number(raw.debit));
    if (raw.credit && !raw.debit) amount = Math.abs(number(raw.credit));
    const normalizedMerchant = raw.normalizedmerchant || raw['normalized merchant'] || normalizeMerchant(merchant);
    const category = raw.category || inferTransactionCategory(merchant, amount);
    return {
      id: idFromName(`${date}-${merchant}-${amount}`, 'txn'),
      date: date || today.toISOString().slice(0, 10),
      merchant,
      normalizedMerchant,
      account: raw.account || raw.accountname || raw['account name'] || 'Imported account',
      category,
      type: raw.type || (amount >= 0 ? 'Income' : isInternalTransfer({ merchant, normalizedMerchant, category }) ? 'Transfer' : 'Expense'),
      amount,
      status: raw.status || 'Posted',
      notes: raw.notes || raw.memo || '',
      source: 'CSV Import',
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
  }

  function transactionKey(row) {
    return [row.date, normalizeMerchant(row.normalizedMerchant || row.merchant), number(row.amount).toFixed(2), row.account || ''].join('|').toLowerCase();
  }

  function normalizeMerchant(value) {
    const text = String(value || '').toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const rules = [
      [/WAL[- ]?MART|WALMART/, 'Walmart'], [/KROGER|FOOD LION|SAFEWAY|ALDI|COSTCO/, 'Groceries'], [/SHELL|EXXON|BP |CHEVRON|WAWA/, 'Fuel'],
      [/NETFLIX|HULU|DISNEY|SPOTIFY|APPLE\.COM|APPLE COM|YOUTUBE|AMAZON PRIME/, 'Subscriptions'], [/AMAZON|TARGET|BEST BUY|HOME DEPOT|LOWE S/, 'Shopping'],
      [/STARBUCKS|CHICK FIL A|MCDONALD|RESTAURANT|DOORDASH|UBER EATS/, 'Dining'], [/PAYROLL|SALARY|DFAS|DIRECT DEP|DEPOSIT/, 'Payroll']
    ];
    const match = rules.find(([regex]) => regex.test(text));
    if (match) return match[1];
    return String(value || '').replace(/\s+/g, ' ').trim() || 'Unknown merchant';
  }

  function inferTransactionCategory(merchant, amount = 0) {
    if (number(amount) > 0) return 'Income';
    const raw = normalizedText(merchant);
    if (/TRANSFER|XFER|TO SAVINGS|FROM SAVINGS|BETWEEN ACCOUNTS/.test(raw)) return 'Transfer';
    if (/CREDIT CARD|CARD PAYMENT|PAYMENT RECEIVED|CC PAYMENT|VISA PAYMENT|MASTERCARD PAYMENT|AMEX PAYMENT/.test(raw)) return 'Credit Card Payment';
    if (/AUTO LOAN|LOAN PAYMENT|MORTGAGE PAYMENT|DEBT PAYMENT/.test(raw)) return 'Debt Payment';
    const m = normalizeMerchant(merchant);
    if (/Walmart|Groceries/i.test(m)) return 'Groceries';
    if (/Fuel/i.test(m)) return 'Fuel & Transit';
    if (/Subscriptions/i.test(m)) return 'Subscriptions';
    if (/Dining/i.test(m)) return 'Dining Out';
    if (/Shopping/i.test(m)) return 'Shopping / Household';
    return 'Other';
  }


  async function handleTspMarketImport() {
    const textarea = $('#tspMarketCsv');
    const status = $('#tspMarketStatus');
    if (!textarea || !textarea.value.trim()) { if (status) status.textContent = 'Paste CSV data first.'; return; }
    try {
      const res = await apiFetch('/tsp-market/import', { method: 'POST', body: JSON.stringify({ csv: textarea.value }) });
      if (!res.ok) throw new Error('Import failed (' + res.status + ')');
      const data = await res.json();
      if (status) status.textContent = `Imported ${data.imported} new price point${data.imported === 1 ? '' : 's'}.`;
      logAudit('allocation', 'saved', data.imported, 'TSP market price import');
    } catch (error) {
      if (status) status.textContent = 'Could not import: ' + error.message + ' (requires the database backend — see README)';
    }
  }

  async function fetchTspMarketData() {
    try {
      const res = await apiFetch('/tsp-market');
      if (!res.ok) return null;
      return await res.json();
    } catch (error) {
      return null;
    }
  }

  function tspMarketChart(market) {
    const funds = market && market.funds ? market.funds : {};
    const symbols = Object.keys(funds).filter(s => funds[s] && funds[s].length > 1);
    if (!symbols.length) {
      return '<p class="muted">No TSP fund price history imported yet. Add it from Data → Allocation → TSP fund price history.</p>';
    }
    const w = 880, h = 240, pad = 40;
    const allDates = [...new Set(symbols.flatMap(s => funds[s].map(p => p.date)))].sort();
    const minDateIdx = 0, maxDateIdx = allDates.length - 1;
    const x = date => pad + (allDates.indexOf(date) - minDateIdx) / Math.max(1, maxDateIdx - minDateIdx) * (w - pad * 2);
    let minVal = Infinity, maxVal = -Infinity;
    symbols.forEach(s => funds[s].forEach(p => { minVal = Math.min(minVal, p.close); maxVal = Math.max(maxVal, p.close); }));
    if (!Number.isFinite(minVal)) { minVal = 0; maxVal = 1; }
    const range = Math.max(1, maxVal - minVal) * 1.08;
    const y = val => h - pad - (val - minVal) / range * (h - pad * 2);
    const events = (market.events || []).filter(e => e.date >= allDates[0] && e.date <= allDates[allDates.length - 1]);
    const lines = symbols.slice(0, 6).map((symbol, i) => {
      const color = ALLOCATION_COLORS[i % ALLOCATION_COLORS.length];
      const points = funds[symbol].filter(p => allDates.includes(p.date));
      const path = points.map((p, idx) => `${idx ? 'L' : 'M'} ${x(p.date).toFixed(1)} ${y(p.close).toFixed(1)}`).join(' ');
      return { symbol, color, path };
    });
    const eventMarkers = events.map(e => `<line class="chart-current-guide" x1="${x(e.date).toFixed(1)}" y1="${pad}" x2="${x(e.date).toFixed(1)}" y2="${h-pad}" stroke-dasharray="2 4"><title>${escapeHtml(e.label)}: ${escapeHtml(e.description)}</title></line>`).join('');
    const legend = lines.map(l => `<span class="donut-legend-item" style="cursor:default;"><span class="donut-dot" style="background:${l.color}"></span><span class="donut-legend-label">${escapeHtml(l.symbol)}</span></span>`).join('');
    return `<svg class="svg-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="TSP fund performance">
      <line class="chart-axis" x1="${pad}" y1="${h-pad}" x2="${w-pad}" y2="${h-pad}" />
      <line class="chart-axis" x1="${pad}" y1="${pad}" x2="${pad}" y2="${h-pad}" />
      ${eventMarkers}
      ${lines.map(l => `<path class="chart-line" style="stroke:${l.color};stroke-width:2.6;" d="${l.path}" fill="none"></path>`).join('')}
      <text x="${pad}" y="22" class="chart-label">${maxVal.toFixed(2)}</text>
      <text x="${pad}" y="${h-pad-6}" class="chart-label">${minVal.toFixed(2)}</text>
      <text x="${pad}" y="${h-8}" class="chart-label">${allDates[0]}</text>
      <text x="${w-pad}" y="${h-8}" text-anchor="end" class="chart-label">${allDates[allDates.length-1]}</text>
    </svg>
    <div class="donut-legend" style="flex-direction:row;flex-wrap:wrap;gap:14px;margin-top:8px;">${legend}</div>
    <p class="editor-note" style="margin-top:6px;">Dashed vertical lines mark major market events (hover for details). Prices are official TSP.gov end-of-day share prices you imported.</p>`;
  }
  function showDataStatus(message) {
    const status = $('#dataStatus');
    if (status) status.textContent = message;
  }

  function tspProfileEditor() {
    const p = state.profile || {};
    const t = state.tsp || {};
    return `<div class="card-header"><div><h3>Profile and TSP assumptions</h3><p>Core assumptions used by projections, dashboard, topology, AI recommendations, and reports.</p></div></div>
      <div class="form-grid">
        ${field('profile.userName', 'User Name', p.userName || '', 'text')}
        ${field('profile.householdName', 'Household Name', p.householdName || '', 'text')}
        ${field('profile.currentAge', 'Current Age', p.currentAge || 47, 'number')}
        ${field('profile.plannedRetirementAge', 'Retirement Age', p.plannedRetirementAge || t.projectionEndAge || 67, 'number')}
        ${field('tsp.currentBalance', 'TSP Balance', t.currentBalance || 0, 'number')}
        ${field('tsp.targetGoal', 'TSP Goal', t.targetGoal || 1000000, 'number')}
        ${field('tsp.salary', 'Annual Salary', t.salary || 0, 'number')}
        ${field('tsp.employeeContributionAnnual', 'Annual Employee Contribution', t.employeeContributionAnnual || 0, 'number')}
        ${field('tsp.catchUpAnnual', 'Catch-up Annual', t.catchUpAnnual || 0, 'number')}
        ${field('tsp.agencyMatchPercent', 'Agency Match Decimal', t.agencyMatchPercent || 0.05, 'number', 'step="0.001"')}
        ${field('tsp.returns.moderate', 'Moderate Return Decimal', (t.returns || {}).moderate || 0.08, 'number', 'step="0.001"')}
        ${field('tsp.salaryGrowthRate', 'Salary Growth Decimal', t.salaryGrowthRate || 0.02, 'number', 'step="0.001"')}
        ${field('tsp.annualLimit', 'IRS Elective Deferral Limit', number(t.annualLimit, 24500), 'number')}
        ${field('tsp.catchUpLimit', 'IRS Catch-up Limit (50+)', number(t.catchUpLimit, 8000), 'number')}
      </div>
      ${contributionPacingPanel()}
      <div class="action-row no-print"><button class="primary-button" id="saveTspProfile">Save profile assumptions</button><span class="editor-note">Tip: decimals use 0.08 for 8%. IRS limits change yearly — confirm the current year's numbers at irs.gov / tsp.gov.</span></div>
      <div class="card-header" style="margin-top:20px;"><div><h3>Household passphrase</h3><p>Changes the login passphrase for this server (requires the database backend).</p></div></div>
      <div class="form-grid">
        <div class="field"><label for="currentPassphrase">Current passphrase</label><input id="currentPassphrase" type="password" autocomplete="current-password" /></div>
        <div class="field"><label for="newPassphrase">New passphrase (6+ characters)</label><input id="newPassphrase" type="password" autocomplete="new-password" /></div>
      </div>
      <div class="action-row no-print"><button class="ghost-button" id="changePassphraseBtn">Change passphrase</button><span class="editor-note" id="passphraseStatus"></span></div>`;
  }

  // Contribution pacing: compares modeled annual employee contributions against
  // the configurable IRS elective-deferral and catch-up limits so over/under
  // contribution is visible where the assumptions are edited.
  function contributionPacingPanel() {
    const t = state.tsp || {};
    const limit = number(t.annualLimit, 24500);
    const catchUpLimit = number(t.catchUpLimit, 8000);
    const age = number(state.profile.currentAge, 47);
    const catchUpEligible = age >= 50;
    const regular = number(t.employeeContributionAnnual);
    const catchUp = number(t.catchUpAnnual);
    const effectiveLimit = limit + (catchUpEligible ? catchUpLimit : 0);
    const total = regular + catchUp;
    const pct = effectiveLimit > 0 ? Math.min(140, total / effectiveLimit * 100) : 0;
    const perPeriod = total / Math.max(1, number(t.payPeriods, 26));
    let note, cls;
    if (regular > limit || (catchUp > catchUpLimit && catchUpEligible)) {
      cls = 'bad'; note = `Modeled contributions exceed the configured IRS limit${regular > limit ? ` (regular ${currency(regular)} > ${currency(limit)})` : ''} — excess deferrals can trigger corrections. Verify with payroll.`;
    } else if (!catchUpEligible && catchUp > 0) {
      cls = 'warn'; note = `Catch-up contributions are modeled but current age (${age}) is under 50 — confirm eligibility.`;
    } else if (total >= effectiveLimit * 0.98) {
      cls = 'good'; note = 'On pace to fully use the configured annual limit.';
    } else {
      cls = 'warn'; note = `${currency(effectiveLimit - total)} of headroom left under the configured limit${catchUpEligible ? ' (incl. catch-up)' : ''}. Spread increases across pay periods to preserve match pacing.`;
    }
    return `<div class="card" style="margin-top:14px;">
      <div class="card-header"><div><h3>Contribution pacing</h3><p>Modeled annual employee contributions vs the configured IRS limit${catchUpEligible ? ' + catch-up (age 50+)' : ''}.</p></div><span class="tag">${currency(perPeriod)}/pay period</span></div>
      <div class="progress-row"><span>${currency(total)} of ${currency(effectiveLimit)}</span><span>${percent(pct, 0)}</span></div>
      <div class="progress ${cls}">${progressFill(Math.min(100, pct))}</div>
      <p class="editor-note" style="margin-top:8px;">${escapeHtml(note)}</p>
    </div>`;
  }

  async function handleChangePassphrase() {
    const status = $('#passphraseStatus');
    const current = ($('#currentPassphrase') || {}).value || '';
    const next = ($('#newPassphrase') || {}).value || '';
    if (!current || !next) { if (status) status.textContent = 'Enter both the current and new passphrase.'; return; }
    if (next.length < 6) { if (status) status.textContent = 'New passphrase must be at least 6 characters.'; return; }
    try {
      const res = await apiFetch('/change-passphrase', { method: 'POST', body: JSON.stringify({ current_passphrase: current, new_passphrase: next }) });
      if (res.ok) {
        if (status) status.textContent = 'Passphrase changed. Use the new passphrase at next login.';
        const c = $('#currentPassphrase'); const n = $('#newPassphrase');
        if (c) c.value = ''; if (n) n.value = '';
        logAudit('profile', 'saved', 1, 'Household passphrase changed');
      } else if (res.status === 401) {
        if (status) status.textContent = 'Current passphrase is incorrect.';
      } else {
        let detail = ''; try { detail = (await res.json()).detail || ''; } catch (e) { /* ignore */ }
        if (status) status.textContent = 'Could not change passphrase' + (detail ? ': ' + detail : '.');
      }
    } catch (error) {
      if (status) status.textContent = 'Server unreachable — passphrase changes need the database backend.';
    }
  }

  function field(path, label, value, type, extra = '') {
    return `<div class="field"><label for="${path}">${label}</label><input id="${path}" data-path="${path}" type="${type}" value="${escapeHtml(value)}" ${extra}></div>`;
  }

  function creditReportEditor() {
    const cr = state.creditReport || {};
    const accounts = state.creditAccounts || [];
    const util = creditUtilization();
    return `<div class="card-header"><div><h3>Credit report snapshot</h3><p>Track your bureau score and import tradelines to seed or refresh Debt Accounts. Nothing here is transmitted anywhere — it stays in this browser's local storage.</p></div></div>
      <div class="form-grid">
        ${field('creditReport.bureau', 'Bureau', cr.bureau || '', 'text')}
        ${field('creditReport.score', 'Score', cr.score || '', 'number')}
        ${field('creditReport.reportDate', 'Report Date', cr.reportDate || '', 'date')}
      </div>
      <div class="action-row no-print"><button class="primary-button" id="saveCreditReport">Save credit report info</button>
        <span class="editor-note">${accounts.length} account${accounts.length === 1 ? '' : 's'} on file${util > 0 ? ` · ${percent(util)} revolving utilization` : ''}</span>
      </div>
      <div class="callout" style="margin-top:16px;">
        <strong>Import accounts</strong>
        <p class="muted" style="margin:6px 0 0;">Paste a JSON array or CSV export of tradelines (columns: creditor, accountType, balance, creditLimit, apr, minimumPayment, status, openedDate), or upload a file from a credit monitoring export. Rows are added to the table below for review before anything touches your Debt Accounts.</p>
        <textarea id="creditImportText" rows="5" placeholder='[{"creditor":"Visa Signature","accountType":"Revolving","balance":4200,"creditLimit":12000,"apr":21.99,"minimumPayment":110,"status":"Open"}]' style="width:100%;margin-top:10px;border:1px solid var(--border-strong);border-radius:12px;background:var(--surface-solid);color:var(--text);padding:10px;font:inherit;"></textarea>
        <div class="action-row no-print">
          <label class="ghost-button" for="creditImportFile" style="cursor:pointer;">Upload file</label>
          <input id="creditImportFile" type="file" accept="application/json,.csv,text/csv" hidden />
          <button class="primary-button" id="parseCreditImport">Add accounts from text</button>
        </div>
      </div>
      <div class="action-row no-print" style="margin-top:8px;">
        <button class="ghost-button" id="applyCreditToDebts">Apply accounts → Debt Accounts</button>
        <span class="editor-note">Matches by creditor name. Updates balance/APR/minimum payment on existing debts or creates new ones; never deletes a debt.</span>
      </div>`;
  }

  function creditUtilization() {
    const revolving = (state.creditAccounts || []).filter(a => /revolv|card/i.test(a.accountType || ''));
    const balance = revolving.reduce((t, a) => t + number(a.balance), 0);
    const limit = revolving.reduce((t, a) => t + number(a.creditLimit), 0);
    return limit > 0 ? balance / limit * 100 : 0;
  }

  function handleCreditImportText() {
    const textarea = $('#creditImportText');
    try {
      const rows = parseCreditText(textarea ? textarea.value : '');
      if (!rows.length) { showDataStatus('No accounts found in the pasted text.'); return; }
      state.creditAccounts = [...(state.creditAccounts || []), ...rows];
      logAudit('creditAccounts', 'added', rows.length, 'Imported from pasted text/file');
      saveState();
      renderDataEntry();
      showDataStatus(`Added ${rows.length} credit account${rows.length === 1 ? '' : 's'}. Review below, then apply to Debt Accounts.`);
    } catch (error) {
      showDataStatus('Could not parse that import: ' + error.message);
    }
  }

  function handleCreditImportFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const textarea = $('#creditImportText');
      if (textarea) textarea.value = String(reader.result || '');
      handleCreditImportText();
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  function parseCreditText(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      let parsed;
      try {
        parsed = JSON.parse(trimmed);
      } catch (error) {
        throw new Error('Invalid JSON. Check for missing commas or quotes.');
      }
      const list = Array.isArray(parsed) ? parsed : (parsed.accounts || [parsed]);
      return list.map(normalizeCreditRow);
    }
    const lines = trimmed.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) throw new Error('CSV needs a header row plus at least one account row.');
    const headers = lines[0].split(',').map(h => h.trim());
    return lines.slice(1).map(line => {
      const cells = line.split(',').map(c => c.trim());
      const row = {};
      headers.forEach((h, i) => { row[h] = cells[i]; });
      return normalizeCreditRow(row);
    });
  }

  function normalizeCreditRow(row) {
    const creditor = row.creditor || row.name || row.account || 'Unnamed account';
    return {
      id: idFromName(creditor, 'cred'),
      creditor,
      accountType: row.accountType || row.type || 'Revolving',
      balance: number(row.balance),
      creditLimit: number(row.creditLimit ?? row.limit ?? row.originalLoanAmount),
      apr: number(row.apr),
      minimumPayment: number(row.minimumPayment ?? row.minPayment),
      status: row.status || 'Open',
      openedDate: row.openedDate || row.opened || ''
    };
  }

  function applyCreditAccountsToDebts() {
    const accounts = state.creditAccounts || [];
    state.debts = state.debts || [];
    let applied = 0;
    accounts.forEach(acc => {
      if (/closed|paid/i.test(acc.status || '') && number(acc.balance) <= 0) return;
      if (number(acc.balance) <= 0) return;
      const existing = state.debts.find(d => String(d.name).toLowerCase() === String(acc.creditor).toLowerCase());
      if (existing) {
        existing.balance = number(acc.balance);
        if (acc.apr) existing.apr = number(acc.apr);
        if (acc.minimumPayment) existing.minimumPayment = number(acc.minimumPayment);
        existing.type = existing.type || acc.accountType;
        existing.updatedAt = nowIso();
      } else {
        state.debts.push({
          id: idFromName(acc.creditor, 'debt'),
          name: acc.creditor,
          type: acc.accountType,
          balance: number(acc.balance),
          apr: number(acc.apr),
          minimumPayment: number(acc.minimumPayment),
          securedByAssetId: '',
          createdAt: nowIso(),
          updatedAt: nowIso()
        });
      }
      applied += 1;
    });
    logAudit('debts', 'saved', applied, `applied from Credit Report — new mortgage/auto accounts need "Secured By Asset" set manually`);
    return applied;
  }

  function saveFieldInputs() {
    $$('[data-path]').forEach(input => {
      const path = input.dataset.path.split('.');
      let target = state;
      for (let i = 0; i < path.length - 1; i += 1) {
        target[path[i]] = target[path[i]] || {};
        target = target[path[i]];
      }
      target[path[path.length - 1]] = input.type === 'number' ? number(input.value) : input.value;
    });
    state.tsp.projectionEndAge = number(state.profile.plannedRetirementAge, state.tsp.projectionEndAge || 67);
    saveState();
    renderAll();
  }

  function editableTable(section) {
    const rows = state[section.id] || [];
    const showLinked = section.id === 'assets';
    const headHtml = `<tr>${section.fields.map(f => `<th>${escapeHtml(f[1])}</th>`).join('')}${showLinked ? '<th>Linked Debts (read-only)</th>' : ''}<th class="no-print">Action</th></tr>`;
    const bodyHtml = rows.map((row, idx) => {
      const locked = !!row.locked;
      const cells = section.fields.map(([key, label, type, meta]) => {
        const value = (key === 'value' && locked) ? liveAssetValue(row) : row[key];
        let html = inputFor(key, value, type, meta);
        if (locked) html = html.replace('<input ', '<input disabled title="Synced from TSP profile — edit under Data → Profile and TSP assumptions" ').replace('<select ', '<select disabled title="Synced from TSP profile" ');
        return `<td>${html}</td>`;
      }).join('');
      const linkedCell = showLinked ? `<td class="mini muted">${debtsSecuredByAsset(row.id).map(d => escapeHtml(d.name)).join(', ') || '—'}</td>` : '';
      const actionCell = locked ? `<td class="no-print"><span class="tag">System</span></td>` : `<td class="no-print"><button class="mini-button danger-button" data-delete="${idx}">Delete</button></td>`;
      return `<tr data-index="${idx}">${cells}${linkedCell}${actionCell}</tr>`;
    }).join('');
    return `<div class="table-wrap"><table class="editable-table" data-table="${section.id}"><thead>${headHtml}</thead><tbody>${bodyHtml}</tbody></table></div>`;
  }

  function inputFor(key, value, type, meta) {
    if (type === 'boolean') return `<input data-field="${key}" type="checkbox" ${value ? 'checked' : ''}>`;
    if (type === 'select') {
      const options = Array.isArray(meta) ? meta.slice() : [];
      const current = String(value ?? '');
      if (current && !options.includes(current)) options.push(current);
      return `<select data-field="${key}"><option value="">— Select —</option>${options.map(opt => `<option value="${escapeHtml(opt)}" ${current === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}</select>`;
    }
    if (type === 'relation') {
      const source = meta && meta.source === 'assets' ? (state.assets || []) : meta && meta.source === 'debts' ? (state.debts || []) : [];
      const current = String(value ?? '');
      return `<select data-field="${key}"><option value="">— None —</option>${source.map(r => `<option value="${escapeHtml(r.id)}" ${current === r.id ? 'selected' : ''}>${escapeHtml(r.name)}</option>`).join('')}</select>`;
    }
    return `<input data-field="${key}" type="${type}" value="${escapeHtml(value ?? '')}">`;
  }

  function saveEditableSection(section) {
    const rows = [];
    $$('.editable-table tbody tr').forEach(tr => {
      const existing = state[section.id][number(tr.dataset.index)] || {};
      const item = { ...existing };
      section.fields.forEach(([key, label, type]) => {
        const input = $(`[data-field="${key}"]`, tr);
        if (!input || input.disabled) return;
        if (type === 'boolean') item[key] = input.checked;
        else if (type === 'number') item[key] = number(input.value);
        else item[key] = input.value;
      });
      item.id = item.id || idFromName(item.name || item.fund || item.category || item.type || item.creditor || item.merchant || item.purchase || 'record', section.id.slice(0, 5));
      item.createdAt = existing.createdAt || nowIso();
      item.updatedAt = nowIso();
      rows.push(item);
    });
    state[section.id] = rows;
    logAudit(section.id, 'saved', rows.length);
    saveState();
    renderAll();
  }

  function addRow(section) {
    state[section.id] = state[section.id] || [];
    const item = { id: idFromName('new', section.id.slice(0, 5)), createdAt: nowIso(), updatedAt: nowIso() };
    section.fields.forEach(([key, label, type]) => {
      if (key === 'id') return;
      item[key] = type === 'number' ? 0 : type === 'boolean' ? false : '';
    });
    state[section.id].push(item);
    logAudit(section.id, 'added', 1);
    saveState();
  }

  function nowIso() { return new Date().toISOString(); }

  function logAudit(sectionId, action, count, note) {
    state.auditLog = state.auditLog || [];
    state.auditLog.unshift({ ts: nowIso(), section: sectionId, action, count, note: note || '' });
    if (state.auditLog.length > 150) state.auditLog.length = 150;
  }

  function sectionDisplayLabel(sectionId) {
    const found = dataSections.find(s => s.id === sectionId);
    return found ? found.label : sectionId;
  }

  function auditLogPanel() {
    const entries = (state.auditLog || []).slice(0, 15);
    if (!entries.length) return '<p class="muted">No changes recorded yet in this browser.</p>';
    return `<div class="table-wrap"><table><thead><tr><th>When</th><th>Section</th><th>Change</th></tr></thead><tbody>${entries.map(e => `<tr><td class="mini">${escapeHtml(formatAuditTime(e.ts))}</td><td>${escapeHtml(sectionDisplayLabel(e.section))}</td><td>${escapeHtml(auditActionLabel(e))}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function auditActionLabel(e) {
    const verb = e.action === 'added' ? 'Added' : e.action === 'deleted' ? 'Deleted' : e.action === 'saved' ? 'Saved' : 'Updated';
    const noun = e.count === 1 ? 'record' : 'records';
    return `${verb} ${e.count} ${noun}${e.note ? ' — ' + e.note : ''}`;
  }

  function formatAuditTime(ts) {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return ts;
    return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  document.addEventListener('click', function (event) {
    const del = event.target.closest('[data-delete]');
    if (!del) return;
    const section = dataSections.find(s => s.id === activeDataSection);
    if (!section) return;
    const idx = number(del.dataset.delete);
    const removed = state[section.id][idx];
    if (!removed) return;
    if (section.id === 'assets') {
      const linked = debtsSecuredByAsset(removed.id);
      if (linked.length) {
        const ok = confirm(`${removed.name || 'This asset'} secures ${linked.length} debt${linked.length === 1 ? '' : 's'} (${linked.map(d => d.name).join(', ')}). Deleting it will unlink ${linked.length === 1 ? 'that debt' : 'those debts'} (they become unsecured, balances are kept). Continue?`);
        if (!ok) return;
        linked.forEach(d => { d.securedByAssetId = ''; d.updatedAt = nowIso(); });
      }
    }
    state[section.id].splice(idx, 1);
    logAudit(section.id, 'deleted', 1, removed.name || removed.creditor || removed.fund || '');
    saveState();
    renderDataEntry();
  });

  function exportJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aureon-finance-os-v${APP_VERSION}-data-${today.toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        state = normalizeState(JSON.parse(reader.result));
        saveState();
        renderAll();
      } catch (error) {
        alert('Could not import JSON. Check file format.');
      }
    };
    reader.readAsText(file);
  }

  function renderPlanning() {
    const m = metrics();
    const c = $('#planning');
    const levers = leverLibrary(m);
    const board = state.scenarioBoard || [];
    const outcome = computeScenarioOutcome(m, board);
    const cutLevers = levers.filter(l => l.category === 'cut');
    const debtInvestLevers = levers.filter(l => l.category === 'debt' || l.category === 'invest');
    const purchaseLevers = levers.filter(l => l.category === 'purchase');
    const scenarioPurchase = m.nextPurchase ? { ...m.nextPurchase, requiredMonthly: outcome.nextPurchaseRequiredMonthly } : null;
    const scenarioMetrics = { ...m, monthlySurplus: outcome.scenarioSurplus };
    c.innerHTML = `
      <div class="hero-row">
        <div>
          <div class="eyebrow">Planning · Scenario Lab</div>
          <h2 id="planningTitle">Decision simulator</h2>
          <p>Drag a lever onto the board below — or tap its + button — to stack a what-if scenario. Cash flow, TSP timeline, debt payoff, and purchase affordability all recalculate live as you build it.</p>
        </div>
      </div>
      <div class="grid three-col">
        <div class="card lever-panel">
          <div class="card-header"><div><h3>Find me money</h3><p>Spending cuts. Drag or tap + to add.</p></div></div>
          <div class="lever-list">${cutLevers.length ? cutLevers.map(leverCardHtml).join('') : '<p class="muted">No overspending or optional bills detected right now.</p>'}</div>
          ${cutLevers.length ? `<div class="callout" style="margin-top:12px;"><strong>Total possible savings</strong><p class="muted" style="margin:0;">${currency(cutLevers.reduce((t, l) => t + l.monthlyDelta, 0))}/month available to route toward debt, TSP, or purchases.</p></div>` : ''}
        </div>
        <div class="card lever-panel">
          <div class="card-header"><div><h3>Debt &amp; TSP levers</h3><p>Extra payments and contribution increases.</p></div></div>
          <div class="lever-list">${debtInvestLevers.length ? debtInvestLevers.map(leverCardHtml).join('') : '<p class="muted">Add a debt or TSP profile to see levers here.</p>'}</div>
        </div>
        <div class="card lever-panel">
          <div class="card-header"><div><h3>Can I afford this?</h3><p>Purchase levers and live affordability, with the board applied.</p></div></div>
          <div class="lever-list">${purchaseLevers.length ? purchaseLevers.map(leverCardHtml).join('') : ''}</div>
          ${scenarioPurchase ? affordabilityBlock(scenarioPurchase, scenarioMetrics) : '<p class="muted">No purchase goals entered.</p>'}
        </div>
      </div>

      <div class="card scenario-board-card" style="margin-top:16px;">
        <div class="card-header">
          <div><h3>Scenario board</h3><p>Your stacked what-if scenario. Build it, then process the recommendation.</p></div>
          <div class="action-row no-print" style="margin-top:0;">
            <button class="ghost-button" id="clearBoard" ${board.length ? '' : 'disabled'}>Clear board</button>
            <button class="primary-button" id="processScenario" ${board.length ? '' : 'disabled'}>Process recommendation</button>
          </div>
        </div>
        <div class="scenario-board" id="scenarioBoard">
          ${board.length ? board.map(boardItemHtml).join('') : '<div class="scenario-board-empty">Drop a lever here, or tap + on any card above</div>'}
        </div>
        <div class="scenario-outcome-grid">
          <div class="scenario-outcome"><span>New monthly surplus</span><b class="${outcome.scenarioSurplus >= 0 ? 'positive' : 'negative'}">${currency(outcome.scenarioSurplus)}</b></div>
          <div class="scenario-outcome"><span>Change vs. today</span><b class="${outcome.totalDelta >= 0 ? 'positive' : 'negative'}">${outcome.totalDelta >= 0 ? '+' : ''}${currency(outcome.totalDelta)}</b></div>
          <div class="scenario-outcome"><span>TSP goal year</span><b>${outcome.tspGoalYear || 'Beyond plan'}${outcome.tspGoalYearDelta ? ` <span class="mini muted">(${escapeHtml(outcome.tspGoalYearDelta)})</span>` : ''}</b></div>
          <div class="scenario-outcome"><span>Targeted debt payoff</span><b>${outcome.debtPayoffSummary ? escapeHtml(outcome.debtPayoffSummary) : '—'}</b></div>
        </div>
        <div id="scenarioRecommendation">${state.lastScenarioRecommendation || ''}</div>
        ${board.length ? `<div class="action-row no-print" style="margin-top:12px;">
          <input type="text" id="scenarioName" placeholder="Name this scenario (e.g. Aggressive debt payoff)" />
          <button class="ghost-button" id="saveScenario">Save scenario</button>
          <button class="ghost-button" id="scenarioAiNarrative">Get AI narrative (optional)</button>
        </div>` : ''}
      </div>

      <div class="grid three-col" style="margin-top:16px;">
        <div class="card">
          <div class="card-header"><div><h3>Next best dollar</h3><p>Priority sequence — tap + to add the matching lever.</p></div></div>
          ${nextBestDollarList(m)}
        </div>
        <div class="card" style="grid-column: span 2;">
          <div class="card-header"><div><h3>Saved scenarios</h3><p>Compare scenarios you've saved from the board above.</p></div></div>
          ${savedScenariosTable()}
        </div>
      </div>`;
    wirePlanningEvents(m, levers);
  }

  function leverCategoryLabel(cat) {
    return { cut: 'Cut', debt: 'Debt', invest: 'Invest', purchase: 'Purchase' }[cat] || 'Lever';
  }

  function leverCardHtml(lever) {
    return `<div class="lever-card" draggable="true" data-lever-id="${escapeHtml(lever.id)}">
      <div class="lever-card-top">
        <span class="lever-tag ${escapeHtml(lever.category)}">${leverCategoryLabel(lever.category)}</span>
        <button type="button" class="lever-add-btn" data-add-lever="${escapeHtml(lever.id)}" aria-label="Add ${escapeHtml(lever.label)} to scenario board">+</button>
      </div>
      <div class="lever-label">${escapeHtml(lever.label)}</div>
      <div class="lever-detail">${escapeHtml(lever.detail || '')}</div>
    </div>`;
  }

  function boardItemHtml(item) {
    return `<div class="board-item">
      <span class="lever-tag ${escapeHtml(item.category)}">${leverCategoryLabel(item.category)}</span>
      <span class="board-item-label">${escapeHtml(item.label)}</span>
      <span class="board-item-delta ${item.monthlyDelta >= 0 ? 'positive' : 'negative'}">${item.monthlyDelta >= 0 ? '+' : ''}${currency(item.monthlyDelta)}/mo</span>
      <button type="button" class="board-item-remove" data-remove-lever="${escapeHtml(item.instanceId)}" aria-label="Remove ${escapeHtml(item.label)}">&times;</button>
    </div>`;
  }

  function leverLibrary(m) {
    const levers = [];
    findMoneyIdeas().forEach((idea, i) => {
      levers.push({ id: `cut-${i}`, label: idea.label, monthlyDelta: idea.amount, category: 'cut', detail: `Frees ${currency(idea.amount)}/mo` });
    });
    const highApr = (state.debts || []).slice().sort((a, b) => number(b.apr) - number(a.apr))[0];
    if (highApr) {
      [100, 250, 500].forEach(amt => {
        const baseMonths = monthsToPayoff(highApr, 0);
        const newMonths = monthsToPayoff(highApr, amt);
        const sooner = Number.isFinite(baseMonths) && Number.isFinite(newMonths) ? Math.max(0, Math.round(baseMonths - newMonths)) : 0;
        levers.push({
          id: `debt-${highApr.id}-${amt}`,
          label: `+${currency(amt)}/mo extra to ${highApr.name}`,
          monthlyDelta: -amt,
          category: 'debt',
          targetDebtId: highApr.id,
          detail: `${percent(number(highApr.apr))} APR${sooner ? ` · payoff ~${sooner}mo sooner` : ''}`
        });
      });
    }
    [100, 250, 500].forEach(amt => {
      levers.push({ id: `tsp-${amt}`, label: `+${currency(amt)}/mo to TSP`, monthlyDelta: -amt, category: 'invest', tspDelta: amt, detail: 'Long-term compounding' });
    });
    (state.largePurchases || []).forEach(p => {
      levers.push({ id: `purchase-delay-${p.id}`, label: `Delay ${p.name} 6 months`, monthlyDelta: 0, category: 'purchase', targetPurchaseId: p.id, delayMonths: 6, detail: 'Lowers required monthly savings' });
    });
    return levers;
  }

  function computeScenarioOutcome(m, board) {
    const totalDelta = board.reduce((t, l) => t + number(l.monthlyDelta), 0);
    const scenarioSurplus = m.monthlySurplus + totalDelta;
    const tspDelta = board.reduce((t, l) => t + number(l.tspDelta || 0), 0);
    let tspGoalYear = m.goalHit ? m.goalHit.year : null;
    let tspGoalYearDelta = '';
    if (tspDelta > 0) {
      const rows = projectionSeries('moderate', tspDelta);
      const hit = rows.find(r => r.balance >= m.targetGoal);
      const newYear = hit ? hit.year : null;
      if (newYear && m.goalHit) {
        const diff = m.goalHit.year - newYear;
        tspGoalYearDelta = diff > 0 ? `${diff}yr sooner` : diff < 0 ? `${Math.abs(diff)}yr later` : 'no change';
      }
      if (newYear) tspGoalYear = newYear;
    }
    const debtLevers = board.filter(l => l.category === 'debt' && l.targetDebtId);
    let debtPayoffSummary = '';
    if (debtLevers.length) {
      const grouped = {};
      debtLevers.forEach(l => { grouped[l.targetDebtId] = (grouped[l.targetDebtId] || 0) + Math.abs(number(l.monthlyDelta)); });
      debtPayoffSummary = Object.entries(grouped).map(([debtId, extra]) => {
        const debt = (state.debts || []).find(d => d.id === debtId);
        if (!debt) return '';
        const baseMonths = monthsToPayoff(debt, 0);
        const newMonths = monthsToPayoff(debt, extra);
        if (!Number.isFinite(newMonths)) return `${debt.name}: won't amortize at this rate`;
        const sooner = Number.isFinite(baseMonths) ? Math.max(0, Math.round(baseMonths - newMonths)) : null;
        return `${debt.name}: ~${Math.round(newMonths)}mo${sooner ? ` (${sooner}mo sooner)` : ''}`;
      }).filter(Boolean).join(', ');
    }
    let nextPurchaseRequiredMonthly = m.nextPurchase ? m.nextPurchase.requiredMonthly : 0;
    const purchaseLever = m.nextPurchase ? board.find(l => l.category === 'purchase' && l.targetPurchaseId === m.nextPurchase.id) : null;
    if (purchaseLever && m.nextPurchase) {
      const newMonths = Math.max(1, m.nextPurchase.months + number(purchaseLever.delayMonths));
      nextPurchaseRequiredMonthly = m.nextPurchase.remaining / newMonths;
    }
    return { totalDelta, scenarioSurplus, tspGoalYear, tspGoalYearDelta, debtPayoffSummary, nextPurchaseRequiredMonthly };
  }

  function processScenarioRecommendation(m, board) {
    if (!board.length) return '<p class="muted">Add at least one lever to the board first.</p>';
    const outcome = computeScenarioOutcome(m, board);
    const invests = board.filter(l => l.category === 'invest');
    const debts = board.filter(l => l.category === 'debt');
    const purchases = board.filter(l => l.category === 'purchase');
    const parts = [];
    parts.push(`This scenario combines ${board.length} lever${board.length === 1 ? '' : 's'}: ${board.map(l => l.label).join('; ')}.`);
    parts.push(`Monthly surplus moves from ${currency(m.monthlySurplus)} to ${currency(outcome.scenarioSurplus)} (${outcome.totalDelta >= 0 ? '+' : ''}${currency(outcome.totalDelta)}/mo).`);
    if (invests.length) parts.push(`TSP contributions increase by ${currency(invests.reduce((t, l) => t + number(l.tspDelta || 0), 0))}/mo, moving the projected ${compactCurrency(m.targetGoal)} goal to ${outcome.tspGoalYear || 'beyond the current plan'}${outcome.tspGoalYearDelta ? ` (${outcome.tspGoalYearDelta})` : ''}.`);
    if (debts.length) parts.push(`Targeted debt payoff: ${outcome.debtPayoffSummary || 'see board'}.`);
    if (purchases.length && m.nextPurchase) parts.push(`${m.nextPurchase.name} now needs ${currency(outcome.nextPurchaseRequiredMonthly)}/month instead of ${currency(m.nextPurchase.requiredMonthly)}/month.`);
    const verdict = outcome.scenarioSurplus < 0
      ? 'Verdict: this combination pushes modeled cash flow negative. Remove a lever or add a cut before committing.'
      : m.emergencyMonths < 3 && debts.length + invests.length > 0
        ? 'Verdict: workable on paper, but emergency coverage is under 3 months — confirm liquidity holds before locking in extra debt or TSP commitments.'
        : 'Verdict: this combination is supported by current modeled cash flow.';
    parts.push(verdict);
    return `<div class="ai-message"><strong>Scenario recommendation</strong><p style="margin:8px 0 0;">${parts.map(p => escapeHtml(p)).join(' ')}</p></div>`;
  }

  function savedScenariosTable() {
    const scenarios = state.savedScenarios || [];
    if (!scenarios.length) return '<p class="muted">No saved scenarios yet. Build one on the board above, then click "Save scenario."</p>';
    return `<div class="table-wrap"><table><thead><tr><th>Scenario</th><th>Monthly Impact</th><th>New Surplus</th><th>TSP Goal Year</th><th>Saved</th><th class="no-print">Action</th></tr></thead><tbody>${scenarios.map(s => `<tr><td>${escapeHtml(s.name)}</td><td class="amount ${s.totalDelta >= 0 ? 'positive' : 'negative'}">${s.totalDelta >= 0 ? '+' : ''}${currency(s.totalDelta)}</td><td class="amount ${s.scenarioSurplus >= 0 ? 'positive' : 'negative'}">${currency(s.scenarioSurplus)}</td><td>${s.tspGoalYear || 'Beyond plan'}</td><td class="mini muted">${escapeHtml(formatAuditTime(s.savedAt))}</td><td class="no-print"><button class="mini-button danger-button" data-delete-scenario="${escapeHtml(s.id)}">Delete</button></td></tr>`).join('')}</tbody></table></div>`;
  }

  function addLeverToBoard(leverId, levers) {
    const lever = levers.find(l => l.id === leverId);
    if (!lever) return;
    state.scenarioBoard = state.scenarioBoard || [];
    state.scenarioBoard.push({ ...lever, instanceId: idFromName(lever.id, 'lv') });
    saveState();
    renderPlanning();
  }

  function removeLeverFromBoard(instanceId) {
    state.scenarioBoard = (state.scenarioBoard || []).filter(l => l.instanceId !== instanceId);
    saveState();
    renderPlanning();
  }

  function wirePlanningEvents(m, levers) {
    const c = $('#planning');
    if (!c) return;
    $$('.lever-card', c).forEach(card => {
      card.addEventListener('dragstart', e => {
        e.dataTransfer.setData('text/plain', card.dataset.leverId);
        e.dataTransfer.effectAllowed = 'copy';
        card.classList.add('dragging');
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
    });
    $$('[data-add-lever]', c).forEach(btn => {
      btn.addEventListener('click', () => addLeverToBoard(btn.dataset.addLever, levers));
    });
    $$('[data-quick-lever]', c).forEach(btn => {
      btn.addEventListener('click', () => addLeverToBoard(btn.dataset.quickLever, levers));
    });
    $$('[data-remove-lever]', c).forEach(btn => {
      btn.addEventListener('click', () => removeLeverFromBoard(btn.dataset.removeLever));
    });
    $$('[data-delete-scenario]', c).forEach(btn => {
      btn.addEventListener('click', () => {
        state.savedScenarios = (state.savedScenarios || []).filter(s => s.id !== btn.dataset.deleteScenario);
        saveState();
        renderPlanning();
      });
    });
    const board = $('#scenarioBoard', c);
    if (board) {
      board.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; board.classList.add('drag-over'); });
      board.addEventListener('dragleave', () => board.classList.remove('drag-over'));
      board.addEventListener('drop', e => {
        e.preventDefault();
        board.classList.remove('drag-over');
        const leverId = e.dataTransfer.getData('text/plain');
        if (leverId) addLeverToBoard(leverId, levers);
      });
    }
    const clearBtn = $('#clearBoard', c);
    if (clearBtn) clearBtn.addEventListener('click', () => {
      state.scenarioBoard = [];
      state.lastScenarioRecommendation = '';
      saveState();
      renderPlanning();
    });
    const processBtn = $('#processScenario', c);
    if (processBtn) processBtn.addEventListener('click', () => {
      state.lastScenarioRecommendation = processScenarioRecommendation(m, state.scenarioBoard || []);
      saveState();
      renderPlanning();
    });
    const saveBtn = $('#saveScenario', c);
    if (saveBtn) saveBtn.addEventListener('click', () => {
      const nameInput = $('#scenarioName', c);
      const name = (nameInput && nameInput.value.trim()) || `Scenario ${new Date().toLocaleDateString()}`;
      const outcome = computeScenarioOutcome(m, state.scenarioBoard || []);
      state.savedScenarios = state.savedScenarios || [];
      state.savedScenarios.unshift({
        id: idFromName(name, 'scn'),
        name,
        savedAt: nowIso(),
        levers: (state.scenarioBoard || []).map(l => l.label),
        totalDelta: outcome.totalDelta,
        scenarioSurplus: outcome.scenarioSurplus,
        tspGoalYear: outcome.tspGoalYear
      });
      if (state.savedScenarios.length > 20) state.savedScenarios.length = 20;
      logAudit('savedScenarios', 'added', 1, name);
      saveState();
      renderPlanning();
    });
    const aiBtn = $('#scenarioAiNarrative', c);
    if (aiBtn) aiBtn.addEventListener('click', () => {
      const ai = state.aiSettings || {};
      const out = $('#scenarioRecommendation', c);
      if (!out) return;
      if (ai.provider !== 'ollama' && ai.provider !== 'openai') {
        out.innerHTML += '<div class="editor-note" style="margin-top:8px;">Connect a provider under AI Coach settings to generate a narrative version of this scenario.</div>';
        return;
      }
      const thinking = window.document.createElement('div');
      thinking.className = 'ai-message';
      thinking.style.marginTop = '8px';
      thinking.innerHTML = '<strong>Thinking…</strong>';
      out.appendChild(thinking);
      const board = state.scenarioBoard || [];
      const outcome = computeScenarioOutcome(m, board);
      const context = buildAiContext(m) + `\nScenario levers on the board: ${board.map(l => l.label).join('; ')}\nResulting monthly surplus: ${currency(outcome.scenarioSurplus)}`;
      callAiProvider('Write a short, specific 3-4 sentence recommendation for this financial scenario.', context)
        .then(text => { thinking.innerHTML = `<strong>AI narrative</strong><p style="margin:6px 0 0;">${escapeHtml(text).replace(/\n/g, '<br>')}</p>`; })
        .catch(error => { thinking.innerHTML = `<strong>Provider unavailable:</strong> ${escapeHtml(error.message)}`; });
    });
  }

  function findMoneyIdeas() {
    const ideas = [];
    (state.budgetCategories || []).forEach(b => {
      const over = budgetActualForCategory(b) - number(b.limit);
      if (over > 0) ideas.push({ label: `Bring ${b.name} back to limit`, amount: over });
    });
    const optional = (state.bills || []).filter(b => !b.essential).reduce((t, b) => t + number(b.amount), 0);
    if (optional > 0) ideas.push({ label: 'Review optional subscriptions', amount: Math.round(optional * .55) });
    const stale = (state.bills || []).filter(b => new Date(b.lastReviewed || '2020-01-01') < new Date('2025-10-01')).reduce((t, b) => t + number(b.amount), 0);
    if (stale > 0) ideas.push({ label: 'Renegotiate stale bills', amount: Math.round(stale * .08) });
    ideas.push({ label: 'Set household shopping cap', amount: 120 });
    return ideas.sort((a,b) => b.amount - a.amount).slice(0, 7);
  }

  function affordabilityBlock(p, m) {
    const status = p.requiredMonthly <= Math.max(0, m.monthlySurplus) ? 'Green' : p.requiredMonthly <= Math.max(0, m.monthlySurplus) + 300 ? 'Yellow' : 'Red';
    const cls = status === 'Green' ? 'positive' : status === 'Yellow' ? 'warning' : 'negative';
    return `<div class="detail-metric"><span>Purchase</span><span>${escapeHtml(p.name)}</span></div>
      <div class="detail-metric"><span>Required monthly</span><span>${currency(p.requiredMonthly)}</span></div>
      <div class="detail-metric"><span>Current surplus</span><span>${currency(m.monthlySurplus)}</span></div>
      <div class="detail-metric"><span>Affordability</span><span class="${cls}">${status}</span></div>
      <div class="callout" style="margin-top:14px;"><strong>Recommendation</strong><p class="muted" style="margin:0;">${status === 'Green' ? 'Affordable within current modeled surplus. Keep emergency fund protection intact.' : status === 'Yellow' ? 'Affordable with tradeoffs. Pair it with specific spending cuts or delay slightly.' : 'Not supported by current surplus. Delay, reduce scope, or fund through targeted cuts before committing.'}</p></div>`;
  }

  function nextBestDollarList(m) {
    const highApr = (state.debts || []).slice().sort((a, b) => number(b.apr) - number(a.apr))[0];
    const items = [
      ['Capture full TSP match', 'Do not leave employer/agency match on the table.', null],
      ['Pay high-interest debt', 'Eliminate debt with APR above likely investment returns.', highApr ? `debt-${highApr.id}-250` : null],
      ['Build emergency fund', `Current coverage is ${m.emergencyMonths.toFixed(1)} months.`, null],
      ['Increase TSP / Roth', 'Route durable surplus to long-term compounding.', 'tsp-250'],
      ['Fund sinking funds', 'Prevent predictable purchases from becoming debt.', null],
      ['Extra mortgage principal', 'Consider after liquidity and high-interest debt are healthy.', null]
    ];
    return `<div class="reco-list">${items.map((i, idx) => `<div class="reco-item"><div class="reco-top"><div class="reco-title">${idx + 1}. ${escapeHtml(i[0])}</div>${i[2] ? `<button type="button" class="mini-button" data-quick-lever="${escapeHtml(i[2])}">+ Add to board</button>` : ''}</div><div class="reco-body">${escapeHtml(i[1])}</div></div>`).join('')}</div>`;
  }

  function renderCoach() {
    const m = metrics();
    const c = $('#coach');
    const ai = state.aiSettings || {};
    const providerLabel = ai.provider === 'ollama' ? 'Connected · Local Ollama' : ai.provider === 'openai' ? 'Connected · External API' : 'Local rules engine · no external calls';
    c.innerHTML = `
      <div class="hero-row">
        <div>
          <div class="eyebrow">AI Coach · Recommendation engine</div>
          <h2 id="coachTitle">Financial recommendation assistant</h2>
          <p>Defaults to a transparent local rules engine. You can optionally connect a local Ollama model or an external OpenAI-compatible API below — calculations shown elsewhere in the app always come from the deterministic rules engine, never from the AI provider.</p>
        </div>
        <span class="tag">${escapeHtml(providerLabel)}</span>
      </div>
      <div class="callout considerations-callout">
        <strong>Considerations for financial, tax, and legal topics</strong>
        <p class="muted" style="margin:6px 0 0;">This tool — including any connected AI model — provides general, educational information based only on the data you enter. It is not financial, tax, or legal advice and does not know your full situation. For tax filing, retirement account tax treatment, estate planning, or legal questions, confirm with a qualified CPA, enrolled agent, or attorney before acting. AI-generated responses can be wrong or out of date; verify anything with real-money consequences.</p>
      </div>
      <div class="card" style="margin-top:16px;">
        <div class="card-header"><div><h3>AI provider settings</h3><p>Optional. Settings are stored in your household database, encrypted at rest — no data leaves your network except the request sent directly to the provider you configure.</p></div></div>
        <div class="form-grid">
          <div class="field">
            <label for="aiSettings.provider">Provider</label>
            <select id="aiSettings.provider" data-path="aiSettings.provider">
              <option value="local" ${ai.provider === 'local' || !ai.provider ? 'selected' : ''}>Local rules engine (default, no network calls)</option>
              <option value="ollama" ${ai.provider === 'ollama' ? 'selected' : ''}>Local Ollama</option>
              <option value="openai" ${ai.provider === 'openai' ? 'selected' : ''}>External OpenAI-compatible API</option>
            </select>
          </div>
          ${field('aiSettings.baseUrl', 'Base URL', ai.baseUrl || '', 'text', `placeholder="Ollama: http://localhost:11434 · Cloud: https://api.openai.com/v1"`)}
          ${field('aiSettings.model', 'Model', ai.model || '', 'text', `placeholder="e.g. llama3.1 or gpt-4o-mini"`)}
          ${field('aiSettings.apiKey', 'API Key (external providers only)', ai.apiKey || '', 'password', 'placeholder="Encrypted at rest in the household database"')}
        </div>
        <div class="action-row no-print">
          <button class="primary-button" id="saveAiSettings">Save AI settings</button>
          <button class="ghost-button" id="testAiConnection">Test connection</button>
          <span class="editor-note" id="aiTestStatus"></span>
        </div>
        <p class="editor-note" style="margin-top:10px;">Ollama: run <code>ollama serve</code> locally and set <code>OLLAMA_ORIGINS=*</code> (or this page's origin) so the browser is allowed to reach it — browsers block cross-origin requests by default. External APIs: some providers block direct browser calls (CORS); if a test fails, a small local proxy may be required. The API key field is only read by this browser and sent directly to the base URL you configure.</p>
        <details class="editor-note" style="margin-top:10px;">
          <summary style="cursor:pointer;font-weight:600;">What data is sent to a connected provider?</summary>
          <p style="margin:8px 0 0;">Only a short plain-text summary of your current numbers, plus your question: age and retirement ages, monthly income/outflow/surplus totals, TSP balance vs goal, emergency-fund coverage, net worth and total debt, your highest-APR debt, your next purchase goal, and (if entered) credit score and utilization. No account numbers, no record-level exports, no transaction lists. Nothing is sent at all on the default local rules engine — and the exact summary below your response is always visible when a provider is used.</p>
        </details>
      </div>
      ${recommendationCenterPanel(m)}
      <div class="grid main-layout" style="margin-top:16px;">
        <div class="card">
          <div class="card-header"><div><h3>Coach response</h3><p>Select a prompt or type a question. Local prompts use current app data only; connected providers also receive that same data as context.</p></div></div>
          <div class="prompt-grid no-print">
            <button class="mini-button" data-prompt="cashflow">Explain cash flow</button>
            <button class="mini-button" data-prompt="findmoney">Find me money</button>
            <button class="mini-button" data-prompt="debt">Debt vs invest</button>
            <button class="mini-button" data-prompt="purchase">Can I afford this?</button>
            <button class="mini-button" data-prompt="ninety">90-day plan</button>
            <button class="mini-button" data-prompt="credit">Credit report review</button>
            <button class="mini-button" data-prompt="tax">Tax considerations</button>
            <button class="mini-button" data-prompt="legal">Legal considerations</button>
          </div>
          <div class="field no-print" style="margin-top:12px;"><label for="coachPrompt">Ask the coach</label><textarea id="coachPrompt" rows="3" placeholder="Example: Where can I cut $500/month?"></textarea></div>
          <div class="action-row no-print"><button class="primary-button" id="askCoach">Generate recommendation</button></div>
          <div class="ai-console" id="coachOutput" style="margin-top:14px;">${coachMessage('cashflow', m)}</div>
        </div>
        <aside class="card">
          <div class="card-header"><div><h3>Current recommendation stack</h3><p>Prioritized actions from the rules engine.</p></div></div>
          ${recommendationList(recommendations())}
        </aside>
      </div>`;
    $$('[data-prompt]', c).forEach(btn => btn.addEventListener('click', () => runCoachPrompt(btn.dataset.prompt)));
    $('#askCoach').addEventListener('click', () => {
      const prompt = ($('#coachPrompt').value || '').toLowerCase();
      let type = 'cashflow';
      if (prompt.includes('cut') || prompt.includes('save') || prompt.includes('money')) type = 'findmoney';
      if (prompt.includes('debt') || prompt.includes('invest')) type = 'debt';
      if (prompt.includes('afford') || prompt.includes('purchase') || prompt.includes('car')) type = 'purchase';
      if (prompt.includes('plan') || prompt.includes('90')) type = 'ninety';
      if (prompt.includes('credit') || prompt.includes('score')) type = 'credit';
      if (prompt.includes('tax') || prompt.includes('irs') || prompt.includes('withhold')) type = 'tax';
      if (prompt.includes('legal') || prompt.includes('attorney') || prompt.includes('estate') || prompt.includes('will')) type = 'legal';
      runCoachPrompt(type, $('#coachPrompt').value);
    });
    $('#saveAiSettings').addEventListener('click', saveFieldInputs);
    $('#testAiConnection').addEventListener('click', testAiConnection);
  }

  function runCoachPrompt(type, customText) {
    const m = metrics();
    const output = $('#coachOutput');
    const local = coachMessage(type, m);
    const ai = state.aiSettings || {};
    if (!output) return;
    if (ai.provider !== 'ollama' && ai.provider !== 'openai') {
      output.innerHTML = local;
      return;
    }
    output.innerHTML = `<div class="ai-message"><strong>Thinking…</strong> Waiting on ${ai.provider === 'ollama' ? 'local Ollama' : 'the external API'} — falls back to the local rules engine automatically if this fails.</div>`;
    const userText = customText && customText.trim() ? customText.trim() : promptTypeToQuestion(type);
    const contextText = buildAiContext(m);
    const contextDisclosure = `<details class="editor-note" style="margin-top:10px;"><summary style="cursor:pointer;">Exact data summary sent to the provider</summary><pre style="white-space:pre-wrap;margin:8px 0 0;">${escapeHtml(contextText)}</pre></details>`;
    callAiProvider(userText, contextText)
      .then(text => {
        output.innerHTML = `<div class="ai-message">${escapeHtml(text).replace(/\n/g, '<br>')}</div>${adviceDisclaimerHtml()}${contextDisclosure}`;
      })
      .catch(error => {
        output.innerHTML = `<div class="ai-message"><strong>Provider unavailable:</strong> ${escapeHtml(error.message)}. Showing the local rules-engine answer instead.</div>${local}`;
      });
  }

  function promptTypeToQuestion(type) {
    const map = {
      cashflow: 'Explain my current monthly cash flow and what to do about it.',
      findmoney: 'Where can I realistically find more money in my monthly budget?',
      debt: 'Should I prioritize paying down debt or investing more right now?',
      purchase: 'Can I afford my next large purchase goal given my current surplus?',
      ninety: 'Give me a 90-day action plan based on my current financial data.',
      credit: 'Review my credit report accounts and flag anything that needs attention.',
      tax: 'What general tax considerations should I be aware of given my TSP and income setup?',
      legal: 'What general legal or estate-planning considerations should I be aware of?'
    };
    return map[type] || 'Give me a recommendation based on my current financial data.';
  }

  function needsDisclaimer(type, text) {
    if (type === 'tax' || type === 'legal') return true;
    const t = String(text || '').toLowerCase();
    return /\btax\b|irs|deduction|withhold|attorney|estate|will\b|trust\b|legal/.test(t);
  }

  function adviceDisclaimerHtml() {
    return `<div class="callout considerations-callout" style="margin-top:10px;"><strong>Reminder</strong><p class="muted" style="margin:4px 0 0;">General education only, not personalized financial, tax, or legal advice. Confirm anything tax- or legal-related with a qualified CPA, enrolled agent, or attorney.</p></div>`;
  }

  function buildAiContext(m) {
    const highDebt = (state.debts || []).sort((a, b) => number(b.apr) - number(a.apr))[0];
    const cr = state.creditReport || {};
    const util = creditUtilization();
    const lines = [
      `As of ${state.profile.asOfDate || 'n/a'}, age ${state.profile.currentAge || 'n/a'}, planned retirement age ${state.profile.plannedRetirementAge || state.tsp.projectionEndAge || 'n/a'}.`,
      `Monthly income ${currency(m.income)}; monthly outflow ${currency(m.monthlyOutflow)} (bills ${currency(m.billsTotal)}, debt payments ${currency(m.standaloneDebtPayment)}, discretionary ${currency(m.budgetSpent)}, sinking funds ${currency(m.fundAllocation)}); monthly surplus ${currency(m.monthlySurplus)}.`,
      `TSP balance ${currency(m.tspBalance)} of ${currency(m.targetGoal)} goal (${percent(m.goalProgress)}); emergency fund covers ${m.emergencyMonths.toFixed(1)} months of expenses.`,
      `Net worth ${currency(m.netWorth)}; total debt ${currency(m.debtTotal)}.`,
      highDebt ? `Highest-APR debt: ${highDebt.name}, ${percent(number(highDebt.apr))} APR, balance ${currency(highDebt.balance)}.` : 'No debt accounts modeled.',
      m.nextPurchase ? `Next purchase goal: ${m.nextPurchase.name}, needs ${currency(m.nextPurchase.requiredMonthly)}/month.` : 'No purchase goals modeled.'
    ];
    if (cr.score || (state.creditAccounts || []).length) {
      lines.push(`Credit report: score ${cr.score || 'n/a'}${cr.bureau ? ' (' + cr.bureau + ')' : ''}, ${(state.creditAccounts || []).length} account(s) on file${util > 0 ? `, ${percent(util)} revolving utilization` : ''}.`);
    }
    return lines.join('\n');
  }

  async function callAiProvider(userText, contextText) {
    const cfg = state.aiSettings || {};
    const system = 'You are a household financial planning assistant embedded in a local-first, offline budgeting app. Use only the financial context provided; do not assume facts not given. Keep answers concise and specific. If the question touches taxes, retirement-account tax treatment, estate planning, or anything legal, make clear this is general education, not personalized tax or legal advice, and suggest confirming with a CPA, enrolled agent, or attorney.\n\nCurrent household financial context:\n' + contextText;
    if (cfg.provider === 'ollama') {
      const base = String(cfg.baseUrl || 'http://localhost:11434').replace(/\/$/, '');
      const res = await fetch(base + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: cfg.model || 'llama3.1',
          messages: [{ role: 'system', content: system }, { role: 'user', content: userText }],
          stream: false
        })
      });
      if (!res.ok) throw new Error(`Ollama returned ${res.status}`);
      const data = await res.json();
      if (data && data.message && data.message.content) return data.message.content;
      throw new Error('Unexpected response shape from Ollama.');
    }
    if (cfg.provider === 'openai') {
      const base = String(cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
      const res = await fetch(base + '/chat/completions', {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, cfg.apiKey ? { Authorization: 'Bearer ' + cfg.apiKey } : {}),
        body: JSON.stringify({
          model: cfg.model || 'gpt-4o-mini',
          temperature: number(cfg.temperature, 0.3),
          messages: [{ role: 'system', content: system }, { role: 'user', content: userText }]
        })
      });
      if (!res.ok) {
        let detail = '';
        try { detail = (await res.text()).slice(0, 160); } catch (e) { /* ignore */ }
        throw new Error(`Provider returned ${res.status}${detail ? ': ' + detail : ''}`);
      }
      const data = await res.json();
      const choice = data && data.choices && data.choices[0];
      if (choice && choice.message && choice.message.content) return choice.message.content;
      throw new Error('Unexpected response shape from provider.');
    }
    throw new Error('No external AI provider configured.');
  }

  function testAiConnection() {
    const status = $('#aiTestStatus');
    const ai = state.aiSettings || {};
    if (ai.provider !== 'ollama' && ai.provider !== 'openai') {
      if (status) status.textContent = 'Provider is set to local — nothing to test.';
      return;
    }
    if (status) status.textContent = 'Testing…';
    callAiProvider('Reply with the single word OK.', 'No context needed for this connectivity test.')
      .then(() => { if (status) status.textContent = 'Connected successfully.'; })
      .catch(error => { if (status) status.textContent = 'Failed: ' + error.message; });
  }

  function coachMessage(type, m) {
    const cuts = findMoneyIdeas();
    const cutsTotal = cuts.reduce((t, i) => t + i.amount, 0);
    const highDebt = (state.debts || []).sort((a,b) => number(b.apr)-number(a.apr))[0];
    const purchase = m.nextPurchase;
    const cr = state.creditReport || {};
    const util = creditUtilization();
    const accounts = state.creditAccounts || [];
    const messages = {
      cashflow: `<div class="ai-message"><strong>BLUF:</strong> Your modeled monthly surplus is <b>${currency(m.monthlySurplus)}</b>. Income is ${currency(m.income)}, while bills, debt payments, budget spend, and sinking funds total ${currency(m.monthlyOutflow)}.<br><br><strong>Interpretation:</strong> ${m.monthlySurplus >= 0 ? 'You have positive cash flow, but it should be assigned before it leaks into discretionary spending.' : 'Your model shows a deficit. Freeze large purchases and reduce variable categories until the gap is closed.'}</div>`,
      findmoney: `<div class="ai-message"><strong>Find Me Money:</strong> I found approximately <b>${currency(cutsTotal)}/month</b> in potential savings. Top opportunities are: ${cuts.slice(0,4).map(i => `${i.label} (${currency(i.amount)})`).join(', ')}.<br><br><strong>Suggested routing:</strong> 40% high-interest debt, 30% emergency fund, 20% TSP increase, 10% purchase goals until your risk areas improve.</div>`,
      debt: `<div class="ai-message"><strong>Debt vs Invest:</strong> ${highDebt ? `${highDebt.name} has an APR of ${percent(highDebt.apr)}. Extra payments there create a guaranteed return through avoided interest.` : 'No high-interest debt is currently modeled.'}<br><br><strong>Recommendation:</strong> Capture the full TSP match first, then prioritize debt above 10% APR before new taxable investing.</div>`,
      purchase: `<div class="ai-message"><strong>Purchase Check:</strong> ${purchase ? `${purchase.name} requires about ${currency(purchase.requiredMonthly)}/month until target date. Current surplus is ${currency(m.monthlySurplus)}.` : 'No purchase goals are modeled.'}<br><br><strong>Recommendation:</strong> ${purchase && purchase.requiredMonthly > Math.max(0, m.monthlySurplus) ? 'Delay or reduce the purchase unless you create offsetting cuts.' : 'The purchase can fit if emergency savings and debt priorities remain protected.'}</div>`,
      ninety: `<div class="ai-message"><strong>90-Day Action Plan:</strong><br>1. Lock spending limits for dining, groceries, shopping, and miscellaneous categories.<br>2. Review stale bills and optional subscriptions.<br>3. Route first freed dollars to high-interest debt and emergency fund.<br>4. Validate TSP contribution pacing and match capture.<br>5. Re-run the Money Map after 30 days of actual spending data.</div>`,
      credit: accounts.length
        ? `<div class="ai-message"><strong>Credit Report Review:</strong> ${accounts.length} account${accounts.length === 1 ? '' : 's'} on file${cr.score ? `, score ${cr.score}${cr.bureau ? ' (' + cr.bureau + ')' : ''}` : ''}.${util > 0 ? ` Revolving utilization is ${percent(util)}${util > 30 ? ' — above the ~30% level that typically pressures scores' : ''}.` : ''}<br><br><strong>Recommendation:</strong> ${util > 30 ? 'Prioritize paying revolving balances down before adding new debt; utilization above 30% is usually the fastest score lever.' : 'Keep revolving utilization low and continue on-time payments. Use "Apply accounts → Debt Accounts" in Data → Credit Report to keep the Money Map in sync.'}</div>`
        : `<div class="ai-message"><strong>Credit Report Review:</strong> No credit accounts are on file yet.<br><br><strong>Recommendation:</strong> Import a credit report export or add accounts manually in Data → Credit Report, then apply them to Debt Accounts so the Money Map reflects your real balances.</div>`,
      tax: `<div class="ai-message"><strong>Tax Considerations (general education):</strong> Traditional TSP contributions reduce taxable income now with withdrawals taxed later; Roth TSP contributions use after-tax dollars with generally tax-free qualified withdrawals. Catch-up contributions, agency match tax treatment, and withdrawal timing all affect your actual tax outcome.<br><br>This is general education, not personalized tax advice — confirm contribution mix, withholding, and withdrawal strategy with a CPA or enrolled agent before acting.</div>`,
      legal: `<div class="ai-message"><strong>Legal / Estate Considerations (general education):</strong> Beneficiary designations on TSP, life insurance, and financial accounts typically override a will, so keep them current after major life events. Large purchases with financing, secured debt, and joint ownership can also carry legal implications worth reviewing periodically.<br><br>This is general education, not legal advice — confirm beneficiary designations, estate documents, and contracts with a qualified attorney.</div>`
    };
    return messages[type] || messages.cashflow;
  }

  function renderReports() {
    const m = metrics();
    const health = scoreHealth(m);
    const c = $('#reports');
    c.innerHTML = `
      <div class="hero-row">
        <div>
          <div class="eyebrow">Reports · Export-ready summary</div>
          <h2 id="reportsTitle">Monthly financial review</h2>
          <p>Printable summary for household review, annual planning, or a financial advisor discussion.</p>
        </div>
        <button class="primary-button no-print" onclick="window.print()">Print / Save PDF</button>
      </div>
      <div class="grid two-col">
        <div class="card">
          <h3>Executive summary</h3>
          <div class="detail-metric"><span>Household</span><span>${escapeHtml(state.profile.householdName || 'Household')}</span></div>
          <div class="detail-metric"><span>Financial health score</span><span>${health}</span></div>
          <div class="detail-metric"><span>Net worth</span><span>${currency(m.netWorth)}</span></div>
          <div class="detail-metric"><span>Monthly surplus</span><span class="${m.monthlySurplus >= 0 ? 'positive' : 'negative'}">${currency(m.monthlySurplus)}</span></div>
          <div class="detail-metric"><span>Emergency coverage</span><span>${m.emergencyMonths.toFixed(1)} months</span></div>
          <div class="detail-metric"><span>TSP goal progress</span><span>${percent(m.goalProgress)}</span></div>
        </div>
        <div class="card">
          <h3>Top actions</h3>
          ${recommendationList(recommendations().slice(0,4))}
        </div>
      </div>
      <div class="card" style="margin-top:16px;"><h3>Equity snapshot</h3>${equityTable(false)}</div>
      <div class="card" style="margin-top:16px;"><h3>Large purchase goals</h3>${purchaseSummaryTable()}</div>`;
  }

  function updateUserStatus() {
    const el = $('#userStatus');
    if (!el) return;
    const name = currentUser && (currentUser.name || currentUser.username) ? (currentUser.name || currentUser.username) : 'Offline User';
    const role = currentUser && currentUser.roleLabel ? currentUser.roleLabel : roleLabel(currentUser && currentUser.role);
    el.textContent = `${role} · ${name}`;
    el.className = `status-pill user-pill ${roleClass(currentUser && currentUser.role)}`;
  }

  function showLoginGate() {
    const gate = $('#loginGate');
    const app = $('#app');
    if (gate) gate.style.display = 'flex';
    if (app) app.style.display = 'none';
    const input = $('#loginPassphrase');
    if (input) input.focus();
  }

  function showApp() {
    const gate = $('#loginGate');
    const app = $('#app');
    if (gate) gate.style.display = 'none';
    if (app) app.style.display = '';
    updateUserStatus();
    init();
  }

  async function loadStateFromApi() {
    try {
      const sessionRes = await apiFetch('/session');
      if (sessionRes.ok) {
        const sessionData = await sessionRes.json();
        currentUser = Object.assign(currentUser || {}, sessionData.user || {});
        updateUserStatus();
      }
      const res = await apiFetch('/state');
      if (!res.ok) return false;
      const data = await res.json();
      state = normalizeState(data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      return false;
    }
  }

  function wireLoginGate() {
    const form = $('#loginForm');
    if (form) form.addEventListener('submit', async e => {
      e.preventDefault();
      const errorEl = $('#loginError');
      if (errorEl) errorEl.textContent = '';
      const username = ($('#loginUsername') && $('#loginUsername').value || 'owner').trim();
      const passphrase = $('#loginPassphrase').value;
      try {
        const res = await apiFetch('/login', { method: 'POST', body: JSON.stringify({ username, passphrase }) });
        if (res.ok) {
          await loadStateFromApi();
          showApp();
        } else if (errorEl) {
          errorEl.textContent = res.status === 401
            ? 'Incorrect passphrase.'
            : `Server error (${res.status}) — check the API container logs and try again.`;
        }
      } catch (error) {
        const offlineNote = $('#loginOfflineNote');
        if (offlineNote) offlineNote.style.display = 'block';
      }
    });
    const continueBtn = $('#continueOffline');
    if (continueBtn) continueBtn.addEventListener('click', () => showApp());
    const logoutBtn = $('#logoutButton');
    if (logoutBtn) logoutBtn.addEventListener('click', async () => {
      try { await apiFetch('/logout', { method: 'POST' }); } catch (error) { /* ignore */ }
      window.location.reload();
    });
  }

  // Non-blocking: ask the backend whether it's still running on placeholder
  // secrets and, if so, show a persistent warning so a demo can't accidentally
  // become the production deployment.
  async function checkDeploymentSecurity() {
    try {
      const res = await apiFetch('/health');
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.defaultSecrets) {
        const note = document.createElement('span');
        note.className = 'status-pill warn-pill';
        note.id = 'secretsWarning';
        note.title = 'Set AUREON_SECRET_KEY and AUREON_DEFAULT_PASSPHRASE (see .env.example) before real use.';
        note.textContent = '⚠ Default secrets in use — see README';
        const actions = $('.topbar-actions');
        if (actions && !$('#secretsWarning')) actions.prepend(note);
        const loginCard = $('.login-card');
        if (loginCard && !$('#loginSecretsWarning')) {
          const p = document.createElement('p');
          p.className = 'login-error';
          p.id = 'loginSecretsWarning';
          p.textContent = 'This server is still using default secrets. Change AUREON_SECRET_KEY and AUREON_DEFAULT_PASSPHRASE before real use.';
          loginCard.appendChild(p);
        }
      }
    } catch (error) { /* offline — nothing to check */ }
  }

  async function bootstrap() {
    checkDeploymentSecurity();
    try {
      const res = await apiFetch('/session');
      if (res.ok) {
        await loadStateFromApi();
        showApp();
        return;
      }
    } catch (error) {
      const offlineNote = $('#loginOfflineNote');
      if (offlineNote) offlineNote.style.display = 'block';
    }
    showLoginGate();
  }

  wireLoginGate();
  bootstrap();
})();
