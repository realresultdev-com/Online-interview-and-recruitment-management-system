const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const CandidateSkill = sequelize.define(
    'CandidateSkill',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      candidate_profile_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      skill_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      proficiency: {
        type: DataTypes.ENUM('beginner', 'intermediate', 'advanced', 'expert'),
        defaultValue: 'intermediate',
      },
      years_of_experience: {
        type: DataTypes.DECIMAL(4, 1),
        defaultValue: 1,
      },
    },
    {
      tableName: 'candidate_skills',
    }
  );

  return CandidateSkill;
};
