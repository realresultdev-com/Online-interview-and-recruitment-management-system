const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const InterviewParticipant = sequelize.define(
    'InterviewParticipant',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      interview_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      participant_role: {
        type: DataTypes.ENUM('interviewer', 'candidate', 'observer'),
        allowNull: false,
      },
      rsvp_status: {
        type: DataTypes.ENUM('pending', 'accepted', 'declined'),
        defaultValue: 'pending',
      },
      joined_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      left_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: 'interview_participants',
    }
  );

  return InterviewParticipant;
};
