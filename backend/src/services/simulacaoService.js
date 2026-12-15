const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const parametroService = require('./parametroService');
const { calcularComparativo } = require('./motorCalculo');
const { validarSimulacao, lerCorpo } = require('../validators/simulacaoValidator');

const AVISO =
  'Valores estimativos, calculados com os parâmetros tributários cadastrados. ' +
  'Não substituem a orientação de um contador do NAF.';

// Ordem fixa dos campos de cada tributo na memória de cálculo
function formatarTributo(t) {
  const { tributo, base, aliquota, parcelaDeduzir, valor, somadoAoTotal, detalhe } = t;
  const saida = { tributo, base, aliquota, parcelaDeduzir, valor };
  if (somadoAoTotal !== undefined) saida.somadoAoTotal = somadoAoTotal;
  saida.detalhe = detalhe;
  return saida;
}

/**
 * Converte o registro do banco no formato devolvido pela API.
 * (O PostgreSQL guarda o JSON sem preservar a ordem dos campos;
 * aqui a resposta é remontada sempre na mesma ordem, mais fácil de ler.)
 */
function formatarSimulacao(registro) {
  const r = registro.resultado;
  const { tributos: tributosPF, ...pf } = r.pf;
  const { tributos: tributosPJ, ...pj } = r.pj;
  return {
    id: registro.id,
    criadaEm: registro.createdAt,
    ano: r.ano,
    profissao: r.profissao,
    entrada: r.entrada,
    melhorOpcao: r.melhorOpcao,
    economiaMensal: r.economiaMensal,
    economiaAnual: r.economiaAnual,
    pf: {
      total: pf.total,
      aliquotaEfetiva: pf.aliquotaEfetiva,
      deducaoUtilizada: pf.deducaoUtilizada,
      memoriaCalculo: tributosPF.map(formatarTributo),
    },
    pj: {
      total: pj.total,
      aliquotaEfetiva: pj.aliquotaEfetiva,
      anexo: pj.anexo,
      fatorR: pj.fatorR,
      rbt12: pj.rbt12,
      proLabore: pj.proLabore,
      memoriaCalculo: tributosPJ.map(formatarTributo),
    },
    aviso: r.aviso,
  };
}

/**
 * Valida, calcula e grava uma simulação.
 * @param {object} corpo   req.body
 * @param {string|null} userId  usuário logado (opcional)
 */
async function criarSimulacao(corpo, userId = null) {
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
    throw new AppError(400, 'Envie os dados da simulação em formato JSON.');
  }

  const lido = lerCorpo(corpo);
  const [profissao, parametros] = await Promise.all([
    parametroService.buscarProfissaoPorCodigo(lido.profissao),
    parametroService.buscarParametros(lido.ano),
  ]);

  const { erros, dados } = validarSimulacao(corpo, profissao, parametros.geral.rendaMaxima);
  if (Object.keys(erros).length > 0) {
    throw new AppError(400, Object.values(erros)[0], { campos: erros });
  }

  // Cálculo exclusivamente no servidor
  const comparativo = calcularComparativo(
    { profissao, renda: dados.renda, custos: dados.custos, folha: dados.folha ?? 0 },
    parametros
  );

  const resultado = {
    ano: parametros.ano,
    profissao: {
      codigo: profissao.codigo,
      nome: profissao.nome,
      usaFatorR: profissao.usaFatorR,
    },
    entrada: {
      rendaMensal: dados.renda,
      custosMensais: dados.custos,
      folhaMensal: profissao.usaFatorR ? dados.folha : null,
    },
    ...comparativo,
    aviso: AVISO,
  };

  const registro = await prisma.simulacao.create({
    data: {
      profissaoId: profissao.id,
      ano: parametros.ano,
      rendaMensal: dados.renda,
      custosMensais: dados.custos,
      folhaMensal: resultado.entrada.folhaMensal,
      fatorR: comparativo.pj.fatorR,
      anexo: comparativo.pj.anexo,
      totalPF: comparativo.pf.total,
      totalPJ: comparativo.pj.total,
      melhorOpcao: comparativo.melhorOpcao,
      economiaMensal: comparativo.economiaMensal,
      resultado,
      userId,
    },
  });

  return formatarSimulacao(registro);
}

/** Resumo usado na listagem do histórico (sem a memória de cálculo). */
function resumirSimulacao(registro) {
  return {
    id: registro.id,
    criadaEm: registro.createdAt,
    ano: registro.ano,
    profissao: registro.profissao,
    rendaMensal: registro.rendaMensal,
    custosMensais: registro.custosMensais,
    folhaMensal: registro.folhaMensal,
    totalPF: registro.totalPF,
    totalPJ: registro.totalPJ,
    anexo: registro.anexo,
    fatorR: registro.fatorR,
    melhorOpcao: registro.melhorOpcao,
    economiaMensal: registro.economiaMensal,
  };
}

/** Lista as simulações gravadas, da mais recente para a mais antiga. */
async function listarSimulacoes() {
  const registros = await prisma.simulacao.findMany({
    orderBy: { createdAt: 'desc' },
    include: { profissao: { select: { codigo: true, nome: true } } },
  });
  return registros.map(resumirSimulacao);
}

/** Busca uma simulação pelo id; lança 404 se não existir. */
async function buscarSimulacao(id) {
  const registro = await prisma.simulacao.findUnique({ where: { id } });
  if (!registro) {
    throw new AppError(404, `Simulação não encontrada: ${id}.`);
  }
  return registro;
}

/** Retorna a simulação completa, com a memória de cálculo. */
async function obterSimulacao(id) {
  return formatarSimulacao(await buscarSimulacao(id));
}

/** Remove uma simulação; lança 404 se não existir. */
async function excluirSimulacao(id) {
  await buscarSimulacao(id);
  await prisma.simulacao.delete({ where: { id } });
}

module.exports = {
  criarSimulacao,
  listarSimulacoes,
  obterSimulacao,
  excluirSimulacao,
  formatarSimulacao,
};
