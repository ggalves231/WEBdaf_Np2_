/*
  Guarda as simulações da sessão do navegador (sessionStorage).
  - "ultima" alimenta a rota /comparativo;
  - a lista alimenta a rota /historico.
  Os acessos ficam em try/catch porque o armazenamento pode estar bloqueado
  (aba anônima, política do navegador); nesse caso a aplicação continua funcionando.
*/
const CHAVE_LISTA = 'naf_simulacoes_sessao';
const CHAVE_ULTIMA = 'naf_ultima_simulacao';

function ler(chave, padrao) {
  try {
    const valor = sessionStorage.getItem(chave);
    return valor ? JSON.parse(valor) : padrao;
  } catch {
    return padrao;
  }
}

function gravar(chave, valor) {
  try {
    sessionStorage.setItem(chave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export function salvarSimulacao(simulacao) {
  const registro = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    geradoEm: new Date().toISOString(),
    ...simulacao,
  };
  const lista = listarSimulacoes();
  gravar(CHAVE_LISTA, [registro, ...lista].slice(0, 50));
  gravar(CHAVE_ULTIMA, registro);
  return registro;
}

export function listarSimulacoes() {
  const lista = ler(CHAVE_LISTA, []);
  return Array.isArray(lista) ? lista : [];
}

export function obterUltimaSimulacao() {
  const ultima = ler(CHAVE_ULTIMA, null);
  // Só aceita um registro com a estrutura esperada (evita quebrar a página).
  return ultima && ultima.resultado?.pf && ultima.resultado?.pj ? ultima : null;
}

export function definirUltimaSimulacao(registro) {
  gravar(CHAVE_ULTIMA, registro);
}

export function limparSimulacoes() {
  try {
    sessionStorage.removeItem(CHAVE_LISTA);
    sessionStorage.removeItem(CHAVE_ULTIMA);
  } catch {
    // sem armazenamento disponível: nada a limpar
  }
}
