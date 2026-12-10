'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('education', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      candidate_profile_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'candidate_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      institution: { type: Sequelize.STRING(180), allowNull: false },
      degree: { type: Sequelize.STRING(120), allowNull: false },
      field_of_study: { type: Sequelize.STRING(120), allowNull: true },
      start_year: { type: Sequelize.INTEGER, allowNull: true },
      end_year: { type: Sequelize.INTEGER, allowNull: true },
      grade: { type: Sequelize.STRING(40), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('education', ['candidate_profile_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('education');
  },
};
