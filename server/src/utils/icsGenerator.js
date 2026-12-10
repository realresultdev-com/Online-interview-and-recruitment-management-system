/**
 * Generates an RFC 5545 iCalendar (.ics) string for interview invites and updates.
 */
function formatIcsDate(dateInput) {
  const d = new Date(dateInput);
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function escapeIcsText(text = '') {
  return String(text)
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function generateInterviewIcs({
  uid,
  title,
  description,
  location,
  startDate,
  endDate,
  organizerEmail,
  organizerName,
  attendees = [],
  method = 'REQUEST',
}) {
  const dtStamp = formatIcsDate(new Date());
  const dtStart = formatIcsDate(startDate);
  const dtEnd = formatIcsDate(endDate);

  const attendeeLines = attendees.map(
    (a) =>
      `ATTENDEE;CN=${escapeIcsText(a.name)};RSVP=TRUE:mailto:${a.email}`
  );

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//OIRMS//Interview Scheduler//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${method}`,
    'BEGIN:VEVENT',
    `UID:${uid}@oirms.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(title)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `LOCATION:${escapeIcsText(location || 'Online Video Room')}`,
    `ORGANIZER;CN=${escapeIcsText(organizerName || 'OIRMS Recruitment')}:mailto:${organizerEmail || 'no-reply@oirms.local'}`,
    ...attendeeLines,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
}

module.exports = { generateInterviewIcs };
