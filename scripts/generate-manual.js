/**
 * Generates USER_MANUAL.docx and USER_MANUAL.pdf in plain, non-technical language.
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
  BorderStyle,
  AlignmentType,
  ShadingType,
} = serverRequire('docx');

const ROOT_DIR = path.resolve(__dirname, '..');

const MANUAL_SECTIONS = {
  title: 'Online Interview & Recruitment Management System (OIRMS)',
  subtitle: 'User Manual & Quick-Start Guide',
  intro:
    'Welcome to OIRMS! This platform helps companies post job openings, review candidates, conduct live video and coding interviews, score applicants, and send official offer letters — all from one simple web portal.',
  installStepsWindows: [
    'Unzip the downloaded OIRMS folder anywhere on your computer (for example, Desktop or Documents).',
    'Make sure you are connected to the internet for the very first launch.',
    'Double-click the file named start.bat.',
    'A black window will appear showing step-by-step progress (installing Node.js if missing, setting up packages, creating the database, and building the screen).',
    'Once finished, your web browser will open automatically to http://localhost:5000.',
    'Next time you open start.bat, it skips setup and starts in about 2 seconds!',
    'When you are done using the app, double-click stop.bat to shut down the server safely.',
  ],
  installStepsMacLinux: [
    'Unzip the folder and open Terminal inside the extracted folder.',
    'Run: chmod +x start.sh stop.sh && ./start.sh',
    'Wait for the automatic first-time setup to finish; your browser will open http://localhost:5000.',
    'To stop the application later, run: ./stop.sh',
  ],
  demoLogins: [
    ['Admin (1)', 'admin@oirms.dev', 'Password@123', 'Manage users, companies, reports, and activity logs'],
    ['Recruiter / HR (2)', 'recruiter1@oirms.dev, recruiter2@oirms.dev', 'Password@123', 'Post jobs, review AI screening scores, move candidates on Kanban, schedule interviews, send offers'],
    ['Interviewer (3)', 'interviewer1@oirms.dev, interviewer2@oirms.dev, interviewer3@oirms.dev', 'Password@123', 'Set availability, host live video/coding interviews, submit feedback'],
    ['Candidate / Student (10)', 'candidate1@oirms.dev to candidate10@oirms.dev', 'Password@123', 'Upload resume, apply, take 1st-round AI screening, practice AI mock interviews, join live room, accept offer'],
  ],
  roleGuides: [
    {
      role: '1. Candidate Guide (Job Seekers)',
      steps: [
        'Sign in or register as a Candidate from the Home page.',
        'Open "Resume & Profile" from the left menu. Upload your PDF or Word (.docx) resume (up to 5 MB). Your technical skills are detected automatically.',
        'Add your education, work experience, and links (LinkedIn/GitHub), then click Save Profile.',
        'Click "Find Jobs" to search openings by keyword, skill, location, or job type.',
        'Click any job card to read full details, then click "Apply Now" and add an optional cover note.',
        'Click "Start 1st Round AI Screening" to answer 5 role-specific questions (via voice mic or typing). Your AI Score (0-100) is sent straight to HR.',
        'Open "AI Mock Interview" anytime to practice unlimited role/topic mock interviews with instant AI feedback.',
        'Track your progress anytime under "My Applications". If the job includes an online quiz, click "Take Pre-Screen Quiz" (complete in one sitting without switching browser tabs).',
        'Check "My Interviews" to confirm your interview time or request a reschedule.',
        'When you receive a job offer, open "My Offers", download your official PDF letter, and click Accept Offer or Decline.',
      ],
    },
    {
      role: '2. Recruiter / HR Guide',
      steps: [
        'Sign in as a Recruiter and complete your "Company Profile" (name, logo, website, description).',
        'Click "Post a Job" to publish an opening with required skills, salary range, and custom hiring stages.',
        'From your Dashboard, click "Pipeline" next to any job to open the Applicant Kanban Board.',
        'Drag and drop candidate cards across stages (Applied -> Screening -> Technical -> HR -> Offer). Each card displays an automatic Resume Match % and AI Screening Score (/100).',
        'Filter or sort applicants by AI Interview Score, click "Details" to read their full AI screening report, and click "Schedule Interview" to book the next round.',
        'Click "Export CSV" anytime to download a spreadsheet including Resume Match and AI Interview scores.',
        'Use "Interview Scheduler" to book an interview. The system automatically prevents double-booking.',
        'Once interviews are evaluated, click "Offer" on the candidate card to generate and email an official PDF offer letter.',
      ],
    },
    {
      role: '3. Interviewer Guide',
      steps: [
        'Sign in as an Interviewer and open "Interviews & Slots" to add your weekly available hours.',
        'View your assigned upcoming interviews on your Dashboard.',
        'Up to 30 minutes before the interview, click "Enter Interview Room".',
        'Inside the room, review the candidate resume, write private notes (hidden from the candidate), and insert practice questions from the Question Bank.',
        'After the interview, click "Complete & Evaluate" to submit ratings (1-5) and your hiring recommendation.',
      ],
    },
    {
      role: '4. Admin Guide',
      steps: [
        'Sign in as Admin to open the Admin Console.',
        'Use the Users tab to create staff accounts (Recruiters/Interviewers) or enable/disable any user.',
        'Use the Companies tab to enable or disable company accounts.',
        'Open "Platform Reports" to view live charts (hiring funnel, applications per job, weekly interviews, and top skills).',
        'Check the Audit Logs tab to review key security actions such as logins, stage changes, and sent offers.',
      ],
    },
  ],
  interviewRoomHelp: [
    'Camera & Microphone Permission: When entering the room for the first time, click "Allow" on your browser popup for camera and microphone access.',
    'Audio / Video Controls: Use the Mute, Cam On/Off, and Share Screen buttons below the video tiles.',
    'Live Text Chat: Use the chat panel on the left to share links or messages in real time.',
    'Shared Code Editor: Both you and the interviewer see code edits live. Choose JavaScript, Python, Java, or C++ and click "Run Code" to test output.',
    'Backup / Fallback Option: If your network blocks peer-to-peer video, click the "Fallback Link" (if provided by the recruiter) while keeping the shared code editor and chat open.',
  ],
  screenshots: [
    {
      title: 'Screenshot Placeholder 1: Login & Demo Quick-Fill Screen',
      caption: 'Figure 1 — Sign-in page showing email/password fields and one-click demo role buttons.',
    },
    {
      title: 'Screenshot Placeholder 2: Candidate Job Search & Resume Profile',
      caption: 'Figure 2 — Searchable job board with filters and automatic PDF/DOCX resume skill extraction.',
    },
    {
      title: 'Screenshot Placeholder 3: Recruiter Drag-and-Drop Kanban Board',
      caption: 'Figure 3 — Visual hiring pipeline with match percentages, internal notes, and CSV export.',
    },
    {
      title: 'Screenshot Placeholder 4: Live Interview Room (Video + Chat + Code Editor)',
      caption: 'Figure 4 — Split-screen video call, live chat, synchronized Monaco code editor, and interviewer notes sidebar.',
    },
    {
      title: 'Screenshot Placeholder 5: Analytics Charts & Official Offer PDF',
      caption: 'Figure 5 — Real-time recruitment charts and candidate offer acceptance view.',
    },
  ],
  backupSteps: [
    'Stop the application first by running stop.bat (Windows) or ./stop.sh (Mac/Linux).',
    'Copy these three items to an external drive or cloud folder:',
    '  1) database/oirms.sqlite (contains all users, jobs, applications, interviews, and scores)',
    '  2) server/uploads/ (contains all uploaded resumes, company logos, and generated PDF offer letters)',
    '  3) .env (contains your security keys and settings)',
    'To restore on another PC, place those copied items back into the same folders and run start.bat / start.sh.',
    '(Optional MySQL users: Run "mysqldump -u oirms_user -p oirms_db > backup.sql" to back up your MySQL database.)',
  ],
  troubleshooting: [
    ['"No Internet Connection Detected" on first run', 'First launch downloads Node.js or libraries.', 'Connect to Wi-Fi/Ethernet and run start.bat again. After first setup, internet is not needed for local use.'],
    ['"Port 5000 Is Already Busy"', 'Another app (or an older server window) is using port 5000.', 'Double-click stop.bat, or open .env in Notepad and change PORT=5000 to PORT=5050.'],
    ['Browser shows "Room Access Restricted"', 'Candidate tried joining too early (>30 min before start) or is not a participant.', 'Join within 30 minutes of the scheduled start time using the correct account.'],
    ['Video/camera does not show up in Interview Room', 'Browser permission was blocked or another app (Zoom/Teams) is using the webcam.', 'Click the lock icon in the browser address bar -> Allow Camera/Mic -> Refresh page.'],
    ['Resume upload rejected', 'File is larger than 5 MB or is not a genuine .pdf or .docx file.', 'Export your resume as a standard PDF or DOCX under 5 MB and retry.'],
    ['Need to reset everything back to demo defaults', 'Want a fresh database without previous test changes.', 'Run stop.bat, delete database/oirms.sqlite and .oirms_initialized, then run start.bat.'],
  ],
};

async function buildDocx() {
  const borderStyle = { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' };

  const makeHeading = (text, level = HeadingLevel.HEADING_1) =>
    new Paragraph({
      text,
      heading: level,
      spacing: { before: 260, after: 120 },
    });

  const makePara = (text, opts = {}) =>
    new Paragraph({
      children: [new TextRun({ text, size: 22, ...opts })],
      spacing: { after: 120 },
    });

  const makeBullet = (text) =>
    new Paragraph({
      text,
      bullet: { level: 0 },
      spacing: { after: 80 },
    });

  const makeTable = (headers, rows) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: headers.map(
            (h) =>
              new TableCell({
                shading: { fill: '1E293B', type: ShadingType.CLEAR, color: 'auto' },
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
                (cellText) =>
                  new TableCell({
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: cellText, size: 20 })],
                      }),
                    ],
                  })
              ),
            })
        ),
      ],
    });

  const screenshotBlocks = [];
  for (const sc of MANUAL_SECTIONS.screenshots) {
    screenshotBlocks.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                shading: { fill: 'F1F5F9', type: ShadingType.CLEAR, color: 'auto' },
                borders: { top: borderStyle, bottom: borderStyle, left: borderStyle, right: borderStyle },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 300, after: 300 },
                    children: [
                      new TextRun({
                        text: `[ ${sc.title} — Paste your application screenshot here ]`,
                        italics: true,
                        color: '475569',
                        size: 20,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 60, after: 200 },
        children: [new TextRun({ text: sc.caption, italics: true, size: 18, color: '64748B' })],
      })
    );
  }

  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 200, after: 80 },
      children: [new TextRun({ text: MANUAL_SECTIONS.title, bold: true, size: 36, color: '1E3A8A' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 },
      children: [new TextRun({ text: MANUAL_SECTIONS.subtitle, size: 26, color: '475569' })],
    }),
    makePara(MANUAL_SECTIONS.intro),

    makeHeading('1. How to Install & Start (One-Click)'),
    makeHeading('Windows Users', HeadingLevel.HEADING_2),
    ...MANUAL_SECTIONS.installStepsWindows.map(makeBullet),
    makeHeading('Mac & Linux Users', HeadingLevel.HEADING_2),
    ...MANUAL_SECTIONS.installStepsMacLinux.map(makeBullet),

    makeHeading('2. Demo Login Accounts'),
    makePara('Use any of these ready-made accounts on the Sign In screen to explore each role:'),
    makeTable(['Role', 'Email', 'Password', 'What You Can Do'], MANUAL_SECTIONS.demoLogins),

    makeHeading('3. Role-by-Role User Guides'),
    ...MANUAL_SECTIONS.roleGuides.flatMap((g) => [
      makeHeading(g.role, HeadingLevel.HEADING_2),
      ...g.steps.map(makeBullet),
    ]),

    makeHeading('4. Live Interview Room Help'),
    ...MANUAL_SECTIONS.interviewRoomHelp.map(makeBullet),

    makeHeading('5. Visual Walkthrough (Screenshot Placeholders)'),
    ...screenshotBlocks,

    makeHeading('6. Backup & Restore Instructions'),
    ...MANUAL_SECTIONS.backupSteps.map(makeBullet),

    makeHeading('7. Troubleshooting Guide'),
    makeTable(['Problem', 'Why It Happens', 'How to Fix It'], MANUAL_SECTIONS.troubleshooting),
  ];

  const doc = new Document({
    sections: [{ children }],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(ROOT_DIR, 'USER_MANUAL.docx'), buffer);
  console.log('Generated USER_MANUAL.docx');
}

async function buildPdf() {
  const outPath = path.join(ROOT_DIR, 'USER_MANUAL.pdf');

  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);

    const heading = (txt) => {
      doc.moveDown(0.8);
      doc.fontSize(15).fillColor('#1e3a8a').text(txt);
      doc.moveDown(0.3);
    };

    const subheading = (txt) => {
      doc.moveDown(0.4);
      doc.fontSize(12).fillColor('#0f172a').text(txt);
      doc.moveDown(0.2);
    };

    const body = (txt) => {
      doc.fontSize(10).fillColor('#334155').text(txt, { lineGap: 3 });
    };

    const bullet = (txt) => {
      doc.fontSize(10).fillColor('#334155').text(`•  ${txt}`, { indent: 12, lineGap: 2 });
    };

    // Cover Header
    doc.fontSize(20).fillColor('#1e3a8a').text(MANUAL_SECTIONS.title, { align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(13).fillColor('#64748b').text(MANUAL_SECTIONS.subtitle, { align: 'center' });
    doc.moveDown(1);
    body(MANUAL_SECTIONS.intro);

    heading('1. How to Install & Start (One-Click)');
    subheading('Windows Users');
    MANUAL_SECTIONS.installStepsWindows.forEach(bullet);
    subheading('Mac & Linux Users');
    MANUAL_SECTIONS.installStepsMacLinux.forEach(bullet);

    heading('2. Demo Login Accounts');
    MANUAL_SECTIONS.demoLogins.forEach(([role, email, pass, desc]) => {
      bullet(`${role}: ${email}  |  Password: ${pass}  —  ${desc}`);
    });

    heading('3. Role-by-Role User Guides');
    MANUAL_SECTIONS.roleGuides.forEach((g) => {
      subheading(g.role);
      g.steps.forEach(bullet);
    });

    heading('4. Live Interview Room Help');
    MANUAL_SECTIONS.interviewRoomHelp.forEach(bullet);

    doc.addPage();
    heading('5. Visual Walkthrough (Screenshot Placeholders)');
    MANUAL_SECTIONS.screenshots.forEach((sc) => {
      if (doc.y > 670) doc.addPage();
      const boxTop = doc.y;
      doc
        .rect(50, boxTop, 495, 78)
        .fillAndStroke('#f1f5f9', '#94a3b8');
      doc
        .fontSize(10)
        .fillColor('#475569')
        .text(`[ ${sc.title} ]`, 60, boxTop + 32, { width: 475, align: 'center' });
      doc.y = boxTop + 84;
      doc
        .fontSize(9)
        .fillColor('#64748b')
        .text(sc.caption, 50, doc.y, { width: 495, align: 'center' });
      doc.moveDown(1);
    });

    heading('6. Backup & Restore Instructions');
    MANUAL_SECTIONS.backupSteps.forEach(bullet);

    heading('7. Troubleshooting Table');
    MANUAL_SECTIONS.troubleshooting.forEach(([problem, cause, fix]) => {
      if (doc.y > 720) doc.addPage();
      doc.fontSize(10).fillColor('#0f172a').text(`Problem: ${problem}`);
      doc.fontSize(9.5).fillColor('#475569').text(`Why: ${cause}`);
      doc.fontSize(9.5).fillColor('#1d4ed8').text(`Fix: ${fix}`);
      doc.moveDown(0.5);
    });

    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });

  console.log('Generated USER_MANUAL.pdf');
}

async function main() {
  await buildDocx();
  await buildPdf();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
