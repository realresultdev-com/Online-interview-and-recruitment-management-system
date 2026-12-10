'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('candidate_profiles', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      headline: { type: Sequelize.STRING(200), allowNull: true },
      summary: { type: Sequelize.TEXT, allowNull: true },
      location: { type: Sequelize.STRING(150), allowNull: true },
      linkedin_url: { type: Sequelize.STRING(255), allowNull: true },
      github_url: { type: Sequelize.STRING(255), allowNull: true },
      portfolio_url: { type: Sequelize.STRING(255), allowNull: true },
      total_experience_years: { type: Sequelize.DECIMAL(4, 1), allowNull: false, defaultValue: 0 },
      expected_salary: { type: Sequelize.INTEGER, allowNull: true },
      notice_period_days: { type: Sequelize.INTEGER, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('candidate_profiles');
  },
};
