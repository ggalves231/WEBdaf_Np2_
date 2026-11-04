import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { definirUltimaSimulacao, limparSimulacoes, listarSimulacoes } from "../services/simulacoes";
import { nomeProfissao } from "../utils/calculoTributario";

const reais = (v) => `R$ ${Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const percentual = (v) => (v === null || v === undefined ? "—" : `${(v * 100).toFixed(2).replace(".", ",")}%`);

// Converte as simulações da sessão e as do banco para o mesmo formato de linha.
function daSessao(s) {
  return {
    id: s.id,
    data: s.geradoEm,
    profissao: s.entrada.profissao,
    faturamento: s.entrada.renda,
    custos: s.entrada.custos,
    impostoPF: s.resultado.pf.total,
    impostoPJ: s.resultado.pj.total,
    fatorR: s.resultado.pj.fatorR,
    anexo: s.resultado.pj.anexo,
    melhor: s.resultado.melhorOpcao,
    economia: s.resultado.economiaMensal,
    registro: s,
  };
}

function doBanco(item) {
  return {
    id: item.id,
    data: item.createdAt,
    profissao: item.tipoProfissao,
    faturamento: item.faturamento,
    custos: item.custos,
    impostoPF: item.impostoPF,
    impostoPJ: item.impostoPJ,
    fatorR: item.fatorR,
    anexo: item.anexo,
    melhor: item.melhorOpcao.includes("PJ") ? "PJ" : item.melhorOpcao.includes("PF") ? "PF" : "Empate",
    economia: item.economiaMensal,
  };
}

/** Gera um arquivo CSV (abre no Excel) com as simulações (funcionalidade opcional). */
function exportarCSV(linhas) {
  const cabecalho = ["Data", "Profissão", "Faturamento", "Livro Caixa (PF)", "Imposto PF", "Imposto PJ", "Fator R (%)", "Anexo", "Melhor Opção", "Economia Mensal"];
  const num = (v) => (v === null || v === undefined ? "" : Number(v).toFixed(2).replace(".", ","));
  const dados = linhas.map((l) => [
    new Date(l.data).toLocaleString("pt-BR"), nomeProfissao(l.profissao), num(l.faturamento), num(l.custos),
    num(l.impostoPF), num(l.impostoPJ), l.fatorR === null || l.fatorR === undefined ? "" : num(l.fatorR * 100),
    l.anexo ? `Anexo ${l.anexo}` : "", l.melhor, num(l.economia),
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
  return (
    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase ${
      melhor === "PJ" ? "bg-green-50 text-[#15803d] border border-green-200" : "bg-blue-50 text-[#1d4ed8] border border-blue-200"
    }`}>
      {melhor}
    </span>
  );
}

