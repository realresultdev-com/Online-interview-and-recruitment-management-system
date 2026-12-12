const { Op } = require('sequelize');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { toCsv } = require('../utils/csvExporter');
const { calculateMatchScore } = require('../services/scoringService');
const { createNotification } = require('../services/notificationService');
const { sendApplicationReceivedEmail, sendStageChangeEmail } = require('../services/emailService');
const { logAudit } = require('../services/auditService');
const {
  Application,
  ApplicationStageHistory,
  Job,
  Company,
  PipelineStage,
  User,
  CandidateProfile,
  CandidateSkill,
  Skill,
  Resume,
  Interview,
  InterviewFeedback,
  TestAttempt,
  Test,
  Offer,
  AiInterview,
} = require('../models');

const applyToJob = asyncHandler(async (req, res) => {
  const { job_id, resume_id, cover_note } = req.body;

  const job = await Job.findByPk(job_id, {
    include: [
      { model: Company, as: 'company' },
      { model: Skill, as: 'skills', through: { attributes: ['is_required'] } },
      { model: PipelineStage, as: 'pipelineStages' },
    ],
  });
  if (!job) throw new ApiError(404, 'Job posting not found');
  if (job.status !== 'open') throw new ApiError(400, 'This job is no longer accepting applications');
  if (job.deadline && new Date(job.deadline) < new Date()) {
    throw new ApiError(400, 'Application deadline has passed');
  }

  const existing = await Application.findOne({
    where: { job_id, candidate_id: req.user.id },
  });
  if (existing) {
    throw new ApiError(409, 'You have already applied to this job');
  }

  const stages = [...(job.pipelineStages || [])].sort((a, b) => a.stage_order - b.stage_order);
  const firstStage = stages.find((s) => s.stage_type === 'applied') || stages[0];
  if (!firstStage) throw new ApiError(500, 'Job pipeline stages are not configured');

  let resume = null;
  if (resume_id) {
    resume = await Resume.findOne({ where: { id: resume_id, user_id: req.user.id } });
  } else {
    resume = await Resume.findOne({ where: { user_id: req.user.id, is_primary: true } });
  }

  const profile = await CandidateProfile.findOne({
    where: { user_id: req.user.id },
    include: [{ model: CandidateSkill, as: 'candidateSkills', include: [{ model: Skill, as: 'skill' }] }],
  });

  const jobSkillsFormatted = (job.skills || []).map((s) => ({
    name: s.name,
    is_required: s.JobSkill?.is_required !== false,
  }));

  const candidateProfileSkills = (profile?.candidateSkills || [])
    .map((cs) => cs.skill?.name)
    .filter(Boolean);

  const { matchScore, breakdown } = calculateMatchScore({
    jobSkills: jobSkillsFormatted,
    candidateProfileSkills,
    resumeParsedSkills: resume?.parsed_skills || [],
    candidateExperienceYears: profile?.total_experience_years || 0,
    jobExperienceMin: job.experience_min,
    jobExperienceMax: job.experience_max,
  });

  const application = await Application.create({
    job_id,
    candidate_id: req.user.id,
    resume_id: resume ? resume.id : null,
    current_stage_id: firstStage.id,
    cover_note: cover_note || null,
    match_score: matchScore,
    match_breakdown: breakdown,
    status: 'active',
    applied_at: new Date(),
  });

  await ApplicationStageHistory.create({
    application_id: application.id,
    from_stage_id: null,
    to_stage_id: firstStage.id,
    changed_by: req.user.id,
    notes: 'Application submitted by candidate',
  });

  const candidateUser = await User.findByPk(req.user.id);
  await sendApplicationReceivedEmail({
    candidate: candidateUser,
    job,
    company: job.company,
  });

  await createNotification({
    userId: job.recruiter_id,
    type: 'application_received',
    title: 'New Job Application',
    message: `${req.user.first_name} ${req.user.last_name} applied for ${job.title} (${matchScore}% match).`,
    link: `/recruiter/jobs/${job.id}/kanban`,
  });

  await logAudit({
    userId: req.user.id,
    action: 'APPLICATION_SUBMITTED',
    entityType: 'application',
    entityId: application.id,
    details: { job_id, matchScore },
    req,
  });

  return sendSuccess(res, {
    statusCode: 201,
    data: application,
    message: 'Application submitted successfully',
  });
});

