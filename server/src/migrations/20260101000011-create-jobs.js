'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('jobs', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      company_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'companies', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      recruiter_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      title: { type: Sequelize.STRING(180), allowNull: false },
      slug: { type: Sequelize.STRING(220), allowNull: false, unique: true },
      description: { type: Sequelize.TEXT, allowNull: false },
      requirements: { type: Sequelize.TEXT, allowNull: true },
      experience_min: { type: Sequelize.DECIMAL(4, 1), allowNull: false, defaultValue: 0 },
      experience_max: { type: Sequelize.DECIMAL(4, 1), allowNull: false, defaultValue: 5 },
      location: { type: Sequelize.STRING(150), allowNull: false },
      job_type: {
        type: Sequelize.ENUM('full-time', 'intern', 'contract', 'part-time'),
        allowNull: false,
        defaultValue: 'full-time',
      },
      work_mode: {
        type: Sequelize.ENUM('onsite', 'remote', 'hybrid'),
        allowNull: false,
        defaultValue: 'hybrid',
      },
      salary_min: { type: Sequelize.INTEGER, allowNull: true },
      salary_max: { type: Sequelize.INTEGER, allowNull: true },
      salary_currency: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'USD' },
      openings: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      deadline: { type: Sequelize.DATE, allowNull: true },
      status: {
        type: Sequelize.ENUM('draft', 'open', 'closed'),
        allowNull: false,
        defaultValue: 'open',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('jobs', ['status', 'job_type']);
    await queryInterface.addIndex('jobs', ['company_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('jobs');
  },
};
