const { DataTypes } = require("sequelize");
const sequelize = require("../config/bd");
const Conta = require("./conta.Model");
const { hashSenha } = require("../utils/senha");

const Administrador = sequelize.define("Administrador", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  nome: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  senha: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  cargo: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: "Administrador",
  },
  status: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: "Ativo",
  },
  foto: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
});

Administrador.hashSenha = hashSenha;

Administrador.bootstrapFromEnvironment = async function bootstrapFromEnvironment() {
  const nome = (process.env.ADMIN_NAME || "").trim();
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const senha = process.env.ADMIN_PASSWORD || "";

  if (!nome || !email || !senha) {
    return null;
  }

  const existente = await Administrador.findOne({ where: { email } });
  if (existente) {
    return existente;
  }

  const contaExistente = await Conta.findOne({ where: { email } });
  if (contaExistente) {
    console.warn(
      "Administrador não criado: ADMIN_EMAIL já pertence a uma conta de usuário.",
    );
    return null;
  }

  return Administrador.create({
    nome,
    email,
    senha: await hashSenha(senha),
    cargo: "Administrador",
    status: "Ativo",
  });
};

module.exports = Administrador;
