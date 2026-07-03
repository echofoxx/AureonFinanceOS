/* Aureon frontend smoke test (jsdom).
   Run from the project root:  node tests/frontend-smoke.mjs
   Loads index.html + seed.js + app.js in a simulated browser with the API
   offline, walks the app through login-offline → dashboard → data edit →
   planning → coach → reports, and asserts on the v0.9.2-cashflow-reconciliation Transaction Center, Forecast Lab, and cash-flow reconciliation, classic dashboard, grouped navigation, RBAC, and theme spectrum behavior. */
import { JSDOM } from 'jsdom';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
const seedJs = readFileSync(path.join(root, 'data/seed.js'), 'utf8');
const appJs = readFileSync(path.join(root, 'assets/app.js'), 'utf8');

let failures = 0;
const results = [];
function check(name, cond, extra = '') {
  results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : (extra ? ' — ' + extra : '')}`);
  if (!cond) failures += 1;
}

const dom = new JSDOM(html, { url: 'http://localhost:8097/', runScripts: 'outside-only', pretendToBeVisual: true });
const { window } = dom;

// --- stubs the app expects ---------------------------------------------------
const store = new Map();
Object.defineProperty(window, 'localStorage', {
  configurable: true,
  value: {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  },
});
Object.defineProperty(window, "fetch", { configurable: true, writable: true, value: () => Promise.reject(new TypeError("network offline (test)")) }); // API offline path
const _unusedFetch = () => Promise.reject(new TypeError('network offline (test)')); // API offline path
window.requestAnimationFrame = cb => window.setTimeout(() => cb(window.performance.now()), 16);
if (!window.performance) Object.defineProperty(window, "performance", { configurable: true, value: { now: () => Date.now() } });
window.confirm = () => true;
window.alert = () => {};
window.URL.createObjectURL = () => 'blob:test';
window.URL.revokeObjectURL = () => {};
window.HTMLElement.prototype.scrollIntoView = window.HTMLElement.prototype.scrollIntoView || function(){};
const consoleErrors = [];
window.console.error = (...a) => consoleErrors.push(a.join(' '));

// --- load scripts -------------------------------------------------------------
window.eval(seedJs);
window.eval(appJs);

const $ = sel => window.document.querySelector(sel);
const $$ = sel => Array.from(window.document.querySelectorAll(sel));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const navButton = view => $$('.nav-tab[data-view], .nav-menu-item[data-view]').find(b => b.dataset.view === view);
const clickNav = view => navButton(view).dispatchEvent(new window.Event('click', { bubbles: true }));

await sleep(120); // let bootstrap()'s fetch reject and settle

// 1. Offline login gate behavior
check('login gate visible when API unreachable', $('#loginGate').style.display !== 'none');
check('offline note shown', $('#loginOfflineNote').style.display !== 'none');
$('#continueOffline').dispatchEvent(new window.Event('click', { bubbles: true }));
await sleep(200);
check('app shell visible after Continue offline', $('#app').style.display !== 'none');
check('theme toggle shows color swatches', $$('#themeToggle .theme-swatch i').length === 3, `got ${$$('#themeToggle .theme-swatch i').length}`);
const initialTheme = window.document.documentElement.dataset.theme;
$('#themeToggle').dispatchEvent(new window.Event('click', { bubbles: true }));
await sleep(20);
const secondTheme = window.document.documentElement.dataset.theme;
$('#themeToggle').dispatchEvent(new window.Event('click', { bubbles: true }));
await sleep(20);
const thirdTheme = window.document.documentElement.dataset.theme;
check('theme toggle cycles beyond light/dark', initialTheme === 'light' && secondTheme === 'dark' && thirdTheme === 'aurora', `${initialTheme} → ${secondTheme} → ${thirdTheme}`);
check('theme preference persisted', store.get('aureon-theme') === thirdTheme, store.get('aureon-theme'));
for (let i = 0; i < 4; i += 1) {
  $('#themeToggle').dispatchEvent(new window.Event('click', { bubbles: true }));
  await sleep(5);
}
check('premium Cosmic Artistry theme available', window.document.documentElement.dataset.theme === 'cosmic-artistry', window.document.documentElement.dataset.theme);

// 2. Dashboard renders with seed data, no console errors
check('dashboard KPI cards rendered', $$('#dashboard .kpi').length >= 5, `got ${$$('#dashboard .kpi').length}`);
check('classic Command layout has no draggable command panels', $$('#dashboard .command-panel').length === 0, `got ${$$('#dashboard .command-panel').length}`);
check('Command layout controls removed', !$('#saveCommandLayout') && !$('#resetCommandLayout') && $$('#dashboard [data-panel-action]').length === 0, `controls=${$$('#dashboard [data-panel-action]').length}`);
check('classic main/aside dashboard layout rendered', !!$('#dashboard .main-layout aside'), 'missing main-layout aside');
const chartCards = $$('#dashboard .chart-card');
check('three chart cards rendered', chartCards.length === 3, `got ${chartCards.length}`);

check('reporting period control present on dashboard', !!$('#dashboard [data-reporting-period]'));
check('cash-flow mode control present on dashboard', !!$('#dashboard [data-cashflow-mode]'));
check('dashboard mentions reconciled cash flow', /Reconciled cash flow|does not double-count/i.test($('#dashboard').textContent));


// 3. v0.8.0-intelligence-engine: Net worth trend is FIRST, TSP projection SECOND (swapped per request)
const firstTitle = chartCards[0] && chartCards[0].querySelector('h3').textContent;
const secondTitle = chartCards[1] && chartCards[1].querySelector('h3').textContent;
check('Net worth trend card is first', /net worth trend/i.test(firstTitle || ''), firstTitle);
check('TSP projection card is second', /tsp projection/i.test(secondTitle || ''), secondTitle);

// 4. v0.8.0-intelligence-engine: TSP chart has an estimated-history segment and Now marker off the left axis
const tspSvg = chartCards[1].querySelector('svg.svg-chart');
check('TSP chart history line present', !!tspSvg.querySelector('.chart-line-history'));
check('TSP chart history points present', tspSvg.querySelectorAll('.chart-point-history').length >= 2);
const runner = tspSvg.querySelector('.chart-current-runner');
const nowX = Number(runner.getAttribute('data-end-x'));
check('Now marker lands inside the plot (x > 150 of 880)', Number.isFinite(nowX) && nowX > 150, `x=${nowX}`);
check('goal pill label present', !!tspSvg.querySelector('.chart-goal-label-bg'));

// 5. v0.8.0-intelligence-engine: Net worth chart has gridlines, assets/debts context lines, legend
const nwSvg = chartCards[0].querySelector('svg.svg-chart');
check('net worth gridlines present', nwSvg.querySelectorAll('.chart-grid-line').length >= 3);
check('net worth assets line present', !!nwSvg.querySelector('.chart-line-assets'));
check('net worth debt line present', !!nwSvg.querySelector('.chart-line-debt'));
check('net worth legend present', /Projected net worth/.test(chartCards[0].textContent));

// 6. KPI click-through opens the shared node detail popup
$('#dashboard .kpi-linked').dispatchEvent(new window.Event('click', { bubbles: true }));
await sleep(50);
const overlay = window.document.querySelector('#mapOverlay');
check('KPI click opens detail popup', !!overlay && overlay.classList.contains('open') && (window.document.querySelector('#mapPopupBody').textContent || '').trim().length > 0, overlay ? overlay.className : 'no overlay');
window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

// 7. Data view: profile editor shows contribution pacing + passphrase card
clickNav('data');
await sleep(50);
check('contribution pacing panel present', /Contribution pacing/.test($('#data').textContent));
check('IRS limit field present', !!$('#data [data-path="tsp.annualLimit"]'));
check('change passphrase UI present', !!$('#changePassphraseBtn'));

// 8. v0.9.0-forecast-lab: Money Map is nested under Data and top-level nav is consolidated
check('Money Map moved under the Data menu', !!window.document.querySelector('.nav-group[data-nav-family="data"] .nav-menu-item[data-view="topology"]'));
check('top-level navigation is consolidated', $$('.nav-rail > .nav-tab, .nav-rail > .nav-group').length <= 5, `got ${$$('.nav-rail > .nav-tab, .nav-rail > .nav-group').length}`);

// 9. Editing + save status truthfulness while offline
const saveBtn = $('#saveSection');
saveBtn.dispatchEvent(new window.Event('click', { bubbles: true }));
await sleep(50);
check('status shows Saving… immediately or truthful retry status', /Saving…|saved locally|retrying|unreachable/i.test($('#dataStatus').textContent), $('#dataStatus').textContent);
await sleep(900); // debounce 600ms + rejected fetch
const statusText = $('#dataStatus').textContent;
check('offline save status is truthful (saved locally / retrying)', /saved locally|Offline|retrying|unreachable/i.test(statusText), statusText);
check('state persisted to localStorage', !!store.get('aureon-finance-os-v0.8.0'));

// 10. Export uses current version in the filename
let exportedName = '';
const origCreate = window.document.createElement.bind(window.document);
window.document.createElement = tag => {
  const el = origCreate(tag);
  if (tag === 'a') {
    el.click = () => { exportedName = el.download; };
  }
  return el;
};
$('#exportJson').dispatchEvent(new window.Event('click', { bubbles: true }));
await sleep(20);
check('export filename carries v0.9.2-cashflow-reconciliation', /v0\.9\.2-cashflow-reconciliation/.test(exportedName), exportedName);
window.document.createElement = origCreate;

// 11. Forecast Lab + remaining views render without throwing
for (const view of ['cashflow','budget','debt','goals','retirement','forecast','transactions','planning', 'coach', 'reports', 'topology','settings']) {
  clickNav(view);
  await sleep(30);
  check(`${view} view renders content`, ($('#' + view).textContent || '').trim().length > 40);
}
clickNav('cashflow');
await sleep(50);
check('Cash Flow Reconciliation panel present', /Reconciliation|matched bills|same event is counted once/i.test($('#cashflow').textContent));
check('Cash Flow period selector present', !!$('#cashflow [data-reporting-period]'));
const last90 = $('#cashflow [data-reporting-period]');
if (last90) {
  last90.value = 'last-90';
  last90.dispatchEvent(new window.Event('change', { bubbles: true }));
  await sleep(60);
}
check('Last 90 days selection persists and renders', $('#cashflow [data-reporting-period]') && $('#cashflow [data-reporting-period]').value === 'last-90');

clickNav('forecast');
await sleep(50);
check('Forecast Lab title present', /Forecast Lab|Aureon Horizon/.test($('#forecast').textContent));
check('Forecast horizon buttons present', $$('#forecast [data-forecast-horizon]').length === 3, `got ${$$('#forecast [data-forecast-horizon]').length}`);
check('Forecast money calendar present', /Upcoming money calendar/.test($('#forecast').textContent));
check('Forecast assumptions panel present', /Forecast assumptions/.test($('#forecast').textContent));
$('#forecast [data-forecast-horizon="3"]').dispatchEvent(new window.Event('click', { bubbles: true }));
await sleep(50);
check('90-day horizon activates', $('#forecast [data-forecast-horizon="3"]').classList.contains('active'));
const forecastExplain = Array.from($$('#forecast [data-node-id="forecast"]')).find(el => /Explain Forecast|Projected cash|Ending Cash|Forecast stable|Cash shortfall/i.test(el.textContent || ''));
check('Forecast elements link to traceability drawer', !!forecastExplain);
if (forecastExplain) {
  forecastExplain.dispatchEvent(new window.Event('click', { bubbles: true }));
  await sleep(50);
  const txt = window.document.querySelector('#mapPopupBody').textContent || '';
  check('Forecast drilldown explains source records', /Forecast Lab|Forecasted Cash Balance|Source records|Forecast assumptions/.test(txt), txt.slice(0, 100));
  window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
}
// 11a. v0.9.2-cashflow-reconciliation: Transaction Center + import workflow
clickNav('transactions');
await sleep(50);
check('Transaction Center title present', /Transaction-level financial intelligence/.test($('#transactions').textContent));
check('Transaction ledger table present', /Transaction ledger/.test($('#transactions').textContent));
check('Transaction ledger shows treatment classification', /Treatment|bill payment|debt payment|transfer/i.test($('#transactions').textContent));
check('merchant normalization panel present', /Top merchants|Category rules/.test($('#transactions').textContent));
clickNav('data');
await sleep(20);
const txTab = $$('.section-tab').find(b => b.dataset.section === 'transactions');
check('Data Workspace includes Transactions section', !!txTab);
if (txTab) txTab.dispatchEvent(new window.Event('click', { bubbles: true }));
await sleep(20);
check('CSV transaction import panel present', /CSV transaction import/.test($('#data').textContent));
const txCsv = $('#transactionCsv');
if (txCsv) {
  txCsv.value = 'Date,Description,Amount,Account,Category\n2026-07-21,WALMART SUPERCENTER,-86.42,Checking,Groceries';
  $('#transactionPreviewBtn').dispatchEvent(new window.Event('click', { bubbles: true }));
  await sleep(40);
}
check('transaction import preview normalizes rows and treatment', /Walmart|Clean/.test($('#data').textContent) && /Treatment|expense/.test($('#data').textContent));

clickNav('settings');
await sleep(80);
check('Settings includes users and roles section', /Users and roles|Multi-user household access/.test($('#settings').textContent));
check('AI data-transparency note present on Coach', /What data is sent to a connected provider/.test($('#coach').textContent));
check('Aureon Sentinel recommendation center present', /Aureon Sentinel recommendation center/.test($('#coach').textContent));
check('Next Best Dollar routing plan present', /Next Best Dollar/.test($('#dashboard').textContent) || /Next Best Dollar/.test($('#coach').textContent));
const firstReco = $('#coach [data-reco-id]');
check('recommendations expose inspectable reco ids', !!firstReco);
if (firstReco) {
  firstReco.dispatchEvent(new window.Event('click', { bubbles: true }));
  await sleep(50);
  const popupText = window.document.querySelector('#mapPopupBody').textContent || '';
  check('recommendation click opens Sentinel detail drawer', /Why this was generated|Decision logic|Aureon Sentinel/.test(popupText), popupText.slice(0, 80));
  window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
}

// 12. No console errors during the whole walk
check('no console.error during normal use', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));

console.log(results.join('\n'));
console.log(failures === 0 ? '\nSMOKE OK — all checks passed' : `\nSMOKE FAILED — ${failures} check(s) failed`);
process.exit(failures === 0 ? 0 : 1);
