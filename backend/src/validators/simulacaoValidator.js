/*
  Validação dos dados recebidos em POST /api/simulacoes.

  Campos (JSON):
    profissao      texto   obrigatório  código da profissão (ex.: "medico")
    rendaMensal    número  obrigatório  maior que zero e até a renda máxima (R$ 15.000,00)
    custosMensais  número  opcional     zero ou maior (padrão 0)
    folhaMensal    número  obrigatório quando a profissão usa o Fator R; zero ou maior
    ano            número  opcional     ano dos parâmetros (padrão: o mais recente)

  Por compatibilidade com a versão anterior também são aceitos:
  tipoProfissao, renda/faturamento, custos e folhaPagamento/proLabore.
*/

/** Converte para número; aceita "1500,50" e "1.500,50". Retorna NaN se inválido. */
function paraNumero(valor) {
  if (typeof valor === 'number') return valor;
  if (typeof valor !== 'string' || valor.trim() === '') return NaN;
  let texto = valor.trim().replace(/^R\$\s*/, '');
  if (texto.includes(',')) texto = texto.replace(/\./g, '').replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(texto) ? Number(texto) : NaN;
}

const vazio = (v) => v === undefined || v === null || v === '';

/** Lê o corpo da requisição aceitando os nomes de campo antigos. */
function lerCorpo(corpo = {}) {
  const primeiro = (...nomes) => nomes.map((n) => corpo[n]).find((v) => !vazio(v));
  return {
    profissao: primeiro('profissao', 'tipoProfissao'),
    rendaMensal: primeiro('rendaMensal', 'renda', 'faturamento'),
    custosMensais: primeiro('custosMensais', 'custos'),
    folhaMensal: primeiro('folhaMensal', 'folhaPagamento', 'proLabore'),
    ano: corpo.ano,
  };
}

/**
 * Valida a entrada. Retorna { erros, dados }:
 *  - erros: objeto { campo: mensagem } (vazio quando está tudo certo)
 *  - dados: valores já convertidos para número
 * @param {object} corpo        req.body
 * @param {object|null} profissao  registro da profissão no banco (null se não existir)
 * @param {number} rendaMaxima  limite de renda (parâmetro do banco)
 */
function validarSimulacao(corpo, profissao, rendaMaxima) {
  const erros = {};
  const lido = lerCorpo(corpo);

  // Profissão
  if (vazio(lido.profissao)) {
    erros.profissao = 'Informe a profissão.';
  } else if (!profissao) {
    erros.profissao = `Profissão inexistente: "${lido.profissao}". Consulte GET /api/profissoes.`;
  }

  // Renda mensal
  const renda = paraNumero(lido.rendaMensal);
  if (vazio(lido.rendaMensal)) {
    erros.rendaMensal = 'Informe a renda mensal.';
  } else if (!Number.isFinite(renda)) {
    erros.rendaMensal = 'A renda mensal deve ser um número.';
  } else if (renda <= 0) {
    erros.rendaMensal = 'A renda mensal deve ser maior que zero.';
  } else if (renda > rendaMaxima) {
    erros.rendaMensal = `A renda mensal não pode ser superior a ${moeda(rendaMaxima)}.`;
  }

  // Custos mensais (opcional)
  const custos = vazio(lido.custosMensais) ? 0 : paraNumero(lido.custosMensais);
  if (!Number.isFinite(custos)) {
    erros.custosMensais = 'Os custos mensais devem ser um número.';
  } else if (custos < 0) {
    erros.custosMensais = 'Os custos mensais não podem ser negativos.';
  }

  // Folha de pagamento / pró-labore (só para profissões com Fator R)
  let folha = null;
  if (profissao && profissao.usaFatorR) {
    folha = paraNumero(lido.folhaMensal);
    if (vazio(lido.folhaMensal)) {
      erros.folhaMensal = `A profissão ${profissao.nome} utiliza o Fator R: informe a folha de pagamento/pró-labore mensal.`;
    } else if (!Number.isFinite(folha)) {
      erros.folhaMensal = 'A folha de pagamento/pró-labore deve ser um número.';
    } else if (folha < 0) {
      erros.folhaMensal = 'A folha de pagamento/pró-labore não pode ser negativa.';
    } else if (Number.isFinite(renda) && renda > 0 && folha > renda) {
      erros.folhaMensal = 'A folha de pagamento/pró-labore não pode ser maior que a renda mensal.';
    }
  }

  return { erros, dados: { renda, custos, folha } };
}

function moeda(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

module.exports = { validarSimulacao, lerCorpo, paraNumero };