const getMyApplications = asyncHandler(async (req, res) => {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(req.query, {
    allowedSortFields: ['applied_at', 'match_score', 'created_at'],
  });

  const where = { candidate_id: req.user.id };
  if (req.query.status) where.status = req.query.status;

  const { count, rows } = await Application.findAndCountAll({
    where,
    limit,
    offset,
    order: [[sortBy, sortOrder]],
    include: [
      {
        model: Job,
        as: 'job',
        include: [
          { model: Company, as: 'company', attributes: ['id', 'name', 'logo_url', 'location'] },
          { model: Test, as: 'tests', where: { is_active: true }, required: false, attributes: ['id', 'title', 'duration_minutes'] },
        ],
      },
      { model: PipelineStage, as: 'currentStage' },
      {
        model: ApplicationStageHistory,
        as: 'stageHistory',
        include: [
          { model: PipelineStage, as: 'fromStage', attributes: ['id', 'name'] },
          { model: PipelineStage, as: 'toStage', attributes: ['id', 'name'] },
        ],
      },
      { model: Offer, as: 'offer', attributes: ['id', 'status', 'role_title', 'salary_amount', 'salary_currency'] },
      { model: TestAttempt, as: 'testAttempts', attributes: ['id', 'test_id', 'percentage', 'passed', 'status'] },
      {
        model: AiInterview,
        as: 'aiInterview',
        attributes: ['id', 'status', 'overall_score', 'technical_score', 'communication_score', 'confidence_score', 'summary'],
      },
    ],
  });

  return sendSuccess(res, {
    data: { items: rows, pagination: buildPaginationMeta(count, page, limit) },
  });
});

const getJobApplications = asyncHandler(async (req, res) => {
  const job = await Job.findByPk(req.params.jobId);
  if (!job) throw new ApiError(404, 'Job not found');
  if (req.user.role === 'recruiter' && job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'Access denied to another company job');
  }

  const { page, limit, offset, sortBy, sortOrder } = parsePagination(req.query, {
    defaultLimit: 50,
    allowedSortFields: ['match_score', 'ai_interview_score', 'applied_at', 'created_at'],
  });

  const where = { job_id: job.id };
  if (req.query.stage_id) where.current_stage_id = Number(req.query.stage_id);
  if (req.query.status) where.status = req.query.status;
  if (req.query.min_score) {
    where.match_score = { [Op.gte]: Number(req.query.min_score) };
  }
  if (req.query.min_ai_score) {
    where.ai_interview_score = { [Op.gte]: Number(req.query.min_ai_score) };
  }

  const candidateWhere = {};
  if (req.query.search) {
    const q = `%${req.query.search.trim()}%`;
    candidateWhere[Op.or] = [
      { first_name: { [Op.like]: q } },
      { last_name: { [Op.like]: q } },
      { email: { [Op.like]: q } },
    ];
  }

  const { count, rows } = await Application.findAndCountAll({
    where,
    limit,
    offset,
    order: [[sortBy, sortOrder]],
    distinct: true,
    include: [
      {
        model: User,
        as: 'candidate',
        attributes: ['id', 'first_name', 'last_name', 'email', 'phone'],
        where: Object.keys(candidateWhere).length ? candidateWhere : undefined,
        include: [
          {
            model: CandidateProfile,
            as: 'candidateProfile',
            include: [{ model: CandidateSkill, as: 'candidateSkills', include: [{ model: Skill, as: 'skill' }] }],
          },
        ],
      },
      { model: Resume, as: 'resume', attributes: ['id', 'file_name', 'parsed_skills'] },
      { model: PipelineStage, as: 'currentStage' },
      { model: TestAttempt, as: 'testAttempts', attributes: ['id', 'score', 'max_score', 'percentage', 'passed', 'tab_switch_count'] },
      { model: Offer, as: 'offer', attributes: ['id', 'status'] },
      {
        model: AiInterview,
        as: 'aiInterview',
        attributes: ['id', 'status', 'overall_score', 'technical_score', 'communication_score', 'confidence_score', 'summary'],
      },
    ],
  });

  return sendSuccess(res, {
    data: { items: rows, pagination: buildPaginationMeta(count, page, limit) },
  });
});

const getApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findByPk(req.params.id, {
    include: [
      {
        model: Job,
        as: 'job',
        include: [
          { model: Company, as: 'company' },
          { model: PipelineStage, as: 'pipelineStages' },
        ],
      },
      {
        model: User,
        as: 'candidate',
        attributes: ['id', 'first_name', 'last_name', 'email', 'phone'],
        include: [{ model: CandidateProfile, as: 'candidateProfile' }],
      },
      { model: Resume, as: 'resume' },
      { model: PipelineStage, as: 'currentStage' },
      {
        model: ApplicationStageHistory,
        as: 'stageHistory',
        include: [
          { model: PipelineStage, as: 'fromStage', attributes: ['id', 'name'] },
          { model: PipelineStage, as: 'toStage', attributes: ['id', 'name'] },
          { model: User, as: 'changer', attributes: ['id', 'first_name', 'last_name'] },
        ],
      },
      {
        model: Interview,
        as: 'interviews',
        include: [{ model: InterviewFeedback, as: 'feedbacks' }],
      },
      { model: TestAttempt, as: 'testAttempts' },
      { model: Offer, as: 'offer' },
      { model: AiInterview, as: 'aiInterview' },
    ],
  });

  if (!application) throw new ApiError(404, 'Application not found');

  if (req.user.role === 'candidate' && application.candidate_id !== req.user.id) {
    throw new ApiError(403, 'Access denied');
  }
  if (req.user.role === 'recruiter' && application.job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'Access denied');
  }

  return sendSuccess(res, { data: application });
});

async function transitionApplicationStage({ application, targetStageId, changedByUserId, notes, rejectionReason }) {
  const stage = await PipelineStage.findOne({
    where: { id: targetStageId, job_id: application.job_id },
  });
  if (!stage) throw new ApiError(400, 'Target stage does not belong to this job pipeline');

  const fromStageId = application.current_stage_id;
  let newStatus = application.status;
  let hiredAt = application.hired_at;

  if (stage.stage_type === 'rejected') {
    newStatus = 'rejected';
  } else if (stage.stage_type === 'hired') {
    newStatus = 'hired';
    hiredAt = new Date();
  } else if (stage.stage_type === 'screening' || stage.stage_type === 'technical' || stage.stage_type === 'hr' || stage.stage_type === 'offer') {
    newStatus = 'shortlisted';
  } else {
    newStatus = 'active';
  }

  await application.update({
    current_stage_id: stage.id,
    status: newStatus,
    hired_at: hiredAt,
    rejection_reason: stage.stage_type === 'rejected' ? rejectionReason || application.rejection_reason : application.rejection_reason,
  });

  await ApplicationStageHistory.create({
    application_id: application.id,
    from_stage_id: fromStageId,
    to_stage_id: stage.id,
    changed_by: changedByUserId,
    notes: notes || `Moved to ${stage.name}`,
  });

  const job = await Job.findByPk(application.job_id);
  const candidate = await User.findByPk(application.candidate_id);

  if (candidate && job) {
    await createNotification({
      userId: candidate.id,
      type: 'stage_change',
      title: `Application Stage Updated: ${stage.name}`,
      message: `Your application for "${job.title}" is now in the ${stage.name} stage.`,
      link: '/candidate/applications',
    });
    await sendStageChangeEmail({ candidate, job, stageName: stage.name, notes });
  }

  return stage;
}

