'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('experience', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      candidate_profile_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'candidate_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      company_name: { type: Sequelize.STRING(180), allowNull: false },
      title: { type: Sequelize.STRING(150), allowNull: false },
      location: { type: Sequelize.STRING(120), allowNull: true },
      start_date: { type: Sequelize.DATEONLY, allowNull: false },
      end_date: { type: Sequelize.DATEONLY, allowNull: true },
      is_current: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('experience', ['candidate_profile_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('experience');
  },
};
