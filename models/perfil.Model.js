const { DataTypes } = require('sequelize');
const sequelize = require('../config/bd');

const Perfil = sequelize.define('Perfil', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    telefone: {
        type: DataTypes.STRING,
        allowNull: true
    },
    cidade: {
        type: DataTypes.STRING,
        allowNull: true
    },
    biografia: {
        type: DataTypes.TEXT,
        allowNull: true
    }
});

module.exports = Perfil;