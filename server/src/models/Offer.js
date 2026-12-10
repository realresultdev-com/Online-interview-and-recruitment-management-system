const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Offer = sequelize.define(
    'Offer',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      application_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
      },
      sent_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      role_title: {
        type: DataTypes.STRING(180),
        allowNull: false,
      },
      salary_amount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      salary_currency: {
        type: DataTypes.STRING(10),
        defaultValue: 'USD',
      },
      joining_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      expiry_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      benefits: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      terms: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      pdf_path: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('draft', 'sent', 'accepted', 'declined', 'expired'),
        defaultValue: 'sent',
      },
      candidate_response_note: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      responded_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      sent_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: 'offers',
    }
  );

  return Offer;
};
