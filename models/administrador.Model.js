const { DataTypes } = require("sequelize");
const crypto = require("crypto");
const { promisify } = require("util");
const sequelize = require("../config/bd");

const scrypt = promisify(crypto.scrypt);

async function hashSenha(senha) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = await scrypt(senha, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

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

  return Administrador.create({
    nome,
    email,
    senha: await hashSenha(senha),
    cargo: "Administrador",
    status: "Ativo",
  });
};

module.exports = Administrador;
