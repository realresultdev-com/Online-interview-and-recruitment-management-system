'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('test_attempts', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      test_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'tests', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      application_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      candidate_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      answers: { type: Sequelize.JSON, allowNull: true },
      score: { type: Sequelize.DECIMAL(6, 2), allowNull: false, defaultValue: 0 },
      max_score: { type: Sequelize.DECIMAL(6, 2), allowNull: false, defaultValue: 0 },
      percentage: { type: Sequelize.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
      passed: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      tab_switch_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      started_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      submitted_at: { type: Sequelize.DATE, allowNull: true },
      status: {
        type: Sequelize.ENUM('in_progress', 'submitted', 'expired'),
        allowNull: false,
        defaultValue: 'in_progress',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('test_attempts', ['test_id', 'application_id'], {
      unique: true,
      name: 'uq_test_attempt_application',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('test_attempts');
  },
};
