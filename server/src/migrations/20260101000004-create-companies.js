'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('companies', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      owner_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      name: { type: Sequelize.STRING(150), allowNull: false },
      slug: { type: Sequelize.STRING(180), allowNull: false, unique: true },
      logo_url: { type: Sequelize.STRING(255), allowNull: true },
      website: { type: Sequelize.STRING(255), allowNull: true },
      industry: { type: Sequelize.STRING(100), allowNull: true },
      size: { type: Sequelize.STRING(50), allowNull: true },
      location: { type: Sequelize.STRING(150), allowNull: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      is_verified: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    if (queryInterface.sequelize.getDialect() !== 'sqlite') {
      await queryInterface.addConstraint('users', {
        fields: ['company_id'],
        type: 'foreign key',
        name: 'fk_users_company_id',
        references: { table: 'companies', field: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      });
    }
  },

  async down(queryInterface) {
    if (queryInterface.sequelize.getDialect() !== 'sqlite') {
      await queryInterface.removeConstraint('users', 'fk_users_company_id');
    }
    await queryInterface.dropTable('companies');
  },
};
