const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Interview = sequelize.define(
    'Interview',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      application_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      scheduled_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      round_type: {
        type: DataTypes.ENUM('screening', 'technical', 'hr', 'managerial'),
        defaultValue: 'technical',
      },
      title: {
        type: DataTypes.STRING(180),
        allowNull: false,
      },
      scheduled_start: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      scheduled_end: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      duration_minutes: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 60,
      },
      mode: {
        type: DataTypes.ENUM('video', 'phone', 'onsite'),
        defaultValue: 'video',
      },
      room_token: {
        type: DataTypes.STRING(120),
        allowNull: false,
        unique: true,
      },
      fallback_link: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      location_address: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM(
          'scheduled',
          'confirmed',
          'reschedule_requested',
          'rescheduled',
          'in_progress',
          'completed',
          'cancelled'
        ),
        defaultValue: 'scheduled',
      },
      reschedule_reason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      reschedule_preferred_time: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      private_notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      shared_code: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
      code_language: {
        type: DataTypes.STRING(30),
        defaultValue: 'javascript',
      },
      started_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      ended_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      actual_duration_seconds: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      reminder_24h_sent: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      reminder_1h_sent: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      tableName: 'interviews',
    }
  );

  return Interview;
};
