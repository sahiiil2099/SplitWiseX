/**
 * Computes each member's net balance (in paise) within a group.
 * Positive balance = the group owes this member money (they overpaid).
 * Negative balance = this member owes the group money.
 *
 * balance = (amount they paid for expenses) - (their share of all expenses)
 *           + (settlements received) - (settlements paid)
 */
function calculateBalances({ memberIds, expenses, settlements }) {
  const balances = Object.fromEntries(memberIds.map((id) => [id, 0]));

  for (const expense of expenses) {
    if (balances[expense.paidBy] === undefined) balances[expense.paidBy] = 0;
    balances[expense.paidBy] += expense.amount;

    for (const split of expense.splits) {
      if (balances[split.userId] === undefined) balances[split.userId] = 0;
      balances[split.userId] -= split.amount;
    }
  }

  for (const settlement of settlements) {
    // fromId paid toId: reduces fromId's debt, reduces toId's credit.
    if (balances[settlement.fromId] === undefined) balances[settlement.fromId] = 0;
    if (balances[settlement.toId] === undefined) balances[settlement.toId] = 0;
    balances[settlement.fromId] += settlement.amount;
    balances[settlement.toId] -= settlement.amount;
  }

  return balances;
}

module.exports = { calculateBalances };
