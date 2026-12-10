const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const JobSkill = sequelize.define(
    'JobSkill',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      job_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      skill_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      is_required: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: 'job_skills',
    }
  );

  return JobSkill;
};
