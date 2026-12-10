const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const adminController = require('../controllers/adminController');

const router = express.Router();

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  first_name: z.string().min(1).max(80),
  last_name: z.string().min(1).max(80),
  phone: z.string().max(30).optional().nullable(),
  roleName: z.enum(['admin', 'recruiter', 'interviewer', 'candidate']),
  company_id: z.coerce.number().int().positive().optional().nullable(),
});

router.use(authenticate);
router.get('/analytics', authorize('admin', 'recruiter'), adminController.getAnalytics);
router.get('/users', authorize('admin'), adminController.listUsers);
router.post('/users', authorize('admin'), validate(createUserSchema), adminController.createUserByAdmin);
router.patch('/users/:id', authorize('admin'), adminController.updateUserStatusOrRole);
router.patch('/companies/:id', authorize('admin'), adminController.updateCompanyStatus);
router.get('/audit-logs', authorize('admin'), adminController.listAuditLogs);

module.exports = router;
