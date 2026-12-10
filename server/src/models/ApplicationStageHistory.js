const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ApplicationStageHistory = sequelize.define(
    'ApplicationStageHistory',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      application_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      from_stage_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      to_stage_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      changed_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      changed_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: 'application_stage_history',
    }
  );

  return ApplicationStageHistory;
};
