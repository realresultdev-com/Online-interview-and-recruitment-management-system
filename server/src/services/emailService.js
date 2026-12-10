const env = require('../config/env');
const { getTransporter } = require('../config/mail');
const logger = require('../config/logger');

function wrapHtml(title, bodyHtml) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
      <div style="background: #1e293b; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">OIRMS - Online Interview & Recruitment</h2>
      </div>
      <div style="padding: 24px; color: #334155; line-height: 1.6;">
        <h3 style="margin-top: 0; color: #0f172a;">${title}</h3>
        ${bodyHtml}
      </div>
      <div style="background: #f8fafc; color: #64748b; padding: 14px 24px; font-size: 12px;">
        This is an automated message from OIRMS. Please do not reply directly unless specified.
      </div>
    </div>
  `;
}

async function sendEmail({ to, subject, title, bodyHtml, attachments = [] }) {
  try {
    const transporter = await getTransporter();
    const info = await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      html: wrapHtml(title || subject, bodyHtml),
      attachments,
    });
    logger.info(`Email dispatched to ${to}: ${subject}`, { messageId: info.messageId });
    return info;
  } catch (err) {
    logger.error(`Email dispatch failed to ${to}: ${err.message}`);
    return null;
  }
}

async function sendVerificationEmail(user, token) {
  const verifyUrl = `${env.clientUrl}/verify-email?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to: user.email,
    subject: 'Verify your OIRMS account',
    title: `Welcome, ${user.first_name}!`,
    bodyHtml: `
      <p>Thank you for registering with OIRMS. Please verify your email address by clicking the button below:</p>
      <p><a href="${verifyUrl}" style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;">Verify Email</a></p>
      <p>Or copy this link: <a href="${verifyUrl}">${verifyUrl}</a></p>
      <p>This link expires in 24 hours.</p>
    `,
  });
}

async function sendPasswordResetEmail(user, token) {
  const resetUrl = `${env.clientUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to: user.email,
    subject: 'OIRMS Password Reset Request',
    title: 'Reset Your Password',
    bodyHtml: `
      <p>Hello ${user.first_name}, we received a request to reset your password.</p>
      <p><a href="${resetUrl}" style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;">Reset Password</a></p>
      <p>If you did not request this, you can safely ignore this email. This link expires in 1 hour.</p>
    `,
  });
}

async function sendApplicationReceivedEmail({ candidate, job, company }) {
  return sendEmail({
    to: candidate.email,
    subject: `Application Received: ${job.title}`,
    title: 'Application Confirmed',
    bodyHtml: `
      <p>Hi ${candidate.first_name},</p>
      <p>Your application for <strong>${job.title}</strong> at <strong>${company.name}</strong> has been received.</p>
      <p>You can track your application stage anytime in your candidate dashboard.</p>
    `,
  });
}

async function sendStageChangeEmail({ candidate, job, stageName, notes }) {
  return sendEmail({
    to: candidate.email,
    subject: `Application Update: ${job.title}`,
    title: 'Pipeline Stage Updated',
    bodyHtml: `
      <p>Hi ${candidate.first_name},</p>
      <p>Your application for <strong>${job.title}</strong> has moved to the <strong>${stageName}</strong> stage.</p>
      ${notes ? `<p><strong>Note:</strong> ${notes}</p>` : ''}
      <p><a href="${env.clientUrl}/candidate/applications">View Application Status</a></p>
    `,
  });
}

async function sendInterviewInviteEmail({ recipient, interview, jobTitle, icsContent, isReminder = false, reminderLabel = '' }) {
  const joinUrl = `${env.clientUrl}/interviews/room/${interview.room_token}`;
  const subjectPrefix = isReminder ? `[Reminder ${reminderLabel}] ` : '';
  const attachments = icsContent
    ? [{ filename: 'interview-invite.ics', content: icsContent, contentType: 'text/calendar' }]
    : [];

  return sendEmail({
    to: recipient.email,
    subject: `${subjectPrefix}Interview: ${interview.title}`,
    title: isReminder ? `Upcoming Interview Reminder (${reminderLabel})` : 'Interview Invitation',
    bodyHtml: `
      <p>Hi ${recipient.first_name},</p>
      <p>You have an interview scheduled for <strong>${jobTitle}</strong>.</p>
      <ul>
        <li><strong>Round:</strong> ${interview.round_type.toUpperCase()}</li>
        <li><strong>Mode:</strong> ${interview.mode.toUpperCase()}</li>
        <li><strong>Start Time (UTC):</strong> ${new Date(interview.scheduled_start).toUTCString()}</li>
        <li><strong>Duration:</strong> ${interview.duration_minutes} minutes</li>
      </ul>
      ${
        interview.mode === 'video'
          ? `<p><a href="${joinUrl}" style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;">Join Live Interview Room</a></p>`
          : ''
      }
      ${interview.location_address ? `<p><strong>Location:</strong> ${interview.location_address}</p>` : ''}
    `,
    attachments,
  });
}

async function sendOfferEmail({ candidate, offer, companyName, pdfFullPath }) {
  const attachments = pdfFullPath
    ? [{ filename: `Offer-${offer.role_title.replace(/\s+/g, '_')}.pdf`, path: pdfFullPath }]
    : [];

  return sendEmail({
    to: candidate.email,
    subject: `Job Offer from ${companyName}: ${offer.role_title}`,
    title: 'Congratulations! You Received an Offer',
    bodyHtml: `
      <p>Dear ${candidate.first_name},</p>
      <p>We are thrilled to extend an official offer for <strong>${offer.role_title}</strong> at <strong>${companyName}</strong>.</p>
      <ul>
        <li><strong>Compensation:</strong> ${offer.salary_currency} ${Number(offer.salary_amount).toLocaleString()}</li>
        <li><strong>Joining Date:</strong> ${offer.joining_date}</li>
        <li><strong>Valid Until:</strong> ${offer.expiry_date}</li>
      </ul>
      <p>Your formal offer letter PDF is attached. You can accept or decline online in your portal:</p>
      <p><a href="${env.clientUrl}/offers/${offer.id}" style="display:inline-block;padding:10px 20px;background:#16a34a;color:#fff;text-decoration:none;border-radius:6px;">Review & Respond to Offer</a></p>
    `,
    attachments,
  });
}

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendApplicationReceivedEmail,
  sendStageChangeEmail,
  sendInterviewInviteEmail,
  sendOfferEmail,
};
