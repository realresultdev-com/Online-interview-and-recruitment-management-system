const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { User, Role, RefreshToken, CandidateProfile, Company } = require('../models');
const { sendVerificationEmail, sendPasswordResetEmail } = require('./emailService');

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseDurationToMs(str) {
  const match = String(str).match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const val = parseInt(match[1], 10);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return val * multipliers[unit];
}

function generateAccessToken(user, roleName) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: roleName,
      companyId: user.company_id || null,
    },
    env.jwt.accessSecret,
    { expiresIn: env.jwt.accessExpiresIn }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { sub: user.id, jti: crypto.randomUUID() },
    env.jwt.refreshSecret,
    { expiresIn: env.jwt.refreshExpiresIn }
  );
}

async function issueTokenPair(user, roleName) {
  const accessToken = generateAccessToken(user, roleName);
  const refreshToken = generateRefreshToken(user);
  const expiresAt = new Date(Date.now() + parseDurationToMs(env.jwt.refreshExpiresIn));

  await RefreshToken.create({
    user_id: user.id,
    token_hash: hashToken(refreshToken),
    expires_at: expiresAt,
  });

  return { accessToken, refreshToken };
}

function formatUserDto(user, roleName) {
  return {
    id: user.id,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    phone: user.phone,
    avatar_url: user.avatar_url,
    role: roleName,
    company_id: user.company_id || null,
    is_verified: user.is_verified,
    is_active: user.is_active,
  };
}

async function registerUser({ email, password, first_name, last_name, phone, roleName = 'candidate', companyName }) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ where: { email: normalizedEmail } });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  // Only candidate or recruiter self-registration is permitted publicly
  const allowedSelfRoles = ['candidate', 'recruiter'];
  const targetRole = allowedSelfRoles.includes(roleName) ? roleName : 'candidate';
  const role = await Role.findOne({ where: { name: targetRole } });
  if (!role) {
    throw new ApiError(500, 'System roles are not initialized');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const verificationToken = crypto.randomBytes(32).toString('hex');
  const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const user = await User.create({
    role_id: role.id,
    email: normalizedEmail,
    password_hash: passwordHash,
    first_name,
    last_name,
    phone: phone || null,
    is_verified: env.nodeEnv === 'test',
    verification_token: hashToken(verificationToken),
    verification_expires_at: verificationExpiresAt,
  });

  if (targetRole === 'candidate') {
    await CandidateProfile.create({ user_id: user.id });
  } else if (targetRole === 'recruiter') {
    const baseName = companyName || `${first_name}'s Company`;
    const slug = `${baseName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${user.id}`;
    const company = await Company.create({
      owner_id: user.id,
      name: baseName,
      slug,
    });
    await user.update({ company_id: company.id });
  }

  await sendVerificationEmail(user, verificationToken);

  const tokens = await issueTokenPair(user, targetRole);
  return {
    user: formatUserDto(user, targetRole),
    ...tokens,
    verificationToken: env.nodeEnv !== 'production' ? verificationToken : undefined,
  };
}

async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.scope('withSecrets').findOne({
    where: { email: normalizedEmail },
    include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
  });

  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.is_active) {
    throw new ApiError(403, 'Your account has been disabled. Please contact support.');
  }

  const validPassword = await bcrypt.compare(password, user.password_hash);
  if (!validPassword) {
    throw new ApiError(401, 'Invalid email or password');
  }

  await user.update({ last_login_at: new Date() });

  const roleName = user.role.name;
  const tokens = await issueTokenPair(user, roleName);

  return {
    user: formatUserDto(user, roleName),
    ...tokens,
  };
}

async function rotateRefreshToken(refreshToken) {
  if (!refreshToken) {
    throw new ApiError(400, 'Refresh token is required');
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, env.jwt.refreshSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const tokenHash = hashToken(refreshToken);
  const stored = await RefreshToken.findOne({ where: { token_hash: tokenHash } });
  if (!stored || stored.revoked_at || new Date(stored.expires_at) < new Date()) {
    // Reuse detection: revoke all active tokens for user if a revoked token is replayed
    if (stored?.revoked_at) {
      await RefreshToken.update({ revoked_at: new Date() }, { where: { user_id: decoded.sub, revoked_at: null } });
    }
    throw new ApiError(401, 'Refresh token is revoked or expired');
  }

  const user = await User.findByPk(decoded.sub, {
    include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
  });
  if (!user || !user.is_active) {
    throw new ApiError(401, 'User account inactive or missing');
  }

  const tokens = await issueTokenPair(user, user.role.name);
  await stored.update({
    revoked_at: new Date(),
    replaced_by_token: hashToken(tokens.refreshToken),
  });

  return {
    user: formatUserDto(user, user.role.name),
    ...tokens,
  };
}

async function logoutUser(refreshToken) {
  if (!refreshToken) return;
  const tokenHash = hashToken(refreshToken);
  await RefreshToken.update({ revoked_at: new Date() }, { where: { token_hash: tokenHash, revoked_at: null } });
}

async function verifyEmailToken(rawToken) {
  const tokenHash = hashToken(rawToken);
  const user = await User.scope('withSecrets').findOne({
    where: { verification_token: tokenHash },
  });

  if (!user || !user.verification_expires_at || new Date(user.verification_expires_at) < new Date()) {
    throw new ApiError(400, 'Invalid or expired verification token');
  }

  await user.update({
    is_verified: true,
    verification_token: null,
    verification_expires_at: null,
  });

  return true;
}

async function requestPasswordReset(email) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ where: { email: normalizedEmail } });
  if (!user) return null;

  const rawToken = crypto.randomBytes(32).toString('hex');
  await user.update({
    reset_password_token: hashToken(rawToken),
    reset_password_expires_at: new Date(Date.now() + 60 * 60 * 1000),
  });

  await sendPasswordResetEmail(user, rawToken);
  return env.nodeEnv !== 'production' ? rawToken : true;
}

async function resetPassword(rawToken, newPassword) {
  const tokenHash = hashToken(rawToken);
  const user = await User.scope('withSecrets').findOne({
    where: { reset_password_token: tokenHash },
  });

  if (!user || !user.reset_password_expires_at || new Date(user.reset_password_expires_at) < new Date()) {
    throw new ApiError(400, 'Invalid or expired password reset token');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await user.update({
    password_hash: passwordHash,
    reset_password_token: null,
    reset_password_expires_at: null,
  });

  // Revoke all refresh tokens upon password change
  await RefreshToken.update({ revoked_at: new Date() }, { where: { user_id: user.id, revoked_at: null } });
  return true;
}

module.exports = {
  hashToken,
  registerUser,
  loginUser,
  rotateRefreshToken,
  logoutUser,
  verifyEmailToken,
  requestPasswordReset,
  resetPassword,
};
