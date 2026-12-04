import {
  STORAGE_KEYS, validateGoal, validateAmount, getLocalDateKey, parseDate, formatTime,
  getProgressData, getGhostState, hasUnlockedReward, addLog, unlockReward,
  loadState, saveState, undoLastEntry
} from './domain.js';

// Kiro's initial app/state/render structure, corrected and visually refined in final review.
let elements = {};
let state;
let initialized = false;
let saveFailed = false;
const ghostNames = { neutral: 'Moonlit friend', happy: 'A little glow', star: 'Starlit spirit' };
const relicNames = ['Moonlit Miso', 'Potion Pal', 'Pumpkin Sprite', 'Little Stargazer', 'Aqua Wisp'];
const relicSvg = '<svg viewBox="0 0 60 64" aria-hidden="true"><path d="M10 51V26C10 1 50 1 50 26v25l-8-5-8 7-8-7-8 7z" fill="currentColor"/><ellipse cx="24" cy="28" rx="3" ry="5" fill="#232044"/><ellipse cx="38" cy="28" rx="3" ry="5" fill="#232044"/><path d="M27 39q4 5 8 0" fill="none" stroke="#232044" stroke-width="2" stroke-linecap="round"/></svg>';

export function init() {
  if (initialized) return;
  initialized = true;
  const find = selector => document.querySelector(selector);
  elements = {
    goalInput: find('#goal-input'), goalBtn: find('#goal-btn'), ghostBody: find('.ghost-body'),
    ghostMoonbeam: find('.moonbeam'), ghostState: find('#ghost-state'), ghostCaption: find('#ghost-caption'),
    progressFill: find('.progress-fill'), progressText: find('.progress-text'), progressBar: find('.progress-bar'),
    progressNote: find('#progress-note'), customInput: find('#custom-input'), customBtn: find('#custom-btn'),
    undoBtn: find('#undo-btn'), historyList: find('.history-list'), historyCount: find('#history-count'),
    relicGrid: find('.relic-grid'), relicCount: find('#relic-count'), message: find('#feedback'),
    localStatus: find('#local-status'), today: find('#today-label')
  };
  state = loadState();
  render();
  if (state.storageWarning) announce(state.storageWarning, true);
  setupEventListeners();
  setupServiceWorker();
  scheduleDailyRefresh();
}
function announce(message, warning = false) {
  elements.message.textContent = message;
  elements.message.classList.toggle('warning', warning);
}
function persist(message) {
  state.initialized = true;
  saveFailed = !saveState(state);
  announce(saveFailed ? 'Not saved: browser storage is unavailable or full. These changes remain in this tab only.' : message, saveFailed);
  render();
}
function render() {
  const todayKey = getLocalDateKey();
  const progress = getProgressData(state.logs, state.goal, todayKey);
  const appearance = getGhostState(progress);
  elements.goalInput.value = state.goal;
  elements.ghostBody.className = `ghost-body ${appearance}`;
  elements.ghostMoonbeam.classList.toggle('lit', progress.isGoalReached);
  elements.ghostState.textContent = ghostNames[appearance];
  elements.ghostCaption.textContent = progress.isGoalReached ? 'Your little spirit is shining. Today’s magic is complete.'
    : appearance === 'happy' ? 'A soft glow, one little moment at a time.' : 'Miso is happy you’re here. Make yourself at home.';
  elements.progressFill.style.width = `${progress.percentage}%`;
  elements.progressText.textContent = `${progress.total}/${state.goal} cups (${progress.percentage}%)`;
  elements.progressBar.setAttribute('aria-valuenow', String(progress.percentage));
  elements.progressBar.setAttribute('aria-valuetext', `${progress.total} of ${state.goal} cups logged. ${progress.percentage} percent of goal.`);
  elements.progressNote.textContent = progress.isGoalReached
    ? 'Goal reached. Extra intake adds no rewards. Log only what you actually drank.'
    : 'One collectible per day. Your pace, your goal. No streaks to lose.';
  const todayLogs = state.logs.filter(log => log.day === todayKey);
  elements.undoBtn.disabled = todayLogs.length === 0 || state.readOnly === true;
  document.querySelectorAll('.quick-btn').forEach(button => { button.disabled = state.readOnly === true; });
  elements.goalBtn.disabled = state.readOnly === true;
  elements.customBtn.disabled = !validateAmount(elements.customInput.value).valid || state.readOnly === true;
  elements.today.textContent = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  elements.localStatus.textContent = saveFailed ? 'Not saved' : navigator.onLine ? 'On your device' : 'Offline • on device';
  renderHistory(todayLogs);
  renderRelics();
}
function renderHistory(todayLogs) {
  elements.historyList.replaceChildren();
  elements.historyCount.textContent = `${todayLogs.length} ${todayLogs.length === 1 ? 'entry' : 'entries'}`;
  if (!todayLogs.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-history';
    empty.textContent = 'A fresh page for today. Your first drink will appear here.';
    elements.historyList.append(empty);
    return;
  }
  [...todayLogs].reverse().forEach(log => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.setAttribute('role', 'listitem');
    const icon = document.createElement('span');
    icon.className = 'history-drop';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '◇';
    const label = document.createElement('span');
    label.textContent = `${log.amount} ${log.amount === 1 ? 'cup' : 'cups'}`;
    const time = document.createElement('time');
    time.dateTime = new Date(log.timestamp).toISOString();
    time.textContent = formatTime(new Date(log.timestamp));
    item.append(icon, label, time);
    elements.historyList.append(item);
  });
}
function renderRelics() {
  elements.relicGrid.replaceChildren();
  const dates = Object.keys(state.rewards).filter(day => hasUnlockedReward(state.rewards, day)).sort().reverse();
  elements.relicCount.textContent = `${dates.length} collected`;
  if (!dates.length) {
    const empty = document.createElement('div');
    empty.className = 'collection-empty';
    empty.innerHTML = `<div class="relic-silhouette">${relicSvg}</div><div><strong>A little magic to keep</strong><p>Your first goal-day unlocks a spirit. No extra rewards for drinking more.</p></div>`;
    elements.relicGrid.append(empty);
    return;
  }
  dates.forEach(dateKey => {
    const type = Number(dateKey.replaceAll('-', '')) % relicNames.length;
    const relic = document.createElement('div');
    relic.className = `relic-item unlocked relic-${type}`;
    const name = relicNames[type];
    const date = parseDate(dateKey).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    relic.innerHTML = `<div class="relic-art">${relicSvg}</div>`;
    const label = document.createElement('strong');
    label.textContent = name;
    const caption = document.createElement('span');
    caption.textContent = date;
    relic.append(label, caption);
    relic.setAttribute('aria-label', `${name}, earned ${dateKey}`);
    elements.relicGrid.append(relic);
  });
}
export function logWater(amount) {
  if (state.readOnly) return;
  const valid = validateAmount(amount);
  if (!valid.valid) { announce(valid.error, true); return; }
  const today = getLocalDateKey();
  const before = getProgressData(state.logs, state.goal, today);
  state.logs = addLog(state.logs, valid.value);
  const after = getProgressData(state.logs, state.goal, today);
  const earned = !before.isGoalReached && after.isGoalReached && !hasUnlockedReward(state.rewards, today);
  if (earned) state.rewards = unlockReward(state.rewards, today);
  persist(earned ? 'Goal-day complete! A new spirit joined your collection. No need to drink more for rewards.'
    : after.isGoalReached ? `${valid.value} cups recorded. Today’s rewards are capped; extra intake adds no bonus.`
    : `${valid.value} ${valid.value === 1 ? 'cup' : 'cups'} recorded on your device.`);
}
export function undoLast() {
  if (state.readOnly) return;
  const result = undoLastEntry(state.logs, getLocalDateKey());
  if (!result.lastRemovedLog) return;
  state.logs = result.logs;
  // Earned daily collectibles remain earned; undo/replay cannot mint another.
  persist(`Removed the last ${result.lastRemovedLog.amount}-cup entry. Earlier days and earned spirits are unchanged.`);
}
export function updateGoal() {
  if (state.readOnly) return;
  const valid = validateGoal(elements.goalInput.value);
  if (!valid.valid) { announce(valid.error, true); return; }
  state.goal = valid.value;
  const today = getLocalDateKey();
  const progress = getProgressData(state.logs, state.goal, today);
  const earned = progress.isGoalReached && !hasUnlockedReward(state.rewards, today);
  if (earned) state.rewards = unlockReward(state.rewards, today);
  persist(earned ? 'Goal updated. Your existing entries meet it, so today’s spirit is unlocked. No extra drinking needed.' : 'Your personal goal is saved. Earned spirits stay in your collection.');
}
function setupEventListeners() {
  elements.goalBtn.addEventListener('click', updateGoal);
  elements.goalInput.addEventListener('keydown', event => { if (event.key === 'Enter') updateGoal(); });
  document.querySelectorAll('.quick-btn').forEach(button => button.addEventListener('click', () => logWater(button.dataset.amount)));
  elements.customInput.addEventListener('input', () => {
    elements.customBtn.disabled = !validateAmount(elements.customInput.value).valid || state.readOnly === true;
  });
  elements.customInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') elements.customBtn.click();
  });
  elements.customBtn.addEventListener('click', () => {
    logWater(elements.customInput.value);
    elements.customInput.value = '';
    elements.customBtn.disabled = true;
  });
  elements.undoBtn.addEventListener('click', undoLast);
  const refresh = () => { if (!saveFailed) state = loadState(); render(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
  window.addEventListener('focus', refresh);
  window.addEventListener('online', render);
  window.addEventListener('offline', render);
  window.addEventListener('storage', event => { if (event.key === STORAGE_KEYS.VERSION) refresh(); });
}
function setupServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      announce('Offline setup is unavailable in this browser. Local records still work while the page is open.', true);
    });
  }
}
function scheduleDailyRefresh() {
  const now = new Date();
  const nextDay = new Date(now);
  nextDay.setHours(24, 0, 0, 0);
  setTimeout(() => { render(); scheduleDailyRefresh(); }, nextDay.getTime() - now.getTime() + 20);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
