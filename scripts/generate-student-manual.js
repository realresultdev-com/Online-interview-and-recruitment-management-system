/**
 * Generates STUDENT_USER_MANUAL.docx and STUDENT_USER_MANUAL.pdf
 * in simple, student-friendly language with GitHub & Google Drive ZIP links.
 */
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');

const serverRequire = createRequire(path.resolve(__dirname, '../server/package.json'));
const PDFDocument = serverRequire('pdfkit');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  ShadingType,
} = serverRequire('docx');

const ROOT_DIR = path.resolve(__dirname, '..');

const GITHUB_URL = 'https://github.com/realresultdev-com/Online-interview-and-recruitment-management-system';
const DRIVE_ZIP_URL = 'https://drive.google.com/file/d/1oDO7HfD-7Jng3DpTRtcEk4B47d5i3o3i/view?usp=sharing';

const DATA = {
  title: 'OIRMS — Student Quick Guide & User Manual',
  subtitle: 'Online Interview, AI Screening & Mock Interview Practice Portal',
  links: [
    ['ZIP Download (Google Drive)', DRIVE_ZIP_URL],
    ['Source Code (GitHub)', GITHUB_URL],
    ['App URL (After Starting)', 'http://localhost:5000'],
  ],
  quickStart: [
    'Download the ZIP file from Google Drive (link above) and extract it to your Desktop or Documents.',
    'Make sure your computer is connected to the internet on the first run.',
    'Windows: Double-click start.bat inside the extracted folder.',
    'Mac / Linux: Open Terminal in the folder and run: chmod +x start.sh stop.sh && ./start.sh',
    'Wait 1-2 minutes on the first launch while Node.js, packages, and the local database are set up automatically.',
    'Your browser will open http://localhost:5000 automatically. Next time, it starts in 2 seconds!',
    'To stop the app later, double-click stop.bat (or run ./stop.sh).',
  ],
  studentLogins: [
    ['Candidate / Student (10 accounts)', 'candidate1@oirms.dev to candidate10@oirms.dev', 'Password@123'],
    ['Recruiter / HR (2 accounts)', 'recruiter1@oirms.dev, recruiter2@oirms.dev', 'Password@123'],
    ['Interviewer (3 accounts)', 'interviewer1@oirms.dev, interviewer2@oirms.dev, interviewer3@oirms.dev', 'Password@123'],
    ['Admin (1 account)', 'admin@oirms.dev', 'Password@123'],
    ['Register New Student Account', 'Click "Join for Free" on the home page to register with your own email', 'Your choice'],
  ],
  profileSteps: [
    'Sign in and click "Resume & Profile" in the left menu.',
    'Click "Upload Resume" and choose your PDF or Word (.docx) resume (max 5 MB). Your technical skills will be detected automatically.',
    'Add your Education, Work/Internship Experience, LinkedIn/GitHub links, and click "Save Profile".',
  ],
  mockSteps: [
    'Click "AI Mock Interview" in the left sidebar (or "Practice Mock Interview" on your Dashboard).',
    'Choose a Target Role (Full-Stack, Frontend React, Backend Node.js, Python, Java, DSA, or HR Behavioral), Difficulty (Easy/Medium/Hard), and number of questions.',
    'Click "Start AI Mock Interview".',
    'You can type your answer OR click "Answer by Voice" to speak into your microphone (Chrome/Edge). You can also click "Preview Cam" to practice on camera.',
    'Click "Submit & Analyze" at the end to see your AI Score (0-100), strengths, missed concepts, and ideal sample answers.',
    'Practice as many times as you want — all past sessions are saved in your Practice History!',
  ],
  jobApplySteps: [
    'Click "Find Jobs" (or use the top search bar) to search open positions by skill, location, or job type.',
    'Open any job and click "Apply Now". Select your uploaded resume, add a short cover note, and submit.',
    'Click "Start 1st Round AI Screening" (right on the job page or in "My Applications").',
    'Answer the 5 AI screening questions and click "Submit & Analyze".',
    'Your AI Score (0-100) is automatically sent to the HR / Recruiter team so they can review your report and schedule a live interview with you!',
  ],
  liveInterviewSteps: [
    'Open "My Interviews" to see your scheduled interview time and click "Confirm".',
    'Up to 30 minutes before the interview starts, click "Join Room".',
    'Allow camera and microphone access in your browser when asked.',
    'Use the video controls (Mute, Cam Off, Share Screen), Live Chat, and Shared Code Editor (JavaScript, Python, Java, C++) during the call.',
    'When you receive a job offer, open "My Offers", download the official PDF offer letter, and click "Accept Offer" or "Decline".',
  ],
  tips: [
    ['Forgot to connect internet on first run', 'Connect to Wi-Fi and double-click start.bat again.'],
    ['Port 5000 is busy', 'Double-click stop.bat first, then open start.bat again.'],
    ['Mic voice button not working', 'Use Google Chrome or Microsoft Edge and allow microphone access, or type your answer directly.'],
    ['Need a fresh reset', 'Run stop.bat, delete database/oirms.sqlite and .oirms_initialized, then run start.bat.'],
  ],
};

