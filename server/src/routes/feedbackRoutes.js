const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const feedbackController = require('../controllers/feedbackController');

const router = express.Router();

const feedbackSchema = z.object({
  interview_id: z.coerce.number().int().positive(),
  technical_rating: z.coerce.number().int().min(1).max(5),
  communication_rating: z.coerce.number().int().min(1).max(5),
  problem_solving_rating: z.coerce.number().int().min(1).max(5),
  culture_fit_rating: z.coerce.number().int().min(1).max(5),
  strengths: z.string().min(5),
  concerns: z.string().optional().nullable(),
  recommendation: z.enum(['strong_hire', 'hire', 'no_hire']),
  private_notes: z.string().optional().nullable(),
});

router.use(authenticate);
router.post('/', authorize('interviewer', 'recruiter', 'admin'), validate(feedbackSchema), feedbackController.submitFeedback);
router.get('/application/:applicationId/scorecard', authorize('recruiter', 'interviewer', 'admin'), feedbackController.getApplicationScorecard);

module.exports = router;
