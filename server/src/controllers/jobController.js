const { Op } = require('sequelize');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { Job, Company, Skill, JobSkill, PipelineStage, User, Test, Application } = require('../models');
const { logAudit } = require('../services/auditService');

const DEFAULT_PIPELINE_STAGES = [
  { name: 'Applied', slug: 'applied', stage_order: 1, stage_type: 'applied' },
  { name: 'Screening', slug: 'screening', stage_order: 2, stage_type: 'screening' },
  { name: 'Technical', slug: 'technical', stage_order: 3, stage_type: 'technical' },
  { name: 'HR', slug: 'hr', stage_order: 4, stage_type: 'hr' },
  { name: 'Offer', slug: 'offer', stage_order: 5, stage_type: 'offer' },
  { name: 'Hired', slug: 'hired', stage_order: 6, stage_type: 'hired' },
  { name: 'Rejected', slug: 'rejected', stage_order: 7, stage_type: 'rejected' },
];

async function upsertJobSkills(jobId, skillsInput = []) {
  await JobSkill.destroy({ where: { job_id: jobId } });
  for (const item of skillsInput) {
    const skillName = typeof item === 'string' ? item.trim() : item.name?.trim();
    if (!skillName) continue;
    const [skill] = await Skill.findOrCreate({
      where: { name: skillName },
      defaults: { name: skillName, category: 'General' },
    });
    await JobSkill.create({
      job_id: jobId,
      skill_id: skill.id,
      is_required: typeof item === 'object' ? item.is_required !== false : true,
    });
  }
}

const listJobs = asyncHandler(async (req, res) => {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(req.query, {
    defaultLimit: 10,
    allowedSortFields: ['created_at', 'title', 'salary_max', 'deadline'],
  });

  const where = {};
  const isRecruiterOrAdmin = req.user && ['recruiter', 'admin'].includes(req.user.role);

  if (req.query.mine === 'true' && req.user) {
    if (req.user.role === 'recruiter') {
      where.company_id = req.user.company_id || -1;
    }
    if (req.query.status) where.status = req.query.status;
  } else {
    where.status = req.query.status && isRecruiterOrAdmin ? req.query.status : 'open';
  }

  if (req.query.search) {
    const q = `%${req.query.search.trim()}%`;
    where[Op.or] = [
      { title: { [Op.like]: q } },
      { description: { [Op.like]: q } },
      { location: { [Op.like]: q } },
    ];
  }
  if (req.query.location) {
    where.location = { [Op.like]: `%${req.query.location.trim()}%` };
  }
  if (req.query.job_type) {
    where.job_type = req.query.job_type;
  }
  if (req.query.work_mode) {
    where.work_mode = req.query.work_mode;
  }
  if (req.query.experience !== undefined && req.query.experience !== '') {
    const exp = Number(req.query.experience);
    if (!Number.isNaN(exp)) {
      where.experience_min = { [Op.lte]: exp };
      where.experience_max = { [Op.gte]: exp };
    }
  }

  const skillFilter = req.query.skill ? req.query.skill.trim() : null;

  const include = [
    { model: Company, as: 'company', attributes: ['id', 'name', 'slug', 'logo_url', 'location'] },
    {
      model: Skill,
      as: 'skills',
      attributes: ['id', 'name', 'category'],
      through: { attributes: ['is_required'] },
      ...(skillFilter
        ? {
            where: { name: { [Op.like]: `%${skillFilter}%` } },
            required: true,
          }
        : {}),
    },
    { model: PipelineStage, as: 'pipelineStages', attributes: ['id', 'name', 'stage_order', 'stage_type'] },
  ];

  const { count, rows } = await Job.findAndCountAll({
    where,
    include,
    distinct: true,
    limit,
    offset,
    order: [[sortBy, sortOrder]],
  });

  // Attach application counts for recruiter views
  const jobIds = rows.map((j) => j.id);
  const appCounts = {};
  if (jobIds.length) {
    const apps = await Application.findAll({
      where: { job_id: { [Op.in]: jobIds } },
      attributes: ['id', 'job_id'],
    });
    apps.forEach((a) => {
      appCounts[a.job_id] = (appCounts[a.job_id] || 0) + 1;
    });
  }

  const items = rows.map((j) => ({
    ...j.toJSON(),
    applicationsCount: appCounts[j.id] || 0,
  }));

  return sendSuccess(res, {
    data: { items, pagination: buildPaginationMeta(count, page, limit) },
  });
});