async function buildDocx() {
  const h1 = (text) =>
    new Paragraph({ text, heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 100 } });
  const bullet = (text) =>
    new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 70 } });
  const para = (text) =>
    new Paragraph({ children: [new TextRun({ text, size: 22 })], spacing: { after: 100 } });

  const makeTable = (headers, rows) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: headers.map(
            (h) =>
              new TableCell({
                shading: { fill: '0056D2', type: ShadingType.CLEAR, color: 'auto' },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 20 })],
                  }),
                ],
              })
          ),
        }),
        ...rows.map(
          (row) =>
            new TableRow({
              children: row.map(
                (cell) =>
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: cell, size: 20 })] })],
                  })
              ),
            })
        ),
      ],
    });

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 60 },
            children: [new TextRun({ text: DATA.title, bold: true, size: 34, color: '0056D2' })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 220 },
            children: [new TextRun({ text: DATA.subtitle, size: 22, color: '4B5563' })],
          }),

          h1('1. Download & Project Links'),
          makeTable(['Resource', 'Link'], DATA.links),

          h1('2. One-Click Start Steps'),
          ...DATA.quickStart.map(bullet),

          h1('3. Student Login Credentials'),
          para('Use a demo student account below or register your own account:'),
          makeTable(['Account', 'Email / Action', 'Password'], DATA.studentLogins),

          h1('4. Build Your Profile & Upload Resume'),
          ...DATA.profileSteps.map(bullet),

          h1('5. Practice with AI Mock Interviews (Unlimited)'),
          ...DATA.mockSteps.map(bullet),

          h1('6. Apply for Jobs & Complete 1st-Round AI Screening'),
          ...DATA.jobApplySteps.map(bullet),

          h1('7. Attend Live Video Interview & Accept Offers'),
          ...DATA.liveInterviewSteps.map(bullet),

          h1('8. Quick Troubleshooting'),
          makeTable(['Issue', 'Quick Fix'], DATA.tips),
        ],
      },
    ],
  });

  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(ROOT_DIR, 'STUDENT_USER_MANUAL.docx'), buf);
  console.log('Generated STUDENT_USER_MANUAL.docx');
}

async function buildPdf() {
  const outPath = path.join(ROOT_DIR, 'STUDENT_USER_MANUAL.pdf');
  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);

    const h1 = (txt) => {
      doc.moveDown(0.7);
      doc.fontSize(14).fillColor('#0056D2').text(txt);
      doc.moveDown(0.25);
    };
    const bullet = (txt) => {
      doc.fontSize(10).fillColor('#1F2937').text(`•  ${txt}`, { indent: 10, lineGap: 2 });
    };

    doc.fontSize(19).fillColor('#0056D2').text(DATA.title, { align: 'center' });
    doc.moveDown(0.2);
    doc.fontSize(11).fillColor('#4B5563').text(DATA.subtitle, { align: 'center' });

    h1('1. Download & Project Links');
    DATA.links.forEach(([label, url]) => {
      doc.fontSize(10).fillColor('#111827').text(`${label}: `, { continued: true });
      doc.fillColor('#0056D2').text(url, { link: url, underline: true });
    });

    h1('2. One-Click Start Steps');
    DATA.quickStart.forEach(bullet);

    h1('3. Student Login Credentials');
    DATA.studentLogins.forEach(([acc, email, pass]) => {
      bullet(`${acc} — ${email} (Password: ${pass})`);
    });

    h1('4. Build Your Profile & Upload Resume');
    DATA.profileSteps.forEach(bullet);

    h1('5. Practice with AI Mock Interviews (Unlimited)');
    DATA.mockSteps.forEach(bullet);

    h1('6. Apply for Jobs & Complete 1st-Round AI Screening');
    DATA.jobApplySteps.forEach(bullet);

    h1('7. Attend Live Video Interview & Accept Offers');
    DATA.liveInterviewSteps.forEach(bullet);

    h1('8. Quick Troubleshooting');
    DATA.tips.forEach(([issue, fix]) => {
      bullet(`${issue}: ${fix}`);
    });

    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
  console.log('Generated STUDENT_USER_MANUAL.pdf');
}

async function main() {
  await buildDocx();
  await buildPdf();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
