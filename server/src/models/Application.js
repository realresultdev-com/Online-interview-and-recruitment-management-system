const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Application = sequelize.define(
    'Application',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      job_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      candidate_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      resume_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      current_stage_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      cover_note: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      match_score: {
        type: DataTypes.DECIMAL(5, 2),
        defaultValue: 0,
      },
      ai_interview_score: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: true,
      },
      ai_interview_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      match_breakdown: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('active', 'shortlisted', 'rejected', 'hired', 'withdrawn'),
        defaultValue: 'active',
      },
      rejection_reason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      internal_notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      tags: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      applied_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      hired_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: 'applications',
    }
  );

  return Application;
};
