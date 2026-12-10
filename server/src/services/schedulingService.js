const { Op } = require('sequelize');
const { Interview, InterviewParticipant, User } = require('../models');

/**
 * Checks whether any participant (interviewer(s) or candidate) has an overlapping
 * active interview during [startTime, endTime].
 * Two intervals [A_start, A_end) and [B_start, B_end) overlap iff A_start < B_end AND A_end > B_start.
 */
async function detectSchedulingConflicts({
  userIds = [],
  startTime,
  endTime,
  excludeInterviewId = null,
}) {
  if (!userIds.length) return [];

  const interviewWhere = {
    status: { [Op.notIn]: ['cancelled', 'completed'] },
    scheduled_start: { [Op.lt]: new Date(endTime) },
    scheduled_end: { [Op.gt]: new Date(startTime) },
  };

  if (excludeInterviewId) {
    interviewWhere.id = { [Op.ne]: excludeInterviewId };
  }

  const conflictingParticipations = await InterviewParticipant.findAll({
    where: {
      user_id: { [Op.in]: userIds },
      rsvp_status: { [Op.ne]: 'declined' },
    },
    include: [
      {
        model: Interview,
        as: 'interview',
        where: interviewWhere,
        attributes: ['id', 'title', 'scheduled_start', 'scheduled_end', 'status'],
      },
      {
        model: User,
        as: 'user',
        attributes: ['id', 'first_name', 'last_name', 'email'],
      },
    ],
  });

  return conflictingParticipations.map((cp) => ({
    userId: cp.user_id,
    userName: cp.user ? `${cp.user.first_name} ${cp.user.last_name}` : `User #${cp.user_id}`,
    participantRole: cp.participant_role,
    conflictingInterviewId: cp.interview.id,
    conflictingTitle: cp.interview.title,
    scheduledStart: cp.interview.scheduled_start,
    scheduledEnd: cp.interview.scheduled_end,
  }));
}

/**
 * Validates whether a requested interview room link is currently within its active join window:
 * [scheduled_start - 30 min, scheduled_end + 120 min], or status is 'in_progress'.
 */
function isInterviewWithinTimeWindow(interview, now = new Date()) {
  if (!interview) return { allowed: false, reason: 'Interview not found' };
  if (interview.status === 'cancelled') {
    return { allowed: false, reason: 'This interview has been cancelled' };
  }
  if (interview.status === 'completed') {
    return { allowed: false, reason: 'This interview session has already ended' };
  }
  if (interview.status === 'in_progress') {
    return { allowed: true };
  }

  const start = new Date(interview.scheduled_start).getTime();
  const end = new Date(interview.scheduled_end).getTime();
  const current = now.getTime();

  const windowOpen = start - 30 * 60 * 1000;
  const windowClose = end + 120 * 60 * 1000;

  if (current < windowOpen) {
    return {
      allowed: false,
      reason: `Room opens 30 minutes before scheduled start (${new Date(windowOpen).toISOString()})`,
    };
  }
  if (current > windowClose) {
    return { allowed: false, reason: 'Interview time window has expired' };
  }

  return { allowed: true };
}

module.exports = { detectSchedulingConflicts, isInterviewWithinTimeWindow };
