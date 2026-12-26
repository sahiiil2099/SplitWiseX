const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateBalances } = require('../src/utils/balanceCalculator');
const { simplifySettlements } = require('../src/utils/settlementSimplifier');

test('balances: single expense paid by one, split equally among three', () => {
  const balances = calculateBalances({
    memberIds: ['a', 'b', 'c'],
    expenses: [
      {
        paidBy: 'a',
        amount: 300,
        splits: [
          { userId: 'a', amount: 100 },
          { userId: 'b', amount: 100 },
          { userId: 'c', amount: 100 },
        ],
      },
    ],
    settlements: [],
  });
  assert.deepEqual(balances, { a: 200, b: -100, c: -100 });
  // sanity: balances must always sum to zero
  assert.equal(Object.values(balances).reduce((s, v) => s + v, 0), 0);
});

test('balances: settlement payment reduces debt correctly', () => {
  const balances = calculateBalances({
    memberIds: ['a', 'b'],
    expenses: [
      { paidBy: 'a', amount: 200, splits: [{ userId: 'a', amount: 100 }, { userId: 'b', amount: 100 }] },
    ],
    settlements: [{ fromId: 'b', toId: 'a', amount: 100 }],
  });
  assert.deepEqual(balances, { a: 0, b: 0 });
});

test('settlement simplifier: produces minimal transactions for 3-way split', () => {
  const txns = simplifySettlements({ a: 200, b: -100, c: -100 });
  assert.equal(txns.length, 2);
  const total = txns.reduce((s, t) => s + t.amount, 0);
  assert.equal(total, 200);
  for (const t of txns) assert.equal(t.toId, 'a');
});

test('settlement simplifier: all-zero balances produce no transactions', () => {
  const txns = simplifySettlements({ a: 0, b: 0 });
  assert.equal(txns.length, 0);
});

test('settlement simplifier: complex 4-person case nets to zero and never overpays', () => {
  // a is owed 500, b is owed 100, c owes 300, d owes 300
  const balances = { a: 500, b: 100, c: -300, d: -300 };
  const txns = simplifySettlements(balances);
  const net = {};
  for (const t of txns) {
    net[t.fromId] = (net[t.fromId] || 0) - t.amount;
    net[t.toId] = (net[t.toId] || 0) + t.amount;
  }
  for (const [user, bal] of Object.entries(balances)) {
    assert.equal(net[user] || 0, bal, `mismatch for ${user}`);
  }
  // Greedy algorithm should need at most n-1 transactions for n participants
  assert.ok(txns.length <= 3);
});
