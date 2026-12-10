const { v4: uuidv4 } = require('uuid');
const { Op } = require('sequelize');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { detectSchedulingConflicts, isInterviewWithinTimeWindow } = require('../services/schedulingService');
const { generateInterviewIcs } = require('../utils/icsGenerator');
const { sendInterviewInviteEmail } = require('../services/emailService');
const { createNotification } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');
const {
  Interview,
  InterviewParticipant,
  InterviewerAvailability,
  InterviewFeedback,
  Application,
  Job,
  Company,
  User,
  Resume,
  CandidateProfile,
} = require('../models');

const listInterviews = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, {
    defaultLimit: 20,
    allowedSortFields: ['scheduled_start', 'created_at'],
  });

  const where = {};
  if (req.query.status) where.status = req.query.status;

  let participantInterviewIds = null;
  if (req.user.role === 'candidate' || req.user.role === 'interviewer') {
    const parts = await InterviewParticipant.findAll({
      where: { user_id: req.user.id },
      attributes: ['interview_id'],
    });
    participantInterviewIds = parts.map((p) => p.interview_id);
    where.id = { [Op.in]: participantInterviewIds.length ? participantInterviewIds : [-1] };
  }

  const jobInclude = {
    model: Job,
    as: 'job',
    attributes: ['id', 'title', 'company_id'],
    include: [{ model: Company, as: 'company', attributes: ['id', 'name'] }],
  };

  if (req.user.role === 'recruiter' && req.user.company_id) {
    jobInclude.where = { company_id: req.user.company_id };
  }

  const { count, rows } = await Interview.findAndCountAll({
    where,
    limit,
    offset,
    distinct: true,
    order: [['scheduled_start', 'ASC']],
    include: [
      {
        model: Application,
        as: 'application',
        required: req.user.role === 'recruiter',
        include: [
          jobInclude,
          { model: User, as: 'candidate', attributes: ['id', 'first_name', 'last_name', 'email'] },
        ],
      },
      {
        model: InterviewParticipant,
        as: 'participants',
        include: [{ model: User, as: 'user', attributes: ['id', 'first_name', 'last_name', 'email'] }],
      },
      { model: InterviewFeedback, as: 'feedbacks', attributes: ['id', 'interviewer_id', 'overall_rating', 'recommendation'] },
    ],
  });

  return sendSuccess(res, {
    data: { items: rows, pagination: buildPaginationMeta(count, page, limit) },
  });
});

const scheduleInterview = asyncHandler(async (req, res) => {
  const {
    application_id,
    interviewer_ids,
    round_type,
    title,
    scheduled_start,
    duration_minutes,
    mode,
    fallback_link,
    location_address,
  } = req.body;

  const application = await Application.findByPk(application_id, {
    include: [
      { model: Job, as: 'job', include: [{ model: Company, as: 'company' }] },
      { model: User, as: 'candidate' },
    ],
  });
  if (!application) throw new ApiError(404, 'Application not found');

  if (req.user.role === 'recruiter' && application.job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'Access denied');
  }

  const start = new Date(scheduled_start);
  const duration = Number(duration_minutes) || 60;
  const end = new Date(start.getTime() + duration * 60000);

  if (Number.isNaN(start.getTime())) {
    throw new ApiError(400, 'Invalid scheduled_start date');
  }

  const allUserIds = Array.from(new Set([...interviewer_ids.map(Number), application.candidate_id]));
  const conflicts = await detectSchedulingConflicts({
    userIds: allUserIds,
    startTime: start,
    endTime: end,
  });

  if (conflicts.length > 0) {
    throw new ApiError(409, 'Scheduling conflict detected for one or more participants', conflicts);
  }

  const roomToken = `room-${uuidv4()}`;
  const interview = await Interview.create({
    application_id,
    scheduled_by: req.user.id,
    round_type: round_type || 'technical',
    title: title || `${round_type || 'Technical'} Interview - ${application.job.title}`,
    scheduled_start: start,
    scheduled_end: end,
    duration_minutes: duration,
    mode: mode || 'video',
    room_token: roomToken,
    fallback_link: fallback_link || null,
    location_address: location_address || null,
    status: 'scheduled',
    shared_code: '// Shared live coding pad ready\n',
  });

  const participantRecords = [
    ...interviewer_ids.map((uid) => ({
      interview_id: interview.id,
      user_id: Number(uid),
      participant_role: 'interviewer',
      rsvp_status: 'accepted',
    })),
    {
      interview_id: interview.id,
      user_id: application.candidate_id,
      participant_role: 'candidate',
      rsvp_status: 'pending',
    },
  ];
  await InterviewParticipant.bulkCreate(participantRecords);

  const participantUsers = await User.findAll({
    where: { id: { [Op.in]: allUserIds } },
    attributes: ['id', 'first_name', 'last_name', 'email'],
  });

  const icsContent = generateInterviewIcs({
    uid: roomToken,
    title: interview.title,
    description: `Interview for ${application.job.title} at ${application.job.company.name}`,
    location: mode === 'onsite' ? location_address : `${process.env.CLIENT_URL || 'http://localhost:5173'}/interviews/room/${roomToken}`,
    startDate: start,
    endDate: end,
    organizerEmail: req.user.email,
    organizerName: `${req.user.first_name} ${req.user.last_name}`,
    attendees: participantUsers.map((u) => ({
      name: `${u.first_name} ${u.last_name}`,
      email: u.email,
    })),
  });

  for (const recipient of participantUsers) {
    await createNotification({
      userId: recipient.id,
      type: 'interview_scheduled',
      title: 'New Interview Scheduled',
      message: `"${interview.title}" scheduled for ${start.toUTCString()}.`,
      link: `/interviews/room/${roomToken}`,
    });
    await sendInterviewInviteEmail({
      recipient,
      interview,
      jobTitle: application.job.title,
      icsContent,
    });
  }

  await logAudit({
    userId: req.user.id,
    action: 'INTERVIEW_SCHEDULED',
    entityType: 'interview',
    entityId: interview.id,
    details: { application_id, scheduled_start: start },
    req,
  });

  return sendSuccess(res, { statusCode: 201, data: interview, message: 'Interview scheduled successfully' });
});

