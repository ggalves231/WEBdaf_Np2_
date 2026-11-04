// Cópia em CommonJS de frontend/src/utils/calcularSimplesNacional.js — mantenha os dois arquivos iguais.

/*
  CALCULADORA TRIBUTÁRIA NAF
  Cálculo estimado do Simples Nacional

  Profissões:
  - Psicólogo: Anexo III ou V (Fator R)
  - Arquiteto: Anexo III ou V (Fator R)
  - Advogado: Anexo IV
  - Médico: Anexo III ou V (Fator R)
  - Dentista: Anexo III ou V (Fator R)

  Referência:
  LC 123/2006
  Resolução CGSN 140/2018
*/

// Tabela do Anexo III
const ANEXO_III = [
  { limite: 180000, aliquota: 0.06, deducao: 0 },
  { limite: 360000, aliquota: 0.112, deducao: 9360 },
  { limite: 720000, aliquota: 0.135, deducao: 17640 },
  { limite: 1800000, aliquota: 0.16, deducao: 35640 },
  { limite: 3600000, aliquota: 0.21, deducao: 125640 },
  { limite: 4800000, aliquota: 0.33, deducao: 648000 },
]

// Tabela do Anexo IV
const ANEXO_IV = [
  { limite: 180000, aliquota: 0.045, deducao: 0 },
  { limite: 360000, aliquota: 0.09, deducao: 8100 },
  { limite: 720000, aliquota: 0.102, deducao: 12420 },
  { limite: 1800000, aliquota: 0.14, deducao: 39780 },
  { limite: 3600000, aliquota: 0.22, deducao: 183780 },
  { limite: 4800000, aliquota: 0.33, deducao: 828000 },
]

// Tabela do Anexo V
const ANEXO_V = [
  { limite: 180000, aliquota: 0.155, deducao: 0 },
  { limite: 360000, aliquota: 0.18, deducao: 4500 },
  { limite: 720000, aliquota: 0.195, deducao: 9900 },
  { limite: 1800000, aliquota: 0.205, deducao: 17100 },
  { limite: 3600000, aliquota: 0.23, deducao: 62100 },
  { limite: 4800000, aliquota: 0.30, deducao: 540000 },
]

// Profissões sujeitas ao Fator R
const PROFISSOES_FATOR_R = [
  'psicologo',
  'arquiteto',
  'medico',
  'dentista',
]

// Identifica o anexo tributário
function identificarAnexo(profissao, resultadoFatorR) {
  if (profissao === 'advogado') {
    return 'Anexo IV'
  }

  if (PROFISSOES_FATOR_R.includes(profissao)) {
    if (!resultadoFatorR) {
      throw new Error(
        'É necessário informar o resultado do Fator R para esta profissão.'
      )
    }

    return resultadoFatorR.anexo
  }

  throw new Error('Profissão não reconhecida.')
}

// Retorna a tabela correspondente ao anexo
function obterTabela(anexo) {
  if (anexo === 'Anexo III') return ANEXO_III
  if (anexo === 'Anexo IV') return ANEXO_IV
  if (anexo === 'Anexo V') return ANEXO_V

  throw new Error('Anexo tributário inválido.')
}

// Encontra a faixa de faturamento
function identificarFaixa(rbt12, tabela) {
  return tabela.find((faixa) => rbt12 <= faixa.limite)
}

// Calcula a alíquota efetiva
function calcularAliquotaEfetiva(rbt12, aliquota, parcelaDeduzir) {
  return (
    (rbt12 * aliquota - parcelaDeduzir) / rbt12
  )
}

// Função principal
function calcularSimplesNacional({
  profissao,
  rendaMensal,
  receita12Meses,
  resultadoFatorR,
}) {
  const receitaMensal = Number(rendaMensal)
  const rbt12 = Number(receita12Meses)

  // Validação do faturamento mensal
  if (
    !Number.isFinite(receitaMensal) ||
    receitaMensal <= 0
  ) {
    throw new Error('Informe um faturamento mensal válido.')
  }


  // Validação da receita acumulada
  if (
    !Number.isFinite(rbt12) ||
    rbt12 <= 0
  ) {
    throw new Error(
      'Informe a receita bruta acumulada dos últimos 12 meses.'
    )
  }

  // Limite geral de enquadramento no Simples Nacional
  if (rbt12 > 4800000) {
    throw new Error(
      'A receita acumulada ultrapassa o limite geral do Simples Nacional.'
    )
  }

  // Identificação do anexo
  const anexo = identificarAnexo(
    profissao,
    resultadoFatorR
  )

  const tabela = obterTabela(anexo)

  // Identificação da faixa
  const faixa = identificarFaixa(rbt12, tabela)

  if (!faixa) {
    throw new Error(
      'Não foi possível identificar a faixa tributária.'
    )
  }

  // Cálculo da alíquota efetiva
  const aliquotaEfetiva = calcularAliquotaEfetiva(
    rbt12,
    faixa.aliquota,
    faixa.deducao
  )

  // Cálculo estimado do DAS
  const dasMensal = receitaMensal * aliquotaEfetiva

  // Retorno dos dados
  return {
    profissao,
    anexo,

    receitaMensal,
    receita12Meses: rbt12,

    faixaLimite: faixa.limite,

    aliquotaNominal: faixa.aliquota,

    parcelaDeduzir: faixa.deducao,

    aliquotaEfetiva: aliquotaEfetiva,  

    dasMensal,

    receitaAposDAS: receitaMensal - dasMensal,
  }
}

module.exports = { calcularSimplesNacional }
