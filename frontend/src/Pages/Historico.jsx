import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useSimulacao } from "../context/SimulacaoContext";
import { moeda, pct } from "../utils/formatadores";

/*
  Rota "/historico": simulações gravadas no back-end (GET /api/simulacoes).
  Permite reabrir (GET /api/simulacoes/:id), excluir (DELETE /api/simulacoes/:id)
  e comparar até três simulações lado a lado.
*/

const MAX_COMPARACAO = 3;

const dataHora = (iso) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
const fatorR = (v) => (v === null || v === undefined ? "—" : pct(v));
const anexo = (v) => (v ? `Anexo ${v}` : "—");

/** Gera um arquivo CSV (abre no Excel) com as simulações (funcionalidade opcional). */
function exportarCSV(linhas) {
  const cabecalho = ["Data", "Profissão", "Renda Mensal", "Custos Mensais", "Folha Mensal", "Imposto PF", "Imposto PJ", "Fator R (%)", "Anexo", "Melhor Opção", "Economia Mensal"];
  const num = (v) => (v === null || v === undefined ? "" : Number(v).toFixed(2).replace(".", ","));
  const dados = linhas.map((l) => [
    dataHora(l.criadaEm), l.profissao.nome, num(l.rendaMensal), num(l.custosMensais), num(l.folhaMensal),
    num(l.totalPF), num(l.totalPJ), l.fatorR === null ? "" : num(l.fatorR * 100),
    l.anexo ? `Anexo ${l.anexo}` : "", l.melhorOpcao, num(l.economiaMensal),
  ]);
  // Ponto e vírgula e BOM: o Excel em português abre com acentos e colunas corretas.
  const csv = [cabecalho, ...dados].map((linha) => linha.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `historico_simulacoes_naf_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function SeloMelhor({ melhor }) {
  const estilo =
    melhor === "PJ"
      ? "bg-green-50 text-[#15803d] border border-green-200"
      : melhor === "PF"
        ? "bg-blue-50 text-[#1d4ed8] border border-blue-200"
        : "bg-gray-100 text-[#374151] border border-gray-300";
  return <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase ${estilo}`}>{melhor === "EMPATE" ? "Empate" : melhor}</span>;
}

/** Botões de cada simulação: ver, excluir (com confirmação) e selecionar para comparar. */
function Acoes({ item, selecionado, podeSelecionar, onAlternar, onAbrir, onExcluir, abrindo, excluindo }) {
  const [confirmando, setConfirmando] = useState(false);
  const descricao = `${item.profissao.nome} de ${dataHora(item.criadaEm)}`;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <label className="flex items-center gap-2 text-sm font-medium text-[#132436] cursor-pointer">
        <input
          type="checkbox"
          checked={selecionado}
          disabled={!selecionado && !podeSelecionar}
          onChange={() => onAlternar(item.id)}
          className="w-4 h-4 accent-[#CD371F] cursor-pointer disabled:cursor-not-allowed"
          aria-label={`Selecionar para comparar: ${descricao}`}
        />
        Comparar
      </label>
      <button type="button" onClick={() => onAbrir(item.id)} disabled={abrindo} className="text-sm text-[#B32E19] font-bold underline cursor-pointer disabled:cursor-wait">
        {abrindo ? "Abrindo..." : "Ver"}
        <span className="sr-only"> comparativo: {descricao}</span>
      </button>
      {confirmando ? (
        <span className="flex items-center gap-2" role="group" aria-label={`Confirmar exclusão: ${descricao}`}>
          <button type="button" onClick={() => onExcluir(item.id)} disabled={excluindo} className="text-sm px-3 py-1 rounded-lg bg-[#B32E19] text-white font-bold cursor-pointer disabled:cursor-wait">
            {excluindo ? "Excluindo..." : "Confirmar exclusão"}
          </button>
          <button type="button" onClick={() => setConfirmando(false)} className="text-sm underline text-[#132436] cursor-pointer">
            Cancelar
          </button>
        </span>
      ) : (
        <button type="button" onClick={() => setConfirmando(true)} className="text-sm text-[#374151] underline cursor-pointer">
          Excluir<span className="sr-only">: {descricao}</span>
        </button>
      )}
    </div>
  );
}

