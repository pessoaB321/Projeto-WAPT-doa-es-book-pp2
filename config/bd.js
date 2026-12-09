require("dotenv").config();
const { Sequelize } = require("sequelize");

const dbProvider = process.env.DB_PROVIDER?.toLowerCase();

if (dbProvider && !["sqlite", "supabase"].includes(dbProvider)) {
  throw new Error("DB_PROVIDER deve ser 'sqlite' ou 'supabase'.");
}

const usarPostgres =
  dbProvider === "supabase" ||
  (dbProvider !== "sqlite" &&
    process.env.NODE_ENV === "production" &&
    Boolean(process.env.DATABASE_URL));

if (usarPostgres && !process.env.DATABASE_URL) {
  throw new Error("Defina DATABASE_URL para usar o banco Supabase/PostgreSQL.");
}

const sequelize = usarPostgres
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect: "postgres",
      protocol: "postgres",
      logging: false,
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      },
    })
  : new Sequelize({
      dialect: "sqlite",
      storage: "./bd.sqlite",
      logging: false,
    });

module.exports = sequelize;
