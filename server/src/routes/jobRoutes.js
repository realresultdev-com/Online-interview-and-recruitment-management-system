const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, optionalAuth, authorize } = require('../middleware/authMiddleware');
const jobController = require('../controllers/jobController');

const router = express.Router();

const jobSchema = z.object({
  title: z.string().min(3).max(180),
  description: z.string().min(10),
  requirements: z.string().optional().nullable(),
  experience_min: z.coerce.number().min(0).max(50).optional().default(0),
  experience_max: z.coerce.number().min(0).max(50).optional().default(5),
  location: z.string().min(2).max(150),
  job_type: z.enum(['full-time', 'intern', 'contract', 'part-time']).optional().default('full-time'),
  work_mode: z.enum(['onsite', 'remote', 'hybrid']).optional().default('hybrid'),
  salary_min: z.coerce.number().min(0).optional().nullable(),
  salary_max: z.coerce.number().min(0).optional().nullable(),
  salary_currency: z.string().max(10).optional().default('USD'),
  openings: z.coerce.number().int().min(1).optional().default(1),
  deadline: z.string().optional().nullable(),
  status: z.enum(['draft', 'open', 'closed']).optional().default('open'),
  skills: z
    .array(
      z.union([
        z.string(),
        z.object({ name: z.string(), is_required: z.boolean().optional() }),
      ])
    )
    .optional(),
  pipeline_stages: z
    .array(
      z.object({
        id: z.number().optional(),
        name: z.string().min(1).max(80),
        slug: z.string().optional(),
        stage_type: z
          .enum(['applied', 'screening', 'technical', 'hr', 'offer', 'hired', 'rejected', 'custom'])
          .optional(),
      })
    )
    .optional(),
});

router.get('/skills', jobController.listSkills);
router.get('/', optionalAuth, jobController.listJobs);
router.get('/:id', optionalAuth, jobController.getJobById);
router.post('/', authenticate, authorize('recruiter', 'admin'), validate(jobSchema), jobController.createJob);
router.put('/:id', authenticate, authorize('recruiter', 'admin'), validate(jobSchema.partial()), jobController.updateJob);
router.delete('/:id', authenticate, authorize('recruiter', 'admin'), jobController.deleteJob);

module.exports = router;