const respondToInterview = asyncHandler(async (req, res) => {
  const { action, reschedule_reason, reschedule_preferred_time } = req.body;
  const interview = await Interview.findByPk(req.params.id, {
    include: [{ model: InterviewParticipant, as: 'participants' }],
  });
  if (!interview) throw new ApiError(404, 'Interview not found');

  const participant = interview.participants.find((p) => p.user_id === req.user.id);
  if (!participant && req.user.role === 'candidate') {
    throw new ApiError(403, 'You are not a participant of this interview');
  }

  if (action === 'confirm') {
    if (participant) await participant.update({ rsvp_status: 'accepted' });
    await interview.update({ status: 'confirmed' });
    await createNotification({
      userId: interview.scheduled_by,
      type: 'interview_confirmed',
      title: 'Interview Confirmed',
      message: `${req.user.first_name} confirmed "${interview.title}".`,
      link: '/interviews/schedule',
    });
  } else if (action === 'request_reschedule') {
    if (participant) await participant.update({ rsvp_status: 'declined' });
    await interview.update({
      status: 'reschedule_requested',
      reschedule_reason: reschedule_reason || 'Requested another slot',
      reschedule_preferred_time: reschedule_preferred_time || null,
    });
    await createNotification({
      userId: interview.scheduled_by,
      type: 'reschedule_requested',
      title: 'Reschedule Requested',
      message: `${req.user.first_name} requested to reschedule "${interview.title}".`,
      link: '/interviews/schedule',
    });
  }

  return sendSuccess(res, { data: interview, message: 'Interview response recorded' });
});

const rescheduleOrCancelInterview = asyncHandler(async (req, res) => {
  const { scheduled_start, duration_minutes, status, notes } = req.body;
  const interview = await Interview.findByPk(req.params.id, {
    include: [
      { model: InterviewParticipant, as: 'participants', include: [{ model: User, as: 'user' }] },
      { model: Application, as: 'application', include: [{ model: Job, as: 'job' }] },
    ],
  });
  if (!interview) throw new ApiError(404, 'Interview not found');

  if (status === 'cancelled') {
    await interview.update({ status: 'cancelled' });
    for (const p of interview.participants) {
      if (!p.user) continue;
      await createNotification({
        userId: p.user.id,
        type: 'interview_cancelled',
        title: 'Interview Cancelled',
        message: `"${interview.title}" has been cancelled. ${notes || ''}`,
        link: '/interviews/schedule',
      });
    }
    return sendSuccess(res, { data: interview, message: 'Interview cancelled' });
  }

  if (scheduled_start) {
    const start = new Date(scheduled_start);
    const duration = Number(duration_minutes) || interview.duration_minutes;
    const end = new Date(start.getTime() + duration * 60000);
    const userIds = interview.participants.map((p) => p.user_id);

    const conflicts = await detectSchedulingConflicts({
      userIds,
      startTime: start,
      endTime: end,
      excludeInterviewId: interview.id,
    });
    if (conflicts.length > 0) {
      throw new ApiError(409, 'Scheduling conflict detected', conflicts);
    }

    await interview.update({
      scheduled_start: start,
      scheduled_end: end,
      duration_minutes: duration,
      status: 'rescheduled',
      reminder_24h_sent: false,
      reminder_1h_sent: false,
    });

    for (const p of interview.participants) {
      if (!p.user) continue;
      await createNotification({
        userId: p.user.id,
        type: 'interview_rescheduled',
        title: 'Interview Rescheduled',
        message: `"${interview.title}" moved to ${start.toUTCString()}.`,
        link: `/interviews/room/${interview.room_token}`,
      });
      await sendInterviewInviteEmail({
        recipient: p.user,
        interview,
        jobTitle: interview.application?.job?.title || 'Interview',
      });
    }
  }

  return sendSuccess(res, { data: interview, message: 'Interview updated' });
});

