const express = require('express');
const authRoutes = require('./authRoutes');
const calculoRoutes = require('./calculoRoutes');
const profissaoRoutes = require('./profissaoRoutes');
const parametroRoutes = require('./parametroRoutes');
const simulacaoRoutes = require('./simulacaoRoutes');

/**
 * Roteador principal da API, montado em /api (ver app.js).
 * Endpoints: /api/profissoes, /api/parametros e /api/simulacoes
 */
const router = express.Router();

router.use('/profissoes', profissaoRoutes);
router.use('/parametros', parametroRoutes);
router.use('/simulacoes', simulacaoRoutes);
router.use('/auth', authRoutes);
router.use('/calculos', calculoRoutes);

module.exports = router;
