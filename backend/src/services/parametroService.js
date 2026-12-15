const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');

/*
  Leitura das profissões e dos parâmetros tributários gravados no banco.
  Este serviço é usado pelos endpoints de consulta (/api/profissoes e
  /api/parametros) e, na próxima etapa, pelo cálculo da simulação —
  assim a alteração de uma alíquota exige apenas atualizar o banco.
*/

/** Lista as profissões ativas, em ordem alfabética. */
async function listarProfissoes() {
  return prisma.profissao.findMany({
    where: { ativo: true },
    orderBy: { nome: 'asc' },
    select: { id: true, codigo: true, nome: true, usaFatorR: true, anexoPadrao: true },
  });
}

/** Busca uma profissão ativa pelo código (ex.: "medico"). Retorna null se não existir. */
async function buscarProfissaoPorCodigo(codigo) {
  if (typeof codigo !== 'string' || !codigo.trim()) return null;
  return prisma.profissao.findFirst({
    where: { codigo: codigo.trim().toLowerCase(), ativo: true },
    select: { id: true, codigo: true, nome: true, usaFatorR: true, anexoPadrao: true },
  });
}

/** Anos que possuem parâmetros cadastrados, do mais recente para o mais antigo. */
async function listarAnosDisponiveis() {
  const anos = await prisma.parametroTributario.findMany({
    distinct: ['ano'],
    select: { ano: true },
    orderBy: { ano: 'desc' },
  });
  return anos.map((a) => a.ano);
}

/**
 * Converte o parâmetro "ano" da URL. Sem ano, usa o mais recente cadastrado.
 * Lança 400 para ano inválido e 404 quando não há parâmetros para o ano.
 */
async function resolverAno(anoInformado) {
  const anos = await listarAnosDisponiveis();
  if (anos.length === 0) {
    throw new AppError(404, 'Não há parâmetros tributários cadastrados. Execute a carga inicial (npx prisma db seed).');
  }

  if (anoInformado === undefined || anoInformado === '') return anos[0];

  const ano = Number(anoInformado);
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) {
    throw new AppError(400, 'O parâmetro "ano" deve ser um ano válido (ex.: 2026).');
  }
  if (!anos.includes(ano)) {
    throw new AppError(404, `Não há parâmetros tributários cadastrados para o ano ${ano}.`, {
      anosDisponiveis: anos,
    });
  }
  return ano;
}

// Monta uma tabela de faixas na ordem de aplicação.
function tabela(linhas) {
  return linhas
    .sort((a, b) => a.ordem - b.ordem)
    .map((l) => ({ faixa: l.ordem, limite: l.limite, aliquota: l.aliquota, deducao: l.deducao }));
}

// Lê o "valor" (ou a "aliquota") de um parâmetro pelo grupo e chave.
function pegar(linhas, grupo, chave, campo = 'valor') {
  const linha = linhas.find((l) => l.grupo === grupo && l.chave === chave);
  return linha ? linha[campo] : null;
}

/**
 * Retorna os parâmetros de PF e PJ do ano, organizados para uso direto
 * no cálculo e na exibição.
 */
async function buscarParametros(anoInformado) {
  const ano = await resolverAno(anoInformado);

  const linhas = await prisma.parametroTributario.findMany({
    where: { ano },
    orderBy: [{ grupo: 'asc' }, { ordem: 'asc' }],
    include: { profissao: { select: { codigo: true } } },
  });

  const doGrupo = (grupo) => linhas.filter((l) => l.grupo === grupo);

  return {
    ano,
    pf: {
      tabelaIrpf: tabela(doGrupo('IRPF_TABELA')),
      descontoSimplificado: pegar(linhas, 'IRPF_DEDUCOES', 'desconto_simplificado'),
      deducaoDependente: pegar(linhas, 'IRPF_DEDUCOES', 'deducao_dependente'),
      redutorLei15270: {
        limiteIsencao: pegar(linhas, 'IRPF_REDUTOR', 'limite_isencao'),
        valorMaximo: pegar(linhas, 'IRPF_REDUTOR', 'valor_maximo'),
        limiteReducao: pegar(linhas, 'IRPF_REDUTOR', 'limite_reducao'),
        constante: pegar(linhas, 'IRPF_REDUTOR', 'constante'),
        coeficiente: pegar(linhas, 'IRPF_REDUTOR', 'coeficiente', 'aliquota'),
      },
    },
    pj: {
      simplesNacional: {
        III: tabela(doGrupo('SIMPLES_ANEXO_III')),
        IV: tabela(doGrupo('SIMPLES_ANEXO_IV')),
        V: tabela(doGrupo('SIMPLES_ANEXO_V')),
      },
      fatorRLimiteAnexoIII: pegar(linhas, 'FATOR_R', 'limite_anexo_iii', 'aliquota'),
      aliquotaInssProLabore: pegar(linhas, 'INSS', 'aliquota_pro_labore', 'aliquota'),
      proLaboreEstimado: doGrupo('PRO_LABORE').map((l) => ({
        profissao: l.profissao ? l.profissao.codigo : null,
        percentual: l.aliquota,
      })),
    },
    geral: {
      salarioMinimo: pegar(linhas, 'INSS', 'salario_minimo'),
      aliquotaCbs: pegar(linhas, 'CBS_IBS', 'aliquota_cbs', 'aliquota'),
      aliquotaIbs: pegar(linhas, 'CBS_IBS', 'aliquota_ibs', 'aliquota'),
      // 1 = soma CBS/IBS ao total da PJ; 0 = apenas informativo na memória de cálculo
      somarCbsIbsNoTotal: pegar(linhas, 'CBS_IBS', 'somar_no_total') === 1,
      rendaMaxima: pegar(linhas, 'LIMITES', 'renda_maxima'),
    },
  };
}

module.exports = {
  listarProfissoes,
  buscarProfissaoPorCodigo,
  listarAnosDisponiveis,
  buscarParametros,
};
