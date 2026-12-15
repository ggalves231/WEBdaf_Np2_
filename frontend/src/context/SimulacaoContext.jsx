import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  buscarProfissoes,
  buscarSimulacao,
  buscarSimulacoes,
  criarSimulacao,
  lerErro,
  removerSimulacao,
} from '../services/simulacaoApi';

/*
  Estado da simulação compartilhado por toda a aplicação (Context API).
  - Evita passar propriedades em cadeia entre componentes;
  - Faz as chamadas aos endpoints do back-end;
  - Expõe, para cada requisição, o estado de carregamento, erro e sucesso.

  Estados de uma requisição: 'ocioso' | 'carregando' | 'sucesso' | 'erro'
*/

const SimulacaoContext = createContext(null);

// A simulação aberta fica guardada na aba do navegador para sobreviver a um F5
// em /comparativo. O acesso fica em try/catch (aba anônima ou armazenamento bloqueado).
const CHAVE_ATUAL = 'naf_simulacao_atual';

function lerSimulacaoSalva() {
  try {
    const salvo = sessionStorage.getItem(CHAVE_ATUAL);
    const dados = salvo ? JSON.parse(salvo) : null;
    return dados?.simulacao?.pf && dados?.simulacao?.pj ? dados : null;
  } catch {
    return null;
  }
}

function guardarSimulacao(dados) {
  try {
    if (dados) sessionStorage.setItem(CHAVE_ATUAL, JSON.stringify(dados));
    else sessionStorage.removeItem(CHAVE_ATUAL);
  } catch {
    // sem armazenamento: o estado continua só na memória
  }
}

const inicial = (dados = null) => ({ status: 'ocioso', erro: null, dados });

export function SimulacaoProvider({ children }) {
  const salvo = lerSimulacaoSalva();

  const [profissoes, setProfissoes] = useState(inicial([]));
  const [simulacaoAtual, setSimulacaoAtual] = useState(salvo?.simulacao || null);
  const [emailUsuario, setEmailUsuario] = useState(salvo?.emailUsuario || '');
  const [envio, setEnvio] = useState(inicial());       // POST /api/simulacoes
  const [historico, setHistorico] = useState(inicial([])); // GET /api/simulacoes
  const [abertura, setAbertura] = useState(inicial());   // GET /api/simulacoes/:id
  const [exclusao, setExclusao] = useState(inicial());   // DELETE /api/simulacoes/:id

  // Profissões da lista suspensa: GET /api/profissoes
  const carregarProfissoes = useCallback(async () => {
    setProfissoes((atual) => ({ ...atual, status: 'carregando', erro: null }));
    try {
      const dados = await buscarProfissoes();
      setProfissoes({ status: 'sucesso', erro: null, dados });
    } catch (error) {
      setProfissoes({ status: 'erro', erro: lerErro(error), dados: [] });
    }
  }, []);

  useEffect(() => {
    carregarProfissoes();
  }, [carregarProfissoes]);

  // Nova simulação: POST /api/simulacoes (cálculo feito no servidor)
  const simular = useCallback(async (entrada, email = '') => {
    setEnvio({ status: 'carregando', erro: null, dados: null });
    try {
      const simulacao = await criarSimulacao(entrada);
      setSimulacaoAtual(simulacao);
      setEmailUsuario(email);
      guardarSimulacao({ simulacao, emailUsuario: email });
      setEnvio({ status: 'sucesso', erro: null, dados: simulacao });
      // o histórico mudou: será recarregado ao abrir /historico
      setHistorico((atual) => ({ ...atual, status: 'ocioso' }));
      return { ok: true, simulacao };
    } catch (error) {
      const erro = lerErro(error);
      setEnvio({ status: 'erro', erro, dados: null });
      return { ok: false, erro };
    }
  }, []);

  // Histórico: GET /api/simulacoes
  const carregarHistorico = useCallback(async () => {
    setHistorico((atual) => ({ ...atual, status: 'carregando', erro: null }));
    try {
      const dados = await buscarSimulacoes();
      setHistorico({ status: 'sucesso', erro: null, dados });
    } catch (error) {
      setHistorico((atual) => ({ ...atual, status: 'erro', erro: lerErro(error) }));
    }
  }, []);

  // Reabrir uma simulação do histórico: GET /api/simulacoes/:id
  const abrirSimulacao = useCallback(async (id) => {
    setAbertura({ status: 'carregando', erro: null, dados: id });
    try {
      const simulacao = await buscarSimulacao(id);
      setSimulacaoAtual(simulacao);
      setEmailUsuario('');
      guardarSimulacao({ simulacao, emailUsuario: '' });
      setAbertura({ status: 'sucesso', erro: null, dados: id });
      return { ok: true, simulacao };
    } catch (error) {
      const erro = lerErro(error);
      setAbertura({ status: 'erro', erro, dados: id });
      return { ok: false, erro };
    }
  }, []);

  // Excluir: DELETE /api/simulacoes/:id
  const excluirSimulacao = useCallback(async (id) => {
    setExclusao({ status: 'carregando', erro: null, dados: id });
    try {
      await removerSimulacao(id);
      setHistorico((atual) => ({ ...atual, dados: atual.dados.filter((s) => s.id !== id) }));
      setSimulacaoAtual((atual) => {
        if (atual?.id === id) {
          guardarSimulacao(null);
          return null;
        }
        return atual;
      });
      setExclusao({ status: 'sucesso', erro: null, dados: id });
      return { ok: true };
    } catch (error) {
      const erro = lerErro(error);
      setExclusao({ status: 'erro', erro, dados: id });
      return { ok: false, erro };
    }
  }, []);

  const valor = useMemo(
    () => ({
      profissoes,
      carregarProfissoes,
      simulacaoAtual,
      emailUsuario,
      envio,
      simular,
      historico,
      carregarHistorico,
      abertura,
      abrirSimulacao,
      exclusao,
      excluirSimulacao,
    }),
    [profissoes, carregarProfissoes, simulacaoAtual, emailUsuario, envio, simular, historico, carregarHistorico, abertura, abrirSimulacao, exclusao, excluirSimulacao],
  );

  return <SimulacaoContext.Provider value={valor}>{children}</SimulacaoContext.Provider>;
}

/** Hook para usar o Context nas páginas: const { simular, envio } = useSimulacao(); */
// eslint-disable-next-line react-refresh/only-export-components
export function useSimulacao() {
  const contexto = useContext(SimulacaoContext);
  if (!contexto) throw new Error('useSimulacao deve ser usado dentro de <SimulacaoProvider>.');
  return contexto;
}
