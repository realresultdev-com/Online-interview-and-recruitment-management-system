const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const applicationController = require('../controllers/applicationController');

const router = express.Router();

const applySchema = z.object({
  job_id: z.coerce.number().int().positive(),
  resume_id: z.coerce.number().int().positive().optional().nullable(),
  cover_note: z.string().max(3000).optional().nullable(),
});

const stageMoveSchema = z.object({
  stage_id: z.coerce.number().int().positive(),
  notes: z.string().max(1000).optional().nullable(),
  rejection_reason: z.string().max(1000).optional().nullable(),
});

const bulkMoveSchema = z.object({
  application_ids: z.array(z.coerce.number().int().positive()).min(1),
  stage_id: z.coerce.number().int().positive(),
  notes: z.string().max(1000).optional().nullable(),
  rejection_reason: z.string().max(1000).optional().nullable(),
});

const notesSchema = z.object({
  internal_notes: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
});

router.use(authenticate);
router.post('/', authorize('candidate'), validate(applySchema), applicationController.applyToJob);
router.get('/mine', authorize('candidate'), applicationController.getMyApplications);
router.get('/job/:jobId', authorize('recruiter', 'admin', 'interviewer'), applicationController.getJobApplications);
router.get('/job/:jobId/export', authorize('recruiter', 'admin'), applicationController.exportApplicationsCsv);
router.patch('/bulk-stage', authorize('recruiter', 'admin'), validate(bulkMoveSchema), applicationController.bulkUpdateApplications);
router.get('/:id', applicationController.getApplicationById);
router.patch('/:id/stage', authorize('recruiter', 'admin'), validate(stageMoveSchema), applicationController.updateApplicationStage);
router.patch('/:id/notes', authorize('recruiter', 'admin'), validate(notesSchema), applicationController.updateApplicationNotes);

module.exports = router;
