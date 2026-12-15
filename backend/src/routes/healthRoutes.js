const express = require('express');
const healthController = require('../controllers/healthController');

const router = express.Router();

// GET /health — verificação de funcionamento do servidor
router.get('/', healthController.check);

module.exports = router;