/** Tabela no computador e cartões no celular (sem rolagem horizontal em 320px). */
function TabelaSimulacoes({ linhas, titulo, onAbrir }) {
  return (
    <>
      <div className="hidden lg:block overflow-x-auto rounded-2xl border border-gray-100 shadow-inner">
        <table className="min-w-full text-sm text-gray-700">
          <caption className="sr-only">{titulo}</caption>
          <thead className="bg-[#132436] text-white text-xs uppercase tracking-wider">
            <tr>
              <th scope="col" className="py-4 px-4 text-left">Data</th>
              <th scope="col" className="py-4 px-4 text-left">Profissão</th>
              <th scope="col" className="py-4 px-4 text-left">Faturamento (Bruto)</th>
              <th scope="col" className="py-4 px-4 text-left">Livro Caixa (PF)</th>
              <th scope="col" className="py-4 px-4 text-left">Imposto PF</th>
              <th scope="col" className="py-4 px-4 text-left">Imposto PJ</th>
              <th scope="col" className="py-4 px-4 text-center">Fator R</th>
              <th scope="col" className="py-4 px-4 text-center">Anexo</th>
              <th scope="col" className="py-4 px-4 text-center">Melhor Opção</th>
              <th scope="col" className="py-4 px-4 text-right">Economia</th>
              {onAbrir && <th scope="col" className="py-4 px-4"><span className="sr-only">Ações</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {linhas.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50/80 transition-colors">
                <td className="py-4 px-4 font-medium text-naf-gray-texto">{new Date(item.data).toLocaleDateString("pt-BR")}</td>
                <td className="py-4 px-4 font-semibold text-naf-blue">{nomeProfissao(item.profissao)}</td>
                <td className="py-4 px-4 font-medium">{reais(item.faturamento)}</td>
                <td className="py-4 px-4 text-naf-gray-texto">{item.custos ? reais(item.custos) : "—"}</td>
                <td className="py-4 px-4 text-[#B32E19] font-medium">{reais(item.impostoPF)}</td>
                <td className="py-4 px-4 text-[#B32E19] font-medium">{reais(item.impostoPJ)}</td>
                <td className="py-4 px-4 text-center">{percentual(item.fatorR)}</td>
                <td className="py-4 px-4 text-center">{item.anexo ? `Anexo ${item.anexo}` : "—"}</td>
                <td className="py-4 px-4 text-center"><SeloMelhor melhor={item.melhor} /></td>
                <td className="py-4 px-4 text-right font-bold text-[#15803d]">{reais(item.economia)}</td>
                {onAbrir && (
                  <td className="py-4 px-4 text-right">
                    <button type="button" onClick={() => onAbrir(item)} className="text-[#B32E19] font-bold underline cursor-pointer whitespace-nowrap">
                      Ver<span className="sr-only"> comparativo de {new Date(item.data).toLocaleString("pt-BR")}</span>
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="lg:hidden space-y-4" aria-label={titulo}>
        {linhas.map((item) => (
          <li key={item.id} className="rounded-2xl border border-gray-200 p-4 shadow-sm">
            <div className="flex justify-between items-start gap-2 mb-3">
              <div>
                <p className="font-bold text-naf-blue">{nomeProfissao(item.profissao)}</p>
                <p className="text-xs text-naf-gray-texto">{new Date(item.data).toLocaleString("pt-BR")}</p>
              </div>
              <SeloMelhor melhor={item.melhor} />
            </div>
            <dl className="grid grid-cols-2 gap-y-1 text-sm text-gray-700">
              <dt>Faturamento</dt><dd className="text-right font-medium">{reais(item.faturamento)}</dd>
              <dt>Imposto PF</dt><dd className="text-right font-medium text-[#B32E19]">{reais(item.impostoPF)}</dd>
              <dt>Imposto PJ</dt><dd className="text-right font-medium text-[#B32E19]">{reais(item.impostoPJ)}</dd>
              <dt>Fator R / Anexo</dt><dd className="text-right">{percentual(item.fatorR)} · {item.anexo ? `Anexo ${item.anexo}` : "—"}</dd>
              <dt>Economia</dt><dd className="text-right font-bold text-[#15803d]">{reais(item.economia)}</dd>
            </dl>
            {onAbrir && (
              <button type="button" onClick={() => onAbrir(item)} className="mt-3 text-sm text-[#B32E19] font-bold underline cursor-pointer">
                Ver comparativo
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/** Rota "/historico": simulações da sessão e, com login, as salvas na conta. */
export default function Historico() {
  const [sessao, setSessao] = useState(() => listarSimulacoes().map(daSessao));
  const [calculos, setCalculos] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [isVisible, setIsVisible] = useState(false);

  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Histórico salvo no banco de dados (versão 2026.1) — apenas com login.
  useEffect(() => {
    const buscarHistorico = async () => {
      setCarregando(true);
      try {
        const response = await api.get("/calculos/historico");
        setCalculos(response.data.map(doBanco));
      } catch (err) {
        console.error("Erro ao buscar histórico:", err);
        setErro("Não foi possível carregar o histórico salvo na sua conta.");
      } finally {
        setCarregando(false);
      }
    };
    if (token) buscarHistorico();
  }, [token]);

  const abrir = (item) => {
    definirUltimaSimulacao(item.registro);
    navigate("/comparativo");
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#EFEFEF]">
      <Navbar />

      <main className="flex-grow flex flex-col items-center py-10 px-4">
        <div className={`text-center mb-8 transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          <h1 className="text-3xl font-bold text-[#132436] mb-2">Suas Simulações</h1>
          <p className="text-naf-gray-texto font-medium max-w-xl mx-auto">
            Confira abaixo os cálculos e comparativos tributários feitos nesta sessão{token ? " e os guardados em sua conta" : ""}.
          </p>
        </div>

        <section
          aria-labelledby="titulo-sessao"
          className={`w-full max-w-6xl bg-white rounded-3xl shadow-xl border border-gray-200 p-5 md:p-8 transition-all duration-[700ms] ease-out delay-[400ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <h2 id="titulo-sessao" className="text-xl font-bold text-naf-blue">Simulações desta sessão</h2>
            {sessao.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => exportarCSV(sessao)} className="px-4 py-2 bg-[#132436] text-white text-sm font-bold rounded-xl hover:bg-[#0c1825] transition shadow-md cursor-pointer">
                  Exportar CSV (Excel)
                </button>
                <button type="button" onClick={() => { limparSimulacoes(); setSessao([]); }} className="px-4 py-2 bg-white border border-naf-gray text-naf-blue text-sm font-bold rounded-xl hover:bg-gray-100 transition cursor-pointer">
                  Limpar
                </button>
              </div>
            )}
          </div>

          {sessao.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-naf-gray/40 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-naf-gray-texto font-medium text-lg">Você ainda não realizou nenhuma simulação nesta sessão.</p>
              <button type="button" onClick={() => navigate("/")} className="mt-4 px-6 py-2.5 bg-naf-red text-white font-bold rounded-xl hover:bg-[#a62b18] transition shadow-md cursor-pointer">
                Fazer Primeiro Cálculo
              </button>
            </div>
          ) : (
            <TabelaSimulacoes linhas={sessao} titulo="Simulações desta sessão" onAbrir={abrir} />
          )}
        </section>

        {token && (
          <section aria-labelledby="titulo-conta" className="w-full max-w-6xl bg-white rounded-3xl shadow-xl border border-gray-200 p-5 md:p-8 mt-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
              <h2 id="titulo-conta" className="text-xl font-bold text-naf-blue">Salvas na sua conta</h2>
              {calculos.length > 0 && (
                <button type="button" onClick={() => exportarCSV(calculos)} className="px-4 py-2 bg-[#132436] text-white text-sm font-bold rounded-xl hover:bg-[#0c1825] transition shadow-md cursor-pointer">
                  Exportar CSV (Excel)
                </button>
              )}
            </div>
            {carregando ? (
              <p className="text-center py-10 text-naf-gray-texto font-medium animate-pulse">Carregando histórico do banco de dados...</p>
            ) : erro ? (
              <p role="alert" className="text-center py-10 text-[#B32E19] font-semibold">{erro}</p>
            ) : calculos.length === 0 ? (
              <p className="text-center py-10 text-naf-gray-texto font-medium">Nenhuma simulação salva na conta.</p>
            ) : (
              <TabelaSimulacoes linhas={calculos} titulo="Simulações salvas na conta" />
            )}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
