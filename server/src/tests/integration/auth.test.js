const request = require('supertest');
const app = require('../../app');
const { setupTestDb, resetTestDb, closeTestDb } = require('./helpers');

describe('Auth & RBAC API Integration', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  test('registers candidate, fetches /me, refreshes token, and enforces RBAC on admin routes', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      email: 'cand1@example.com',
      password: 'Password@123',
      first_name: 'Jane',
      last_name: 'Doe',
      roleName: 'candidate',
    });

    expect(regRes.statusCode).toBe(201);
    expect(regRes.body.success).toBe(true);
    const { accessToken, refreshToken } = regRes.body.data;

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.data.email).toBe('cand1@example.com');

    // Candidate must be blocked from admin users endpoint
    const adminRes = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(adminRes.statusCode).toBe(403);

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });
    expect(refreshRes.statusCode).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
  });

  test('rejects invalid login password with 401', async () => {
    await request(app).post('/api/v1/auth/register').send({
      email: 'user2@example.com',
      password: 'Password@123',
      first_name: 'Bob',
      last_name: 'Smith',
    });

    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'user2@example.com',
      password: 'WrongPassword',
    });
    expect(badLogin.statusCode).toBe(401);
    expect(badLogin.body.success).toBe(false);
  });
});
