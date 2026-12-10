'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('candidate_skills', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      candidate_profile_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'candidate_profiles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      skill_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'skills', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      proficiency: {
        type: Sequelize.ENUM('beginner', 'intermediate', 'advanced', 'expert'),
        allowNull: false,
        defaultValue: 'intermediate',
      },
      years_of_experience: { type: Sequelize.DECIMAL(4, 1), allowNull: false, defaultValue: 1 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('candidate_skills', ['candidate_profile_id', 'skill_id'], {
      unique: true,
      name: 'uq_candidate_profile_skill',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('candidate_skills');
  },
};
