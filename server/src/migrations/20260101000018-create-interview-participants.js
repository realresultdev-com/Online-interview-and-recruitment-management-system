'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('interview_participants', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      interview_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'interviews', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      participant_role: {
        type: Sequelize.ENUM('interviewer', 'candidate', 'observer'),
        allowNull: false,
      },
      rsvp_status: {
        type: Sequelize.ENUM('pending', 'accepted', 'declined'),
        allowNull: false,
        defaultValue: 'pending',
      },
      joined_at: { type: Sequelize.DATE, allowNull: true },
      left_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('interview_participants', ['interview_id', 'user_id'], {
      unique: true,
      name: 'uq_interview_participant',
    });
    await queryInterface.addIndex('interview_participants', ['user_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('interview_participants');
  },
};
