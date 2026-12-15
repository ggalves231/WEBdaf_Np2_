/*
  Dados da carga inicial (seed) — ano-calendário 2026.

  Valores extraídos das regras de cálculo já usadas pela aplicação
  (src/services/calcularPF.js, calcularSimplesNacional.js e calculoTributario.js).
  Em caso de divergência, prevalecem as Diretivas de Cálculo (Anexo I do edital):
  basta corrigir o valor aqui (para novas instalações) ou direto no banco.

  Alíquotas sempre em fração decimal: 0.275 = 27,5%.
  limite: null = faixa sem limite superior.
*/

const ANO = 2026;

const profissoes = [
  { codigo: 'psicologo', nome: 'Psicólogo(a)', usaFatorR: true, anexoPadrao: null },
  { codigo: 'arquiteto', nome: 'Arquiteto(a)', usaFatorR: true, anexoPadrao: null },
  { codigo: 'advogado', nome: 'Advogado(a)', usaFatorR: false, anexoPadrao: 'IV' },
  { codigo: 'medico', nome: 'Médico(a)', usaFatorR: true, anexoPadrao: null },
  { codigo: 'dentista', nome: 'Dentista', usaFatorR: true, anexoPadrao: null },
];

// Monta as linhas de uma tabela de faixas (IRPF ou anexo do Simples).
function faixas(regime, grupo, linhas, descricao) {
  return linhas.map(([limite, aliquota, deducao], i) => ({
    regime,
    grupo,
    chave: `faixa_${i + 1}`,
    ordem: i + 1,
    limite,
    aliquota,
    deducao,
    descricao: `${descricao} — ${i + 1}ª faixa`,
  }));
}

const parametros = [
  // ---------------- Pessoa Física ----------------
  ...faixas('PF', 'IRPF_TABELA', [
    [2428.8, 0, 0],
    [2826.65, 0.075, 182.16],
    [3751.05, 0.15, 394.16],
    [4664.68, 0.225, 675.49],
    [null, 0.275, 908.73],
  ], 'Tabela progressiva mensal do IRPF'),

  { regime: 'PF', grupo: 'IRPF_DEDUCOES', chave: 'desconto_simplificado', valor: 607.2,
    descricao: 'Desconto simplificado mensal (substitui as deduções legais quando for maior)' },
  { regime: 'PF', grupo: 'IRPF_DEDUCOES', chave: 'deducao_dependente', valor: 189.59,
    descricao: 'Dedução mensal por dependente' },

  // Redutor da Lei 15.270/2025:
  //   renda até limite_isencao  → redução até valor_maximo (zera o imposto);
  //   renda até limite_reducao  → redução = constante − coeficiente × renda;
  //   acima de limite_reducao   → sem redução.
  { regime: 'PF', grupo: 'IRPF_REDUTOR', chave: 'limite_isencao', ordem: 1, valor: 5000,
    descricao: 'Renda mensal até a qual o imposto é zerado (Lei 15.270/2025)' },
  { regime: 'PF', grupo: 'IRPF_REDUTOR', chave: 'valor_maximo', ordem: 2, valor: 312.89,
    descricao: 'Redução máxima mensal até o limite de isenção' },
  { regime: 'PF', grupo: 'IRPF_REDUTOR', chave: 'limite_reducao', ordem: 3, valor: 7350,
    descricao: 'Renda mensal a partir da qual não há redução' },
  { regime: 'PF', grupo: 'IRPF_REDUTOR', chave: 'constante', ordem: 4, valor: 978.62,
    descricao: 'Parcela fixa da fórmula de redução decrescente' },
  { regime: 'PF', grupo: 'IRPF_REDUTOR', chave: 'coeficiente', ordem: 5, aliquota: 0.133145,
    descricao: 'Coeficiente multiplicado pela renda na fórmula de redução decrescente' },

  // ---------------- Pessoa Jurídica (Simples Nacional) ----------------
  ...faixas('PJ', 'SIMPLES_ANEXO_III', [
    [180000, 0.06, 0],
    [360000, 0.112, 9360],
    [720000, 0.135, 17640],
    [1800000, 0.16, 35640],
    [3600000, 0.21, 125640],
    [4800000, 0.33, 648000],
  ], 'Simples Nacional — Anexo III (limite = RBT12)'),

  ...faixas('PJ', 'SIMPLES_ANEXO_IV', [
    [180000, 0.045, 0],
    [360000, 0.09, 8100],
    [720000, 0.102, 12420],
    [1800000, 0.14, 39780],
    [3600000, 0.22, 183780],
    [4800000, 0.33, 828000],
  ], 'Simples Nacional — Anexo IV (limite = RBT12)'),

  ...faixas('PJ', 'SIMPLES_ANEXO_V', [
    [180000, 0.155, 0],
    [360000, 0.18, 4500],
    [720000, 0.195, 9900],
    [1800000, 0.205, 17100],
    [3600000, 0.23, 62100],
    [4800000, 0.3, 540000],
  ], 'Simples Nacional — Anexo V (limite = RBT12)'),

  { regime: 'PJ', grupo: 'FATOR_R', chave: 'limite_anexo_iii', aliquota: 0.28,
    descricao: 'Fator R mínimo para tributação pelo Anexo III (abaixo disso, Anexo V)' },

  { regime: 'PJ', grupo: 'INSS', chave: 'aliquota_pro_labore', aliquota: 0.11,
    descricao: 'INSS retido do sócio sobre o pró-labore' },
  { regime: 'GERAL', grupo: 'INSS', chave: 'salario_minimo', valor: 1621,
    descricao: 'Salário mínimo de 2026 (piso do pró-labore)' },

  // Alíquotas de teste de 2026 da Reforma Tributária (LC 214/2025).
  { regime: 'GERAL', grupo: 'CBS_IBS', chave: 'aliquota_cbs', aliquota: 0.009,
    descricao: 'CBS — alíquota de teste de 2026 (LC 214/2025)' },
  { regime: 'GERAL', grupo: 'CBS_IBS', chave: 'aliquota_ibs', aliquota: 0.001,
    descricao: 'IBS — alíquota de teste de 2026 (LC 214/2025)' },
  // Em 2026 as alíquotas de teste são compensáveis e o Simples Nacional fica
  // dispensado delas; por isso, por padrão, entram só como informação (0).
  // Para somar CBS/IBS ao total da PJ, altere o valor para 1 no banco.
  { regime: 'GERAL', grupo: 'CBS_IBS', chave: 'somar_no_total', valor: 0,
    descricao: '1 = somar CBS/IBS ao total da PJ; 0 = apenas informativo' },

  // ---------------- Limites da calculadora ----------------
  { regime: 'GERAL', grupo: 'LIMITES', chave: 'renda_maxima', valor: 15000,
    descricao: 'Renda mensal máxima aceita pela calculadora (edital, seção 2.3)' },
];

// Parâmetros que valem só para uma profissão (relacionamento com Profissao).
const parametrosPorProfissao = [
  { codigoProfissao: 'advogado', regime: 'PJ', grupo: 'PRO_LABORE', chave: 'percentual_estimado_advogado',
    aliquota: 0.28, descricao: 'Pró-labore estimado em 28% da renda (profissão sem Fator R)' },
];

module.exports = { ANO, profissoes, parametros, parametrosPorProfissao };
