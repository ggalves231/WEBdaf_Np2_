/*
  Motor de cálculo tributário PF x PJ (executado somente no back-end).

  Todas as faixas, alíquotas e valores vêm do objeto "parametros", lido do
  banco por parametroService.buscarParametros(). Nenhum número tributário
  fica fixo neste arquivo: para mudar uma alíquota, basta atualizar o banco.

  Referências:
  - IRPF mensal (tabela progressiva) e redutor da Lei nº 15.270/2025;
  - Simples Nacional: LC 123/2006, Anexos III, IV e V;
  - Fator R: folha de 12 meses ÷ receita bruta de 12 meses (LC 123/2006, art. 18, § 5º-J e § 5º-M);
  - CBS e IBS: alíquotas de transição da LC 214/2025.

  Simplificações (mesmas da versão anterior, registradas no relatório técnico):
  - RBT12 (receita bruta de 12 meses) = renda mensal x 12;
  - folha de 12 meses = folha mensal x 12;
  - PF: IRPF pelo carnê-leão, com Livro Caixa ou desconto simplificado (o que for maior);
  - PJ: DAS do Simples + INSS de 11% sobre o pró-labore (mínimo de um salário mínimo).
    A CPP do Anexo IV e o IR sobre o pró-labore não entram na estimativa.
*/

const arred = (v, casas = 2) => Math.round((Number(v) + Number.EPSILON) * 10 ** casas) / 10 ** casas;

/** Encontra a faixa em que o valor se enquadra (limite null = sem teto). */
function encontrarFaixa(tabela, valor) {
  return tabela.find((f) => f.limite === null || valor <= f.limite) || tabela[tabela.length - 1];
}

// ----------------------------------------------------------------------------
// Pessoa Física
// ----------------------------------------------------------------------------

/** Redutor do IRPF da Lei 15.270/2025 sobre os rendimentos tributáveis do mês. */
function calcularRedutor(rendimentos, impostoTabela, redutor) {
  let reducao = 0;
  if (rendimentos <= redutor.limiteIsencao) {
    reducao = redutor.valorMaximo;
  } else if (rendimentos <= redutor.limiteReducao) {
    reducao = redutor.constante - redutor.coeficiente * rendimentos;
  }
  // A redução nunca deixa o imposto negativo
  return Math.max(0, Math.min(reducao, impostoTabela));
}

function calcularPF({ renda, custos }, parametros) {
  const { tabelaIrpf, descontoSimplificado, redutorLei15270 } = parametros.pf;

  const livroCaixa = Math.min(custos, renda);
  const usaSimplificado = descontoSimplificado > livroCaixa;
  const deducao = usaSimplificado ? descontoSimplificado : livroCaixa;
  const base = Math.max(0, renda - deducao);

  const faixa = encontrarFaixa(tabelaIrpf, base);
  const impostoTabela = Math.max(0, base * faixa.aliquota - faixa.deducao);
  const reducao = calcularRedutor(renda, impostoTabela, redutorLei15270);
  const irpf = Math.max(0, impostoTabela - reducao);
  const total = irpf;

  return {
    total: arred(total),
    aliquotaEfetiva: arred(total / renda, 4),
    deducaoUtilizada: usaSimplificado ? 'Desconto simplificado' : 'Livro Caixa',
    tributos: [
      {
        tributo: 'IRPF mensal (carnê-leão) — tabela progressiva',
        base: arred(base),
        aliquota: faixa.aliquota,
        parcelaDeduzir: faixa.deducao,
        valor: arred(impostoTabela),
        detalhe: usaSimplificado
          ? `Base = renda (${moeda(renda)}) − desconto simplificado (${moeda(descontoSimplificado)}), maior que o Livro Caixa (${moeda(livroCaixa)}).`
          : `Base = renda (${moeda(renda)}) − Livro Caixa (${moeda(livroCaixa)}).`,
      },
      {
        tributo: 'Redutor do IRPF (Lei 15.270/2025)',
        base: arred(renda),
        aliquota: null,
        parcelaDeduzir: null,
        valor: arred(-reducao),
        detalhe:
          renda <= redutorLei15270.limiteIsencao
            ? `Renda até ${moeda(redutorLei15270.limiteIsencao)}: redução de até ${moeda(redutorLei15270.valorMaximo)}.`
            : renda <= redutorLei15270.limiteReducao
              ? `Renda entre ${moeda(redutorLei15270.limiteIsencao)} e ${moeda(redutorLei15270.limiteReducao)}: redução = ${moeda(redutorLei15270.constante)} − ${redutorLei15270.coeficiente} × renda.`
              : `Renda acima de ${moeda(redutorLei15270.limiteReducao)}: sem redução.`,
      },
    ],
  };
}

// ----------------------------------------------------------------------------
// Pessoa Jurídica (Simples Nacional)
// ----------------------------------------------------------------------------

