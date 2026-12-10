'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('test_questions', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      test_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'tests', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      question_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'questions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      question_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      points: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 10 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('test_questions', ['test_id', 'question_id'], {
      unique: true,
      name: 'uq_test_question',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('test_questions');
  },
};
