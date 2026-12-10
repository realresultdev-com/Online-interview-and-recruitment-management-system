'use strict';

const bcrypt = require('bcrypt');

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const passwordHash = await bcrypt.hash('Password@123', 10);

    // 1 Admin, 2 Recruiters, 3 Interviewers, 10 Candidates = 16 users
    const users = [
      {
        id: 1,
        role_id: 1,
        company_id: null,
        email: 'admin@oirms.dev',
        password_hash: passwordHash,
        first_name: 'Elena',
        last_name: 'Vance',
        phone: '+1-555-0100',
        is_verified: true,
        is_active: true,
      },
      {
        id: 2,
        role_id: 2,
        company_id: null,
        email: 'recruiter1@oirms.dev',
        password_hash: passwordHash,
        first_name: 'Marcus',
        last_name: 'Chen',
        phone: '+1-555-0101',
        is_verified: true,
        is_active: true,
      },
      {
        id: 3,
        role_id: 2,
        company_id: null,
        email: 'recruiter2@oirms.dev',
        password_hash: passwordHash,
        first_name: 'Sophia',
        last_name: 'Patel',
        phone: '+1-555-0102',
        is_verified: true,
        is_active: true,
      },
      {
        id: 4,
        role_id: 3,
        company_id: null,
        email: 'interviewer1@oirms.dev',
        password_hash: passwordHash,
        first_name: 'David',
        last_name: 'Kim',
        phone: '+1-555-0103',
        is_verified: true,
        is_active: true,
      },
      {
        id: 5,
        role_id: 3,
        company_id: null,
        email: 'interviewer2@oirms.dev',
        password_hash: passwordHash,
        first_name: 'Priya',
        last_name: 'Nair',
        phone: '+1-555-0104',
        is_verified: true,
        is_active: true,
      },
      {
        id: 6,
        role_id: 3,
        company_id: null,
        email: 'interviewer3@oirms.dev',
        password_hash: passwordHash,
        first_name: 'Liam',
        last_name: 'OConnor',
        phone: '+1-555-0105',
        is_verified: true,
        is_active: true,
      },
    ];

    const candidateNames = [
      ['Aarav', 'Sharma'],
      ['Maya', 'Lin'],
      ['Noah', 'Williams'],
      ['Zara', 'Al-Mansoor'],
      ['Ethan', 'Brooks'],
      ['Ananya', 'Rao'],
      ['Lucas', 'Fernandez'],
      ['Chloe', 'Dubois'],
      ['Rohan', 'Mehta'],
      ['Hannah', 'Park'],
    ];

    candidateNames.forEach(([first, last], idx) => {
      users.push({
        id: 7 + idx,
        role_id: 4,
        company_id: null,
        email: `candidate${idx + 1}@oirms.dev`,
        password_hash: passwordHash,
        first_name: first,
        last_name: last,
        phone: `+1-555-020${idx}`,
        is_verified: true,
        is_active: true,
      });
    });

    await queryInterface.bulkInsert(
      'users',
      users.map((u) => ({ ...u, created_at: now, updated_at: now }))
    );

    await queryInterface.bulkInsert('companies', [
      {
        id: 1,
        owner_id: 2,
        name: 'AetherTech Systems',
        slug: 'aethertech-systems',
        website: 'https://aethertech.example.com',
        industry: 'Cloud & Enterprise Software',
        size: '201-500',
        location: 'San Francisco, CA',
        description:
          'AetherTech builds resilient distributed cloud platforms, developer tooling, and real-time analytics infrastructure.',
        is_verified: true,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        owner_id: 3,
        name: 'NovaPulse AI',
        slug: 'novapulse-ai',
        website: 'https://novapulse.example.com',
        industry: 'Data & Fintech Engineering',
        size: '51-200',
        location: 'Austin, TX',
        description:
          'NovaPulse powers real-time fraud detection, streaming pipelines, and modern developer APIs for fintech teams.',
        is_verified: true,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    // Link recruiters and interviewers to companies
    await queryInterface.bulkUpdate('users', { company_id: 1 }, { id: [2, 4, 5] });
    await queryInterface.bulkUpdate('users', { company_id: 2 }, { id: [3, 6] });

    // Seed interviewer availability slots (Mon-Fri 09:00-17:00 UTC)
    const availabilities = [];
    let availId = 1;
    [4, 5, 6].forEach((interviewerId) => {
      [1, 2, 3, 4, 5].forEach((dayOfWeek) => {
        availabilities.push({
          id: availId++,
          interviewer_id: interviewerId,
          day_of_week: dayOfWeek,
          start_time: '09:00',
          end_time: '17:00',
          is_recurring: true,
          timezone: 'UTC',
          created_at: now,
          updated_at: now,
        });
      });
    });
    await queryInterface.bulkInsert('interviewer_availabilities', availabilities);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('interviewer_availabilities', null, {});
    await queryInterface.bulkUpdate('users', { company_id: null }, {});
    await queryInterface.bulkDelete('companies', null, {});
    await queryInterface.bulkDelete('users', null, {});
  },
};
