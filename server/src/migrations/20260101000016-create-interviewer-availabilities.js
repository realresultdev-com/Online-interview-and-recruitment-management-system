'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('interviewer_availabilities', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      interviewer_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      day_of_week: { type: Sequelize.INTEGER, allowNull: true },
      specific_date: { type: Sequelize.DATEONLY, allowNull: true },
      start_time: { type: Sequelize.STRING(10), allowNull: false },
      end_time: { type: Sequelize.STRING(10), allowNull: false },
      is_recurring: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      timezone: { type: Sequelize.STRING(60), allowNull: false, defaultValue: 'UTC' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('interviewer_availabilities', ['interviewer_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('interviewer_availabilities');
  },
};
