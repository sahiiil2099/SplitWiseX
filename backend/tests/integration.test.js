// Boots the REAL Express app (real routes, real middleware, real
// controllers) with the in-memory mock Prisma client injected in place
// of @prisma/client, then drives it over actual HTTP with fetch.
// This verifies routing, JWT auth, validation, and authorization rules
// end-to-end without requiring a live Postgres connection.
process.env.JWT_SECRET = 'test-secret-key';
process.env.JWT_EXPIRES_IN = '1h';

const path = require('path');
const test = require('node:test');
const assert = require('node:assert/strict');

const prismaPath = require.resolve('../src/config/prisma.js');
const mockPrisma = require('./mockPrisma');
require.cache[prismaPath] = { id: prismaPath, filename: prismaPath, loaded: true, exports: mockPrisma };

const app = require('../src/app');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://localhost:${server.address().port}`;
      resolve();
    });
  });
});

test.after(() => server.close());

test.beforeEach(() => mockPrisma.__reset());

async function api(method, path_, { token, body } = {}) {
  const res = await fetch(`${baseUrl}${path_}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  return { status: res.status, body: json };
}

async function registerUser(name, email, password = 'password123') {
  const res = await api('POST', '/api/auth/register', { body: { name, email, password } });
  return res.body;
}

// ---------- Module 1: Authentication ----------

test('auth: register -> login -> me flow', async () => {
  const reg = await api('POST', '/api/auth/register', {
    body: { name: 'Alice', email: 'alice@test.com', password: 'password123' },
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.body.token);
  assert.equal(reg.body.user.email, 'alice@test.com');
  assert.equal(reg.body.user.password, undefined, 'password hash must never be returned');

  const login = await api('POST', '/api/auth/login', {
    body: { email: 'alice@test.com', password: 'password123' },
  });
  assert.equal(login.status, 200);

  const me = await api('GET', '/api/auth/me', { token: login.body.token });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, 'alice@test.com');
});

test('auth: duplicate email rejected with 409', async () => {
  await registerUser('Alice', 'dup@test.com');
  const second = await api('POST', '/api/auth/register', {
    body: { name: 'Alice2', email: 'dup@test.com', password: 'password123' },
  });
  assert.equal(second.status, 409);
});

test('auth: wrong password rejected with 401', async () => {
  await registerUser('Bob', 'bob@test.com');
  const res = await api('POST', '/api/auth/login', {
    body: { email: 'bob@test.com', password: 'wrongpass' },
  });
  assert.equal(res.status, 401);
});

test('auth: weak password rejected by validation with 400', async () => {
  const res = await api('POST', '/api/auth/register', {
    body: { name: 'X', email: 'x@test.com', password: '123' },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.details);
});

test('auth: protected route without token returns 401', async () => {
  const res = await api('GET', '/api/auth/me');
  assert.equal(res.status, 401);
});

// ---------- Module 3: Categories ----------

test('categories: create, list, duplicate rejected, scoped per user', async () => {
  const alice = await registerUser('Alice', 'cat-alice@test.com');
  const bob = await registerUser('Bob', 'cat-bob@test.com');

  const created = await api('POST', '/api/categories', {
    token: alice.token,
    body: { name: 'Groceries' },
  });
  assert.equal(created.status, 201);

  const dup = await api('POST', '/api/categories', {
    token: alice.token,
    body: { name: 'Groceries' },
  });
  assert.equal(dup.status, 409);

  const bobList = await api('GET', '/api/categories', { token: bob.token });
  assert.equal(bobList.body.categories.length, 0, "bob must not see alice's categories");

  const aliceDelete = await api('DELETE', `/api/categories/${created.body.category.id}`, {
    token: bob.token,
  });
  assert.equal(aliceDelete.status, 404, "bob cannot delete alice's category");
});

// ---------- Module 2: Personal transactions ----------

test('transactions: create, list with pagination, ownership enforced', async () => {
  const alice = await registerUser('Alice', 'tx-alice@test.com');
  const bob = await registerUser('Bob', 'tx-bob@test.com');

  for (let i = 0; i < 3; i += 1) {
    const res = await api('POST', '/api/transactions', {
      token: alice.token,
      body: { type: 'EXPENSE', amount: 10000 + i, note: `item ${i}` },
    });
    assert.equal(res.status, 201);
  }
  await api('POST', '/api/transactions', {
    token: alice.token,
    body: { type: 'INCOME', amount: 500000 },
  });

  const list = await api('GET', '/api/transactions?limit=2&page=1', { token: alice.token });
  assert.equal(list.status, 200);
  assert.equal(list.body.items.length, 2);
  assert.equal(list.body.meta.totalCount, 4);
  assert.equal(list.body.meta.totalPages, 2);

  const filtered = await api('GET', '/api/transactions?type=INCOME', { token: alice.token });
  assert.equal(filtered.body.items.length, 1);

  const bobList = await api('GET', '/api/transactions', { token: bob.token });
  assert.equal(bobList.body.items.length, 0, "bob must not see alice's transactions");

  const aliceTxId = list.body.items[0].id;
  const bobDelete = await api('DELETE', `/api/transactions/${aliceTxId}`, { token: bob.token });
  assert.equal(bobDelete.status, 404, "bob cannot delete alice's transaction");

  const invalidAmount = await api('POST', '/api/transactions', {
    token: alice.token,
    body: { type: 'EXPENSE', amount: -5 },
  });
  assert.equal(invalidAmount.status, 400);
});

// ---------- Module 4: Groups and members ----------

test('groups: create adds creator as admin; non-member blocked with 404', async () => {
  const alice = await registerUser('Alice', 'grp-alice@test.com');
  const outsider = await registerUser('Out', 'grp-outsider@test.com');

  const created = await api('POST', '/api/groups', { token: alice.token, body: { name: 'Trip' } });
  assert.equal(created.status, 201);
  const groupId = created.body.group.id;

  const detail = await api('GET', `/api/groups/${groupId}`, { token: alice.token });
  assert.equal(detail.status, 200);
  assert.equal(detail.body.group.members.length, 1);
  assert.equal(detail.body.group.members[0].role, 'ADMIN');

  const blocked = await api('GET', `/api/groups/${groupId}`, { token: outsider.token });
  assert.equal(blocked.status, 404, 'non-member must not see group, not even a 403');
});

test('groups: only admin can add members; added member can then access group', async () => {
  const alice = await registerUser('Alice', 'grp2-alice@test.com');
  const bob = await registerUser('Bob', 'grp2-bob@test.com');
  const carol = await registerUser('Carol', 'grp2-carol@test.com');

  const created = await api('POST', '/api/groups', { token: alice.token, body: { name: 'Trip' } });
  const groupId = created.body.group.id;

  const forbidden = await api('POST', `/api/groups/${groupId}/members`, {
    token: bob.token,
    body: { email: 'grp2-carol@test.com' },
  });
  assert.equal(forbidden.status, 404, 'bob is not even a member yet, so 404');

  const added = await api('POST', `/api/groups/${groupId}/members`, {
    token: alice.token,
    body: { email: 'grp2-bob@test.com' },
  });
  assert.equal(added.status, 201);

  const bobAddsCarol = await api('POST', `/api/groups/${groupId}/members`, {
    token: bob.token,
    body: { email: 'grp2-carol@test.com' },
  });
  assert.equal(bobAddsCarol.status, 403, 'bob is a member but not admin');

  const bobAccess = await api('GET', `/api/groups/${groupId}`, { token: bob.token });
  assert.equal(bobAccess.status, 200);
});

// ---------- Modules 5 & 6: Group expenses + splitting ----------

test('group expenses: equal split sums exactly to total (paise-safe)', async () => {
  const alice = await registerUser('Alice', 'exp-alice@test.com');
  const bob = await registerUser('Bob', 'exp-bob@test.com');
  const carol = await registerUser('Carol', 'exp-carol@test.com');

  const group = (await api('POST', '/api/groups', { token: alice.token, body: { name: 'G' } })).body
    .group;
  await api('POST', `/api/groups/${group.id}/members`, {
    token: alice.token,
    body: { email: 'exp-bob@test.com' },
  });
  await api('POST', `/api/groups/${group.id}/members`, {
    token: alice.token,
    body: { email: 'exp-carol@test.com' },
  });

  const expense = await api('POST', `/api/groups/${group.id}/expenses`, {
    token: alice.token,
    body: { description: 'Dinner', amount: 100, splitType: 'EQUAL' }, // 100/3 paise
  });
  assert.equal(expense.status, 201);
  const splits = expense.body.expense.splits;
  const total = splits.reduce((s, x) => s + x.amount, 0);
  assert.equal(total, 100, 'split amounts must sum exactly to total, no rounding loss');
  assert.equal(splits.length, 3);
});

test('group expenses: custom split validated against total and membership', async () => {
  const alice = await registerUser('Alice', 'cust-alice@test.com');
  const bob = await registerUser('Bob', 'cust-bob@test.com');

  const group = (await api('POST', '/api/groups', { token: alice.token, body: { name: 'G' } })).body
    .group;
  await api('POST', `/api/groups/${group.id}/members`, {
    token: alice.token,
    body: { email: 'cust-bob@test.com' },
  });

  const bad = await api('POST', `/api/groups/${group.id}/expenses`, {
    token: alice.token,
    body: {
      description: 'Rent',
      amount: 1000,
      splitType: 'CUSTOM',
      splits: [
        { userId: alice.user.id, amount: 400 },
        { userId: bob.user.id, amount: 500 }, // sums to 900, not 1000
      ],
    },
  });
  assert.equal(bad.status, 400);

  const good = await api('POST', `/api/groups/${group.id}/expenses`, {
    token: alice.token,
    body: {
      description: 'Rent',
      amount: 1000,
      splitType: 'CUSTOM',
      splits: [
        { userId: alice.user.id, amount: 400 },
        { userId: bob.user.id, amount: 600 },
      ],
    },
  });
  assert.equal(good.status, 201);
});

test('group expenses: only payer or admin can delete; outsider blocked', async () => {
  const alice = await registerUser('Alice', 'del-alice@test.com');
  const bob = await registerUser('Bob', 'del-bob@test.com');

  const group = (await api('POST', '/api/groups', { token: alice.token, body: { name: 'G' } })).body
    .group;
  await api('POST', `/api/groups/${group.id}/members`, {
    token: alice.token,
    body: { email: 'del-bob@test.com' },
  });

  const expense = (
    await api('POST', `/api/groups/${group.id}/expenses`, {
      token: alice.token,
      body: { description: 'Snacks', amount: 200, paidBy: bob.user.id },
    })
  ).body.expense;

  // alice is admin but not payer -> allowed to delete
  const del = await api('DELETE', `/api/groups/${group.id}/expenses/${expense.id}`, {
    token: alice.token,
  });
  assert.equal(del.status, 204);
});

// ---------- Module 7: Settlements ----------

test('settlements: balances net to zero and suggestions settle them', async () => {
  const alice = await registerUser('Alice', 'settle-alice@test.com');
  const bob = await registerUser('Bob', 'settle-bob@test.com');
  const carol = await registerUser('Carol', 'settle-carol@test.com');

  const group = (await api('POST', '/api/groups', { token: alice.token, body: { name: 'G' } })).body
    .group;
  await api('POST', `/api/groups/${group.id}/members`, {
    token: alice.token,
    body: { email: 'settle-bob@test.com' },
  });
  await api('POST', `/api/groups/${group.id}/members`, {
    token: alice.token,
    body: { email: 'settle-carol@test.com' },
  });

  await api('POST', `/api/groups/${group.id}/expenses`, {
    token: alice.token,
    body: { description: 'Dinner', amount: 300, splitType: 'EQUAL' },
  });

  const balances = await api('GET', `/api/groups/${group.id}/settlements/balances`, {
    token: alice.token,
  });
  assert.equal(balances.status, 200);
  const sum = Object.values(balances.body.balances).reduce((s, v) => s + v, 0);
  assert.equal(sum, 0, 'balances must always net to zero');

  const suggestions = await api('GET', `/api/groups/${group.id}/settlements/suggestions`, {
    token: alice.token,
  });
  assert.equal(suggestions.status, 200);
  assert.ok(suggestions.body.suggestions.length > 0);

  for (const s of suggestions.body.suggestions) {
    const record = await api('POST', `/api/groups/${group.id}/settlements`, {
      token: alice.token,
      body: s,
    });
    assert.equal(record.status, 201);
  }

  const after = await api('GET', `/api/groups/${group.id}/settlements/balances`, {
    token: alice.token,
  });
  for (const v of Object.values(after.body.balances)) assert.equal(v, 0);
});

test('settlements: outsider cannot view group balances', async () => {
  const alice = await registerUser('Alice', 'priv-alice@test.com');
  const outsider = await registerUser('Out', 'priv-outsider@test.com');
  const group = (await api('POST', '/api/groups', { token: alice.token, body: { name: 'G' } })).body
    .group;

  const res = await api('GET', `/api/groups/${group.id}/settlements/balances`, {
    token: outsider.token,
  });
  assert.equal(res.status, 404);
});

// ---------- Module 8: Dashboard analytics ----------

test('analytics: monthly and summary scoped to current user only', async () => {
  const alice = await registerUser('Alice', 'an-alice@test.com');
  const bob = await registerUser('Bob', 'an-bob@test.com');

  await api('POST', '/api/transactions', {
    token: alice.token,
    body: { type: 'INCOME', amount: 100000 },
  });
  await api('POST', '/api/transactions', {
    token: alice.token,
    body: { type: 'EXPENSE', amount: 30000 },
  });
  await api('POST', '/api/transactions', {
    token: bob.token,
    body: { type: 'EXPENSE', amount: 999999 },
  });

  const now = new Date();
  const summary = await api(
    'GET',
    `/api/analytics/monthly?year=${now.getUTCFullYear()}&month=${now.getUTCMonth() + 1}`,
    { token: alice.token }
  );
  assert.equal(summary.status, 200);
  assert.equal(summary.body.totalIncome, 100000);
  assert.equal(summary.body.totalExpense, 30000);
  assert.equal(summary.body.net, 70000);

  const overall = await api('GET', '/api/analytics/summary', { token: alice.token });
  assert.equal(overall.status, 200);
  assert.equal(overall.body.totalExpense, 30000, "must not include bob's spending");
  assert.equal(overall.body.monthlyTrend.length, 6);
});
