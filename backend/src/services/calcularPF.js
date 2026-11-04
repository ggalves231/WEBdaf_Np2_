// Cópia em CommonJS de frontend/src/utils/calcularPF.js — mantenha os dois arquivos iguais.

// Tabela progressiva mensal do IRPF - 2026
const TABELA_IRPF = [
  { limite: 2428.80, aliquota: 0, deducao: 0 },
  { limite: 2826.65, aliquota: 0.075, deducao: 182.16 },
  { limite: 3751.05, aliquota: 0.15, deducao: 394.16 },
  { limite: 4664.68, aliquota: 0.225, deducao: 675.49 },
  { limite: Infinity, aliquota: 0.275, deducao: 908.73 },
]

const DEDUCAO_DEPENDENTE = 189.59
const DESCONTO_SIMPLIFICADO = 607.20

function calcularImpostoProgressivo(baseCalculo) {
  const faixa = TABELA_IRPF.find(
    (item) => baseCalculo <= item.limite
  )

  return Math.max(
    0,
    baseCalculo * faixa.aliquota - faixa.deducao
  )
}

function calcularPF({
  rendimentosPF,
  rendimentosPJ,
  despesasLivroCaixa,
  inss,
  dependentes,
}) {
  const valores = [
    rendimentosPF,
    rendimentosPJ,
    despesasLivroCaixa,
    inss,
    dependentes,
  ].map(Number)

  if (
    valores.some((valor) => !Number.isFinite(valor) || valor < 0)
  ) {
    throw new Error('Informe valores válidos para o cálculo da Pessoa Física.')
  }

  const [
    rendaPF,
    rendaPJ,
    despesas,
    contribuicaoINSS,
    quantidadeDependentes,
  ] = valores

  if (!Number.isInteger(quantidadeDependentes)) {
    throw new Error('A quantidade de dependentes deve ser um número inteiro.')
  }

  const rendimentosTributaveis = rendaPF + rendaPJ

  if (rendimentosTributaveis <= 0) {
    throw new Error('Os rendimentos devem ser maiores que zero.')
  }

  // O Livro Caixa não pode ultrapassar os rendimentos do mês.
  const livroCaixaDedutivel = Math.min(
    despesas,
    rendimentosTributaveis
  )

  // Cálculo das deduções legais.
  const deducoesLegais =
    livroCaixaDedutivel +
    contribuicaoINSS +
    quantidadeDependentes * DEDUCAO_DEPENDENTE

  // Compara deduções legais com desconto simplificado.
  const descontoUtilizado = Math.max(
    deducoesLegais,
    DESCONTO_SIMPLIFICADO
  )

  const tipoDesconto =
    deducoesLegais >= DESCONTO_SIMPLIFICADO
      ? 'Deduções legais'
      : 'Desconto simplificado'

  // Base de cálculo mensal.
  const baseCalculo = Math.max(
    0,
    rendimentosTributaveis - descontoUtilizado
  )

  // Aplicação da tabela progressiva.
  const impostoAntesReducao =
    calcularImpostoProgressivo(baseCalculo)

  // Redução adicional prevista para 2026.
  let reducaoImposto = 0

  if (rendimentosTributaveis <= 5000) {
    reducaoImposto = Math.min(impostoAntesReducao, 312.89)
  } else if (rendimentosTributaveis <= 7350) {
    reducaoImposto = Math.max(
      0,
      978.62 - 0.133145 * rendimentosTributaveis
    )
  }

  // O imposto nunca pode ficar negativo.
  reducaoImposto = Math.min(
    impostoAntesReducao,
    reducaoImposto
  )

  const impostoDevido = Math.max(
    0,
    impostoAntesReducao - reducaoImposto
  )

  const aliquotaEfetiva =
    (impostoDevido / rendimentosTributaveis) * 100

  return {
    rendimentosTributaveis,
    deducoesLegais,
    descontoUtilizado,
    tipoDesconto,
    baseCalculo,
    impostoAntesReducao,
    reducaoImposto,
    impostoDevido,
    aliquotaEfetiva,
    impostoAnualProjetado: impostoDevido * 12,
  }
}

module.exports = { calcularPF }
