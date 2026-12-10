const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { Test, TestQuestion, TestAttempt, Question, Job, Application } = require('../models');

const listTests = asyncHandler(async (req, res) => {
  const where = {};
  if (req.query.job_id) where.job_id = Number(req.query.job_id);
  const tests = await Test.findAll({
    where,
    include: [
      { model: Job, as: 'job', attributes: ['id', 'title', 'company_id'] },
      { model: TestQuestion, as: 'testQuestions', include: [{ model: Question, as: 'question' }] },
    ],
    order: [['created_at', 'DESC']],
  });
  return sendSuccess(res, { data: tests });
});

const createTest = asyncHandler(async (req, res) => {
  const { job_id, title, description, duration_minutes, passing_score, questions } = req.body;
  const job = await Job.findByPk(job_id);
  if (!job) throw new ApiError(404, 'Job not found');
  if (req.user.role === 'recruiter' && job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'Access denied');
  }

  const test = await Test.create({
    job_id,
    created_by: req.user.id,
    title,
    description,
    duration_minutes: duration_minutes || 30,
    passing_score: passing_score || 60,
  });

  if (Array.isArray(questions) && questions.length > 0) {
    await TestQuestion.bulkCreate(
      questions.map((q, idx) => ({
        test_id: test.id,
        question_id: q.question_id,
        question_order: idx + 1,
        points: q.points || 10,
      }))
    );
  }

  return sendSuccess(res, { statusCode: 201, data: test, message: 'Assessment test created' });
});

const startTestAttempt = asyncHandler(async (req, res) => {
  const { application_id } = req.body;
  const test = await Test.findByPk(req.params.id, {
    include: [
      {
        model: TestQuestion,
        as: 'testQuestions',
        include: [
          {
            model: Question,
            as: 'question',
            attributes: ['id', 'title', 'description', 'category', 'difficulty', 'options'],
          },
        ],
      },
    ],
  });
  if (!test || !test.is_active) throw new ApiError(404, 'Assessment test not found or inactive');

  const application = await Application.findOne({
    where: { id: application_id, candidate_id: req.user.id, job_id: test.job_id },
  });
  if (!application) throw new ApiError(403, 'Valid job application required to start this test');

  const existing = await TestAttempt.findOne({
    where: { test_id: test.id, application_id: application.id },
  });

  if (existing && existing.status === 'submitted') {
    throw new ApiError(409, 'Single attempt limit reached. You have already submitted this test.');
  }

  const attempt =
    existing ||
    (await TestAttempt.create({
      test_id: test.id,
      application_id: application.id,
      candidate_id: req.user.id,
      started_at: new Date(),
      status: 'in_progress',
    }));

  const sortedQuestions = [...(test.testQuestions || [])].sort(
    (a, b) => a.question_order - b.question_order
  );

  return sendSuccess(res, {
    data: {
      attempt,
      test: {
        id: test.id,
        title: test.title,
        description: test.description,
        duration_minutes: test.duration_minutes,
        passing_score: test.passing_score,
        questions: sortedQuestions.map((tq) => ({
          id: tq.question.id,
          points: tq.points,
          title: tq.question.title,
          description: tq.question.description,
          options: tq.question.options,
        })),
      },
    },
  });
});

const recordTabSwitch = asyncHandler(async (req, res) => {
  const attempt = await TestAttempt.findOne({
    where: { id: req.params.attemptId, candidate_id: req.user.id, status: 'in_progress' },
  });
  if (!attempt) throw new ApiError(404, 'Active test attempt not found');
  await attempt.update({ tab_switch_count: attempt.tab_switch_count + 1 });
  return sendSuccess(res, { data: { tab_switch_count: attempt.tab_switch_count } });
});

const submitTestAttempt = asyncHandler(async (req, res) => {
  const { answers = {}, tab_switch_count } = req.body;
  const attempt = await TestAttempt.findOne({
    where: { id: req.params.attemptId, candidate_id: req.user.id },
  });
  if (!attempt) throw new ApiError(404, 'Test attempt not found');
  if (attempt.status === 'submitted') {
    throw new ApiError(409, 'Test has already been submitted');
  }

  const test = await Test.findByPk(attempt.test_id, {
    include: [{ model: TestQuestion, as: 'testQuestions', include: [{ model: Question, as: 'question' }] }],
  });

  let score = 0;
  let maxScore = 0;
  for (const tq of test.testQuestions) {
    maxScore += tq.points;
    const submittedAnswer = answers[String(tq.question_id)];
    if (
      submittedAnswer &&
      tq.question?.correct_answer &&
      String(submittedAnswer).trim().toUpperCase() === String(tq.question.correct_answer).trim().toUpperCase()
    ) {
      score += tq.points;
    }
  }

  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 10000) / 100 : 0;
  const passed = percentage >= test.passing_score;

  await attempt.update({
    answers,
    score,
    max_score: maxScore,
    percentage,
    passed,
    tab_switch_count:
      typeof tab_switch_count === 'number' ? Math.max(attempt.tab_switch_count, tab_switch_count) : attempt.tab_switch_count,
    submitted_at: new Date(),
    status: 'submitted',
  });

  return sendSuccess(res, {
    data: attempt,
    message: passed ? 'Assessment submitted and passed!' : 'Assessment submitted',
  });
});

module.exports = {
  listTests,
  createTest,
  startTestAttempt,
  recordTabSwitch,
  submitTestAttempt,
};
