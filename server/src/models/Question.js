const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Question = sequelize.define(
    'Question',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      created_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      company_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      title: {
        type: DataTypes.STRING(220),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      category: {
        type: DataTypes.ENUM('coding', 'mcq', 'system_design', 'behavioral'),
        defaultValue: 'coding',
      },
      difficulty: {
        type: DataTypes.ENUM('easy', 'medium', 'hard'),
        defaultValue: 'medium',
      },
      skill_tag: {
        type: DataTypes.STRING(80),
        allowNull: true,
      },
      options: {
        type: DataTypes.JSON, // For MCQ: [{ id: 'A', text: '...' }, ...]
        allowNull: true,
      },
      correct_answer: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      starter_code: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      language: {
        type: DataTypes.STRING(30),
        defaultValue: 'javascript',
      },
    },
    {
      tableName: 'questions',
    }
  );

  return Question;
};
