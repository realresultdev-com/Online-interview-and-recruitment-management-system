'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert('roles', [
      { id: 1, name: 'admin', description: 'Platform administrator', created_at: now, updated_at: now },
      { id: 2, name: 'recruiter', description: 'Company recruiter and HR manager', created_at: now, updated_at: now },
      { id: 3, name: 'interviewer', description: 'Technical or HR interviewer', created_at: now, updated_at: now },
      { id: 4, name: 'candidate', description: 'Job applicant', created_at: now, updated_at: now },
    ]);

    const skills = [
      { id: 1, name: 'JavaScript', category: 'Language' },
      { id: 2, name: 'TypeScript', category: 'Language' },
      { id: 3, name: 'React', category: 'Frontend' },
      { id: 4, name: 'Node.js', category: 'Backend' },
      { id: 5, name: 'Express.js', category: 'Backend' },
      { id: 6, name: 'MySQL', category: 'Database' },
      { id: 7, name: 'PostgreSQL', category: 'Database' },
      { id: 8, name: 'Python', category: 'Language' },
      { id: 9, name: 'Django', category: 'Backend' },
      { id: 10, name: 'Java', category: 'Language' },
      { id: 11, name: 'Spring Boot', category: 'Backend' },
      { id: 12, name: 'C++', category: 'Language' },
      { id: 13, name: 'Docker', category: 'DevOps' },
      { id: 14, name: 'Kubernetes', category: 'DevOps' },
      { id: 15, name: 'AWS', category: 'Cloud' },
      { id: 16, name: 'GraphQL', category: 'API' },
      { id: 17, name: 'REST API', category: 'API' },
      { id: 18, name: 'Tailwind CSS', category: 'Frontend' },
      { id: 19, name: 'Git', category: 'Tools' },
      { id: 20, name: 'System Design', category: 'Architecture' },
    ].map((s) => ({ ...s, created_at: now, updated_at: now }));

    await queryInterface.bulkInsert('skills', skills);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('skills', null, {});
    await queryInterface.bulkDelete('roles', null, {});
  },
};
