const express = require('express');
const simulacaoController = require('../controllers/simulacaoController');
const authOpcional = require('../middlewares/authOpcional');

const router = express.Router();

router.post('/', authOpcional, simulacaoController.criar); // POST   /api/simulacoes
router.get('/', simulacaoController.listar);               // GET    /api/simulacoes
router.get('/:id', simulacaoController.obter);             // GET    /api/simulacoes/:id
router.delete('/:id', simulacaoController.excluir);        // DELETE /api/simulacoes/:id

module.exports = router;
