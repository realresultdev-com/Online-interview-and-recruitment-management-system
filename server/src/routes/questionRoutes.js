const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const questionController = require('../controllers/questionController');

const router = express.Router();

const questionSchema = z.object({
  title: z.string().min(3).max(220),
  description: z.string().min(5),
  category: z.enum(['coding', 'mcq', 'system_design', 'behavioral']).default('coding'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  skill_tag: z.string().max(80).optional().nullable(),
  options: z.array(z.object({ id: z.string(), text: z.string() })).optional().nullable(),
  correct_answer: z.string().max(255).optional().nullable(),
  starter_code: z.string().optional().nullable(),
  language: z.string().max(30).optional().default('javascript'),
});

router.use(authenticate, authorize('recruiter', 'interviewer', 'admin'));
router.get('/', questionController.listQuestions);
router.post('/', validate(questionSchema), questionController.createQuestion);
router.put('/:id', validate(questionSchema.partial()), questionController.updateQuestion);
router.delete('/:id', questionController.deleteQuestion);

module.exports = router;
