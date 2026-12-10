'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('interviews', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      application_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      scheduled_by: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      round_type: {
        type: Sequelize.ENUM('screening', 'technical', 'hr', 'managerial'),
        allowNull: false,
        defaultValue: 'technical',
      },
      title: { type: Sequelize.STRING(180), allowNull: false },
      scheduled_start: { type: Sequelize.DATE, allowNull: false },
      scheduled_end: { type: Sequelize.DATE, allowNull: false },
      duration_minutes: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 60 },
      mode: {
        type: Sequelize.ENUM('video', 'phone', 'onsite'),
        allowNull: false,
        defaultValue: 'video',
      },
      room_token: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      fallback_link: { type: Sequelize.STRING(255), allowNull: true },
      location_address: { type: Sequelize.STRING(255), allowNull: true },
      status: {
        type: Sequelize.ENUM(
          'scheduled',
          'confirmed',
          'reschedule_requested',
          'rescheduled',
          'in_progress',
          'completed',
          'cancelled'
        ),
        allowNull: false,
        defaultValue: 'scheduled',
      },
      reschedule_reason: { type: Sequelize.TEXT, allowNull: true },
      reschedule_preferred_time: { type: Sequelize.DATE, allowNull: true },
      private_notes: { type: Sequelize.TEXT, allowNull: true },
      shared_code: { type: Sequelize.TEXT('long'), allowNull: true },
      code_language: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'javascript' },
      started_at: { type: Sequelize.DATE, allowNull: true },
      ended_at: { type: Sequelize.DATE, allowNull: true },
      actual_duration_seconds: { type: Sequelize.INTEGER, allowNull: true },
      reminder_24h_sent: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      reminder_1h_sent: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('interviews', ['application_id']);
    await queryInterface.addIndex('interviews', ['scheduled_start', 'scheduled_end']);
    await queryInterface.addIndex('interviews', ['status']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('interviews');
  },
};
