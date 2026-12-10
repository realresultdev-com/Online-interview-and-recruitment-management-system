const bcrypt = require('bcrypt');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { User, Role } = require('../models');

const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id, {
    include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
  });
  return sendSuccess(res, { statusCode: 200, data: user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { first_name, last_name, phone, avatar_url } = req.body;
  const user = await User.findByPk(req.user.id);
  if (!user) throw new ApiError(404, 'User not found');

  await user.update({
    first_name: first_name ?? user.first_name,
    last_name: last_name ?? user.last_name,
    phone: phone !== undefined ? phone : user.phone,
    avatar_url: avatar_url !== undefined ? avatar_url : user.avatar_url,
  });

  return sendSuccess(res, { statusCode: 200, data: user, message: 'Profile updated' });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.scope('withSecrets').findByPk(req.user.id);
  if (!user) throw new ApiError(404, 'User not found');

  const valid = await bcrypt.compare(currentPassword, user.password_hash);
  if (!valid) throw new ApiError(400, 'Current password is incorrect');

  const password_hash = await bcrypt.hash(newPassword, 10);
  await user.update({ password_hash });

  return sendSuccess(res, { statusCode: 200, message: 'Password updated successfully' });
});

module.exports = { getProfile, updateProfile, changePassword };
