const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const aiInterviewController = require('../controllers/aiInterviewController');

const router = express.Router();

const startSchema = z.object({
  mode: z.enum(['screening', 'mock']).default('mock'),
  application_id: z.coerce.number().int().positive().optional().nullable(),
  role_title: z.string().max(180).optional(),
  topic: z.string().max(120).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional().default('medium'),
  question_count: z.coerce.number().int().min(3).max(8).optional().default(5),
});

const submitSchema = z.object({
  answers: z.record(z.string(), z.string()),
});

router.use(authenticate);
router.post('/start', authorize('candidate'), validate(startSchema), aiInterviewController.startAiInterview);
router.get('/mine', authorize('candidate'), aiInterviewController.getMyAiInterviews);
router.get('/:id', aiInterviewController.getAiInterviewById);
router.post('/:id/submit', authorize('candidate'), validate(submitSchema), aiInterviewController.submitAiInterview);

module.exports = router;
