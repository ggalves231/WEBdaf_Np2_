// Formatação de valores para exibição (não contém regra de cálculo).

/** 1234.5 → "R$ 1.234,50" */
export function moeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** 0.275 → "27,50%" */
export function pct(valor, casas = 2) {
  return `${(Number(valor || 0) * 100).toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })}%`;
}

/** "PJ" → "Pessoa Jurídica (PJ)" */
export function nomeRegime(sigla) {
  if (sigla === 'PJ') return 'Pessoa Jurídica (PJ)';
  if (sigla === 'PF') return 'Pessoa Física (PF)';
  return 'Empate entre PF e PJ';
}
