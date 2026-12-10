'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('questions', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      created_by: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      company_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'companies', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      title: { type: Sequelize.STRING(220), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: false },
      category: {
        type: Sequelize.ENUM('coding', 'mcq', 'system_design', 'behavioral'),
        allowNull: false,
        defaultValue: 'coding',
      },
      difficulty: {
        type: Sequelize.ENUM('easy', 'medium', 'hard'),
        allowNull: false,
        defaultValue: 'medium',
      },
      skill_tag: { type: Sequelize.STRING(80), allowNull: true },
      options: { type: Sequelize.JSON, allowNull: true },
      correct_answer: { type: Sequelize.STRING(255), allowNull: true },
      starter_code: { type: Sequelize.TEXT, allowNull: true },
      language: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'javascript' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('questions', ['category', 'difficulty']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('questions');
  },
};
