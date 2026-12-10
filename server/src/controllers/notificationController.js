const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { Notification } = require('../models');

const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, { defaultLimit: 20 });
  const where = { user_id: req.user.id };
  if (req.query.unreadOnly === 'true') where.is_read = false;

  const { count, rows } = await Notification.findAndCountAll({
    where,
    limit,
    offset,
    order: [['created_at', 'DESC']],
  });

  const unreadCount = await Notification.count({
    where: { user_id: req.user.id, is_read: false },
  });

  return sendSuccess(res, {
    data: { items: rows, unreadCount, pagination: buildPaginationMeta(count, page, limit) },
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    where: { id: req.params.id, user_id: req.user.id },
  });
  if (!notification) throw new ApiError(404, 'Notification not found');
  await notification.update({ is_read: true, read_at: new Date() });
  return sendSuccess(res, { data: notification });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.update(
    { is_read: true, read_at: new Date() },
    { where: { user_id: req.user.id, is_read: false } }
  );
  return sendSuccess(res, { message: 'All notifications marked as read' });
});

module.exports = { listNotifications, markAsRead, markAllAsRead };
