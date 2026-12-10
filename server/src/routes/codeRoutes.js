const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/authMiddleware');
const codeController = require('../controllers/codeController');

const router = express.Router();

const executeSchema = z.object({
  language: z.enum(['javascript', 'python', 'java', 'cpp']),
  code: z.string().min(1).max(50000),
  stdin: z.string().max(10000).optional().default(''),
});

router.post('/execute', authenticate, validate(executeSchema), codeController.runCode);

module.exports = router;