/** Tabela no computador e cartões no celular (sem rolagem horizontal em 320px). */
function ListaSimulacoes({ linhas, acoes }) {
  return (
    <>
      <div className="hidden xl:block rounded-2xl border border-gray-100 shadow-inner">
        <table className="w-full text-sm text-gray-700">
          <caption className="sr-only">Simulações gravadas</caption>
          <thead className="bg-[#132436] text-white text-xs uppercase tracking-wider">
            <tr>
              <th scope="col" className="py-4 px-3 text-left">Data</th>
              <th scope="col" className="py-4 px-3 text-left">Profissão</th>
              <th scope="col" className="py-4 px-3 text-right">Renda</th>
              <th scope="col" className="py-4 px-3 text-right">Imposto PF</th>
              <th scope="col" className="py-4 px-3 text-right">Imposto PJ</th>
              <th scope="col" className="py-4 px-3 text-center">Fator R / Anexo</th>
              <th scope="col" className="py-4 px-3 text-center">Melhor</th>
              <th scope="col" className="py-4 px-3 text-right">Economia</th>
              <th scope="col" className="py-4 px-3 text-left">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {linhas.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50/80 transition-colors">
                <td className="py-3 px-3 font-medium text-naf-gray-texto whitespace-nowrap">{dataHora(item.criadaEm)}</td>
                <td className="py-3 px-3 font-semibold text-naf-blue">{item.profissao.nome}</td>
                <td className="py-3 px-3 text-right whitespace-nowrap">{moeda(item.rendaMensal)}</td>
                <td className="py-3 px-3 text-right text-[#B32E19] font-medium whitespace-nowrap">{moeda(item.totalPF)}</td>
                <td className="py-3 px-3 text-right text-[#B32E19] font-medium whitespace-nowrap">{moeda(item.totalPJ)}</td>
                <td className="py-3 px-3 text-center whitespace-nowrap">{fatorR(item.fatorR)} · {anexo(item.anexo)}</td>
                <td className="py-3 px-3 text-center"><SeloMelhor melhor={item.melhorOpcao} /></td>
                <td className="py-3 px-3 text-right font-bold text-[#15803d] whitespace-nowrap">{moeda(item.economiaMensal)}</td>
                <td className="py-3 px-3">{acoes(item)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="xl:hidden space-y-4" aria-label="Simulações gravadas">
        {linhas.map((item) => (
          <li key={item.id} className="rounded-2xl border border-gray-200 p-4 shadow-sm">
            <div className="flex justify-between items-start gap-2 mb-3">
              <div>
                <p className="font-bold text-naf-blue">{item.profissao.nome}</p>
                <p className="text-xs text-naf-gray-texto">{dataHora(item.criadaEm)}</p>
              </div>
              <SeloMelhor melhor={item.melhorOpcao} />
            </div>
            <dl className="grid grid-cols-2 gap-y-1 text-sm text-gray-700">
              <dt>Renda</dt><dd className="text-right font-medium">{moeda(item.rendaMensal)}</dd>
              <dt>Imposto PF</dt><dd className="text-right font-medium text-[#B32E19]">{moeda(item.totalPF)}</dd>
              <dt>Imposto PJ</dt><dd className="text-right font-medium text-[#B32E19]">{moeda(item.totalPJ)}</dd>
              <dt>Fator R / Anexo</dt><dd className="text-right">{fatorR(item.fatorR)} · {anexo(item.anexo)}</dd>
              <dt>Economia</dt><dd className="text-right font-bold text-[#15803d]">{moeda(item.economiaMensal)}</dd>
            </dl>
            <div className="mt-3 pt-3 border-t border-gray-100">{acoes(item)}</div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Comparação lado a lado de até três simulações. */
function Comparacao({ simulacoes, onFechar }) {
  const linhas = [
    ["Data", (s) => dataHora(s.criadaEm)],
    ["Profissão", (s) => s.profissao.nome],
    ["Renda mensal", (s) => moeda(s.rendaMensal)],
    ["Custos mensais", (s) => moeda(s.custosMensais)],
    ["Folha / pró-labore", (s) => (s.folhaMensal === null ? "—" : moeda(s.folhaMensal))],
    ["Fator R", (s) => fatorR(s.fatorR)],
    ["Anexo", (s) => anexo(s.anexo)],
    ["Imposto PF (mês)", (s) => moeda(s.totalPF)],
    ["Imposto PJ (mês)", (s) => moeda(s.totalPJ)],
    ["Melhor opção", (s) => <SeloMelhor melhor={s.melhorOpcao} />],
    ["Economia mensal", (s) => moeda(s.economiaMensal)],
  ];
  // Menor imposto entre as simulações comparadas (destaque visual)
  const menor = Math.min(...simulacoes.map((s) => Math.min(s.totalPF, s.totalPJ)));

  return (
    <section aria-labelledby="titulo-comparacao" className="w-full max-w-6xl bg-white rounded-3xl shadow-xl border-2 border-[#132436] p-5 md:p-8 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <h2 id="titulo-comparacao" tabIndex={-1} className="text-xl font-bold text-naf-blue">
          Comparação lado a lado ({simulacoes.length})
        </h2>
        <button type="button" onClick={onFechar} className="px-4 py-2 bg-white border border-naf-gray text-naf-blue text-sm font-bold rounded-xl hover:bg-gray-100 transition cursor-pointer">
          Fechar comparação
        </button>
      </div>
      <div className={`grid grid-cols-1 gap-4 ${simulacoes.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
        {simulacoes.map((s, i) => {
          const menorDaSimulacao = Math.min(s.totalPF, s.totalPJ);
          return (
            <article key={s.id} aria-label={`Simulação ${i + 1}: ${s.profissao.nome}`} className={`rounded-2xl border-2 p-4 ${menorDaSimulacao === menor ? "border-[#22c55e] bg-[#f0fdf4]" : "border-gray-200"}`}>
              <h3 className="font-bold text-[#132436] mb-3">Simulação {i + 1}</h3>
              <dl className="text-sm text-gray-700 space-y-1">
                {linhas.map(([rotulo, valor]) => (
                  <div key={rotulo} className="flex justify-between gap-3 border-b border-gray-100 pb-1">
                    <dt className="text-naf-gray-texto">{rotulo}</dt>
                    <dd className="text-right font-semibold">{valor(s)}</dd>
                  </div>
                ))}
              </dl>
              {menorDaSimulacao === menor && <p className="mt-3 text-xs font-bold text-[#15803d]">Menor imposto mensal entre as comparadas.</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default function Historico() {
  const navigate = useNavigate();
  const { historico, carregarHistorico, abertura, abrirSimulacao, exclusao, excluirSimulacao } = useSimulacao();
  const [isVisible, setIsVisible] = useState(false);
  const [selecionadas, setSelecionadas] = useState([]);
  const [comparando, setComparando] = useState(false);
  const [mensagem, setMensagem] = useState("");

  const lista = historico.dados;
  const simulacoesComparadas = lista.filter((s) => selecionadas.includes(s.id));

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Busca as simulações no back-end ao abrir a página
  useEffect(() => {
    carregarHistorico();
  }, [carregarHistorico]);

  // Se uma simulação selecionada for excluída, ela sai da seleção
  useEffect(() => {
    setSelecionadas((atual) => atual.filter((id) => lista.some((s) => s.id === id)));
  }, [lista]);

  useEffect(() => {
    if (simulacoesComparadas.length < 2) setComparando(false);
  }, [simulacoesComparadas.length]);

  const alternar = (id) => {
    setSelecionadas((atual) =>
      atual.includes(id) ? atual.filter((x) => x !== id) : atual.length < MAX_COMPARACAO ? [...atual, id] : atual,
    );
  };

  const abrir = async (id) => {
    setMensagem("");
    const resposta = await abrirSimulacao(id);
    if (resposta.ok) navigate("/comparativo");
  };

  const excluir = async (id) => {
    setMensagem("");
    const resposta = await excluirSimulacao(id);
    if (resposta.ok) setMensagem("Simulação excluída.");
  };

  const mostrarComparacao = () => {
    setComparando(true);
    setTimeout(() => document.getElementById("titulo-comparacao")?.focus(), 0);
  };

  const acoes = (item) => (
    <Acoes
      item={item}
      selecionado={selecionadas.includes(item.id)}
      podeSelecionar={selecionadas.length < MAX_COMPARACAO}
      onAlternar={alternar}
      onAbrir={abrir}
      onExcluir={excluir}
      abrindo={abertura.status === "carregando" && abertura.dados === item.id}
      excluindo={exclusao.status === "carregando" && exclusao.dados === item.id}
    />
  );

  return (
    <div className="flex flex-col min-h-screen bg-[#EFEFEF]">
      <Navbar />

      <main className="flex-grow flex flex-col items-center py-10 px-4">
        <div className={`text-center mb-8 transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          <h1 className="text-3xl font-bold text-[#132436] mb-2">Suas Simulações</h1>
          <p className="text-naf-gray-texto font-medium max-w-xl mx-auto">
            Simulações gravadas no servidor. Reabra, exclua ou selecione até {MAX_COMPARACAO} para comparar lado a lado.
          </p>
        </div>

        {comparando && simulacoesComparadas.length >= 2 && (
          <Comparacao simulacoes={simulacoesComparadas} onFechar={() => setComparando(false)} />
        )}

        <section
          aria-labelledby="titulo-historico"
          aria-busy={historico.status === "carregando"}
          className={`w-full max-w-6xl bg-white rounded-3xl shadow-xl border border-gray-200 p-5 md:p-8 transition-all duration-[700ms] ease-out delay-[400ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <h2 id="titulo-historico" className="text-xl font-bold text-naf-blue">Histórico</h2>
            {lista.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={mostrarComparacao}
                  disabled={selecionadas.length < 2}
                  className="px-4 py-2 bg-[#CD371F] text-white text-sm font-bold rounded-xl hover:bg-[#a62b18] transition shadow-md cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Comparar selecionadas ({selecionadas.length}/{MAX_COMPARACAO})
                </button>
                <button type="button" onClick={() => exportarCSV(lista)} className="px-4 py-2 bg-[#132436] text-white text-sm font-bold rounded-xl hover:bg-[#0c1825] transition shadow-md cursor-pointer">
                  Exportar CSV (Excel)
                </button>
              </div>
            )}
          </div>

          {/* Mensagens de sucesso e erro das ações (anunciadas a leitores de tela) */}
          <p role="status" className="text-sm font-bold text-[#15803d] min-h-[1.25rem]">{mensagem}</p>
          {abertura.status === "erro" && <p role="alert" className="mb-3 text-sm font-semibold text-[#B32E19]">{abertura.erro.mensagem}</p>}
          {exclusao.status === "erro" && <p role="alert" className="mb-3 text-sm font-semibold text-[#B32E19]">{exclusao.erro.mensagem}</p>}
          {selecionadas.length === MAX_COMPARACAO && (
            <p className="mb-3 text-sm text-naf-gray-texto">Limite de {MAX_COMPARACAO} simulações para comparação atingido.</p>
          )}

          {historico.status === "carregando" && lista.length === 0 ? (
            <p className="text-center py-12 text-naf-gray-texto font-medium animate-pulse">Carregando simulações do servidor...</p>
          ) : historico.status === "erro" ? (
            <div role="alert" className="text-center py-12">
              <p className="text-[#B32E19] font-semibold">{historico.erro.mensagem}</p>
              <button type="button" onClick={carregarHistorico} className="mt-4 px-6 py-2.5 bg-[#132436] text-white font-bold rounded-xl transition shadow-md cursor-pointer">
                Tentar novamente
              </button>
            </div>
          ) : lista.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-naf-gray/40 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-naf-gray-texto font-medium text-lg">Nenhuma simulação gravada ainda.</p>
              <button type="button" onClick={() => navigate("/")} className="mt-4 px-6 py-2.5 bg-naf-red text-white font-bold rounded-xl hover:bg-[#a62b18] transition shadow-md cursor-pointer">
                Fazer Primeiro Cálculo
              </button>
            </div>
          ) : (
            <ListaSimulacoes linhas={lista} acoes={acoes} />
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
