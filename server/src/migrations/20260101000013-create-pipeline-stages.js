'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('pipeline_stages', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      job_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'jobs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      name: { type: Sequelize.STRING(80), allowNull: false },
      slug: { type: Sequelize.STRING(80), allowNull: false },
      stage_order: { type: Sequelize.INTEGER, allowNull: false },
      stage_type: {
        type: Sequelize.ENUM(
          'applied',
          'screening',
          'technical',
          'hr',
          'offer',
          'hired',
          'rejected',
          'custom'
        ),
        allowNull: false,
        defaultValue: 'custom',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('pipeline_stages', ['job_id', 'stage_order']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('pipeline_stages');
  },
};
