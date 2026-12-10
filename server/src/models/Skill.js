const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Skill = sequelize.define(
    'Skill',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
      category: {
        type: DataTypes.STRING(80),
        allowNull: true,
      },
    },
    {
      tableName: 'skills',
    }
  );

  return Skill;
};
