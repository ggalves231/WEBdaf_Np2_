const express = require('express');
const parametroController = require('../controllers/parametroController');

const router = express.Router();

// GET /api/parametros?ano=2026
router.get('/', parametroController.buscar);

module.exports = router;
