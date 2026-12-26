const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');

// Loads the caller's membership row for :groupId and attaches it as
// req.membership. Blocks access to groups the user does not belong to,
// which is the core "no unauthorized group access" rule.
const requireGroupMember = catchAsync(async (req, res, next) => {
  const { groupId } = req.params;

  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId: req.user.id } },
  });

  if (!membership) {
    // 404 instead of 403 so we don't leak whether the group exists.
    throw ApiError.notFound('Group not found');
  }

  req.membership = membership;
  next();
});

// Must run after requireGroupMember. Restricts an action to group admins
// (e.g. adding/removing members, deleting the group).
function requireGroupAdmin(req, res, next) {
  if (!req.membership || req.membership.role !== 'ADMIN') {
    throw ApiError.forbidden('Only a group admin can perform this action');
  }
  next();
}

module.exports = { requireGroupMember, requireGroupAdmin };
