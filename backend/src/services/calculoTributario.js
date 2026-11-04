// Cópia em CommonJS de frontend/src/utils/calculoTributario.js — mantenha os dois arquivos iguais.
/*
  Regras de cálculo da Calculadora Tributária NAF (ano-calendário 2026).

  Os cálculos são feitos pelos módulos da equipe:
  - calcularFatorR.js          → Fator R e anexo (III ou V);
  - calcularSimplesNacional.js → anexo, faixa, alíquota efetiva e DAS;
  - calcularPF.js              → IRPF mensal com Livro Caixa e redução de 2026.
  Este arquivo apenas adapta as entradas/saídas desses módulos para as telas.

  Este módulo concentra TODA a regra de negócio do frontend: o formulário,
  o comparativo, o PDF, o histórico e o gráfico de ponto de equilíbrio usam
  as mesmas funções. O backend possui uma cópia em CommonJS
  (backend/src/services/calculoTributario.js) que deve ser mantida igual.

  Referências:
  - IRPF mensal 2026 (tabela progressiva) e redução da Lei 15.270/2025;
  - Simples Nacional: LC 123/2006, Anexos III, IV e V;
  - Fator R: art. 18, §§ 5º-J e 5º-M, da LC 123/2006 (folha ÷ receita de 12 meses).

  Simplificações assumidas (constam no relatório técnico):
  - a receita bruta dos últimos 12 meses (RBT12) é estimada como renda mensal x 12;
  - a folha dos últimos 12 meses é estimada como folha mensal x 12;
  - na PJ, o INSS considerado é o de 11% retido sobre o pró-labore;
    a contribuição patronal (CPP) do Anexo IV e o IR sobre o pró-labore não entram.
*/

const { calcularFatorR: calcularFatorREquipe } = require('./calcularFatorR')
const { calcularPF: calcularPFEquipe } = require('./calcularPF')
const { calcularSimplesNacional } = require('./calcularSimplesNacional')

// Sem limite de renda próprio da calculadora: vale o teto do Simples Nacional
// (receita bruta de R$ 4,8 milhões em 12 meses = R$ 400 mil por mês).
const RENDA_MAXIMA_SIMPLES = 4800000 / 12
const SALARIO_MINIMO_2026 = 1621
const ALIQUOTA_INSS_PRO_LABORE = 0.11

const PROFISSOES = [
  { valor: 'psicologo', nome: 'Psicólogo(a)', fatorR: true },
  { valor: 'arquiteto', nome: 'Arquiteto(a)', fatorR: true },
  { valor: 'advogado', nome: 'Advogado(a)', fatorR: false },
  { valor: 'medico', nome: 'Médico(a)', fatorR: true },
  { valor: 'dentista', nome: 'Dentista', fatorR: true },
]

function nomeProfissao(valor) {
  return PROFISSOES.find((p) => p.valor === valor)?.nome || valor
}

/** Indica se a profissão tem o anexo definido pelo Fator R. */
function usaFatorR(valor) {
  return PROFISSOES.some((p) => p.valor === valor && p.fatorR)
}

// Tabela progressiva mensal do IRPF 2026 (a mesma de calcularPF.js), usada só para
// exibir a faixa e a parcela a deduzir na memória de cálculo.
const TABELA_IRPF = [
  { limite: 2428.8, aliquota: 0, deducao: 0 },
  { limite: 2826.65, aliquota: 0.075, deducao: 182.16 },
  { limite: 3751.05, aliquota: 0.15, deducao: 394.16 },
  { limite: 4664.68, aliquota: 0.225, deducao: 675.49 },
  { limite: Infinity, aliquota: 0.275, deducao: 908.73 },
]

/**
 * Valida os dados de entrada. Retorna um objeto { campo: mensagem }
 * vazio quando tudo está correto (usado pelo formulário e pelo backend).
 */
function validarEntrada({ profissao, renda, custos, folhaMensal }, { limiteSimples = true } = {}) {
  const erros = {}
  const rendaNum = Number(renda)
  const custosNum = custos === '' || custos === undefined || custos === null ? 0 : Number(custos)

  if (!PROFISSOES.some((p) => p.valor === profissao)) {
    erros.profissao = 'Selecione uma profissão da lista.'
  }

  if (renda === '' || renda === undefined || renda === null || !Number.isFinite(rendaNum) || rendaNum <= 0) {
    erros.renda = 'Informe a renda mensal (valor maior que zero).'
  } else if (limiteSimples && rendaNum > RENDA_MAXIMA_SIMPLES) {
    erros.renda = 'A renda ultrapassa o limite do Simples Nacional (R$ 4,8 milhões por ano).'
  }

  if (!Number.isFinite(custosNum) || custosNum < 0) {
    erros.custos = 'Informe um valor de custos válido (zero ou maior).'
  }

  if (usaFatorR(profissao)) {
    const folhaNum = Number(folhaMensal)
    if (folhaMensal === '' || folhaMensal === undefined || folhaMensal === null || !Number.isFinite(folhaNum) || folhaNum < 0) {
      erros.folhaMensal = 'Informe a despesa mensal com pró-labore e folha de pagamento.'
    } else if (Number.isFinite(rendaNum) && folhaNum > rendaNum) {
      erros.folhaMensal = 'A folha de pagamento não pode ser maior que a renda mensal.'
    }
  }

  return erros
}

