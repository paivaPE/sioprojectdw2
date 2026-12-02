const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TipoOcorrencia = sequelize.define('TipoOcorrencia', {
    titulo: {
        type: DataTypes.STRING,
        allowNull: false
    },
    gravidade: {
        type: DataTypes.STRING,
        allowNull: false
    }
});

module.exports = TipoOcorrencia;