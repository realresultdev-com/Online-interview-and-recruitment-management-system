const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { getRecruitmentAnalytics } = require('../services/analyticsService');
const { logAudit } = require('../services/auditService');
const { User, Role, Company, AuditLog } = require('../models');

const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, { defaultLimit: 20 });
  const where = {};
  if (req.query.search) {
    const q = `%${req.query.search.trim()}%`;
    where[Op.or] = [
      { first_name: { [Op.like]: q } },
      { last_name: { [Op.like]: q } },
      { email: { [Op.like]: q } },
    ];
  }
  if (req.query.is_active !== undefined && req.query.is_active !== '') {
    where.is_active = req.query.is_active === 'true';
  }

  const roleInclude = { model: Role, as: 'role', attributes: ['id', 'name'] };
  if (req.query.role) {
    roleInclude.where = { name: req.query.role };
  }

  const { count, rows } = await User.findAndCountAll({
    where,
    limit,
    offset,
    order: [['created_at', 'DESC']],
    include: [roleInclude, { model: Company, as: 'company', attributes: ['id', 'name'] }],
  });

  return sendSuccess(res, {
    data: { items: rows, pagination: buildPaginationMeta(count, page, limit) },
  });
});

const createUserByAdmin = asyncHandler(async (req, res) => {
  const { email, password, first_name, last_name, phone, roleName, company_id } = req.body;
  const existing = await User.findOne({ where: { email: email.toLowerCase().trim() } });
  if (existing) throw new ApiError(409, 'Email already registered');

  const role = await Role.findOne({ where: { name: roleName } });
  if (!role) throw new ApiError(400, 'Invalid role name');

  const password_hash = await bcrypt.hash(password, 10);
  const user = await User.create({
    role_id: role.id,
    company_id: company_id || null,
    email: email.toLowerCase().trim(),
    password_hash,
    first_name,
    last_name,
    phone: phone || null,
    is_verified: true,
    is_active: true,
  });

  await logAudit({
    userId: req.user.id,
    action: 'ADMIN_USER_CREATED',
    entityType: 'user',
    entityId: user.id,
    details: { roleName, company_id },
    req,
  });

  return sendSuccess(res, { statusCode: 201, data: user, message: 'User created successfully' });
});

const updateUserStatusOrRole = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');

  const updates = {};
  if (typeof req.body.is_active === 'boolean') {
    if (user.id === req.user.id && !req.body.is_active) {
      throw new ApiError(400, 'You cannot deactivate your own admin account');
    }
    updates.is_active = req.body.is_active;
  }
  if (req.body.roleName) {
    const role = await Role.findOne({ where: { name: req.body.roleName } });
    if (!role) throw new ApiError(400, 'Invalid role name');
    updates.role_id = role.id;
  }
  if (req.body.company_id !== undefined) {
    updates.company_id = req.body.company_id || null;
  }

  await user.update(updates);

  await logAudit({
    userId: req.user.id,
    action: 'ADMIN_USER_UPDATED',
    entityType: 'user',
    entityId: user.id,
    details: updates,
    req,
  });

  return sendSuccess(res, { data: user, message: 'User updated' });
});

const updateCompanyStatus = asyncHandler(async (req, res) => {
  const company = await Company.findByPk(req.params.id);
  if (!company) throw new ApiError(404, 'Company not found');

  const updates = {};
  if (typeof req.body.is_active === 'boolean') updates.is_active = req.body.is_active;
  if (typeof req.body.is_verified === 'boolean') updates.is_verified = req.body.is_verified;

  await company.update(updates);

  await logAudit({
    userId: req.user.id,
    action: 'ADMIN_COMPANY_UPDATED',
    entityType: 'company',
    entityId: company.id,
    details: updates,
    req,
  });

  return sendSuccess(res, { data: company, message: 'Company status updated' });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const companyId = req.user.role === 'recruiter' ? req.user.company_id : req.query.company_id ? Number(req.query.company_id) : null;
  const analytics = await getRecruitmentAnalytics({ companyId });
  return sendSuccess(res, { data: analytics });
});

const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, { defaultLimit: 30 });
  const where = {};
  if (req.query.action) where.action = { [Op.like]: `%${req.query.action.trim()}%` };
  if (req.query.entity_type) where.entity_type = req.query.entity_type;

  const { count, rows } = await AuditLog.findAndCountAll({
    where,
    limit,
    offset,
    order: [['created_at', 'DESC']],
    include: [{ model: User, as: 'user', attributes: ['id', 'first_name', 'last_name', 'email'] }],
  });

  return sendSuccess(res, {
    data: { items: rows, pagination: buildPaginationMeta(count, page, limit) },
  });
});

module.exports = {
  listUsers,
  createUserByAdmin,
  updateUserStatusOrRole,
  updateCompanyStatus,
  getAnalytics,
  listAuditLogs,
};
