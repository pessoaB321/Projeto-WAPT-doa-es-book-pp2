const { DataTypes } = require('sequelize');
const sequelize = require('../config/bd');

const Doacao = sequelize.define('Doacao', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    dataDoacao: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    observacao: {
        type: DataTypes.STRING,
        allowNull: true
    },
    status: {
        type: DataTypes.STRING,
        defaultValue: 'Concluída'
    }
});

module.exports = Doacao;