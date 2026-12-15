const asyncHandler = require('../utils/asyncHandler');
const parametroService = require('../services/parametroService');

const profissaoController = {
  // GET /api/profissoes — lista as profissões e se cada uma usa o Fator R
  listar: asyncHandler(async (req, res) => {
    const profissoes = await parametroService.listarProfissoes();
    res.status(200).json(profissoes);
  }),
};

module.exports = profissaoController;
