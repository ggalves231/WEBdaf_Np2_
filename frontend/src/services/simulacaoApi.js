import api from './api';

/*
  Chamadas aos endpoints do back-end (seção 2.5 do edital).
  Toda a regra de cálculo fica no servidor: aqui só enviamos os dados
  informados pelo usuário e recebemos o resultado pronto.
*/

export async function buscarProfissoes() {
  const { data } = await api.get('/api/profissoes');
  return data;
}

export async function criarSimulacao({ profissao, rendaMensal, custosMensais, folhaMensal }) {
  const corpo = { profissao, rendaMensal, custosMensais };
  if (folhaMensal !== undefined && folhaMensal !== null && folhaMensal !== '') corpo.folhaMensal = folhaMensal;
  const { data } = await api.post('/api/simulacoes', corpo);
  return data;
}

export async function buscarSimulacoes() {
  const { data } = await api.get('/api/simulacoes');
  return data;
}

export async function buscarSimulacao(id) {
  const { data } = await api.get(`/api/simulacoes/${encodeURIComponent(id)}`);
  return data;
}

export async function removerSimulacao(id) {
  const { data } = await api.delete(`/api/simulacoes/${encodeURIComponent(id)}`);
  return data;
}

/**
 * Converte um erro do axios numa mensagem para o usuário.
 * Usa o formato padrão de erro da API: { erro: { status, mensagem, detalhes } }.
 */
export function lerErro(error) {
  const erroApi = error?.response?.data?.erro;
  if (erroApi) {
    return {
      status: erroApi.status,
      mensagem: erroApi.mensagem,
      campos: erroApi.detalhes?.campos || {},
    };
  }
  if (error?.request) {
    return {
      status: 0,
      mensagem: 'Não foi possível falar com o servidor. Verifique sua conexão ou se o back-end está em execução.',
      campos: {},
    };
  }
  return { status: 0, mensagem: 'Ocorreu um erro inesperado. Tente novamente.', campos: {} };
}
