const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const TestAttempt = sequelize.define(
    'TestAttempt',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      test_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      application_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      candidate_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      answers: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      score: {
        type: DataTypes.DECIMAL(6, 2),
        defaultValue: 0,
      },
      max_score: {
        type: DataTypes.DECIMAL(6, 2),
        defaultValue: 0,
      },
      percentage: {
        type: DataTypes.DECIMAL(5, 2),
        defaultValue: 0,
      },
      passed: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      tab_switch_count: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
      started_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      submitted_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('in_progress', 'submitted', 'expired'),
        defaultValue: 'in_progress',
      },
    },
    {
      tableName: 'test_attempts',
    }
  );

  return TestAttempt;
};
