'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const deadline = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000);

    const jobs = [
      {
        id: 1,
        company_id: 1,
        recruiter_id: 2,
        title: 'Senior Full-Stack Engineer (React & Node.js)',
        slug: 'senior-full-stack-engineer-aethertech-1',
        description:
          'Lead the design and implementation of customer-facing web portals and distributed Node.js microservices backed by MySQL 8.',
        requirements:
          '3+ years building production React and Express.js applications, strong SQL schema design, and familiarity with Docker.',
        experience_min: 2.0,
        experience_max: 7.0,
        location: 'San Francisco, CA',
        job_type: 'full-time',
        work_mode: 'hybrid',
        salary_min: 120000,
        salary_max: 165000,
        salary_currency: 'USD',
        openings: 3,
        deadline,
        status: 'open',
      },
      {
        id: 2,
        company_id: 1,
        recruiter_id: 2,
        title: 'Frontend Engineer (TypeScript & React)',
        slug: 'frontend-engineer-aethertech-2',
        description:
          'Craft accessible, high-performance user interfaces, real-time collaboration tools, and design systems with React 18 and Tailwind CSS.',
        requirements:
          '2+ years with React, TypeScript, modern CSS, state management, and component testing.',
        experience_min: 1.5,
        experience_max: 5.0,
        location: 'Remote',
        job_type: 'full-time',
        work_mode: 'remote',
        salary_min: 100000,
        salary_max: 140000,
        salary_currency: 'USD',
        openings: 2,
        deadline,
        status: 'open',
      },
      {
        id: 3,
        company_id: 1,
        recruiter_id: 2,
        title: 'Software Engineering Intern',
        slug: 'software-engineering-intern-aethertech-3',
        description:
          'Join our core platform squad for a 12-week paid engineering internship shipping real features alongside senior mentors.',
        requirements:
          'Pursuing CS or related degree, solid fundamentals in JavaScript or Python, Git workflow, and problem-solving skills.',
        experience_min: 0.0,
        experience_max: 1.5,
        location: 'San Francisco, CA',
        job_type: 'intern',
        work_mode: 'onsite',
        salary_min: 45000,
        salary_max: 60000,
        salary_currency: 'USD',
        openings: 4,
        deadline,
        status: 'open',
      },
      {
        id: 4,
        company_id: 2,
        recruiter_id: 3,
        title: 'Backend Platform Engineer (Python & Cloud)',
        slug: 'backend-platform-engineer-novapulse-4',
        description:
          'Build low-latency transaction scoring APIs, event consumers, and containerized infrastructure on AWS and Kubernetes.',
        requirements:
          '3+ years with Python/Django or Node.js, relational databases, Docker, and cloud deployments.',
        experience_min: 3.0,
        experience_max: 8.0,
        location: 'Austin, TX',
        job_type: 'full-time',
        work_mode: 'hybrid',
        salary_min: 130000,
        salary_max: 170000,
        salary_currency: 'USD',
        openings: 2,
        deadline,
        status: 'open',
      },
      {
        id: 5,
        company_id: 2,
        recruiter_id: 3,
        title: 'Contract DevOps & SRE Specialist',
        slug: 'contract-devops-sre-novapulse-5',
        description:
          'Harden CI/CD pipelines, observability dashboards, and multi-region Kubernetes clusters over a 6-month contract.',
        requirements:
          '4+ years operating production Kubernetes, AWS, Terraform/Docker, and automated alerting.',
        experience_min: 3.5,
        experience_max: 10.0,
        location: 'Austin, TX',
        job_type: 'contract',
        work_mode: 'remote',
        salary_min: 140000,
        salary_max: 180000,
        salary_currency: 'USD',
        openings: 1,
        deadline,
        status: 'open',
      },
    ].map((j) => ({ ...j, created_at: now, updated_at: now }));

    await queryInterface.bulkInsert('jobs', jobs);

    const jobSkillsMap = {
      1: [1, 2, 3, 4, 5, 6, 13, 17],
      2: [1, 2, 3, 18, 19],
      3: [1, 3, 8, 19],
      4: [8, 9, 7, 13, 15, 17],
      5: [13, 14, 15, 19, 20],
    };

    const jobSkills = [];
    let jsId = 1;
    Object.entries(jobSkillsMap).forEach(([jobId, skillIds]) => {
      skillIds.forEach((skillId, idx) => {
        jobSkills.push({
          id: jsId++,
          job_id: Number(jobId),
          skill_id: skillId,
          is_required: idx < 4,
          created_at: now,
          updated_at: now,
        });
      });
    });
    await queryInterface.bulkInsert('job_skills', jobSkills);

    const defaultStages = [
      { name: 'Applied', slug: 'applied', stage_order: 1, stage_type: 'applied' },
      { name: 'Screening', slug: 'screening', stage_order: 2, stage_type: 'screening' },
      { name: 'Technical', slug: 'technical', stage_order: 3, stage_type: 'technical' },
      { name: 'HR', slug: 'hr', stage_order: 4, stage_type: 'hr' },
      { name: 'Offer', slug: 'offer', stage_order: 5, stage_type: 'offer' },
      { name: 'Hired', slug: 'hired', stage_order: 6, stage_type: 'hired' },
      { name: 'Rejected', slug: 'rejected', stage_order: 7, stage_type: 'rejected' },
    ];

    const pipelineStages = [];
    let psId = 1;
    jobs.forEach((job) => {
      defaultStages.forEach((st) => {
        pipelineStages.push({
          id: psId++,
          job_id: job.id,
          ...st,
          created_at: now,
          updated_at: now,
        });
      });
    });
    await queryInterface.bulkInsert('pipeline_stages', pipelineStages);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('pipeline_stages', null, {});
    await queryInterface.bulkDelete('job_skills', null, {});
    await queryInterface.bulkDelete('jobs', null, {});
  },
};
