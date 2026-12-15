const express = require('express');
const profissaoController = require('../controllers/profissaoController');

const router = express.Router();

// GET /api/profissoes
router.get('/', profissaoController.listar);

module.exports = router;