function calcularPJ({ profissao, renda, folha }, parametros) {
  const { simplesNacional, fatorRLimiteAnexoIII, aliquotaInssProLabore, proLaboreEstimado } = parametros.pj;
  const { salarioMinimo, aliquotaCbs, aliquotaIbs, somarCbsIbsNoTotal } = parametros.geral;

  const rbt12 = renda * 12;

  // Fator R e anexo
  let fatorR = null;
  let anexo = profissao.anexoPadrao;
  if (profissao.usaFatorR) {
    fatorR = (folha * 12) / rbt12;
    anexo = fatorR >= fatorRLimiteAnexoIII ? 'III' : 'V';
  }
  const tabela = simplesNacional[anexo];
  if (!tabela || tabela.length === 0) {
    throw new Error(`Não há faixas cadastradas para o Anexo ${anexo}.`);
  }

  // DAS
  const faixa = encontrarFaixa(tabela, rbt12);
  const aliquotaEfetivaDas = (rbt12 * faixa.aliquota - faixa.deducao) / rbt12;
  const das = renda * aliquotaEfetivaDas;

  // Pró-labore e INSS
  const percentualEstimado = proLaboreEstimado.find((p) => p.profissao === profissao.codigo)?.percentual;
  const proLaboreBase = profissao.usaFatorR ? folha : renda * (percentualEstimado ?? 0);
  const proLabore = Math.max(proLaboreBase, salarioMinimo);
  const inss = proLabore * aliquotaInssProLabore;

  // CBS e IBS (transição da LC 214/2025)
  const cbs = renda * aliquotaCbs;
  const ibs = renda * aliquotaIbs;
  const somarCbsIbs = Boolean(somarCbsIbsNoTotal);

  const total = das + inss + (somarCbsIbs ? cbs + ibs : 0);

  const tributos = [
    {
      tributo: `Simples Nacional (DAS) — Anexo ${anexo}`,
      base: arred(renda),
      aliquota: arred(aliquotaEfetivaDas, 6),
      parcelaDeduzir: faixa.deducao,
      valor: arred(das),
      detalhe: `RBT12 estimada ${moeda(rbt12)}; faixa ${faixa.faixa}; alíquota nominal ${pct(faixa.aliquota)}; alíquota efetiva = (RBT12 × nominal − parcela a deduzir) ÷ RBT12.`,
    },
    {
      tributo: 'INSS sobre o pró-labore',
      base: arred(proLabore),
      aliquota: aliquotaInssProLabore,
      parcelaDeduzir: null,
      valor: arred(inss),
      detalhe: profissao.usaFatorR
        ? `Pró-labore = folha mensal informada (mínimo de um salário mínimo: ${moeda(salarioMinimo)}).`
        : `Pró-labore estimado em ${pct(percentualEstimado ?? 0, 0)} da renda (mínimo de um salário mínimo: ${moeda(salarioMinimo)}).`,
    },
    {
      tributo: 'CBS — transição (LC 214/2025)',
      base: arred(renda),
      aliquota: aliquotaCbs,
      parcelaDeduzir: null,
      valor: arred(cbs),
      somadoAoTotal: somarCbsIbs,
      detalhe: somarCbsIbs
        ? 'Alíquota de transição somada à carga da PJ.'
        : 'Alíquota de teste de 2026, apenas informativa (não somada ao total).',
    },
    {
      tributo: 'IBS — transição (LC 214/2025)',
      base: arred(renda),
      aliquota: aliquotaIbs,
      parcelaDeduzir: null,
      valor: arred(ibs),
      somadoAoTotal: somarCbsIbs,
      detalhe: somarCbsIbs
        ? 'Alíquota de transição somada à carga da PJ.'
        : 'Alíquota de teste de 2026, apenas informativa (não somada ao total).',
    },
  ];

  return {
    total: arred(total),
    aliquotaEfetiva: arred(total / renda, 4),
    anexo,
    fatorR: fatorR === null ? null : arred(fatorR, 4),
    rbt12: arred(rbt12),
    proLabore: arred(proLabore),
    tributos,
  };
}

// ----------------------------------------------------------------------------
// Comparativo
// ----------------------------------------------------------------------------

/**
 * Calcula o comparativo PF x PJ.
 * @param {object} entrada  { profissao (registro do banco), renda, custos, folha }
 * @param {object} parametros  retorno de parametroService.buscarParametros()
 */
function calcularComparativo(entrada, parametros) {
  const pf = calcularPF(entrada, parametros);
  const pj = calcularPJ(entrada, parametros);

  let melhorOpcao = 'EMPATE';
  if (pj.total < pf.total) melhorOpcao = 'PJ';
  else if (pf.total < pj.total) melhorOpcao = 'PF';

  const economiaMensal = arred(Math.abs(pf.total - pj.total));

  return {
    pf,
    pj,
    melhorOpcao,
    economiaMensal,
    economiaAnual: arred(economiaMensal * 12),
  };
}

// Formatadores usados nos textos da memória de cálculo
function moeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function pct(valor, casas = 2) {
  return `${(Number(valor || 0) * 100).toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })}%`;
}

module.exports = { calcularComparativo, calcularPF, calcularPJ, calcularRedutor, encontrarFaixa };
