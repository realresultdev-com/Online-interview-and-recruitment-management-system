const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const InterviewFeedback = sequelize.define(
    'InterviewFeedback',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      interview_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      interviewer_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      technical_rating: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      communication_rating: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      problem_solving_rating: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      culture_fit_rating: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      overall_rating: {
        type: DataTypes.DECIMAL(3, 2),
        allowNull: false,
      },
      strengths: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      concerns: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      recommendation: {
        type: DataTypes.ENUM('strong_hire', 'hire', 'no_hire'),
        allowNull: false,
      },
      private_notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      submitted_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: 'interview_feedback',
    }
  );

  return InterviewFeedback;
};
