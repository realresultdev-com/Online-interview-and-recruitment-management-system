const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/authMiddleware');
const profileController = require('../controllers/profileController');

const router = express.Router();

const updateProfileSchema = z.object({
  first_name: z.string().min(1).max(80).optional(),
  last_name: z.string().min(1).max(80).optional(),
  phone: z.string().max(30).optional().nullable(),
  avatar_url: z.string().max(255).optional().nullable(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

router.use(authenticate);
router.get('/', profileController.getProfile);
router.put('/', validate(updateProfileSchema), profileController.updateProfile);
router.post('/change-password', validate(changePasswordSchema), profileController.changePassword);

module.exports = router;