/** Imposto de Renda da Pessoa Física (carnê-leão), calculado por calcularPF.js. */
function calcularPF({ renda, custos = 0 }) {
  const r = calcularPFEquipe({
    rendimentosPF: Number(renda),
    rendimentosPJ: 0,
    despesasLivroCaixa: Number(custos) || 0,
    inss: 0,
    dependentes: 0,
  })
  const faixa = TABELA_IRPF.find((f) => r.baseCalculo <= f.limite)
  const descontoSimplificado = r.tipoDesconto === 'Desconto simplificado'

  return {
    rendimentos: r.rendimentosTributaveis,
    livroCaixa: Math.min(Number(custos) || 0, r.rendimentosTributaveis),
    deducao: r.descontoUtilizado,
    tipoDesconto: r.tipoDesconto,
    base: r.baseCalculo,
    faixa: { aliquota: faixa.aliquota, deducao: faixa.deducao },
    impostoTabela: r.impostoAntesReducao,
    reducao: r.reducaoImposto,
    imposto: r.impostoDevido,
    total: r.impostoDevido,
    aliquotaEfetiva: r.aliquotaEfetiva / 100,
    // Memória de cálculo: cada tributo com base e alíquota aplicada.
    tributos: [
      {
        nome: 'IRPF mensal (carnê-leão)',
        base: r.baseCalculo,
        aliquota: faixa.aliquota,
        detalhe: descontoSimplificado
          ? `Base = renda − desconto simplificado (${moeda(r.descontoUtilizado)}), maior que o Livro Caixa. Parcela a deduzir: ${moeda(faixa.deducao)}.`
          : `Base = renda − Livro Caixa (${moeda(r.descontoUtilizado)}). Parcela a deduzir: ${moeda(faixa.deducao)}.`,
        valor: r.impostoAntesReducao,
      },
      {
        nome: 'Redução do IRPF (Lei 15.270/2025)',
        base: r.rendimentosTributaveis,
        aliquota: null,
        detalhe: 'Aplicada sobre os rendimentos até R$ 7.350,00.',
        valor: -r.reducaoImposto,
      },
    ],
  }
}

/** Calcula o Fator R: folha de 12 meses ÷ receita bruta de 12 meses. */
function calcularFatorR(folha12, rbt12) {
  if (!(rbt12 > 0)) return 0
  return calcularFatorREquipe(rbt12, folha12).percentual / 100
}

/** Pessoa Jurídica no Simples Nacional + INSS sobre o pró-labore. */
function calcularPJ({ profissao, renda, folhaMensal = 0 }) {
  const receita = Number(renda)
  const folha = Number(folhaMensal) || 0
  const rbt12 = receita * 12
  const aplicaFatorR = usaFatorR(profissao)

  // Fator R (calcularFatorR.js): folha de 12 meses ÷ receita bruta de 12 meses.
  const resultadoFatorR = aplicaFatorR ? calcularFatorREquipe(rbt12, folha * 12) : null
  const fatorR = resultadoFatorR ? resultadoFatorR.percentual / 100 : null

  // Simples Nacional (calcularSimplesNacional.js): anexo, faixa, alíquota efetiva e DAS.
  const simples = calcularSimplesNacional({
    profissao,
    rendaMensal: receita,
    receita12Meses: rbt12,
    resultadoFatorR,
  })
  const anexo = simples.anexo.replace('Anexo ', '') // "Anexo III" → "III"
  const faixa = { limite: simples.faixaLimite, aliquota: simples.aliquotaNominal, deducao: simples.parcelaDeduzir }
  const efetiva = simples.aliquotaEfetiva
  const das = simples.dasMensal

  // Pró-labore: nas profissões com Fator R é a folha informada; na advocacia,
  // mantém a estimativa da versão anterior (28% da renda). Nunca abaixo do salário mínimo.
  const proLabore = Math.max(aplicaFatorR ? folha : receita * 0.28, SALARIO_MINIMO_2026)
  const inss = proLabore * ALIQUOTA_INSS_PRO_LABORE
  const total = das + inss

  return {
    receita,
    rbt12,
    folhaMensal: aplicaFatorR ? folha : null,
    folha12: aplicaFatorR ? folha * 12 : null,
    fatorR,
    anexo,
    faixa,
    aliquotaEfetiva: efetiva,
    das,
    proLabore,
    inss,
    total,
    tributos: [
      {
        nome: `Simples Nacional (DAS) — Anexo ${anexo}`,
        base: receita,
        aliquota: efetiva,
        detalhe: `RBT12 estimada ${moeda(rbt12)}; alíquota nominal ${pct(faixa.aliquota)}; parcela a deduzir ${moeda(faixa.deducao)}.`,
        valor: das,
      },
      {
        nome: 'INSS sobre o pró-labore',
        base: proLabore,
        aliquota: ALIQUOTA_INSS_PRO_LABORE,
        detalhe: aplicaFatorR
          ? 'Pró-labore = folha mensal informada (mínimo de um salário mínimo).'
          : 'Pró-labore estimado em 28% da renda (mínimo de um salário mínimo).',
        valor: inss,
      },
    ],
  }
}

