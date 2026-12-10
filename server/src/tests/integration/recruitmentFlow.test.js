const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../../app');
const { User, Role } = require('../../models');
const { setupTestDb, resetTestDb, closeTestDb } = require('./helpers');

describe('End-to-End Recruitment Flow Integration (Job -> Apply -> Schedule -> Feedback -> Offer)', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  test('completes full hiring lifecycle without mocks', async () => {
    // 1. Register Recruiter (creates company) & Candidate
    const recRes = await request(app).post('/api/v1/auth/register').send({
      email: 'recruiter@acme.com',
      password: 'Password@123',
      first_name: 'Rachel',
      last_name: 'Green',
      roleName: 'recruiter',
      companyName: 'Acme Tech',
    });
    expect(recRes.statusCode).toBe(201);
    const recruiterToken = recRes.body.data.accessToken;
    const companyId = recRes.body.data.user.company_id;

    const candRes = await request(app).post('/api/v1/auth/register').send({
      email: 'dev@candidate.com',
      password: 'Password@123',
      first_name: 'Alex',
      last_name: 'Rivera',
      roleName: 'candidate',
    });
    expect(candRes.statusCode).toBe(201);
    const candidateToken = candRes.body.data.accessToken;

    // Create an interviewer user linked to company
    const interviewerRole = await Role.findOne({ where: { name: 'interviewer' } });
    const interviewer = await User.create({
      role_id: interviewerRole.id,
      company_id: companyId,
      email: 'int@acme.com',
      password_hash: await bcrypt.hash('Password@123', 10),
      first_name: 'Sam',
      last_name: 'Tech',
      is_verified: true,
      is_active: true,
    });
    const intLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'int@acme.com',
      password: 'Password@123',
    });
    const interviewerToken = intLogin.body.data.accessToken;

    // 2. Candidate updates skills
    await request(app)
      .put('/api/v1/candidates/profile')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({
        headline: 'Full-Stack Developer',
        total_experience_years: 3,
        skills: ['JavaScript', 'React', 'Node.js'],
      });

    // 3. Recruiter posts job
    const jobRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        title: 'Full-Stack Engineer',
        description: 'Build production React and Node.js services.',
        location: 'Remote',
        experience_min: 1,
        experience_max: 5,
        skills: ['JavaScript', 'React', 'Node.js', 'MySQL'],
      });
    expect(jobRes.statusCode).toBe(201);
    const jobId = jobRes.body.data.id;
    const stages = jobRes.body.data.pipelineStages;
    const technicalStage = stages.find((s) => s.stage_type === 'technical');

    // 4. Candidate applies (and duplicate apply returns 409)
    const applyRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ job_id: jobId, cover_note: 'Looking forward to contributing!' });
    expect(applyRes.statusCode).toBe(201);
    expect(Number(applyRes.body.data.match_score)).toBeGreaterThan(70);
    const applicationId = applyRes.body.data.id;

    const dupApply = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ job_id: jobId });
    expect(dupApply.statusCode).toBe(409);

    // 5. Recruiter moves candidate to Technical stage
    const moveRes = await request(app)
      .patch(`/api/v1/applications/${applicationId}/stage`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ stage_id: technicalStage.id, notes: 'Good skill match' });
    expect(moveRes.statusCode).toBe(200);

    // 6. Recruiter schedules interview (and double-booking fails with 409)
    const startTime = new Date(Date.now() + 20 * 60 * 1000).toISOString(); // within join window
    const ivRes = await request(app)
      .post('/api/v1/interviews')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        application_id: applicationId,
        interviewer_ids: [interviewer.id],
        round_type: 'technical',
        scheduled_start: startTime,
        duration_minutes: 60,
        mode: 'video',
      });
    expect(ivRes.statusCode).toBe(201);
    const interviewId = ivRes.body.data.id;
    const roomToken = ivRes.body.data.room_token;

    const conflictRes = await request(app)
      .post('/api/v1/interviews')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        application_id: applicationId,
        interviewer_ids: [interviewer.id],
        round_type: 'hr',
        scheduled_start: startTime,
        duration_minutes: 30,
      });
    expect(conflictRes.statusCode).toBe(409);

    // 7. Candidate joins room & executes JS code in sandbox
    const roomRes = await request(app)
      .get(`/api/v1/interviews/room/${roomToken}`)
      .set('Authorization', `Bearer ${candidateToken}`);
    expect(roomRes.statusCode).toBe(200);

    const execRes = await request(app)
      .post('/api/v1/code/execute')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ language: 'javascript', code: 'console.log(2 + 3);' });
    expect(execRes.statusCode).toBe(200);
    expect(execRes.body.data.stdout).toBe('5');

    // 8. Interviewer submits feedback
    const fbRes = await request(app)
      .post('/api/v1/feedback')
      .set('Authorization', `Bearer ${interviewerToken}`)
      .send({
        interview_id: interviewId,
        technical_rating: 5,
        communication_rating: 4,
        problem_solving_rating: 5,
        culture_fit_rating: 5,
        strengths: 'Clean algorithms and clear explanation.',
        recommendation: 'strong_hire',
      });
    expect(fbRes.statusCode).toBe(201);

    // 9. Recruiter sends PDF offer & Candidate accepts
    const offerRes = await request(app)
      .post('/api/v1/offers')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        application_id: applicationId,
        role_title: 'Full-Stack Engineer',
        salary_amount: 135000,
        salary_currency: 'USD',
        joining_date: '2027-01-15',
        expiry_date: '2027-01-10',
      });
    expect(offerRes.statusCode).toBe(201);
    const offerId = offerRes.body.data.id;

    const acceptRes = await request(app)
      .patch(`/api/v1/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ status: 'accepted', note: 'Excited to join!' });
    expect(acceptRes.statusCode).toBe(200);
    expect(acceptRes.body.data.status).toBe('accepted');

    // 10. Analytics endpoint returns real counts
    const analyticsRes = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(analyticsRes.statusCode).toBe(200);
    expect(analyticsRes.body.data.summary.totalApplications).toBe(1);
    expect(analyticsRes.body.data.summary.acceptedOffers).toBe(1);
  });
});
