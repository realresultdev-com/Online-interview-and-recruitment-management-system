const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const AiInterview = sequelize.define(
    'AiInterview',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      application_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      job_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      mode: {
        type: DataTypes.ENUM('screening', 'mock'),
        defaultValue: 'mock',
      },
      role_title: {
        type: DataTypes.STRING(180),
        allowNull: false,
      },
      topic: {
        type: DataTypes.STRING(120),
        allowNull: true,
      },
      difficulty: {
        type: DataTypes.ENUM('easy', 'medium', 'hard'),
        defaultValue: 'medium',
      },
      questions: {
        type: DataTypes.JSON,
        allowNull: false,
      },
      answers: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      overall_score: {
        type: DataTypes.DECIMAL(5, 2),
        defaultValue: 0,
      },
      technical_score: {
        type: DataTypes.DECIMAL(5, 2),
        defaultValue: 0,
      },
      communication_score: {
        type: DataTypes.DECIMAL(5, 2),
        defaultValue: 0,
      },
      confidence_score: {
        type: DataTypes.DECIMAL(5, 2),
        defaultValue: 0,
      },
      strengths: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      improvements: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      summary: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      evaluation_engine: {
        type: DataTypes.STRING(50),
        defaultValue: 'rubric-nlp',
      },
      status: {
        type: DataTypes.ENUM('in_progress', 'completed'),
        defaultValue: 'in_progress',
      },
      started_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: 'ai_interviews',
    }
  );

  return AiInterview;
};
