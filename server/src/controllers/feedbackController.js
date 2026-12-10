const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { Interview, InterviewParticipant, InterviewFeedback, Application, User } = require('../models');
const { createNotification } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');

const submitFeedback = asyncHandler(async (req, res) => {
  const {
    interview_id,
    technical_rating,
    communication_rating,
    problem_solving_rating,
    culture_fit_rating,
    strengths,
    concerns,
    recommendation,
    private_notes,
  } = req.body;

  const interview = await Interview.findByPk(interview_id, {
    include: [
      { model: InterviewParticipant, as: 'participants' },
      { model: Application, as: 'application' },
    ],
  });
  if (!interview) throw new ApiError(404, 'Interview not found');

  const isAssigned = interview.participants.some(
    (p) => p.user_id === req.user.id && ['interviewer', 'observer'].includes(p.participant_role)
  );
  if (!isAssigned && !['admin', 'recruiter'].includes(req.user.role)) {
    throw new ApiError(403, 'You are not an assigned interviewer for this session');
  }

  const overall_rating =
    Math.round(
      ((Number(technical_rating) +
        Number(communication_rating) +
        Number(problem_solving_rating) +
        Number(culture_fit_rating)) /
        4) *
        100
    ) / 100;

  const [feedback, created] = await InterviewFeedback.findOrCreate({
    where: { interview_id, interviewer_id: req.user.id },
    defaults: {
      technical_rating,
      communication_rating,
      problem_solving_rating,
      culture_fit_rating,
      overall_rating,
      strengths,
      concerns,
      recommendation,
      private_notes,
      submitted_at: new Date(),
    },
  });

  if (!created) {
    await feedback.update({
      technical_rating,
      communication_rating,
      problem_solving_rating,
      culture_fit_rating,
      overall_rating,
      strengths,
      concerns,
      recommendation,
      private_notes,
      submitted_at: new Date(),
    });
  }

  await createNotification({
    userId: interview.scheduled_by,
    type: 'feedback_submitted',
    title: 'Interview Feedback Submitted',
    message: `${req.user.first_name} submitted feedback (${recommendation.replace('_', ' ')}) for "${interview.title}".`,
    link: `/recruiter/applications/${interview.application_id}/scorecard`,
  });

  await logAudit({
    userId: req.user.id,
    action: 'FEEDBACK_SUBMITTED',
    entityType: 'interview_feedback',
    entityId: feedback.id,
    details: { interview_id, recommendation, overall_rating },
    req,
  });

  return sendSuccess(res, {
    statusCode: created ? 201 : 200,
    data: feedback,
    message: 'Interview feedback saved successfully',
  });
});

const getApplicationScorecard = asyncHandler(async (req, res) => {
  const applicationId = Number(req.params.applicationId);
  const interviews = await Interview.findAll({
    where: { application_id: applicationId },
    include: [
      {
        model: InterviewFeedback,
        as: 'feedbacks',
        include: [{ model: User, as: 'interviewer', attributes: ['id', 'first_name', 'last_name', 'email'] }],
      },
    ],
    order: [['scheduled_start', 'ASC']],
  });

  const allFeedbacks = interviews.flatMap((iv) => iv.feedbacks || []);
  const count = allFeedbacks.length;

  const averages =
    count > 0
      ? {
          technical: Math.round((allFeedbacks.reduce((s, f) => s + f.technical_rating, 0) / count) * 100) / 100,
          communication:
            Math.round((allFeedbacks.reduce((s, f) => s + f.communication_rating, 0) / count) * 100) / 100,
          problemSolving:
            Math.round((allFeedbacks.reduce((s, f) => s + f.problem_solving_rating, 0) / count) * 100) / 100,
          cultureFit:
            Math.round((allFeedbacks.reduce((s, f) => s + f.culture_fit_rating, 0) / count) * 100) / 100,
          overall: Math.round((allFeedbacks.reduce((s, f) => s + Number(f.overall_rating), 0) / count) * 100) / 100,
        }
      : null;

  const recommendations = {
    strong_hire: allFeedbacks.filter((f) => f.recommendation === 'strong_hire').length,
    hire: allFeedbacks.filter((f) => f.recommendation === 'hire').length,
    no_hire: allFeedbacks.filter((f) => f.recommendation === 'no_hire').length,
  };

  return sendSuccess(res, {
    data: {
      applicationId,
      totalEvaluations: count,
      averages,
      recommendations,
      rounds: interviews,
    },
  });
});

module.exports = { submitFeedback, getApplicationScorecard };
