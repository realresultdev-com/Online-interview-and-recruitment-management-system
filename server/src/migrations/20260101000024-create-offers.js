'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('offers', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      application_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true,
        references: { model: 'applications', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      sent_by: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      role_title: { type: Sequelize.STRING(180), allowNull: false },
      salary_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      salary_currency: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'USD' },
      joining_date: { type: Sequelize.DATEONLY, allowNull: false },
      expiry_date: { type: Sequelize.DATEONLY, allowNull: false },
      benefits: { type: Sequelize.TEXT, allowNull: true },
      terms: { type: Sequelize.TEXT, allowNull: true },
      pdf_path: { type: Sequelize.STRING(255), allowNull: true },
      status: {
        type: Sequelize.ENUM('draft', 'sent', 'accepted', 'declined', 'expired'),
        allowNull: false,
        defaultValue: 'sent',
      },
      candidate_response_note: { type: Sequelize.TEXT, allowNull: true },
      responded_at: { type: Sequelize.DATE, allowNull: true },
      sent_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('offers');
  },
};
