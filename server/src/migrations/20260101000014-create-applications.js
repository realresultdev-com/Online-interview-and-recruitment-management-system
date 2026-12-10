'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('applications', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      job_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'jobs', key: 'id' },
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
      resume_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'resumes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      current_stage_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'pipeline_stages', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      cover_note: { type: Sequelize.TEXT, allowNull: true },
      match_score: { type: Sequelize.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
      match_breakdown: { type: Sequelize.JSON, allowNull: true },
      status: {
        type: Sequelize.ENUM('active', 'shortlisted', 'rejected', 'hired', 'withdrawn'),
        allowNull: false,
        defaultValue: 'active',
      },
      rejection_reason: { type: Sequelize.TEXT, allowNull: true },
      internal_notes: { type: Sequelize.TEXT, allowNull: true },
      tags: { type: Sequelize.JSON, allowNull: true },
      applied_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      hired_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('applications', ['job_id', 'candidate_id'], {
      unique: true,
      name: 'uq_application_job_candidate',
    });
    await queryInterface.addIndex('applications', ['current_stage_id']);
    await queryInterface.addIndex('applications', ['status']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('applications');
  },
};
