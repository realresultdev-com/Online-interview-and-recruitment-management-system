const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Education = sequelize.define(
    'Education',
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
      institution: {
        type: DataTypes.STRING(180),
        allowNull: false,
      },
      degree: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      field_of_study: {
        type: DataTypes.STRING(120),
        allowNull: true,
      },
      start_year: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      end_year: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      grade: {
        type: DataTypes.STRING(40),
        allowNull: true,
      },
    },
    {
      tableName: 'education',
    }
  );

  return Education;
};
