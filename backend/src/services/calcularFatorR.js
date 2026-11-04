// Cópia em CommonJS de frontend/src/utils/calcularFatorR.js — mantenha os dois arquivos iguais.

function calcularFatorR(receita12Meses, folha12Meses) {
  const receita = Number(receita12Meses)
  const folha = Number(folha12Meses)

  if (
    !Number.isFinite(receita) ||
    !Number.isFinite(folha) ||
    receita <= 0 ||
    folha < 0
  ) {
    throw new Error('Valores inválidos para o cálculo do Fator R.')
  }

  const percentual = (folha / receita) * 100

  const anexo = percentual >= 28 ? 'Anexo III' : 'Anexo V'

  return {
    percentual,
    anexo,
  }
}

module.exports = { calcularFatorR }
