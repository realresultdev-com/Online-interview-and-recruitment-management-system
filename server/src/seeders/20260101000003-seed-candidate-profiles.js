'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    const profiles = [
      { id: 1, user_id: 7, headline: 'Full-Stack JavaScript Engineer', location: 'San Francisco, CA', total_experience_years: 3.5, expected_salary: 125000, notice_period_days: 30 },
      { id: 2, user_id: 8, headline: 'Frontend React & TypeScript Specialist', location: 'Remote', total_experience_years: 2.5, expected_salary: 110000, notice_period_days: 15 },
      { id: 3, user_id: 9, headline: 'Backend Node.js & MySQL Developer', location: 'Austin, TX', total_experience_years: 4.0, expected_salary: 130000, notice_period_days: 30 },
      { id: 4, user_id: 10, headline: 'Python & Cloud DevOps Engineer', location: 'Seattle, WA', total_experience_years: 5.0, expected_salary: 145000, notice_period_days: 45 },
      { id: 5, user_id: 11, headline: 'Software Engineering Graduate', location: 'Boston, MA', total_experience_years: 0.5, expected_salary: 85000, notice_period_days: 0 },
      { id: 6, user_id: 12, headline: 'Java Spring Boot Backend Engineer', location: 'New York, NY', total_experience_years: 3.0, expected_salary: 120000, notice_period_days: 30 },
      { id: 7, user_id: 13, headline: 'Senior Full-Stack Architect', location: 'Chicago, IL', total_experience_years: 6.5, expected_salary: 160000, notice_period_days: 30 },
      { id: 8, user_id: 14, headline: 'React Native & Web UI Engineer', location: 'Denver, CO', total_experience_years: 2.0, expected_salary: 105000, notice_period_days: 15 },
      { id: 9, user_id: 15, headline: 'Platform & Kubernetes Engineer', location: 'San Jose, CA', total_experience_years: 4.5, expected_salary: 150000, notice_period_days: 30 },
      { id: 10, user_id: 16, headline: 'Junior Backend & API Developer', location: 'Austin, TX', total_experience_years: 1.0, expected_salary: 90000, notice_period_days: 15 },
    ].map((p) => ({
      ...p,
      summary: `${p.headline} passionate about clean architecture, automated testing, and scalable web applications.`,
      linkedin_url: `https://linkedin.com/in/candidate-${p.user_id}`,
      github_url: `https://github.com/candidate-${p.user_id}`,
      created_at: now,
      updated_at: now,
    }));

    await queryInterface.bulkInsert('candidate_profiles', profiles);

    const educationRows = profiles.map((p, i) => ({
      id: i + 1,
      candidate_profile_id: p.id,
      institution: i % 2 === 0 ? 'State University of Technology' : 'National Institute of Engineering',
      degree: 'B.S.',
      field_of_study: 'Computer Science',
      start_year: 2017,
      end_year: 2021,
      grade: '3.8 GPA',
      created_at: now,
      updated_at: now,
    }));
    await queryInterface.bulkInsert('education', educationRows);

    const experienceRows = profiles
      .filter((p) => p.total_experience_years >= 1)
      .map((p, i) => ({
        id: i + 1,
        candidate_profile_id: p.id,
        company_name: i % 2 === 0 ? 'CloudScale Labs' : 'ByteCraft Solutions',
        title: p.headline,
        location: p.location,
        start_date: '2022-06-01',
        end_date: null,
        is_current: true,
        description: 'Designed, built, and maintained REST APIs, frontend dashboards, and CI/CD workflows.',
        created_at: now,
        updated_at: now,
      }));
    await queryInterface.bulkInsert('experience', experienceRows);

    const skillSets = [
      [1, 2, 3, 4, 5, 6, 17, 19],
      [1, 2, 3, 18, 19],
      [1, 4, 5, 6, 13, 17, 20],
      [8, 9, 13, 14, 15, 7],
      [1, 3, 8, 19],
      [10, 11, 6, 13, 17],
      [1, 2, 3, 4, 6, 13, 15, 20],
      [1, 2, 3, 16, 18],
      [8, 13, 14, 15, 19, 20],
      [4, 5, 6, 8, 17],
    ];

    const candidateSkills = [];
    let csId = 1;
    profiles.forEach((p, idx) => {
      skillSets[idx].forEach((skillId) => {
        candidateSkills.push({
          id: csId++,
          candidate_profile_id: p.id,
          skill_id: skillId,
          proficiency: p.total_experience_years >= 4 ? 'expert' : 'advanced',
          years_of_experience: Math.max(1, Math.min(5, p.total_experience_years)),
          created_at: now,
          updated_at: now,
        });
      });
    });
    await queryInterface.bulkInsert('candidate_skills', candidateSkills);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('candidate_skills', null, {});
    await queryInterface.bulkDelete('experience', null, {});
    await queryInterface.bulkDelete('education', null, {});
    await queryInterface.bulkDelete('candidate_profiles', null, {});
  },
};
