import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLocalDateKey, parseDate, formatTime, validateGoal, validateAmount, calculateTotal,
  getProgressData, getGhostState, hasUnlockedReward, addLog, removeLastLog, unlockReward,
  createStorageRecord, loadState, saveState, resetDailyData, undoLastEntry,
  STORAGE_KEYS, STORAGE_VERSION, DEFAULT_GOAL
} from '../domain.js';

// Each test gets explicit Storage injection. No browser globals or fake passing counters.
function storage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    snapshot: () => Object.fromEntries(values)
  };
}
const day = '2026-12-04';
const yesterday = '2026-12-03';
const at = new Date(2026, 11, 4, 14, 30);
const row = (amount, date = day, timestamp = at.getTime()) => ({ id: `${date}-${amount}`, amount, day: date, timestamp });
const state = (overrides = {}) => ({ initialized: true, goal: 8, logs: [], rewards: {}, ...overrides });

test('local key uses local calendar fields, including date boundaries', () => {
  assert.equal(getLocalDateKey(new Date(2026, 11, 4, 23, 59)), day);
  assert.equal(getLocalDateKey(new Date(2026, 11, 5, 0, 0)), '2026-12-05');
  const value = new Date('2026-12-04T23:30:00Z');
  assert.equal(getLocalDateKey(value), `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`);
});
test('invalid local dates never produce a usable day key', () => {
  assert.equal(getLocalDateKey(new Date(NaN)), '');
  assert.equal(getLocalDateKey('2026-12-04'), '');
});
test('parseDate parses calendar midnight, not UTC midnight', () => {
  const parsed = parseDate(day);
  assert.equal(parsed.getFullYear(), 2026);
  assert.equal(parsed.getMonth(), 11);
  assert.equal(parsed.getDate(), 4);
  assert.equal(parsed.getHours(), 0);
});
test('date validation rejects impossible and malformed dates', () => {
  for (const value of ['2026-02-30', '2026-13-01', '2026-00-04', '2026-12-32', '2026-2-1', null, {}, 'x']) assert.ok(Number.isNaN(parseDate(value).getTime()));
  assert.equal(getLocalDateKey(parseDate('2024-02-29')), '2024-02-29');
});
test('time formatting is consistently 24-hour English', () => assert.equal(formatTime(at), '14:30'));
test('whole personal goals accept valid bounds and numeric text', () => {
  for (const value of [1, 8, 50, ' 12 ']) assert.equal(validateGoal(value).valid, true);
  assert.equal(validateGoal('12').value, 12);
});
test('goals reject coercion traps, nonfinite values and fractional goals', () => {
  for (const value of ['', ' ', null, true, false, [], {}, NaN, Infinity, -Infinity, 0, -1, 51, 8.5, '8x']) assert.equal(validateGoal(value).valid, false, String(value));
});
test('amounts are validated and rounded to one decimal cup', () => {
  assert.deepEqual(validateAmount('0.5'), { valid: true, value: 0.5 });
  assert.equal(validateAmount(1.25).value, 1.3);
  assert.equal(validateAmount(50).value, 50);
});
test('amount validation rejects invalid, blank, nonfinite and nonpositive values', () => {
  for (const value of ['', ' ', null, true, false, [], {}, NaN, Infinity, -Infinity, 0, -1, 0.05, 50.1, '3cups']) assert.equal(validateAmount(value).valid, false, String(value));
});
test('decimal totals use exact tenths rather than floating-point addition', () => {
  assert.equal(calculateTotal([row(0.1), row(0.2)]), 0.3);
  assert.equal(calculateTotal(Array.from({ length: 80 }, () => row(0.1))), 8);
});
test('totals ignore invalid rows and out-of-range amounts', () => {
  assert.equal(calculateTotal([null, {}, row(-1), row(Infinity), row(NaN), row(51), row(2), row(3)]), 5);
  assert.equal(calculateTotal(null), 0);
});
test('daily progress excludes historical entries', () => {
  const progress = getProgressData([row(3), row(50, yesterday)], 8, day);
  assert.equal(progress.total, 3);
  assert.equal(progress.percentage, 38);
  assert.equal(progress.remaining, 5);
  assert.equal(progress.isGoalReached, false);
});
test('honest total remains above goal while reward progress caps at 100', () => {
  const progress = getProgressData([row(8), row(2)], 8, day);
  assert.equal(progress.total, 10);
  assert.equal(progress.percentage, 100);
  assert.equal(progress.remaining, 0);
  assert.equal(progress.isGoalReached, true);
  assert.equal(progress.isOverGoal, true);
});
test('rounded percentage never celebrates an unmet goal', () => {
  const progress = getProgressData([row(19.9)], 20, day);
  assert.equal(progress.percentage, 99);
  assert.equal(progress.isGoalReached, false);
  assert.equal(getGhostState(progress), 'happy');
});
test('invalid goal falls back safely without NaN or Infinity', () => {
  for (const value of [0, Infinity, null]) {
    const progress = getProgressData([row(2)], value, day);
    assert.equal(progress.goal, DEFAULT_GOAL);
    assert.equal(progress.percentage, 25);
  }
});
test('three spirit stages use actual completion, not rounded percentage', () => {
  assert.equal(getGhostState(getProgressData([], 8, day)), 'neutral');
  assert.equal(getGhostState(getProgressData([row(4)], 8, day)), 'happy');
  assert.equal(getGhostState(getProgressData([row(8)], 8, day)), 'star');
  assert.equal(getGhostState({ percentage: 100, isGoalReached: false }), 'happy');
});
test('adding a log records its local day, timestamp and unique ID', () => {
  const first = addLog([], 0.3, at);
  const second = addLog(first, 0.4, at);
  assert.equal(first.length, 1);
  assert.equal(second.length, 2);
  assert.equal(first[0].day, day);
  assert.equal(first[0].timestamp, at.getTime());
  assert.notEqual(first[0].id, second[1].id);
});
test('invalid log requests leave the existing array unchanged', () => {
  const logs = [row(1)];
  for (const amount of [-1, 0, Infinity, NaN, 51, null]) assert.equal(addLog(logs, amount, at), logs);
  assert.equal(addLog(logs, 1, new Date(NaN)), logs);
});
test('undo removes only the most recent entry of the requested local day', () => {
  const logs = [row(2, yesterday), row(1), row(2), row(3, yesterday)];
  const undone = undoLastEntry(logs, day);
  assert.equal(undone.lastRemovedLog.amount, 2);
  assert.deepEqual(undone.logs, [logs[0], logs[1], logs[3]]);
  assert.equal(logs.length, 4);
});
test('undo on an empty day cannot erase older history', () => {
  const logs = [row(3, yesterday)];
  assert.equal(undoLastEntry(logs, day).lastRemovedLog, null);
  assert.equal(undoLastEntry(logs, day).logs, logs);
  assert.equal(removeLastLog(logs, day), logs);
});
test('one valid daily reward is idempotent; timestamp is preserved', () => {
  const one = unlockReward({}, day, 1000);
  const repeated = unlockReward(one, day, 2000);
  assert.equal(Object.keys(repeated).length, 1);
  assert.equal(repeated[day].unlockedAt, 1000);
  assert.equal(hasUnlockedReward(repeated, day), true);
  assert.equal(Object.keys(unlockReward(repeated, yesterday, 3000)).length, 2);
});
test('invalid reward objects and keys cannot become phantom collectibles', () => {
  const invalid = { [day]: null, [yesterday]: {}, '2026-02-30': { dateKey: '2026-02-30', unlockedAt: 1 } };
  assert.equal(hasUnlockedReward(invalid, day), false);
  assert.deepEqual(unlockReward(invalid, '__proto__', 1), {});
  assert.deepEqual(unlockReward({}, day, Infinity), {});
  assert.equal(hasUnlockedReward({ [day]: { dateKey: day, unlockedAt: '1000' } }, day), false);
});
test('crossing plus undo/replay retains exactly one spirit', () => {
  let logs = addLog([], 8, at);
  const rewards = unlockReward({}, day, at.getTime());
  logs = undoLastEntry(logs, day).logs;
  logs = addLog(logs, 8, at);
  const afterReplay = unlockReward(rewards, day, at.getTime() + 1);
  assert.equal(getProgressData(logs, 8, day).isGoalReached, true);
  assert.deepEqual(afterReplay, rewards);
});
test('progress invariants hold across all allowed integer goals', () => {
  for (let goal = 1; goal <= 50; goal++) {
    const logs = [row(goal), row(0.1)];
    const progress = getProgressData(logs, goal, day);
    assert.equal(progress.percentage, 100);
    assert.equal(progress.total, Math.round((goal + 0.1) * 10) / 10);
    assert.equal(progress.remaining, 0);
  }
});
test('versioned storage record has only application fields', () => {
  const record = createStorageRecord(state({ logs: [row(1)], secret: 'not saved' }));
  assert.equal(record.version, STORAGE_VERSION);
  assert.equal(record.secret, undefined);
  assert.equal(record.logs.length, 1);
});
test('round trip restores goal, historical logs and valid rewards', () => {
  const store = storage();
  const original = state({ goal: 7, logs: [row(1), row(2, yesterday)], rewards: unlockReward({}, day, 1000) });
  assert.equal(saveState(original, store), true);
  assert.deepEqual(loadState(store), original);
});
test('malformed JSON and invalid shapes fail safely without throwing', () => {
  for (const raw of ['{', 'null', '[]', 'false', '4']) {
    const loaded = loadState(storage({ [STORAGE_KEYS.VERSION]: raw }));
    assert.equal(loaded.goal, DEFAULT_GOAL);
    assert.deepEqual(loaded.logs, []);
    assert.deepEqual(loaded.rewards, {});
  }
});
test('storage sanitizes nested records rather than trusting JSON shape', () => {
  const record = { version: 1, goal: '8x', initialized: 'yes', logs: [row(0.1), row(-1), { ...row(2), timestamp: 'bad' }, { ...row(2), day: '2026-02-30' }, null], rewards: { [day]: null } };
  const loaded = loadState(storage({ [STORAGE_KEYS.VERSION]: JSON.stringify(record) }));
  assert.equal(loaded.goal, DEFAULT_GOAL);
  assert.equal(loaded.initialized, false);
  assert.equal(loaded.logs.length, 1);
  assert.deepEqual(loaded.rewards, {});
});
test('unrecognized storage version is read-only and preserved byte-for-byte', () => {
  const raw = JSON.stringify({ version: 99, logs: ['future-format'] });
  const store = storage({ [STORAGE_KEYS.VERSION]: raw });
  const loaded = loadState(store);
  assert.equal(loaded.readOnly, true);
  assert.equal(saveState(loaded, store), false);
  assert.equal(store.getItem(STORAGE_KEYS.VERSION), raw);
});
test('storage write failure reports false, never fake success', () => {
  assert.equal(saveState(state(), { setItem() { throw new Error('QuotaExceededError'); } }), false);
});
test('blocked storage reads return an explicit warning', () => {
  const loaded = loadState({ getItem() { throw new Error('SecurityError'); } });
  assert.ok(loaded.storageWarning);
  assert.deepEqual(loaded.logs, []);
});
test('saving never removes, reads or overwrites another app key', () => {
  const store = storage({ 'health-water.data': 'KEEP', unrelated: 'KEEP TOO' });
  assert.equal(saveState(state(), store), true);
  assert.equal(store.getItem('health-water.data'), 'KEEP');
  assert.equal(store.getItem('unrelated'), 'KEEP TOO');
  assert.equal(Object.keys(store.snapshot()).length, 3);
});
test('midnight refresh is nondestructive and preserves all records', () => {
  const store = storage();
  saveState(state({ logs: [row(2), row(3, yesterday)] }), store);
  const before = store.getItem(STORAGE_KEYS.VERSION);
  const refreshed = resetDailyData(store);
  assert.equal(refreshed.success, true);
  assert.equal(refreshed.state.logs.length, 2);
  assert.equal(store.getItem(STORAGE_KEYS.VERSION), before);
});
