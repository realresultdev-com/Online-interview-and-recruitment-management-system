/**
 * Resume-to-Job Match Score Engine (0 - 100)
 *
 * Scoring Algorithm:
 * 1. Skill Match Component (70% of total score):
 *    - Combines candidate's declared profile skills + skills parsed from the attached resume.
 *    - Required job skills carry weight 2.0; optional/nice-to-have job skills carry weight 1.0.
 *    - skillScore = (matchedWeight / totalJobSkillWeight) * 100
 *    - If the job specifies no skills, skillScore defaults to 75.
 *
 * 2. Experience Match Component (30% of total score):
 *    - Compares candidate's total_experience_years against job [experience_min, experience_max].
 *    - Within [min, max]: 100 points.
 *    - Above max: 100 points (slightly capped at 95 if > max + 5 years to note potential overqualification).
 *    - Below min: proportional penalty = max(0, 100 - (min - candidateYears) * 25).
 *
 * 3. Final Match Score = round((0.70 * skillScore) + (0.30 * experienceScore), 2)
 */
function calculateMatchScore({
  jobSkills = [],
  candidateProfileSkills = [],
  resumeParsedSkills = [],
  candidateExperienceYears = 0,
  jobExperienceMin = 0,
  jobExperienceMax = 5,
}) {
  const candidateSkillSet = new Set(
    [...candidateProfileSkills, ...resumeParsedSkills].map((s) => String(s).trim().toLowerCase())
  );

  let totalWeight = 0;
  let matchedWeight = 0;
  const matchedSkills = [];
  const missingSkills = [];

  for (const js of jobSkills) {
    const skillName = js.name || js.skill?.name;
    if (!skillName) continue;
    const isRequired = js.is_required !== false;
    const weight = isRequired ? 2 : 1;
    totalWeight += weight;

    if (candidateSkillSet.has(skillName.trim().toLowerCase())) {
      matchedWeight += weight;
      matchedSkills.push(skillName);
    } else {
      missingSkills.push(skillName);
    }
  }

  const skillScore = totalWeight > 0 ? (matchedWeight / totalWeight) * 100 : 75;

  const exp = Number(candidateExperienceYears) || 0;
  const minExp = Number(jobExperienceMin) || 0;
  const maxExp = Number(jobExperienceMax) || minExp + 5;

  let experienceScore = 100;
  if (exp < minExp) {
    experienceScore = Math.max(0, 100 - (minExp - exp) * 25);
  } else if (exp > maxExp + 5) {
    experienceScore = 95;
  }

  const finalScore = Math.round((skillScore * 0.7 + experienceScore * 0.3) * 100) / 100;

  return {
    matchScore: Math.min(100, Math.max(0, finalScore)),
    breakdown: {
      skillScore: Math.round(skillScore * 100) / 100,
      experienceScore: Math.round(experienceScore * 100) / 100,
      matchedSkills,
      missingSkills,
      candidateExperienceYears: exp,
      jobExperienceRange: [minExp, maxExp],
    },
  };
}

module.exports = { calculateMatchScore };
