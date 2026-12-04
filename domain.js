// Kiro-authored domain API, hardened during the final release review.
// Integer tenths keep decimal cup amounts stable through sums and persistence.
export const STORAGE_KEYS = {
  VERSION: 'hydroghost.version', GOAL: 'hydroghost.goal', LOGS: 'hydroghost.logs',
  REWARDS: 'hydroghost.rewards', INITIALIZED: 'hydroghost.initialized',
  LAST_DAY_KEY: 'hydroghost.lastDayKey'
};
export const DEFAULT_GOAL = 8;
export const MAX_CUSTOM_AMOUNT = 50;
export const STORAGE_VERSION = 1;

export function getLocalDateKey(date = new Date()) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(NaN);
  const [year, month, day] = value.split('-').map(Number);
  const result = new Date(0);
  result.setFullYear(year, month - 1, day);
  result.setHours(0, 0, 0, 0);
  return getLocalDateKey(result) === value ? result : new Date(NaN);
}
export function formatTime(date) {
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}
function numberInput(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return NaN;
  if (typeof value === 'string' && !value.trim()) return NaN;
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
}
export function validateGoal(value) {
  const number = numberInput(value);
  if (!Number.isFinite(number) || number < 1) return { valid: false, error: 'Enter a goal of at least 1 cup.' };
  if (number > 50) return { valid: false, error: 'Goal must be 50 cups or less.' };
  if (!Number.isInteger(number)) return { valid: false, error: 'Use a whole number of cups for your goal.' };
  return { valid: true, value: number };
}
export function validateAmount(value) {
  const number = numberInput(value);
  if (!Number.isFinite(number) || number < 0.1) return { valid: false, error: 'Enter at least 0.1 cup.' };
  if (number > MAX_CUSTOM_AMOUNT) return { valid: false, error: `Enter ${MAX_CUSTOM_AMOUNT} cups or less per record.` };
  return { valid: true, value: Math.round((number + Number.EPSILON) * 10) / 10 };
}
export function calculateTotal(logs) {
  if (!Array.isArray(logs)) return 0;
  return logs.reduce((tenths, log) => {
    const amount = validateAmount(log?.amount);
    return tenths + (amount.valid ? Math.round(amount.value * 10) : 0);
  }, 0) / 10;
}
export function getProgressData(logs, goal, dayKey = getLocalDateKey()) {
  const checkedGoal = validateGoal(goal);
  const safeGoal = checkedGoal.valid ? checkedGoal.value : DEFAULT_GOAL;
  const total = calculateTotal((Array.isArray(logs) ? logs : []).filter(log => log?.day === dayKey));
  const isGoalReached = total >= safeGoal;
  return {
    total, goal: safeGoal,
    percentage: Math.min(isGoalReached ? 100 : 99, Math.round(total / safeGoal * 100)),
    remaining: Math.max(0, Math.round((safeGoal - total) * 10) / 10),
    isGoalReached, isOverGoal: total > safeGoal
  };
}
export function getGhostState(progress) {
  if (progress.isGoalReached) return 'star';
  return progress.percentage >= 50 ? 'happy' : 'neutral';
}
export function hasUnlockedReward(rewards, dayKey) {
  const reward = rewards && Object.hasOwn(rewards, dayKey) ? rewards[dayKey] : null;
  return !!reward && typeof reward === 'object' && !Array.isArray(reward)
    && reward.dateKey === dayKey && Number.isFinite(reward.unlockedAt)
    && Number.isFinite(parseDate(dayKey).getTime());
}
export function addLog(logs, amount, date = new Date()) {
  const safeLogs = Array.isArray(logs) ? logs : [];
  const result = validateAmount(amount);
  const day = getLocalDateKey(date);
  if (!result.valid || !day) return safeLogs;
  return [...safeLogs, {
    id: globalThis.crypto?.randomUUID?.() ?? `${date.getTime()}-${Math.random().toString(36).slice(2)}`,
    amount: result.value, timestamp: date.getTime(), day
  }];
}
export function undoLastEntry(logs, dayKey = getLocalDateKey()) {
  const safeLogs = Array.isArray(logs) ? logs : [];
  const index = safeLogs.findLastIndex(log => log?.day === dayKey);
  return index < 0 ? { logs: safeLogs, lastRemovedLog: null }
    : { logs: safeLogs.filter((_, itemIndex) => itemIndex !== index), lastRemovedLog: safeLogs[index] };
}
export function removeLastLog(logs, dayKey = getLocalDateKey()) {
  return undoLastEntry(logs, dayKey).logs;
}
export function unlockReward(rewards, dayKey, timestamp = Date.now()) {
  const result = sanitizeRewards(rewards);
  if (!Number.isFinite(parseDate(dayKey).getTime()) || !Number.isFinite(timestamp)) return result;
  if (!hasUnlockedReward(result, dayKey)) result[dayKey] = { unlockedAt: timestamp, dateKey: dayKey };
  return result;
}
function sanitizeLogs(value) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((log, index) => {
    if (!log || typeof log !== 'object' || Array.isArray(log)) return [];
    const amount = validateAmount(log.amount);
    if (!amount.valid || !Number.isFinite(log.timestamp) || !Number.isFinite(new Date(log.timestamp).getTime())) return [];
    if (!Number.isFinite(parseDate(log.day).getTime())) return [];
    return [{ id: typeof log.id === 'string' ? log.id : `restored-${log.timestamp}-${index}`, amount: amount.value, timestamp: log.timestamp, day: log.day }];
  });
}
function sanitizeRewards(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.keys(value).filter(day => hasUnlockedReward(value, day))
    .map(day => [day, { unlockedAt: value[day].unlockedAt, dateKey: day }]));
}
export function createStorageRecord(state) {
  const goal = validateGoal(state?.goal);
  return {
    version: STORAGE_VERSION, goal: goal.valid ? goal.value : DEFAULT_GOAL,
    logs: sanitizeLogs(state?.logs), rewards: sanitizeRewards(state?.rewards),
    initialized: state?.initialized === true, lastDayKey: getLocalDateKey()
  };
}
const blankState = () => ({ initialized: false, goal: DEFAULT_GOAL, logs: [], rewards: {} });
export function loadState(storage) {
  try {
    const source = storage ?? globalThis.localStorage;
    if (!source) return { ...blankState(), storageWarning: 'Browser storage is unavailable. Records will stay in this tab only.' };
    const raw = source.getItem(STORAGE_KEYS.VERSION);
    if (!raw) return blankState();
    const record = JSON.parse(raw);
    if (!record || typeof record !== 'object' || Array.isArray(record)) return { ...blankState(), storageWarning: 'Stored data could not be read. Starting with an empty view.' };
    if (record.version !== STORAGE_VERSION) return { ...blankState(), readOnly: true, storageWarning: 'This saved-data version is not supported. The original record has not been changed.' };
    const safe = createStorageRecord(record);
    return { initialized: safe.initialized, goal: safe.goal, logs: safe.logs, rewards: safe.rewards };
  } catch {
    return { ...blankState(), storageWarning: 'Saved data could not be loaded. Browser storage may be unavailable or the record damaged.' };
  }
}
export function saveState(state, storage) {
  if (state?.readOnly) return false;
  try {
    const destination = storage ?? globalThis.localStorage;
    if (!destination) return false;
    destination.setItem(STORAGE_KEYS.VERSION, JSON.stringify(createStorageRecord(state)));
    return true;
  } catch { return false; }
}
// A new local day selects a fresh daily view. Never delete any historical record.
export function resetDailyData(storage) {
  return { success: true, state: loadState(storage), dayKey: getLocalDateKey() };
}
export function getTodayKey() { return getLocalDateKey(); }