const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findByPk(req.params.id, {
    include: [
      { model: Company, as: 'company' },
      { model: User, as: 'recruiter', attributes: ['id', 'first_name', 'last_name', 'email'] },
      {
        model: Skill,
        as: 'skills',
        attributes: ['id', 'name', 'category'],
        through: { attributes: ['is_required'] },
      },
      {
        model: PipelineStage,
        as: 'pipelineStages',
        order: [['stage_order', 'ASC']],
      },
      {
        model: Test,
        as: 'tests',
        where: { is_active: true },
        required: false,
        attributes: ['id', 'title', 'description', 'duration_minutes', 'passing_score'],
      },
    ],
  });

  if (!job) throw new ApiError(404, 'Job posting not found');
  if (job.pipelineStages) {
    job.pipelineStages.sort((a, b) => a.stage_order - b.stage_order);
  }

  let hasApplied = false;
  let userApplicationId = null;
  if (req.user && req.user.role === 'candidate') {
    const existingApp = await Application.findOne({
      where: { job_id: job.id, candidate_id: req.user.id },
      attributes: ['id'],
    });
    if (existingApp) {
      hasApplied = true;
      userApplicationId = existingApp.id;
    }
  }

  return sendSuccess(res, {
    data: { ...job.toJSON(), hasApplied, userApplicationId },
  });
});

const createJob = asyncHandler(async (req, res) => {
  const companyId = req.user.company_id || req.body.company_id;
  if (!companyId) {
    throw new ApiError(400, 'Please create your company profile before posting a job');
  }

  const {
    title,
    description,
    requirements,
    experience_min,
    experience_max,
    location,
    job_type,
    work_mode,
    salary_min,
    salary_max,
    salary_currency,
    openings,
    deadline,
    status,
    skills,
    pipeline_stages,
  } = req.body;

  const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
  const job = await Job.create({
    company_id: companyId,
    recruiter_id: req.user.id,
    title,
    slug,
    description,
    requirements,
    experience_min: experience_min ?? 0,
    experience_max: experience_max ?? 5,
    location,
    job_type: job_type || 'full-time',
    work_mode: work_mode || 'hybrid',
    salary_min: salary_min || null,
    salary_max: salary_max || null,
    salary_currency: salary_currency || 'USD',
    openings: openings || 1,
    deadline: deadline || null,
    status: status || 'open',
  });

  if (Array.isArray(skills)) {
    await upsertJobSkills(job.id, skills);
  }

  const stagesToCreate =
    Array.isArray(pipeline_stages) && pipeline_stages.length >= 2
      ? pipeline_stages.map((st, idx) => ({
          job_id: job.id,
          name: st.name,
          slug: st.slug || st.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          stage_order: idx + 1,
          stage_type: st.stage_type || 'custom',
        }))
      : DEFAULT_PIPELINE_STAGES.map((st) => ({ ...st, job_id: job.id }));

  await PipelineStage.bulkCreate(stagesToCreate);

  await logAudit({
    userId: req.user.id,
    action: 'JOB_CREATED',
    entityType: 'job',
    entityId: job.id,
    details: { title: job.title },
    req,
  });

  const fullJob = await Job.findByPk(job.id, {
    include: [
      { model: Skill, as: 'skills' },
      { model: PipelineStage, as: 'pipelineStages' },
    ],
  });

  return sendSuccess(res, { statusCode: 201, data: fullJob, message: 'Job created successfully' });
});

const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findByPk(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found');

  if (req.user.role !== 'admin' && job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'You can only edit jobs belonging to your company');
  }

  const { skills, pipeline_stages, ...fields } = req.body;
  await job.update(fields);

  if (Array.isArray(skills)) {
    await upsertJobSkills(job.id, skills);
  }

  if (Array.isArray(pipeline_stages) && pipeline_stages.length >= 2) {
    // Only add/update stages if no applications are orphaned
    for (let i = 0; i < pipeline_stages.length; i++) {
      const st = pipeline_stages[i];
      if (st.id) {
        await PipelineStage.update(
          { name: st.name, stage_order: i + 1, stage_type: st.stage_type || 'custom' },
          { where: { id: st.id, job_id: job.id } }
        );
      } else {
        await PipelineStage.create({
          job_id: job.id,
          name: st.name,
          slug: st.slug || st.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          stage_order: i + 1,
          stage_type: st.stage_type || 'custom',
        });
      }
    }
  }

  await logAudit({
    userId: req.user.id,
    action: 'JOB_UPDATED',
    entityType: 'job',
    entityId: job.id,
    req,
  });

  const updated = await Job.findByPk(job.id, {
    include: [
      { model: Skill, as: 'skills' },
      { model: PipelineStage, as: 'pipelineStages' },
    ],
  });

  return sendSuccess(res, { data: updated, message: 'Job updated successfully' });
});

const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findByPk(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found');

  if (req.user.role !== 'admin' && job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'You can only delete jobs belonging to your company');
  }

  await job.destroy();
  await logAudit({
    userId: req.user.id,
    action: 'JOB_DELETED',
    entityType: 'job',
    entityId: job.id,
    req,
  });

  return sendSuccess(res, { message: 'Job deleted successfully' });
});

const listSkills = asyncHandler(async (_req, res) => {
  const skills = await Skill.findAll({ order: [['name', 'ASC']] });
  return sendSuccess(res, { data: skills });
});

module.exports = {
  listJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  listSkills,
};
