const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { uploadResume } = require('../middleware/uploadMiddleware');
const candidateController = require('../controllers/candidateController');

const router = express.Router();

const profileSchema = z.object({
  headline: z.string().max(200).optional().nullable(),
  summary: z.string().optional().nullable(),
  location: z.string().max(150).optional().nullable(),
  linkedin_url: z.string().max(255).optional().nullable(),
  github_url: z.string().max(255).optional().nullable(),
  portfolio_url: z.string().max(255).optional().nullable(),
  total_experience_years: z.coerce.number().min(0).max(60).optional(),
  expected_salary: z.coerce.number().min(0).optional().nullable(),
  notice_period_days: z.coerce.number().int().min(0).optional().nullable(),
  skills: z
    .array(
      z.union([
        z.string(),
        z.object({
          name: z.string(),
          proficiency: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).optional(),
          years_of_experience: z.coerce.number().min(0).optional(),
        }),
      ])
    )
    .optional(),
});

const educationSchema = z.object({
  institution: z.string().min(2).max(180),
  degree: z.string().min(2).max(120),
  field_of_study: z.string().max(120).optional().nullable(),
  start_year: z.coerce.number().int().min(1950).max(2040).optional().nullable(),
  end_year: z.coerce.number().int().min(1950).max(2040).optional().nullable(),
  grade: z.string().max(40).optional().nullable(),
});

const experienceSchema = z.object({
  company_name: z.string().min(2).max(180),
  title: z.string().min(2).max(150),
  location: z.string().max(120).optional().nullable(),
  start_date: z.string().min(4),
  end_date: z.string().optional().nullable(),
  is_current: z.boolean().optional().default(false),
  description: z.string().optional().nullable(),
});

router.use(authenticate);
router.get('/profile', authorize('candidate'), candidateController.getCandidateProfile);
router.get('/profile/:userId', authorize('recruiter', 'interviewer', 'admin'), candidateController.getCandidateProfile);
router.put('/profile', authorize('candidate'), validate(profileSchema), candidateController.updateCandidateProfile);
router.post('/education', authorize('candidate'), validate(educationSchema), candidateController.addEducation);
router.delete('/education/:id', authorize('candidate'), candidateController.deleteEducation);
router.post('/experience', authorize('candidate'), validate(experienceSchema), candidateController.addExperience);
router.delete('/experience/:id', authorize('candidate'), candidateController.deleteExperience);
router.post('/resumes', authorize('candidate'), uploadResume.single('resume'), candidateController.uploadResume);
router.get('/resumes/:id/download', candidateController.downloadResume);

module.exports = router;
