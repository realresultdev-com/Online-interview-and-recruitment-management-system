'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const tomorrowStart = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    tomorrowStart.setMinutes(0, 0, 0);
    const tomorrowEnd = new Date(tomorrowStart.getTime() + 60 * 60 * 1000);

    const twoDaysStart = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    twoDaysStart.setMinutes(0, 0, 0);
    const twoDaysEnd = new Date(twoDaysStart.getTime() + 45 * 60 * 1000);

    // Job 1 stages: 1=Applied, 2=Screening, 3=Technical, 4=HR, 5=Offer, 6=Hired, 7=Rejected
    // Job 2 stages: 8..14, Job 3: 15..21, Job 4: 22..28, Job 5: 29..35
    const applications = [
      {
        id: 1,
        job_id: 1,
        candidate_id: 7,
        current_stage_id: 3, // Technical
        cover_note: 'Excited to bring 3.5 years of React and Node.js experience to AetherTech.',
        match_score: 89.5,
        match_breakdown: JSON.stringify({ skillScore: 88, experienceScore: 95, matchedSkills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express.js', 'MySQL', 'REST API'], missingSkills: ['Docker'] }),
        status: 'shortlisted',
        tags: JSON.stringify(['strong-fullstack', 'react']),
        applied_at: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
      },
      {
        id: 2,
        job_id: 1,
        candidate_id: 9,
        current_stage_id: 2, // Screening
        cover_note: 'Backend-focused engineer experienced with MySQL and distributed APIs.',
        match_score: 76.0,
        match_breakdown: JSON.stringify({ skillScore: 70, experienceScore: 100, matchedSkills: ['JavaScript', 'Node.js', 'Express.js', 'MySQL', 'Docker', 'REST API'], missingSkills: ['TypeScript', 'React'] }),
        status: 'active',
        tags: JSON.stringify(['backend-strong']),
        applied_at: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
      },
      {
        id: 3,
        job_id: 1,
        candidate_id: 13,
        current_stage_id: 4, // HR
        cover_note: '6.5 years building full-stack platforms and mentoring engineering teams.',
        match_score: 92.0,
        match_breakdown: JSON.stringify({ skillScore: 90, experienceScore: 100, matchedSkills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'MySQL', 'Docker'], missingSkills: ['Express.js', 'REST API'] }),
        status: 'shortlisted',
        tags: JSON.stringify(['senior', 'architecture']),
        applied_at: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      },
      {
        id: 4,
        job_id: 2,
        candidate_id: 8,
        current_stage_id: 10, // Technical for Job 2
        cover_note: 'Specializing in React 18, TypeScript, and accessible design systems.',
        match_score: 96.0,
        match_breakdown: JSON.stringify({ skillScore: 100, experienceScore: 100, matchedSkills: ['JavaScript', 'TypeScript', 'React', 'Tailwind CSS', 'Git'], missingSkills: [] }),
        status: 'shortlisted',
        tags: JSON.stringify(['ui-expert']),
        applied_at: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
      },
      {
        id: 5,
        job_id: 3,
        candidate_id: 11,
        current_stage_id: 15, // Applied for Job 3
        cover_note: 'CS graduate eager to contribute to AetherTech engineering.',
        match_score: 94.0,
        match_breakdown: JSON.stringify({ skillScore: 100, experienceScore: 100, matchedSkills: ['JavaScript', 'React', 'Python', 'Git'], missingSkills: [] }),
        status: 'active',
        tags: JSON.stringify(['new-grad']),
        applied_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        id: 6,
        job_id: 4,
        candidate_id: 10,
        current_stage_id: 24, // Technical for Job 4
        cover_note: '5 years with Python, Django, PostgreSQL, Docker, and AWS.',
        match_score: 91.5,
        match_breakdown: JSON.stringify({ skillScore: 90, experienceScore: 100, matchedSkills: ['Python', 'Django', 'PostgreSQL', 'Docker', 'AWS'], missingSkills: ['REST API'] }),
        status: 'shortlisted',
        tags: JSON.stringify(['python-aws']),
        applied_at: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000),
      },
    ].map((a) => ({ ...a, created_at: now, updated_at: now }));

    await queryInterface.bulkInsert('applications', applications);

    await queryInterface.bulkInsert('application_stage_history', [
      { id: 1, application_id: 1, from_stage_id: null, to_stage_id: 1, changed_by: 7, notes: 'Application submitted', changed_at: applications[0].applied_at, created_at: now, updated_at: now },
      { id: 2, application_id: 1, from_stage_id: 1, to_stage_id: 2, changed_by: 2, notes: 'Strong resume match', changed_at: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000), created_at: now, updated_at: now },
      { id: 3, application_id: 1, from_stage_id: 2, to_stage_id: 3, changed_by: 2, notes: 'Moved to Technical Round', changed_at: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000), created_at: now, updated_at: now },
      { id: 4, application_id: 3, from_stage_id: null, to_stage_id: 1, changed_by: 13, notes: 'Application submitted', changed_at: applications[2].applied_at, created_at: now, updated_at: now },
      { id: 5, application_id: 3, from_stage_id: 1, to_stage_id: 4, changed_by: 2, notes: 'Fast-tracked to HR after technical screen', changed_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), created_at: now, updated_at: now },
    ]);

    await queryInterface.bulkInsert('interviews', [
      {
        id: 1,
        application_id: 1,
        scheduled_by: 2,
        round_type: 'technical',
        title: 'Technical Coding Interview - Senior Full-Stack Engineer',
        scheduled_start: tomorrowStart,
        scheduled_end: tomorrowEnd,
        duration_minutes: 60,
        mode: 'video',
        room_token: 'room-demo-tech-1001',
        status: 'confirmed',
        code_language: 'javascript',
        shared_code: '// Welcome! Implement twoSum(nums, target)\nfunction twoSum(nums, target) {\n  \n}\n',
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        application_id: 4,
        scheduled_by: 2,
        round_type: 'technical',
        title: 'Frontend Architecture & Live Coding',
        scheduled_start: twoDaysStart,
        scheduled_end: twoDaysEnd,
        duration_minutes: 45,
        mode: 'video',
        room_token: 'room-demo-tech-1002',
        status: 'scheduled',
        code_language: 'javascript',
        shared_code: '// Build a debounce utility function\nfunction debounce(fn, delay) {\n  \n}\n',
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('interview_participants', [
      { id: 1, interview_id: 1, user_id: 4, participant_role: 'interviewer', rsvp_status: 'accepted', created_at: now, updated_at: now },
      { id: 2, interview_id: 1, user_id: 7, participant_role: 'candidate', rsvp_status: 'accepted', created_at: now, updated_at: now },
      { id: 3, interview_id: 2, user_id: 5, participant_role: 'interviewer', rsvp_status: 'accepted', created_at: now, updated_at: now },
      { id: 4, interview_id: 2, user_id: 8, participant_role: 'candidate', rsvp_status: 'pending', created_at: now, updated_at: now },
    ]);

    const questions = [
      {
        id: 1,
        created_by: 4,
        company_id: 1,
        title: 'Two Sum Problem',
        description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
        category: 'coding',
        difficulty: 'easy',
        skill_tag: 'JavaScript',
        starter_code: 'function twoSum(nums, target) {\n  const map = new Map();\n  // Write your solution\n}\nconsole.log(twoSum([2, 7, 11, 15], 9));',
        language: 'javascript',
      },
      {
        id: 2,
        created_by: 4,
        company_id: 1,
        title: 'Valid Parentheses',
        description: 'Determine if an input string containing just (), {}, and [] is valid.',
        category: 'coding',
        difficulty: 'medium',
        skill_tag: 'Algorithms',
        starter_code: 'function isValid(s) {\n  // Write your solution\n}\nconsole.log(isValid("()[]{}"));',
        language: 'javascript',
      },
      {
        id: 3,
        created_by: 2,
        company_id: 1,
        title: 'HTTP Status Code for Resource Conflict',
        description: 'Which HTTP status code best represents a duplicate resource conflict (e.g., duplicate job application)?',
        category: 'mcq',
        difficulty: 'easy',
        skill_tag: 'REST API',
        options: JSON.stringify([
          { id: 'A', text: '400 Bad Request' },
          { id: 'B', text: '404 Not Found' },
          { id: 'C', text: '409 Conflict' },
          { id: 'D', text: '422 Unprocessable Entity' },
        ]),
        correct_answer: 'C',
        language: 'javascript',
      },
      {
        id: 4,
        created_by: 2,
        company_id: 1,
        title: 'React Hook Dependency Array',
        description: 'When does a useEffect hook with an empty dependency array [] execute?',
        category: 'mcq',
        difficulty: 'easy',
        skill_tag: 'React',
        options: JSON.stringify([
          { id: 'A', text: 'On every render' },
          { id: 'B', text: 'Only once after initial mount' },
          { id: 'C', text: 'Only when state updates' },
          { id: 'D', text: 'Never' },
        ]),
        correct_answer: 'B',
        language: 'javascript',
      },
      {
        id: 5,
        created_by: 4,
        company_id: 1,
        title: 'MySQL Index Trade-offs',
        description: 'What is the primary trade-off of adding multiple B-Tree indexes on a heavily written MySQL table?',
        category: 'mcq',
        difficulty: 'medium',
        skill_tag: 'MySQL',
        options: JSON.stringify([
          { id: 'A', text: 'Slower SELECT queries' },
          { id: 'B', text: 'Slower INSERT/UPDATE/DELETE operations and extra disk usage' },
          { id: 'C', text: 'Loss of ACID compliance' },
          { id: 'D', text: 'Foreign keys stop working' },
        ]),
        correct_answer: 'B',
        language: 'javascript',
      },
      {
        id: 6,
        created_by: 5,
        company_id: 1,
        title: 'Design a Rate Limiter',
        description: 'How would you design a distributed API rate limiter supporting sliding windows across multiple Node.js instances?',
        category: 'system_design',
        difficulty: 'hard',
        skill_tag: 'System Design',
        starter_code: null,
        language: 'javascript',
      },
    ].map((q) => ({ ...q, created_at: now, updated_at: now }));

    await queryInterface.bulkInsert('questions', questions);

    await queryInterface.bulkInsert('tests', [
      {
        id: 1,
        job_id: 1,
        created_by: 2,
        title: 'Full-Stack Core Screening Quiz',
        description: 'Quick 15-minute technical screening covering REST APIs, React, and MySQL fundamentals.',
        duration_minutes: 15,
        passing_score: 60,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('test_questions', [
      { id: 1, test_id: 1, question_id: 3, question_order: 1, points: 10, created_at: now, updated_at: now },
      { id: 2, test_id: 1, question_id: 4, question_order: 2, points: 10, created_at: now, updated_at: now },
      { id: 3, test_id: 1, question_id: 5, question_order: 3, points: 10, created_at: now, updated_at: now },
    ]);

    await queryInterface.bulkInsert('notifications', [
      {
        id: 1,
        user_id: 7,
        type: 'interview_scheduled',
        title: 'Technical Interview Scheduled',
        message: 'Your Technical Coding Interview for Senior Full-Stack Engineer is confirmed.',
        link: '/candidate/applications',
        is_read: false,
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        user_id: 2,
        type: 'application_received',
        title: 'New Application Received',
        message: 'Aarav Sharma applied for Senior Full-Stack Engineer (Match: 89.5%).',
        link: '/recruiter/jobs/1/kanban',
        is_read: false,
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('audit_logs', [
      {
        id: 1,
        user_id: 1,
        action: 'SYSTEM_SEED',
        entity_type: 'system',
        entity_id: null,
        details: JSON.stringify({ message: 'Initial platform seed completed' }),
        ip_address: '127.0.0.1',
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('audit_logs', null, {});
    await queryInterface.bulkDelete('notifications', null, {});
    await queryInterface.bulkDelete('test_questions', null, {});
    await queryInterface.bulkDelete('tests', null, {});
    await queryInterface.bulkDelete('questions', null, {});
    await queryInterface.bulkDelete('interview_participants', null, {});
    await queryInterface.bulkDelete('interviews', null, {});
    await queryInterface.bulkDelete('application_stage_history', null, {});
    await queryInterface.bulkDelete('applications', null, {});
  },
};