const getInterviewRoomByToken = asyncHandler(async (req, res) => {
  const interview = await Interview.findOne({
    where: { room_token: req.params.token },
    include: [
      {
        model: Application,
        as: 'application',
        include: [
          { model: Job, as: 'job', include: [{ model: Company, as: 'company' }] },
          {
            model: User,
            as: 'candidate',
            attributes: ['id', 'first_name', 'last_name', 'email'],
            include: [{ model: CandidateProfile, as: 'candidateProfile' }],
          },
          { model: Resume, as: 'resume' },
        ],
      },
      {
        model: InterviewParticipant,
        as: 'participants',
        include: [{ model: User, as: 'user', attributes: ['id', 'first_name', 'last_name', 'email'] }],
      },
    ],
  });

  if (!interview) throw new ApiError(404, 'Interview room not found');

  const isParticipant = interview.participants.some((p) => p.user_id === req.user.id);
  const isCompanyRecruiter =
    req.user.role === 'recruiter' && interview.application?.job?.company_id === req.user.company_id;
  if (!isParticipant && !isCompanyRecruiter && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to join this interview room');
  }

  const windowCheck = isInterviewWithinTimeWindow(interview);
  // Allow recruiters/interviewers/admins to inspect or start early if needed, enforce strict window for candidates unless in_progress
  if (!windowCheck.allowed && req.user.role === 'candidate') {
    throw new ApiError(403, windowCheck.reason);
  }

  if (interview.status === 'scheduled' || interview.status === 'confirmed' || interview.status === 'rescheduled') {
    await interview.update({
      status: 'in_progress',
      started_at: interview.started_at || new Date(),
    });
  }

  const payload = interview.toJSON();
  // Never expose interviewer private notes to candidate
  if (req.user.role === 'candidate') {
    delete payload.private_notes;
  }

  return sendSuccess(res, { data: payload });
});

const updatePrivateNotes = asyncHandler(async (req, res) => {
  const interview = await Interview.findByPk(req.params.id);
  if (!interview) throw new ApiError(404, 'Interview not found');
  await interview.update({ private_notes: req.body.private_notes });
  return sendSuccess(res, { data: { private_notes: interview.private_notes }, message: 'Private notes saved' });
});

const completeInterviewSession = asyncHandler(async (req, res) => {
  const interview = await Interview.findByPk(req.params.id);
  if (!interview) throw new ApiError(404, 'Interview not found');

  const now = new Date();
  const startedAt = interview.started_at ? new Date(interview.started_at) : new Date(interview.scheduled_start);
  const durationSeconds = Math.max(0, Math.round((now.getTime() - startedAt.getTime()) / 1000));

  await interview.update({
    status: 'completed',
    ended_at: now,
    actual_duration_seconds: durationSeconds,
  });

  return sendSuccess(res, { data: interview, message: 'Interview session marked completed' });
});

const getAvailability = asyncHandler(async (req, res) => {
  const targetId = req.query.interviewer_id ? Number(req.query.interviewer_id) : req.user.id;
  const slots = await InterviewerAvailability.findAll({
    where: { interviewer_id: targetId },
    order: [['day_of_week', 'ASC'], ['start_time', 'ASC']],
  });
  return sendSuccess(res, { data: slots });
});

const saveAvailability = asyncHandler(async (req, res) => {
  const slot = await InterviewerAvailability.create({
    interviewer_id: req.user.id,
    ...req.body,
  });
  return sendSuccess(res, { statusCode: 201, data: slot, message: 'Availability slot added' });
});

const deleteAvailability = asyncHandler(async (req, res) => {
  const slot = await InterviewerAvailability.findOne({
    where: { id: req.params.id, interviewer_id: req.user.id },
  });
  if (!slot) throw new ApiError(404, 'Slot not found');
  await slot.destroy();
  return sendSuccess(res, { message: 'Availability slot deleted' });
});

module.exports = {
  listInterviews,
  scheduleInterview,
  respondToInterview,
  rescheduleOrCancelInterview,
  getInterviewRoomByToken,
  updatePrivateNotes,
  completeInterviewSession,
  getAvailability,
  saveAvailability,
  deleteAvailability,
};
