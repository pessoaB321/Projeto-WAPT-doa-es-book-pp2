const { DataTypes } = require("sequelize");
const sequelize = require("../config/bd");

const Livro = sequelize.define("Livro", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  titulo: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  autor: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  estadoConservacao: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  dataDoacao: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  contaId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  status: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "Pendente",
  },
});

module.exports = Livro;
