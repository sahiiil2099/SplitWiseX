// Minimal in-memory stand-in for @prisma/client, implementing only the
// query shapes our controllers actually call. Used ONLY by the test
// harness (via require.cache injection in run.mjs) so we can exercise
// real HTTP requests through the full Express stack without a live
// Postgres instance and without the Prisma engine binary (blocked by
// this sandbox's network policy). Never used in production code paths.
const crypto = require('crypto');

function uuid() {
  return crypto.randomUUID();
}

function now() {
  return new Date();
}

const db = {
  users: [],
  categories: [],
  transactions: [],
  groups: [],
  groupMembers: [],
  groupExpenses: [],
  expenseSplits: [],
  settlements: [],
};

function matchValue(actual, cond) {
  if (cond && typeof cond === 'object' && !(cond instanceof Date)) {
    if ('in' in cond) return cond.in.includes(actual);
    let ok = true;
    if ('gte' in cond) ok = ok && actual >= cond.gte;
    if ('lte' in cond) ok = ok && actual <= cond.lte;
    if ('gt' in cond) ok = ok && actual > cond.gt;
    if ('lt' in cond) ok = ok && actual < cond.lt;
    return ok;
  }
  if (cond instanceof Date) return new Date(actual).getTime() === cond.getTime();
  return actual === cond;
}

// Supports the exact `where` shapes used in this codebase: plain equality,
// in/gte/lte, compound-unique keys (e.g. groupId_userId), and the single
// relation filter `members: { some: { userId } }` used for group listing.
function matchWhere(record, where, relations) {
  if (!where) return true;
  return Object.entries(where).every(([key, cond]) => {
    if (key === 'members' && cond.some) {
      const members = relations.groupMembers.filter((m) => m.groupId === record.id);
      return members.some((m) => matchWhere(m, cond.some, relations));
    }
    if (key.includes('_') && cond && typeof cond === 'object' && !('in' in cond) && !('gte' in cond)) {
      // compound unique key, e.g. groupId_userId: { groupId, userId }
      return Object.entries(cond).every(([subKey, subVal]) => record[subKey] === subVal);
    }
    return matchValue(record[key], cond);
  });
}

function applyOrder(items, orderBy) {
  if (!orderBy) return items;
  const [[key, dir]] = Object.entries(orderBy);
  return [...items].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    const cmp = av > bv ? 1 : av < bv ? -1 : 0;
    return dir === 'desc' ? -cmp : cmp;
  });
}

function hydrate(table, record) {
  if (!record) return null;
  return { ...record };
}

