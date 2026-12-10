const { calculateMatchScore } = require('../../services/scoringService');

describe('scoringService.calculateMatchScore', () => {
  test('returns 100 when all required skills and experience match', () => {
    const result = calculateMatchScore({
      jobSkills: [
        { name: 'React', is_required: true },
        { name: 'Node.js', is_required: true },
      ],
      candidateProfileSkills: ['React'],
      resumeParsedSkills: ['Node.js', 'Docker'],
      candidateExperienceYears: 3,
      jobExperienceMin: 2,
      jobExperienceMax: 5,
    });

    expect(result.matchScore).toBe(100);
    expect(result.breakdown.skillScore).toBe(100);
    expect(result.breakdown.experienceScore).toBe(100);
    expect(result.breakdown.matchedSkills).toEqual(['React', 'Node.js']);
    expect(result.breakdown.missingSkills).toEqual([]);
  });

  test('weights required skills higher than optional skills and penalizes insufficient experience', () => {
    const result = calculateMatchScore({
      jobSkills: [
        { name: 'JavaScript', is_required: true },
        { name: 'TypeScript', is_required: false },
      ],
      candidateProfileSkills: ['TypeScript'],
      resumeParsedSkills: [],
      candidateExperienceYears: 1,
      jobExperienceMin: 3,
      jobExperienceMax: 6,
    });

    // Skill: 1/3 * 100 = 33.33 -> *0.7 = 23.33; Experience: 100 - (3-1)*25 = 50 -> *0.3 = 15; Total = 38.33
    expect(result.breakdown.skillScore).toBeCloseTo(33.33, 1);
    expect(result.breakdown.experienceScore).toBe(50);
    expect(result.matchScore).toBeCloseTo(38.33, 1);
    expect(result.breakdown.missingSkills).toEqual(['JavaScript']);
  });

  test('handles jobs with no skills specified cleanly', () => {
    const result = calculateMatchScore({
      jobSkills: [],
      candidateProfileSkills: [],
      resumeParsedSkills: [],
      candidateExperienceYears: 2,
      jobExperienceMin: 1,
      jobExperienceMax: 4,
    });

    expect(result.breakdown.skillScore).toBe(75);
    expect(result.matchScore).toBeCloseTo(82.5, 1);
  });
});
