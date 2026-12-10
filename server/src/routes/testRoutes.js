const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const testController = require('../controllers/testController');

const router = express.Router();

const createTestSchema = z.object({
  job_id: z.coerce.number().int().positive(),
  title: z.string().min(3).max(180),
  description: z.string().optional().nullable(),
  duration_minutes: z.coerce.number().int().min(5).max(180).default(30),
  passing_score: z.coerce.number().int().min(1).max(100).default(60),
  questions: z
    .array(
      z.object({
        question_id: z.coerce.number().int().positive(),
        points: z.coerce.number().int().min(1).default(10),
      })
    )
    .min(1),
});

router.use(authenticate);
router.get('/', testController.listTests);
router.post('/', authorize('recruiter', 'admin'), validate(createTestSchema), testController.createTest);
router.post('/:id/start', authorize('candidate'), testController.startTestAttempt);
router.post('/attempts/:attemptId/tab-switch', authorize('candidate'), testController.recordTabSwitch);
router.post('/attempts/:attemptId/submit', authorize('candidate'), testController.submitTestAttempt);

module.exports = router;
