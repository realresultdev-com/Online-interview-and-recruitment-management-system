const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { uploadLogo } = require('../middleware/uploadMiddleware');
const companyController = require('../controllers/companyController');

const router = express.Router();

const companySchema = z.object({
  name: z.string().min(2).max(150),
  website: z.string().max(255).optional().nullable(),
  industry: z.string().max(100).optional().nullable(),
  size: z.string().max(50).optional().nullable(),
  location: z.string().max(150).optional().nullable(),
  description: z.string().optional().nullable(),
});

router.get('/', authenticate, authorize('admin'), companyController.listCompanies);
router.get('/me', authenticate, authorize('recruiter', 'interviewer', 'admin'), companyController.getMyCompany);
router.put('/me', authenticate, authorize('recruiter', 'admin'), validate(companySchema), companyController.createOrUpdateMyCompany);
router.post('/me/logo', authenticate, authorize('recruiter', 'admin'), uploadLogo.single('logo'), companyController.uploadCompanyLogo);
router.get('/team', authenticate, authorize('recruiter', 'interviewer', 'admin'), companyController.getCompanyTeam);

module.exports = router;
