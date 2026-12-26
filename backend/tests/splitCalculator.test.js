const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateEqualSplit, validateCustomSplit } = require('../src/utils/splitCalculator');

test('equal split divides evenly with no remainder', () => {
  const result = calculateEqualSplit(300, ['a', 'b', 'c']);
  assert.deepEqual(result, [
    { userId: 'a', amount: 100 },
    { userId: 'b', amount: 100 },
    { userId: 'c', amount: 100 },
  ]);
});

test('equal split distributes remainder paise to first N members', () => {
  const result = calculateEqualSplit(100, ['a', 'b', 'c']); // 100/3 = 33.33
  const total = result.reduce((s, r) => s + r.amount, 0);
  assert.equal(total, 100);
  assert.deepEqual(result.map((r) => r.amount), [34, 33, 33]);
});

test('equal split throws on zero members', () => {
  assert.throws(() => calculateEqualSplit(100, []), /at least one participant/);
});

test('custom split validates sum equals total', () => {
  const valid = new Set(['a', 'b']);
  const result = validateCustomSplit(500, [
    { userId: 'a', amount: 200 },
    { userId: 'b', amount: 300 },
  ], valid);
  assert.equal(result.length, 2);
});

test('custom split rejects mismatched sum', () => {
  const valid = new Set(['a', 'b']);
  assert.throws(() =>
    validateCustomSplit(500, [
      { userId: 'a', amount: 200 },
      { userId: 'b', amount: 250 },
    ], valid)
  , /must sum to/);
});

test('custom split rejects non-member userId', () => {
  const valid = new Set(['a']);
  assert.throws(() =>
    validateCustomSplit(100, [{ userId: 'x', amount: 100 }], valid)
  , /not a member/);
});

test('custom split rejects duplicate entries', () => {
  const valid = new Set(['a']);
  assert.throws(() =>
    validateCustomSplit(100, [
      { userId: 'a', amount: 50 },
      { userId: 'a', amount: 50 },
    ], valid)
  , /Duplicate/);
});
