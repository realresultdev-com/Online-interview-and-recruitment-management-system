const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const InterviewerAvailability = sequelize.define(
    'InterviewerAvailability',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      interviewer_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      day_of_week: {
        type: DataTypes.INTEGER, // 0 (Sunday) - 6 (Saturday)
        allowNull: true,
      },
      specific_date: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      start_time: {
        type: DataTypes.STRING(10), // HH:mm
        allowNull: false,
      },
      end_time: {
        type: DataTypes.STRING(10), // HH:mm
        allowNull: false,
      },
      is_recurring: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      timezone: {
        type: DataTypes.STRING(60),
        defaultValue: 'UTC',
      },
    },
    {
      tableName: 'interviewer_availabilities',
    }
  );

  return InterviewerAvailability;
};
