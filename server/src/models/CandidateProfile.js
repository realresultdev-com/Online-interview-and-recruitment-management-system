const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const CandidateProfile = sequelize.define(
    'CandidateProfile',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
      },
      headline: {
        type: DataTypes.STRING(200),
        allowNull: true,
      },
      summary: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      location: {
        type: DataTypes.STRING(150),
        allowNull: true,
      },
      linkedin_url: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      github_url: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      portfolio_url: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      total_experience_years: {
        type: DataTypes.DECIMAL(4, 1),
        defaultValue: 0,
      },
      expected_salary: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      notice_period_days: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
    },
    {
      tableName: 'candidate_profiles',
    }
  );

  return CandidateProfile;
};
