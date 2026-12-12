const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { AiInterview, Application, Job, Company, Skill, PipelineStage, User } = require('../models');
const aiInterviewService = require('../services/aiInterviewService');
const { createNotification } = require('../services/notificationService');
const { sendEmail } = require('../services/emailService');
const { logAudit } = require('../services/auditService');
const { transitionApplicationStage } = require('./applicationController');

const startAiInterview = asyncHandler(async (req, res) => {
  const { mode = 'mock', application_id, role_title, topic, difficulty = 'medium', question_count = 5 } = req.body;

  if (mode === 'screening') {
    if (!application_id) {
      throw new ApiError(400, 'application_id is required to start a job AI screening interview');
    }

    const application = await Application.findOne({
      where: { id: application_id, candidate_id: req.user.id },
      include: [
        {
          model: Job,
          as: 'job',
          include: [
            { model: Company, as: 'company' },
            { model: Skill, as: 'skills' },
          ],
        },
      ],
    });

    if (!application) throw new ApiError(404, 'Application not found');

    const existing = await AiInterview.findOne({
      where: { application_id: application.id, mode: 'screening' },
    });

    if (existing) {
      if (existing.status === 'completed') {
        throw new ApiError(409, 'You have already completed the AI screening interview for this job');
      }
      return sendSuccess(res, { data: existing, message: 'Resuming existing AI screening interview' });
    }

    const jobSkills = (application.job?.skills || []).map((s) => s.name);
    const questions = await aiInterviewService.generateInterviewQuestions({
      roleTitle: application.job.title,
      topic: jobSkills.slice(0, 3).join(', '),
      difficulty: 'medium',
      skills: jobSkills,
      questionCount: 5,
    });

    const session = await AiInterview.create({
      user_id: req.user.id,
      application_id: application.id,
      job_id: application.job_id,
      mode: 'screening',
      role_title: application.job.title,
      topic: jobSkills.slice(0, 3).join(', ') || application.job.title,
      difficulty: 'medium',
      questions,
      status: 'in_progress',
      started_at: new Date(),
    });

    return sendSuccess(res, { statusCode: 201, data: session, message: 'AI screening interview started' });
  }

  // Student / Candidate Practice Mock Interview
  const questions = await aiInterviewService.generateInterviewQuestions({
    roleTitle: role_title || 'Full-Stack Developer',
    topic: topic || role_title || 'JavaScript, React, Node.js',
    difficulty,
    skills: topic ? topic.split(',').map((s) => s.trim()) : [],
    questionCount: Math.min(8, Math.max(3, Number(question_count) || 5)),
  });

  const session = await AiInterview.create({
    user_id: req.user.id,
    application_id: null,
    job_id: null,
    mode: 'mock',
    role_title: role_title || 'Full-Stack Developer',
    topic: topic || role_title || 'General',
    difficulty,
    questions,
    status: 'in_progress',
    started_at: new Date(),
  });

  return sendSuccess(res, { statusCode: 201, data: session, message: 'Mock interview started' });
});

const getMyAiInterviews = asyncHandler(async (req, res) => {
  const where = { user_id: req.user.id };
  if (req.query.mode) where.mode = req.query.mode;

  const sessions = await AiInterview.findAll({
    where,
    include: [
      {
        model: Job,
        as: 'job',
        attributes: ['id', 'title'],
        include: [{ model: Company, as: 'company', attributes: ['id', 'name'] }],
      },
    ],
    order: [['created_at', 'DESC']],
  });

  return sendSuccess(res, { data: sessions });
});

const getAiInterviewById = asyncHandler(async (req, res) => {
  const session = await AiInterview.findByPk(req.params.id, {
    include: [
      { model: User, as: 'candidate', attributes: ['id', 'first_name', 'last_name', 'email'] },
      {
        model: Job,
        as: 'job',
        include: [{ model: Company, as: 'company', attributes: ['id', 'name'] }],
      },
      { model: Application, as: 'application', attributes: ['id', 'status', 'match_score', 'ai_interview_score'] },
    ],
  });

  if (!session) throw new ApiError(404, 'AI interview session not found');

  if (req.user.role === 'candidate' && session.user_id !== req.user.id) {
    throw new ApiError(403, 'Access denied');
  }
  if (
    req.user.role === 'recruiter' &&
    session.job &&
    session.job.company_id !== req.user.company_id
  ) {
    throw new ApiError(403, 'Access denied');
  }

  return sendSuccess(res, { data: session });
});

