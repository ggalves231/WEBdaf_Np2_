const asyncHandler = require('../utils/asyncHandler');
const parametroService = require('../services/parametroService');

const parametroController = {
  // GET /api/parametros?ano=2026 — faixas, alíquotas e demais parâmetros de PF e PJ.
  // Sem "ano", retorna o ano mais recente cadastrado.
  buscar: asyncHandler(async (req, res) => {
    const parametros = await parametroService.buscarParametros(req.query.ano);
    res.status(200).json(parametros);
  }),
};

module.exports = parametroController;
