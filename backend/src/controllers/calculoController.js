const prisma = require('../config/prisma');
const { calcularComparativo, validarEntrada } = require('../services/calculoTributario');

// As regras tributárias ficam em services/calculoTributario.js (mesma lógica do frontend),
// para que o valor salvo no histórico seja idêntico ao exibido ao usuário.
const calculoController = {
  create: async (req, res) => {
    try {
      const { tipoProfissao, faturamento, custos = 0, folhaMensal } = req.body;

      const entrada = {
        profissao: tipoProfissao,
        renda: faturamento,
        custos,
        folhaMensal,
      };

      const erros = validarEntrada(entrada);
      if (Object.keys(erros).length > 0) {
        return res.status(400).json({ error: Object.values(erros)[0], campos: erros });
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
    } catch (error) {
      console.error('Erro ao processar cálculo:', error);
      return res.status(500).json({ error: 'Erro interno do servidor ao processar o cálculo tributário.' });
    }
  },

  history: async (req, res) => {
    try {
      const historico = await prisma.calculo.findMany({
        where: { userId: req.userId },
        orderBy: { createdAt: 'desc' },
      });
      return res.status(200).json(historico);
    } catch (error) {
      console.error('Erro ao buscar histórico:', error);
      return res.status(500).json({ error: 'Erro interno do servidor ao buscar o histórico.' });
    }
  },
};

module.exports = calculoController;
