const { sequelize, Role, Skill } = require('../../models');

async function setupTestDb() {
  await sequelize.sync({ force: true });
  await seedBaseData();
}

async function seedBaseData() {
  await Role.bulkCreate([
    { id: 1, name: 'admin', description: 'Admin' },
    { id: 2, name: 'recruiter', description: 'Recruiter' },
    { id: 3, name: 'interviewer', description: 'Interviewer' },
    { id: 4, name: 'candidate', description: 'Candidate' },
  ]);

  await Skill.bulkCreate([
    { name: 'JavaScript', category: 'Language' },
    { name: 'React', category: 'Frontend' },
    { name: 'Node.js', category: 'Backend' },
    { name: 'MySQL', category: 'Database' },
  ]);
}

async function resetTestDb() {
  await sequelize.sync({ force: true });
  await seedBaseData();
}

async function closeTestDb() {
  await sequelize.close();
}

module.exports = { setupTestDb, resetTestDb, closeTestDb };
