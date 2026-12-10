const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Resume = sequelize.define(
    'Resume',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      file_name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      file_path: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      mime_type: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      file_size: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      extracted_text: {
        type: DataTypes.TEXT('long'),
        allowNull: true,
      },
      parsed_skills: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      is_primary: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: 'resumes',
    }
  );

  return Resume;
};
