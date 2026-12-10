const cron = require('node-cron');
const { Op } = require('sequelize');
const { Interview, InterviewParticipant, Application, Job, User } = require('../models');
const { sendInterviewInviteEmail } = require('./emailService');
const { createNotification } = require('./notificationService');
const logger = require('../config/logger');

let cronTask = null;

/**
 * Checks upcoming interviews every 5 minutes and sends 24-hour and 1-hour reminders
 * (email + in-app notification) exactly once per window.
 */
async function processInterviewReminders() {
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const in1h = new Date(now.getTime() + 60 * 60 * 1000);

  const interviews24h = await Interview.findAll({
    where: {
      status: { [Op.in]: ['scheduled', 'confirmed', 'rescheduled'] },
      reminder_24h_sent: false,
      scheduled_start: { [Op.gt]: now, [Op.lte]: in24h },
    },
    include: [
      {
        model: Application,
        as: 'application',
        include: [{ model: Job, as: 'job', attributes: ['id', 'title'] }],
      },
      {
        model: InterviewParticipant,
        as: 'participants',
        include: [{ model: User, as: 'user', attributes: ['id', 'email', 'first_name', 'last_name'] }],
      },
    ],
  });

  for (const interview of interviews24h) {
    const jobTitle = interview.application?.job?.title || 'Interview';
    for (const p of interview.participants || []) {
      if (!p.user) continue;
      await createNotification({
        userId: p.user.id,
        type: 'interview_reminder',
        title: 'Interview Reminder (Within 24 Hours)',
        message: `Reminder: "${interview.title}" starts at ${new Date(interview.scheduled_start).toUTCString()}.`,
        link: `/interviews/room/${interview.room_token}`,
      });
      await sendInterviewInviteEmail({
        recipient: p.user,
        interview,
        jobTitle,
        isReminder: true,
        reminderLabel: '24h',
      });
    }
    await interview.update({ reminder_24h_sent: true });
  }

  const interviews1h = await Interview.findAll({
    where: {
      status: { [Op.in]: ['scheduled', 'confirmed', 'rescheduled'] },
      reminder_1h_sent: false,
      scheduled_start: { [Op.gt]: now, [Op.lte]: in1h },
    },
    include: [
      {
        model: Application,
        as: 'application',
        include: [{ model: Job, as: 'job', attributes: ['id', 'title'] }],
      },
      {
        model: InterviewParticipant,
        as: 'participants',
        include: [{ model: User, as: 'user', attributes: ['id', 'email', 'first_name', 'last_name'] }],
      },
    ],
  });

  for (const interview of interviews1h) {
    const jobTitle = interview.application?.job?.title || 'Interview';
    for (const p of interview.participants || []) {
      if (!p.user) continue;
      await createNotification({
        userId: p.user.id,
        type: 'interview_reminder',
        title: 'Interview Starting Within 1 Hour',
        message: `Your interview "${interview.title}" starts soon! Join link is ready.`,
        link: `/interviews/room/${interview.room_token}`,
      });
      await sendInterviewInviteEmail({
        recipient: p.user,
        interview,
        jobTitle,
        isReminder: true,
        reminderLabel: '1h',
      });
    }
    await interview.update({ reminder_1h_sent: true });
  }
}

function startReminderCron() {
  if (cronTask) return cronTask;
  cronTask = cron.schedule('*/5 * * * *', async () => {
    try {
      await processInterviewReminders();
    } catch (err) {
      logger.error('Interview reminder cron failed', { error: err.message });
    }
  });
  logger.info('Interview reminder cron job started (runs every 5 minutes)');
  return cronTask;
}

function stopReminderCron() {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
  }
}

module.exports = { startReminderCron, stopReminderCron, processInterviewReminders };
