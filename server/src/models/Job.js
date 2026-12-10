const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Job = sequelize.define(
    'Job',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      company_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      recruiter_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING(180),
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING(220),
        allowNull: false,
        unique: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      requirements: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      experience_min: {
        type: DataTypes.DECIMAL(4, 1),
        defaultValue: 0,
      },
      experience_max: {
        type: DataTypes.DECIMAL(4, 1),
        defaultValue: 5,
      },
      location: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },
      job_type: {
        type: DataTypes.ENUM('full-time', 'intern', 'contract', 'part-time'),
        defaultValue: 'full-time',
      },
      work_mode: {
        type: DataTypes.ENUM('onsite', 'remote', 'hybrid'),
        defaultValue: 'hybrid',
      },
      salary_min: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      salary_max: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      salary_currency: {
        type: DataTypes.STRING(10),
        defaultValue: 'USD',
      },
      openings: {
        type: DataTypes.INTEGER,
        defaultValue: 1,
      },
      deadline: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('draft', 'open', 'closed'),
        defaultValue: 'open',
      },
    },
    {
      tableName: 'jobs',
    }
  );

  return Job;
};
