const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const interviewController = require('../controllers/interviewController');

const router = express.Router();

const scheduleSchema = z.object({
  application_id: z.coerce.number().int().positive(),
  interviewer_ids: z.array(z.coerce.number().int().positive()).min(1),
  round_type: z.enum(['screening', 'technical', 'hr', 'managerial']).default('technical'),
  title: z.string().min(3).max(180).optional(),
  scheduled_start: z.string().min(10),
  duration_minutes: z.coerce.number().int().min(15).max(240).default(60),
  mode: z.enum(['video', 'phone', 'onsite']).default('video'),
  fallback_link: z.string().max(255).optional().nullable(),
  location_address: z.string().max(255).optional().nullable(),
});

const respondSchema = z.object({
  action: z.enum(['confirm', 'request_reschedule']),
  reschedule_reason: z.string().max(1000).optional().nullable(),
  reschedule_preferred_time: z.string().optional().nullable(),
});

const rescheduleSchema = z.object({
  scheduled_start: z.string().optional(),
  duration_minutes: z.coerce.number().int().min(15).max(240).optional(),
  status: z.enum(['rescheduled', 'cancelled']).optional(),
  notes: z.string().optional(),
});

const availabilitySchema = z.object({
  day_of_week: z.coerce.number().int().min(0).max(6).optional().nullable(),
  specific_date: z.string().optional().nullable(),
  start_time: z.string().regex(/^\d{2}:\d{2}$/),
  end_time: z.string().regex(/^\d{2}:\d{2}$/),
  is_recurring: z.boolean().optional().default(true),
  timezone: z.string().max(60).optional().default('UTC'),
});

router.use(authenticate);
router.get('/availability', interviewController.getAvailability);
router.post('/availability', authorize('interviewer', 'recruiter', 'admin'), validate(availabilitySchema), interviewController.saveAvailability);
router.delete('/availability/:id', authorize('interviewer', 'recruiter', 'admin'), interviewController.deleteAvailability);

router.get('/', interviewController.listInterviews);
router.post('/', authorize('recruiter', 'admin'), validate(scheduleSchema), interviewController.scheduleInterview);
router.get('/room/:token', interviewController.getInterviewRoomByToken);
router.patch('/:id/respond', validate(respondSchema), interviewController.respondToInterview);
router.patch('/:id', authorize('recruiter', 'admin'), validate(rescheduleSchema), interviewController.rescheduleOrCancelInterview);
router.patch('/:id/notes', authorize('interviewer', 'recruiter', 'admin'), interviewController.updatePrivateNotes);
router.post('/:id/complete', authorize('interviewer', 'recruiter', 'admin'), interviewController.completeInterviewSession);

module.exports = router;
