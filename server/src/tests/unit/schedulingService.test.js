const { isInterviewWithinTimeWindow } = require('../../services/schedulingService');

describe('schedulingService.isInterviewWithinTimeWindow', () => {
  const baseStart = new Date('2026-12-15T10:00:00Z');
  const baseEnd = new Date('2026-12-15T11:00:00Z');

  test('allows entry 15 minutes before scheduled start', () => {
    const interview = {
      status: 'confirmed',
      scheduled_start: baseStart,
      scheduled_end: baseEnd,
    };
    const now = new Date('2026-12-15T09:45:00Z');
    expect(isInterviewWithinTimeWindow(interview, now)).toEqual({ allowed: true });
  });

  test('blocks entry more than 30 minutes before start', () => {
    const interview = {
      status: 'scheduled',
      scheduled_start: baseStart,
      scheduled_end: baseEnd,
    };
    const now = new Date('2026-12-15T09:00:00Z');
    const res = isInterviewWithinTimeWindow(interview, now);
    expect(res.allowed).toBe(false);
    expect(res.reason).toMatch(/30 minutes/);
  });

  test('blocks cancelled and completed interviews', () => {
    expect(isInterviewWithinTimeWindow({ status: 'cancelled' }).allowed).toBe(false);
    expect(isInterviewWithinTimeWindow({ status: 'completed' }).allowed).toBe(false);
  });

  test('always allows in_progress interviews', () => {
    expect(
      isInterviewWithinTimeWindow({
        status: 'in_progress',
        scheduled_start: baseStart,
        scheduled_end: baseEnd,
      }).allowed
    ).toBe(true);
  });
});
