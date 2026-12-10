const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PipelineStage = sequelize.define(
    'PipelineStage',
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
      name: {
        type: DataTypes.STRING(80),
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING(80),
        allowNull: false,
      },
      stage_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      stage_type: {
        type: DataTypes.ENUM(
          'applied',
          'screening',
          'technical',
          'hr',
          'offer',
          'hired',
          'rejected',
          'custom'
        ),
        defaultValue: 'custom',
      },
    },
    {
      tableName: 'pipeline_stages',
    }
  );

  return PipelineStage;
};
