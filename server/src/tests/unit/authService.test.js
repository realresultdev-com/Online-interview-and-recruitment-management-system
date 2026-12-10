const { setupTestDb, resetTestDb, closeTestDb } = require('../integration/helpers');
const authService = require('../../services/authService');

describe('authService unit/service tests', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  test('registers candidate, logs in, and rotates refresh tokens', async () => {
    const reg = await authService.registerUser({
      email: 'alice@test.dev',
      password: 'Password@123',
      first_name: 'Alice',
      last_name: 'Tester',
      roleName: 'candidate',
    });

    expect(reg.user.email).toBe('alice@test.dev');
    expect(reg.user.role).toBe('candidate');
    expect(reg.accessToken).toBeTruthy();
    expect(reg.refreshToken).toBeTruthy();

    const loginRes = await authService.loginUser({
      email: 'alice@test.dev',
      password: 'Password@123',
    });
    expect(loginRes.user.id).toBe(reg.user.id);

    const rotated = await authService.rotateRefreshToken(loginRes.refreshToken);
    expect(rotated.accessToken).toBeTruthy();
    expect(rotated.refreshToken).not.toBe(loginRes.refreshToken);

    // Replaying old rotated refresh token must fail
    await expect(authService.rotateRefreshToken(loginRes.refreshToken)).rejects.toThrow(
      /revoked or expired/
    );
  });
});
