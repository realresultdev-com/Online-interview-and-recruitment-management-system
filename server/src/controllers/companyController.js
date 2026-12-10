const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { Company, User, Role } = require('../models');
const { logAudit } = require('../services/auditService');

const listCompanies = asyncHandler(async (req, res) => {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(req.query, {
    allowedSortFields: ['created_at', 'name'],
  });
  const { count, rows } = await Company.findAndCountAll({
    limit,
    offset,
    order: [[sortBy, sortOrder]],
    include: [{ model: User, as: 'owner', attributes: ['id', 'first_name', 'last_name', 'email'] }],
  });

  return sendSuccess(res, {
    data: { items: rows, pagination: buildPaginationMeta(count, page, limit) },
  });
});

const getMyCompany = asyncHandler(async (req, res) => {
  if (!req.user.company_id) {
    throw new ApiError(404, 'No company is associated with your account yet');
  }
  const company = await Company.findByPk(req.user.company_id, {
    include: [
      {
        model: User,
        as: 'members',
        attributes: ['id', 'first_name', 'last_name', 'email', 'is_active'],
        include: [{ model: Role, as: 'role', attributes: ['name'] }],
      },
    ],
  });
  if (!company) throw new ApiError(404, 'Company not found');
  return sendSuccess(res, { data: company });
});

const createOrUpdateMyCompany = asyncHandler(async (req, res) => {
  const { name, website, industry, size, location, description } = req.body;
  let company;

  if (req.user.company_id) {
    company = await Company.findByPk(req.user.company_id);
    if (!company) throw new ApiError(404, 'Company not found');
    await company.update({ name, website, industry, size, location, description });
  } else {
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${req.user.id}`;
    company = await Company.create({
      owner_id: req.user.id,
      name,
      slug,
      website,
      industry,
      size,
      location,
      description,
    });
    await User.update({ company_id: company.id }, { where: { id: req.user.id } });
  }

  await logAudit({
    userId: req.user.id,
    action: 'COMPANY_SAVED',
    entityType: 'company',
    entityId: company.id,
    req,
  });

  return sendSuccess(res, { data: company, message: 'Company profile saved' });
});

const uploadCompanyLogo = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Logo image file is required');
  if (!req.user.company_id) throw new ApiError(400, 'Create your company profile first');

  const company = await Company.findByPk(req.user.company_id);
  if (!company) throw new ApiError(404, 'Company not found');

  const logoUrl = `/uploads/logos/${req.file.filename}`;
  await company.update({ logo_url: logoUrl });

  return sendSuccess(res, { data: company, message: 'Company logo updated' });
});

const getCompanyTeam = asyncHandler(async (req, res) => {
  const companyId = req.user.company_id;
  if (!companyId && req.user.role !== 'admin') {
    return sendSuccess(res, { data: [] });
  }
  const where = companyId ? { company_id: companyId, is_active: true } : { is_active: true };
  const users = await User.findAll({
    where,
    include: [{ model: Role, as: 'role', attributes: ['name'] }],
    attributes: ['id', 'first_name', 'last_name', 'email', 'company_id'],
  });
  return sendSuccess(res, { data: users });
});

module.exports = {
  listCompanies,
  getMyCompany,
  createOrUpdateMyCompany,
  uploadCompanyLogo,
  getCompanyTeam,
};
