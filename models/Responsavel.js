const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Responsavel = sequelize.define('Responsavel', {
    nome: {
        type: DataTypes.STRING,
        allowNull: false
    },
    telefone: {
        type: DataTypes.STRING,
        allowNull: false
    }
});

module.exports = Responsavel;