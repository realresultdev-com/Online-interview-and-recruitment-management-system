'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('ai_interviews', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      application_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'applications', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      job_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'jobs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      mode: {
        type: Sequelize.ENUM('screening', 'mock'),
        allowNull: false,
        defaultValue: 'mock',
      },
      role_title: { type: Sequelize.STRING(180), allowNull: false },
      topic: { type: Sequelize.STRING(120), allowNull: true },
      difficulty: {
        type: Sequelize.ENUM('easy', 'medium', 'hard'),
        allowNull: false,
        defaultValue: 'medium',
      },
      questions: { type: Sequelize.JSON, allowNull: false },
      answers: { type: Sequelize.JSON, allowNull: true },
      overall_score: { type: Sequelize.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
      technical_score: { type: Sequelize.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
      communication_score: { type: Sequelize.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
      confidence_score: { type: Sequelize.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
      strengths: { type: Sequelize.JSON, allowNull: true },
      improvements: { type: Sequelize.JSON, allowNull: true },
      summary: { type: Sequelize.TEXT, allowNull: true },
      evaluation_engine: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'rubric-nlp' },
      status: {
        type: Sequelize.ENUM('in_progress', 'completed'),
        allowNull: false,
        defaultValue: 'in_progress',
      },
      started_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('ai_interviews', ['user_id', 'mode']);
    await queryInterface.addIndex('ai_interviews', ['application_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('ai_interviews');
  },
};
