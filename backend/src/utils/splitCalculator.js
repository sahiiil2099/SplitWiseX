const ApiError = require('./ApiError');

/**
 * Equally divides `totalAmount` (integer paise) across `memberIds`.
 * Division remainder (which can't be split evenly) is distributed
 * one paisa at a time to the first N members, so the sum of shares
 * always equals totalAmount exactly - no rounding drift.
 */
function calculateEqualSplit(totalAmount, memberIds) {
  const n = memberIds.length;
  if (n === 0) throw ApiError.badRequest('A group expense needs at least one participant');

  const base = Math.floor(totalAmount / n);
  const remainder = totalAmount - base * n;

  return memberIds.map((userId, index) => ({
    userId,
    amount: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * Validates a custom split: every entry must reference a valid group
 * member, amounts must be positive integers, and they must sum exactly
 * to totalAmount (no silent rounding).
 */
function validateCustomSplit(totalAmount, splits, validMemberIds) {
  if (!Array.isArray(splits) || splits.length === 0) {
    throw ApiError.badRequest('Custom split requires at least one share');
  }

  const seen = new Set();
  let sum = 0;

  for (const s of splits) {
    if (!s || typeof s.userId !== 'string' || !Number.isInteger(s.amount) || s.amount <= 0) {
      throw ApiError.badRequest('Each split needs a userId and a positive integer amount');
    }
    if (!validMemberIds.has(s.userId)) {
      throw ApiError.badRequest(`User ${s.userId} is not a member of this group`);
    }
    if (seen.has(s.userId)) {
      throw ApiError.badRequest(`Duplicate split entry for user ${s.userId}`);
    }
    seen.add(s.userId);
    sum += s.amount;
  }

  if (sum !== totalAmount) {
    throw ApiError.badRequest(
      `Custom split amounts (${sum}) must sum to the total expense amount (${totalAmount})`
    );
  }

  return splits.map((s) => ({ userId: s.userId, amount: s.amount }));
}

module.exports = { calculateEqualSplit, validateCustomSplit };
