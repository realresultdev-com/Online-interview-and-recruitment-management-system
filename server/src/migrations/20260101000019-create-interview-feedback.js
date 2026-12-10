'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('interview_feedback', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      interview_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'interviews', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      interviewer_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      technical_rating: { type: Sequelize.INTEGER, allowNull: false },
      communication_rating: { type: Sequelize.INTEGER, allowNull: false },
      problem_solving_rating: { type: Sequelize.INTEGER, allowNull: false },
      culture_fit_rating: { type: Sequelize.INTEGER, allowNull: false },
      overall_rating: { type: Sequelize.DECIMAL(3, 2), allowNull: false },
      strengths: { type: Sequelize.TEXT, allowNull: false },
      concerns: { type: Sequelize.TEXT, allowNull: true },
      recommendation: {
        type: Sequelize.ENUM('strong_hire', 'hire', 'no_hire'),
        allowNull: false,
      },
      private_notes: { type: Sequelize.TEXT, allowNull: true },
      submitted_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('interview_feedback', ['interview_id', 'interviewer_id'], {
      unique: true,
      name: 'uq_feedback_interview_interviewer',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('interview_feedback');
  },
};
