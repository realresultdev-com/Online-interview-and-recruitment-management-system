const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const authService = require('../services/authService');
const { logAudit } = require('../services/auditService');
const { User, Role, Company } = require('../models');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  await logAudit({
    userId: result.user.id,
    action: 'USER_REGISTER',
    entityType: 'user',
    entityId: result.user.id,
    details: { role: result.user.role },
    req,
  });
  return sendSuccess(res, {
    statusCode: 201,
    data: result,
    message: 'Registration successful. Please verify your email address.',
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  await logAudit({
    userId: result.user.id,
    action: 'USER_LOGIN',
    entityType: 'user',
    entityId: result.user.id,
    req,
  });
  return sendSuccess(res, {
    statusCode: 200,
    data: result,
    message: 'Logged in successfully',
  });
});

const refresh = asyncHandler(async (req, res) => {
  const result = await authService.rotateRefreshToken(req.body.refreshToken);
  return sendSuccess(res, {
    statusCode: 200,
    data: result,
    message: 'Token refreshed',
  });
});

const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.body.refreshToken);
  if (req.user) {
    await logAudit({
      userId: req.user.id,
      action: 'USER_LOGOUT',
      entityType: 'user',
      entityId: req.user.id,
      req,
    });
  }
  return sendSuccess(res, { statusCode: 200, message: 'Logged out successfully' });
});

const verifyEmail = asyncHandler(async (req, res) => {
  const token = req.query.token || req.body.token;
  await authService.verifyEmailToken(token);
  return sendSuccess(res, { statusCode: 200, message: 'Email verified successfully' });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const token = await authService.requestPasswordReset(req.body.email);
  return sendSuccess(res, {
    statusCode: 200,
    data: typeof token === 'string' ? { resetToken: token } : null,
    message: 'If an account with that email exists, a password reset link has been sent.',
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body.token, req.body.password);
  return sendSuccess(res, { statusCode: 200, message: 'Password reset successfully' });
});

const me = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id, {
    include: [
      { model: Role, as: 'role', attributes: ['id', 'name'] },
      { model: Company, as: 'company', attributes: ['id', 'name', 'slug', 'logo_url'] },
    ],
  });
  return sendSuccess(res, {
    statusCode: 200,
    data: {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      phone: user.phone,
      avatar_url: user.avatar_url,
      role: user.role.name,
      company_id: user.company_id,
      company: user.company,
      is_verified: user.is_verified,
      is_active: user.is_active,
      last_login_at: user.last_login_at,
    },
  });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  verifyEmail,
  forgotPassword,
  resetPassword,
  me,
};