/** Monta o comparativo completo entre PF e PJ. */
function calcularComparativo({ profissao, renda, custos = 0, folhaMensal = 0 }) {
  const erros = validarEntrada({ profissao, renda, custos, folhaMensal })
  if (Object.keys(erros).length > 0) {
    const erro = new Error(Object.values(erros)[0])
    erro.campos = erros
    throw erro
  }

  const pf = calcularPF({ renda, custos })
  const pj = calcularPJ({ profissao, renda, folhaMensal })

  let melhorOpcao = 'Empate'
  if (pj.total < pf.total) melhorOpcao = 'PJ'
  else if (pf.total < pj.total) melhorOpcao = 'PF'

  const economiaMensal = Math.abs(pf.total - pj.total)

  return {
    entrada: {
      profissao,
      renda: Number(renda),
      custos: Number(custos) || 0,
      folhaMensal: usaFatorR(profissao) ? Number(folhaMensal) : null,
    },
    pf,
    pj,
    melhorOpcao,
    economiaMensal,
    economiaAnual: economiaMensal * 12,
  }
}

/**
 * Projeta PF x PJ para várias rendas mantendo as proporções informadas
 * (custos/renda e folha/renda), usado no gráfico de ponto de equilíbrio.
 */
function projetarPontoEquilibrio({ profissao, renda, custos = 0, folhaMensal = 0 }) {
  const rendaBase = Number(renda)
  const proporcaoCustos = rendaBase > 0 ? (Number(custos) || 0) / rendaBase : 0
  const proporcaoFolha = rendaBase > 0 ? (Number(folhaMensal) || 0) / rendaBase : 0

  // Faixa do gráfico: até R$ 15.000 ou até o dobro da renda informada (o que for maior),
  // com cerca de 60 pontos e sem passar do teto do Simples Nacional.
  const limite = Math.min(Math.max(15000, rendaBase * 2), RENDA_MAXIMA_SIMPLES)
  // Passo "redondo" (250, 500, 1.000...) para os valores do gráfico ficarem legíveis.
  const passo = [250, 500, 1000, 2000, 2500, 5000, 10000].find((p) => limite / p <= 60) || 10000
  const rendaMaxima = Math.ceil(limite / passo) * passo

  const pontos = []
  for (let r = passo; r <= rendaMaxima + 0.01; r += passo) {
    const pf = calcularPF({ renda: r, custos: r * proporcaoCustos })
    const pj = calcularPJ({ profissao, renda: r, folhaMensal: r * proporcaoFolha })
    pontos.push({ renda: r, pf: pf.total, pj: pj.total })
  }

  // Faixas contínuas em que a PJ fica mais barata que a PF.
  const faixasPJ = []
  let inicio = null
  pontos.forEach((p, i) => {
    if (p.pj < p.pf && inicio === null) inicio = p.renda
    const fim = i === pontos.length - 1 || !(pontos[i + 1].pj < pontos[i + 1].pf)
    if (inicio !== null && p.pj < p.pf && fim) {
      faixasPJ.push({ de: inicio, ate: p.renda })
      inicio = null
    }
  })

  return { pontos, faixasPJ }
}

// Formatadores usados nos detalhes da memória de cálculo.
function moeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function pct(valor, casas = 2) {
  return `${(Number(valor || 0) * 100).toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })}%`
}

module.exports = {
  RENDA_MAXIMA_SIMPLES,
  SALARIO_MINIMO_2026,
  PROFISSOES,
  usaFatorR,
  validarEntrada,
  calcularPF,
  calcularPJ,
  calcularFatorR,
  calcularComparativo,
}