// Real Prisma treats `field: undefined` in a data object as "not provided"
// (schema default / existing value applies), NOT as "set to undefined".
// Strip those keys so object-spread merges below behave the same way.
function omitUndefined(data) {
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function makeUserSelect(user) {
  if (!user) return null;
  return { id: user.id, name: user.name, email: user.email };
}

const relations = {
  get groupMembers() {
    return db.groupMembers;
  },
};

function userModel() {
  return {
    async findUnique({ where }) {
      const rec = db.users.find((u) => matchWhere(u, where, relations));
      return hydrate('users', rec);
    },
    async create({ data }) {
      const rec = { id: uuid(), createdAt: now(), updatedAt: now(), ...omitUndefined(data) };
      db.users.push(rec);
      return hydrate('users', rec);
    },
  };
}

function categoryModel() {
  return {
    async findUnique({ where }) {
      const rec = db.categories.find((c) => matchWhere(c, where, relations));
      return hydrate('categories', rec);
    },
    async findMany({ where, orderBy }) {
      let items = db.categories.filter((c) => matchWhere(c, where, relations));
      items = applyOrder(items, orderBy);
      return items.map((i) => hydrate('categories', i));
    },
    async create({ data }) {
      const rec = { id: uuid(), createdAt: now(), updatedAt: now(), ...omitUndefined(data) };
      db.categories.push(rec);
      return hydrate('categories', rec);
    },
    async update({ where, data }) {
      const rec = db.categories.find((c) => matchWhere(c, where, relations));
      if (!rec) throw new Error('Record not found');
      const dup = db.categories.find(
        (c) => c.id !== rec.id && c.userId === rec.userId && c.name === (data.name ?? rec.name)
      );
      if (dup) throw new Error('Unique constraint violation');
      Object.assign(rec, omitUndefined(data), { updatedAt: now() });
      return hydrate('categories', rec);
    },
    async delete({ where }) {
      const idx = db.categories.findIndex((c) => matchWhere(c, where, relations));
      const [rec] = db.categories.splice(idx, 1);
      // emulate onDelete: SetNull on Transaction.categoryId
      db.transactions.forEach((t) => {
        if (t.categoryId === rec.id) t.categoryId = null;
      });
      return hydrate('categories', rec);
    },
  };
}

function withCategoryInclude(t, include) {
  const out = { ...t };
  if (include && include.category) {
    const cat = db.categories.find((c) => c.id === t.categoryId);
    out.category = cat ? { id: cat.id, name: cat.name } : null;
  }
  return out;
}

function transactionModel() {
  return {
    async findMany({ where, orderBy, skip = 0, take, include }) {
      let items = db.transactions.filter((t) => matchWhere(t, where, relations));
      items = applyOrder(items, orderBy);
      if (skip) items = items.slice(skip);
      if (take) items = items.slice(0, take);
      return items.map((t) => withCategoryInclude(t, include));
    },
    async count({ where }) {
      return db.transactions.filter((t) => matchWhere(t, where, relations)).length;
    },
    async findUnique({ where }) {
      const rec = db.transactions.find((t) => matchWhere(t, where, relations));
      return hydrate('transactions', rec);
    },
    async create({ data }) {
      const rec = {
        id: uuid(),
        createdAt: now(),
        updatedAt: now(),
        date: data.date || now(),
        ...omitUndefined(data),
      };
      db.transactions.push(rec);
      return hydrate('transactions', rec);
    },
    async update({ where, data }) {
      const rec = db.transactions.find((t) => matchWhere(t, where, relations));
      Object.assign(rec, omitUndefined(data), { updatedAt: now() });
      return hydrate('transactions', rec);
    },
    async delete({ where }) {
      const idx = db.transactions.findIndex((t) => matchWhere(t, where, relations));
      const [rec] = db.transactions.splice(idx, 1);
      return hydrate('transactions', rec);
    },
    async aggregate({ where, _sum }) {
      const items = db.transactions.filter((t) => matchWhere(t, where, relations));
      const result = {};
      if (_sum) {
        result._sum = {};
        for (const field of Object.keys(_sum)) {
          result._sum[field] = items.reduce((s, i) => s + (i[field] || 0), 0);
        }
      }
      return result;
    },
  };
}

function groupModel() {
  return {
    async create({ data }) {
      const rec = { id: uuid(), createdAt: now(), updatedAt: now(), ...omitUndefined(data) };
      db.groups.push(rec);
      return hydrate('groups', rec);
    },
    async findMany({ where, orderBy, skip = 0, take, include }) {
      let items = db.groups.filter((g) => matchWhere(g, where, relations));
      items = applyOrder(items, orderBy);
      if (skip) items = items.slice(skip);
      if (take) items = items.slice(0, take);
      return items.map((g) => {
        const out = { ...g };
        if (include && include._count) {
          out._count = { members: db.groupMembers.filter((m) => m.groupId === g.id).length };
        }
        return out;
      });
    },
    async count({ where }) {
      return db.groups.filter((g) => matchWhere(g, where, relations)).length;
    },
    async findUnique({ where, include }) {
      const rec = db.groups.find((g) => matchWhere(g, where, relations));
      if (!rec) return null;
      const out = { ...rec };
      if (include && include.members) {
        out.members = db.groupMembers
          .filter((m) => m.groupId === rec.id)
          .map((m) => ({
            id: m.id,
            role: m.role,
            joinedAt: m.joinedAt,
            user: makeUserSelect(db.users.find((u) => u.id === m.userId)),
          }));
      }
      return out;
    },
    async delete({ where }) {
      const idx = db.groups.findIndex((g) => matchWhere(g, where, relations));
      const [rec] = db.groups.splice(idx, 1);
      // emulate onDelete: Cascade across dependent tables
      const expenseIds = db.groupExpenses.filter((e) => e.groupId === rec.id).map((e) => e.id);
      db.expenseSplits = db.expenseSplits.filter((s) => !expenseIds.includes(s.groupExpenseId));
      db.groupExpenses = db.groupExpenses.filter((e) => e.groupId !== rec.id);
      db.groupMembers = db.groupMembers.filter((m) => m.groupId !== rec.id);
      db.settlements = db.settlements.filter((s) => s.groupId !== rec.id);
      return hydrate('groups', rec);
    },
  };
}

function groupMemberModel() {
  return {
    async findUnique({ where }) {
      const rec = db.groupMembers.find((m) => matchWhere(m, where, relations));
      return hydrate('groupMembers', rec);
    },
    async findMany({ where }) {
      return db.groupMembers.filter((m) => matchWhere(m, where, relations)).map((m) => hydrate('x', m));
    },
    async count({ where }) {
      return db.groupMembers.filter((m) => matchWhere(m, where, relations)).length;
    },
    async create({ data }) {
      const rec = { id: uuid(), joinedAt: now(), ...omitUndefined(data) };
      db.groupMembers.push(rec);
      return hydrate('groupMembers', rec);
    },
    async delete({ where }) {
      const idx = db.groupMembers.findIndex((m) => matchWhere(m, where, relations));
      const [rec] = db.groupMembers.splice(idx, 1);
      return hydrate('groupMembers', rec);
    },
  };
}

function withExpenseInclude(e, include) {
  const out = { ...e };
  if (include && include.payer) {
    out.payer = makeUserSelect(db.users.find((u) => u.id === e.paidBy));
  }
  if (include && include.splits) {
    out.splits = db.expenseSplits
      .filter((s) => s.groupExpenseId === e.id)
      .map((s) => ({ ...s, user: makeUserSelect(db.users.find((u) => u.id === s.userId)) }));
  }
  return out;
}

function groupExpenseModel() {
  return {
    async create({ data }) {
      const rec = {
        id: uuid(),
        createdAt: now(),
        updatedAt: now(),
        date: data.date || now(),
        ...omitUndefined(data),
      };
      db.groupExpenses.push(rec);
      return hydrate('groupExpenses', rec);
    },
    async findMany({ where, orderBy, skip = 0, take, include }) {
      let items = db.groupExpenses.filter((e) => matchWhere(e, where, relations));
      items = applyOrder(items, orderBy);
      if (skip) items = items.slice(skip);
      if (take) items = items.slice(0, take);
      return items.map((e) => withExpenseInclude(e, include));
    },
    async count({ where }) {
      return db.groupExpenses.filter((e) => matchWhere(e, where, relations)).length;
    },
    async findUnique({ where, include }) {
      const rec = db.groupExpenses.find((e) => matchWhere(e, where, relations));
      if (!rec) return null;
      return withExpenseInclude(rec, include);
    },
    async delete({ where }) {
      const idx = db.groupExpenses.findIndex((e) => matchWhere(e, where, relations));
      const [rec] = db.groupExpenses.splice(idx, 1);
      db.expenseSplits = db.expenseSplits.filter((s) => s.groupExpenseId !== rec.id);
      return hydrate('groupExpenses', rec);
    },
  };
}

function expenseSplitModel() {
  return {
    async createMany({ data }) {
      const recs = data.map((d) => ({ id: uuid(), createdAt: now(), updatedAt: now(), ...d }));
      db.expenseSplits.push(...recs);
      return { count: recs.length };
    },
  };
}

function withSettlementInclude(s, include) {
  const out = { ...s };
  if (include && include.fromUser) out.fromUser = makeUserSelect(db.users.find((u) => u.id === s.fromId));
  if (include && include.toUser) out.toUser = makeUserSelect(db.users.find((u) => u.id === s.toId));
  return out;
}

function settlementModel() {
  return {
    async create({ data }) {
      const rec = { id: uuid(), createdAt: now(), settledAt: now(), ...omitUndefined(data) };
      db.settlements.push(rec);
      return hydrate('settlements', rec);
    },
    async findMany({ where, orderBy, skip = 0, take, include }) {
      let items = db.settlements.filter((s) => matchWhere(s, where, relations));
      items = applyOrder(items, orderBy);
      if (skip) items = items.slice(skip);
      if (take) items = items.slice(0, take);
      return items.map((s) => withSettlementInclude(s, include));
    },
    async count({ where }) {
      return db.settlements.filter((s) => matchWhere(s, where, relations)).length;
    },
  };
}

const client = {
  user: userModel(),
  category: categoryModel(),
  transaction: transactionModel(),
  group: groupModel(),
  groupMember: groupMemberModel(),
  groupExpense: groupExpenseModel(),
  expenseSplit: expenseSplitModel(),
  settlement: settlementModel(),
  async $transaction(arg) {
    if (typeof arg === 'function') return arg(client);
    // array form: run sequentially, return results array
    const results = [];
    for (const p of arg) results.push(await p);
    return results;
  },
  __reset() {
    db.users = [];
    db.categories = [];
    db.transactions = [];
    db.groups = [];
    db.groupMembers = [];
    db.groupExpenses = [];
    db.expenseSplits = [];
    db.settlements = [];
  },
};

module.exports = client;
