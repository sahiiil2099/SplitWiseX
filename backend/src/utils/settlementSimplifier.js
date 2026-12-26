/**
 * Given net balances per user (in paise; positive = owed to them,
 * negative = they owe), produces the minimal set of payments that
 * settles every balance to zero. Classic greedy "min cash flow":
 * repeatedly match the largest debtor with the largest creditor.
 */
function simplifySettlements(balances) {
  const creditors = [];
  const debtors = [];

  for (const [userId, amount] of Object.entries(balances)) {
    if (amount > 0) creditors.push({ userId, amount });
    else if (amount < 0) debtors.push({ userId, amount: -amount });
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const transactions = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settled = Math.min(debtor.amount, creditor.amount);

    if (settled > 0) {
      transactions.push({ fromId: debtor.userId, toId: creditor.userId, amount: settled });
    }

    debtor.amount -= settled;
    creditor.amount -= settled;

    if (debtor.amount === 0) i += 1;
    if (creditor.amount === 0) j += 1;
  }

  return transactions;
}

module.exports = { simplifySettlements };
