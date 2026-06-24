const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const TaxType = sequelize.define("TaxType", {
  name: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.STRING }
});

const TaxDebt = sequelize.define("TaxDebt", {
  taxpayerId: { type: DataTypes.STRING, allowNull: false },
  amount: { type: DataTypes.FLOAT, allowNull: false },
  status: { type: DataTypes.ENUM("pending", "paid"), defaultValue: "pending" }
});

const Payment = sequelize.define("Payment", {
  paymentMethod: { type: DataTypes.ENUM("card", "transfer", "cash"), allowNull: false },
  confirmedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

TaxType.hasMany(TaxDebt, { foreignKey: "taxTypeId" });
TaxDebt.belongsTo(TaxType, { foreignKey: "taxTypeId" });

TaxDebt.hasOne(Payment, { foreignKey: "taxDebtId" });
Payment.belongsTo(TaxDebt, { foreignKey: "taxDebtId" });

module.exports = { sequelize, TaxType, TaxDebt, Payment };