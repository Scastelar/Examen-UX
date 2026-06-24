const express = require("express");
const cors = require("cors");
//const swaggerUi = require("swagger-ui-express");
//const swaggerJsdoc = require("swagger-jsdoc");
require("dotenv").config();

const { sequelize, TaxType, TaxDebt, Payment } = require("./models");

const app = express();
app.use(cors());
app.use(express.json());

/*const specs = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: { title: "API Impuestos UX", version: "1.0.0" },
  },
  apis: ["./src/app.js"],
});*/

//app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs));

app.get("/api/tax-types", async (req, res) => {
  const data = await TaxType.findAll();
  res.json(data);
});

app.get("/api/tax-debts", async (req, res) => {
  const { taxpayerId } = req.query;
  const where = taxpayerId ? { taxpayerId } : {};
  const data = await TaxDebt.findAll({ where, include: TaxType });
  res.json(data);
});

app.post("/api/payments/preview", async (req, res) => {
  const { taxpayerId, taxTypeId } = req.body;
  const debt = await TaxDebt.findOne({
    where: { taxpayerId, taxTypeId, status: "pending" },
  });

  if (!debt) return res.status(404).json({ message: "No hay deuda pendiente" });

  res.json({ debtId: debt.id, period: debt.period, amount: debt.amount });
});

app.post("/api/payments/confirm", async (req, res) => {
  const { debtId, paymentMethod } = req.body;
  const debt = await TaxDebt.findByPk(debtId);

  if (!debt) return res.status(404).json({ message: "Deuda no encontrada" });
  if (debt.status === "paid") return res.status(400).json({ message: "Ya fue pagada" });

  debt.status = "paid";
  await debt.save();

  const payment = await Payment.create({ taxDebtId: debt.id, paymentMethod });

  res.json({ message: "Pago confirmado", payment });
});

async function seed() {
  const count = await TaxType.count();
  if (!count) {
    const [predial, vehicular] = await TaxType.bulkCreate(
      [
        { name: "Predial", description: "Impuesto de propiedad" },
        { name: "Vehicular", description: "Impuesto de vehículo" }
      ],
      { returning: true }
    );

    await TaxDebt.bulkCreate([
      { taxpayerId: "12345678", period: "2026-Q1", amount: 100, taxTypeId: predial.id },
      { taxpayerId: "12345678", period: "2026-Q2", amount: 150, taxTypeId: vehicular.id }
    ]);
  }
}

async function start() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    await seed();

    app.listen(process.env.PORT, () => {
      console.log(`Servidor: http://localhost:${process.env.PORT}`);
      console.log(`Swagger: http://localhost:${process.env.PORT}/api-docs`);
    });
  } catch (error) {
    console.error(error);
  }
}

start();