const submitAiInterview = asyncHandler(async (req, res) => {
  const { answers = {} } = req.body;
  const session = await AiInterview.findByPk(req.params.id);
  if (!session) throw new ApiError(404, 'AI interview session not found');
  if (session.user_id !== req.user.id) throw new ApiError(403, 'Access denied');
  if (session.status === 'completed') {
    throw new ApiError(409, 'This AI interview has already been submitted');
  }

  const evaluation = await aiInterviewService.evaluateSession({
    questions: session.questions || [],
    answersMap: answers,
    roleTitle: session.role_title,
    mode: session.mode,
  });

  await session.update({
    answers: evaluation.evaluatedAnswers,
    overall_score: evaluation.overallScore,
    technical_score: evaluation.technicalScore,
    communication_score: evaluation.communicationScore,
    confidence_score: evaluation.confidenceScore,
    strengths: evaluation.strengths,
    improvements: evaluation.improvements,
    summary: evaluation.summary,
    evaluation_engine: evaluation.engine,
    status: 'completed',
    completed_at: new Date(),
  });

  // If this is a real job screening interview, push the AI score straight to HR / Recruiter
  if (session.mode === 'screening' && session.application_id) {
    const application = await Application.findByPk(session.application_id, {
      include: [
        {
          model: Job,
          as: 'job',
          include: [
            { model: PipelineStage, as: 'pipelineStages' },
            { model: User, as: 'recruiter', attributes: ['id', 'email', 'first_name', 'last_name'] },
          ],
        },
        { model: PipelineStage, as: 'currentStage' },
      ],
    });

    if (application) {
      await application.update({
        ai_interview_score: evaluation.overallScore,
        ai_interview_id: session.id,
      });

      // Automatically advance from Applied -> Screening once AI screening is completed
      if (application.currentStage?.stage_type === 'applied') {
        const screeningStage = application.job?.pipelineStages?.find(
          (s) => s.stage_type === 'screening'
        );
        if (screeningStage) {
          await transitionApplicationStage({
            application,
            targetStageId: screeningStage.id,
            changedByUserId: req.user.id,
            notes: `AI Screening Interview completed (Score: ${evaluation.overallScore}/100)`,
          });
        }
      }

      const recruiter = application.job?.recruiter;
      if (recruiter) {
        await createNotification({
          userId: recruiter.id,
          type: 'ai_screening_completed',
          title: `AI Interview Score Ready: ${evaluation.overallScore}/100`,
          message: `${req.user.first_name} ${req.user.last_name} scored ${evaluation.overallScore}/100 in AI screening for ${application.job.title}. Review and schedule interview!`,
          link: `/recruiter/jobs/${application.job_id}/kanban`,
          metadata: {
            applicationId: application.id,
            aiInterviewId: session.id,
            score: evaluation.overallScore,
          },
        });

        await sendEmail({
          to: recruiter.email,
          subject: `AI Interview Score (${evaluation.overallScore}/100): ${req.user.first_name} ${req.user.last_name}`,
          title: 'Candidate AI Screening Report Ready',
          bodyHtml: `
            <p>Hi ${recruiter.first_name},</p>
            <p><strong>${req.user.first_name} ${req.user.last_name}</strong> completed their first-round AI online screening interview for <strong>${application.job.title}</strong>.</p>
            <ul>
              <li><strong>Overall AI Score:</strong> ${evaluation.overallScore} / 100</li>
              <li><strong>Technical:</strong> ${evaluation.technicalScore}%</li>
              <li><strong>Communication:</strong> ${evaluation.communicationScore}%</li>
              <li><strong>Problem Depth:</strong> ${evaluation.confidenceScore}%</li>
            </ul>
            <p>${evaluation.summary}</p>
            <p>Open the candidate pipeline to review the full transcript and schedule their next interview.</p>
          `,
        });
      }
    }
  }

  await logAudit({
    userId: req.user.id,
    action: session.mode === 'screening' ? 'AI_SCREENING_COMPLETED' : 'AI_MOCK_COMPLETED',
    entityType: 'ai_interview',
    entityId: session.id,
    details: { mode: session.mode, overallScore: evaluation.overallScore },
    req,
  });

  return sendSuccess(res, {
    data: session,
    message:
      session.mode === 'screening'
        ? `AI Screening evaluated (${evaluation.overallScore}/100) and sent to HR!`
        : `Mock interview evaluated (${evaluation.overallScore}/100)!`,
  });
});

module.exports = {
  startAiInterview,
  getMyAiInterviews,
  getAiInterviewById,
  submitAiInterview,
};