const updateApplicationStage = asyncHandler(async (req, res) => {
  const { stage_id, notes, rejection_reason } = req.body;
  const application = await Application.findByPk(req.params.id, {
    include: [{ model: Job, as: 'job' }],
  });
  if (!application) throw new ApiError(404, 'Application not found');

  if (req.user.role === 'recruiter' && application.job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'Access denied');
  }

  const stage = await transitionApplicationStage({
    application,
    targetStageId: stage_id,
    changedByUserId: req.user.id,
    notes,
    rejectionReason: rejection_reason,
  });

  await logAudit({
    userId: req.user.id,
    action: 'APPLICATION_STAGE_CHANGED',
    entityType: 'application',
    entityId: application.id,
    details: { stage_id: stage.id, stage_name: stage.name },
    req,
  });

  return sendSuccess(res, { data: application, message: `Moved to ${stage.name}` });
});

const bulkUpdateApplications = asyncHandler(async (req, res) => {
  const { application_ids, stage_id, notes, rejection_reason } = req.body;
  const applications = await Application.findAll({
    where: { id: { [Op.in]: application_ids } },
    include: [{ model: Job, as: 'job' }],
  });

  for (const app of applications) {
    if (req.user.role === 'recruiter' && app.job.company_id !== req.user.company_id) {
      continue;
    }
    await transitionApplicationStage({
      application: app,
      targetStageId: stage_id,
      changedByUserId: req.user.id,
      notes,
      rejectionReason: rejection_reason,
    });
  }

  return sendSuccess(res, {
    data: { updatedCount: applications.length },
    message: 'Bulk action completed',
  });
});

const updateApplicationNotes = asyncHandler(async (req, res) => {
  const { internal_notes, tags } = req.body;
  const application = await Application.findByPk(req.params.id, {
    include: [{ model: Job, as: 'job' }],
  });
  if (!application) throw new ApiError(404, 'Application not found');
  if (req.user.role === 'recruiter' && application.job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'Access denied');
  }

  await application.update({
    internal_notes: internal_notes !== undefined ? internal_notes : application.internal_notes,
    tags: tags !== undefined ? tags : application.tags,
  });

  return sendSuccess(res, { data: application, message: 'Notes and tags updated' });
});

const exportApplicationsCsv = asyncHandler(async (req, res) => {
  const job = await Job.findByPk(req.params.jobId);
  if (!job) throw new ApiError(404, 'Job not found');
  if (req.user.role === 'recruiter' && job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'Access denied');
  }

  const applications = await Application.findAll({
    where: { job_id: job.id },
    order: [['match_score', 'DESC']],
    include: [
      { model: User, as: 'candidate', attributes: ['first_name', 'last_name', 'email', 'phone'] },
      { model: PipelineStage, as: 'currentStage', attributes: ['name'] },
    ],
  });

  const csv = toCsv(applications, [
    { label: 'Application ID', accessor: 'id' },
    { label: 'Candidate Name', accessor: (r) => `${r.candidate?.first_name || ''} ${r.candidate?.last_name || ''}`.trim() },
    { label: 'Email', accessor: (r) => r.candidate?.email || '' },
    { label: 'Phone', accessor: (r) => r.candidate?.phone || '' },
    { label: 'Stage', accessor: (r) => r.currentStage?.name || '' },
    { label: 'Status', accessor: 'status' },
    { label: 'Match Score (%)', accessor: 'match_score' },
    { label: 'AI Interview Score (%)', accessor: (r) => r.ai_interview_score ?? '' },
    { label: 'Applied At', accessor: (r) => new Date(r.applied_at).toISOString() },
  ]);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="applicants-job-${job.id}.csv"`);
  return res.status(200).send(csv);
});

module.exports = {
  applyToJob,
  getMyApplications,
  getJobApplications,
  getApplicationById,
  updateApplicationStage,
  bulkUpdateApplications,
  updateApplicationNotes,
  exportApplicationsCsv,
  transitionApplicationStage,
};
