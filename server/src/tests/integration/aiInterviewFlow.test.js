const request = require('supertest');
const app = require('../../app');
const { setupTestDb, resetTestDb, closeTestDb } = require('./helpers');

describe('AI Screening to HR Score & Student Mock Interview Integration', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  test('candidate completes AI screening -> score pushed to HR -> HR views & schedules; student runs mock interview', async () => {
    // 1. Register Recruiter & Candidate
    const recRes = await request(app).post('/api/v1/auth/register').send({
      email: 'hr@aihire.com',
      password: 'Password@123',
      first_name: 'Maya',
      last_name: 'HR',
      roleName: 'recruiter',
      companyName: 'AI Hire Labs',
    });
    const hrToken = recRes.body.data.accessToken;

    const candRes = await request(app).post('/api/v1/auth/register').send({
      email: 'student@aihire.com',
      password: 'Password@123',
      first_name: 'Kavin',
      last_name: 'Student',
      roleName: 'candidate',
    });
    const studentToken = candRes.body.data.accessToken;

    // 2. HR posts a React & Node.js job
    const jobRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${hrToken}`)
      .send({
        title: 'Full-Stack React & Node Developer',
        description: 'Build web apps with React, Node.js, and SQL databases.',
        location: 'Remote',
        skills: ['React', 'Node.js', 'MySQL'],
      });
    const jobId = jobRes.body.data.id;

    // 3. Candidate applies
    const applyRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ job_id: jobId, cover_note: 'Ready for AI screening!' });
    expect(applyRes.statusCode).toBe(201);
    const applicationId = applyRes.body.data.id;

    // 4. Candidate starts First-Round AI Screening Interview
    const startScreenRes = await request(app)
      .post('/api/v1/ai-interviews/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ mode: 'screening', application_id: applicationId });
    expect(startScreenRes.statusCode).toBe(201);
    const screenSession = startScreenRes.body.data;
    expect(screenSession.questions.length).toBe(5);

    const answers = {};
    for (const q of screenSession.questions) {
      answers[q.id] =
        'In React and Node.js, state is mutable while props are immutable from parent components. Using async non-blocking event loop I/O, JWT access token expiry, database B-tree index on WHERE queries, and hash map O(n) lookup avoids latency bottlenecks because we handle edge case exceptions.';
    }

    const submitScreenRes = await request(app)
      .post(`/api/v1/ai-interviews/${screenSession.id}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers });
    expect(submitScreenRes.statusCode).toBe(200);
    const aiScore = Number(submitScreenRes.body.data.overall_score);
    expect(aiScore).toBeGreaterThan(40);

    // 5. Verify HR received notification and sees AI score in job applicants list
    const notifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${hrToken}`);
    expect(notifRes.statusCode).toBe(200);
    expect(notifRes.body.data.items.some((n) => n.type === 'ai_screening_completed')).toBe(true);

    const applicantsRes = await request(app)
      .get(`/api/v1/applications/job/${jobId}?sortBy=ai_interview_score`)
      .set('Authorization', `Bearer ${hrToken}`);
    expect(applicantsRes.statusCode).toBe(200);
    expect(Number(applicantsRes.body.data.items[0].ai_interview_score)).toBe(aiScore);
    expect(applicantsRes.body.data.items[0].currentStage.stage_type).toBe('screening');

    // 6. HR reviews score & schedules live interview with candidate
    const scheduleRes = await request(app)
      .post('/api/v1/interviews')
      .set('Authorization', `Bearer ${hrToken}`)
      .send({
        application_id: applicationId,
        interviewer_ids: [recRes.body.data.user.id],
        round_type: 'hr',
        scheduled_start: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        duration_minutes: 45,
        mode: 'video',
      });
    expect(scheduleRes.statusCode).toBe(201);

    // 7. Student runs a standalone Practice Mock Interview
    const mockStartRes = await request(app)
      .post('/api/v1/ai-interviews/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        mode: 'mock',
        role_title: 'Data Structures & Algorithms',
        topic: 'Hash Maps, Arrays',
        difficulty: 'easy',
        question_count: 3,
      });
    expect(mockStartRes.statusCode).toBe(201);
    const mockId = mockStartRes.body.data.id;

    const mockAnswers = {};
    mockStartRes.body.data.questions.forEach((q) => {
      mockAnswers[q.id] = 'We use a hash map to store complements for O(n) time and O(1) lookup, checking edge case inputs.';
    });

    const mockSubmit = await request(app)
      .post(`/api/v1/ai-interviews/${mockId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers: mockAnswers });
    expect(mockSubmit.statusCode).toBe(200);

    const mockHistory = await request(app)
      .get('/api/v1/ai-interviews/mine?mode=mock')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(mockHistory.statusCode).toBe(200);
    expect(mockHistory.body.data.length).toBe(1);
    expect(mockHistory.body.data[0].status).toBe('completed');
  });
});
