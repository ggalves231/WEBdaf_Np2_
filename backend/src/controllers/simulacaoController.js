const asyncHandler = require('../utils/asyncHandler');
const simulacaoService = require('../services/simulacaoService');

const simulacaoController = {
  // POST /api/simulacoes — calcula o comparativo PF x PJ no servidor e grava a simulação
  criar: asyncHandler(async (req, res) => {
    const simulacao = await simulacaoService.criarSimulacao(req.body, req.userId || null);
    res.status(201).json(simulacao);
  }),

  // GET /api/simulacoes — lista as simulações gravadas (resumo)
  listar: asyncHandler(async (req, res) => {
    const simulacoes = await simulacaoService.listarSimulacoes();
    res.status(200).json(simulacoes);
  }),

  // GET /api/simulacoes/:id — simulação completa, com a memória de cálculo
  obter: asyncHandler(async (req, res) => {
    const simulacao = await simulacaoService.obterSimulacao(req.params.id);
    res.status(200).json(simulacao);
  }),

  // DELETE /api/simulacoes/:id — remove uma simulação
  excluir: asyncHandler(async (req, res) => {
    await simulacaoService.excluirSimulacao(req.params.id);
    res.status(200).json({ mensagem: 'Simulação excluída com sucesso.', id: req.params.id });
  }),
};

module.exports = simulacaoController;
