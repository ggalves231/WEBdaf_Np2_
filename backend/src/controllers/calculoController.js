const prisma = require('../config/prisma');
const { calcularComparativo, validarEntrada } = require('../services/calculoTributario');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Rotas da versão 2026.1 (/calculos), mantidas por compatibilidade.
// As regras tributárias ficam em services/calculoTributario.js.
const calculoController = {
  create: asyncHandler(async (req, res) => {
    const { tipoProfissao, faturamento, custos = 0, folhaMensal } = req.body || {};

    const entrada = {
      profissao: tipoProfissao,
      renda: faturamento,
      custos,
      folhaMensal,
    };

    const erros = validarEntrada(entrada);
    if (Object.keys(erros).length > 0) {
      throw new AppError(400, Object.values(erros)[0], { campos: erros });
    }

    const resultado = calcularComparativo(entrada);
    const melhorOpcao =
      resultado.melhorOpcao === 'PJ'
        ? 'Pessoa Jurídica (PJ)'
        : resultado.melhorOpcao === 'PF'
          ? 'Pessoa Física (PF)'
          : 'Empate';

    const novoCalculo = await prisma.calculo.create({
      data: {
        tipoProfissao,
        faturamento: resultado.entrada.renda,
        custos: resultado.entrada.custos,
        folhaMensal: resultado.entrada.folhaMensal,
        fatorR: resultado.pj.fatorR,
        anexo: resultado.pj.anexo,
        impostoPF: resultado.pf.total,
        impostoPJ: resultado.pj.total,
        melhorOpcao,
        economiaMensal: resultado.economiaMensal,
        userId: req.userId,
      },
    });

    return res.status(201).json({
      message: 'Cálculo simulado e salvo com sucesso!',
      calculo: novoCalculo,
      resultado,
    });
  }),

  history: asyncHandler(async (req, res) => {
    const historico = await prisma.calculo.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
    });
    return res.status(200).json(historico);
  }),
};

module.exports = calculoController;
