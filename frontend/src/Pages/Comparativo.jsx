import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import GraficoPontoEquilibrio from "../components/GraficoPontoEquilibrio";
import { useSimulacao } from "../context/SimulacaoContext";
import { moeda, nomeRegime, pct } from "../utils/formatadores";

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/*
  IMPORTANTE: dentro de #resultado-comparativo (área que vira PDF) só usamos
  cores em hexadecimal. O html2canvas não entende as cores oklch do Tailwind 4
  (bug corrigido na versão 2026.1).

  Todos os valores desta página vêm do back-end (POST /api/simulacoes ou
  GET /api/simulacoes/:id). A página não calcula impostos: só exibe.
*/

/** Tributos que entram no total (CBS/IBS podem vir apenas como informação). */
const somados = (memoria) => memoria.filter((t) => t.somadoAoTotal !== false);

/** Texto do e-mail com o resumo do comparativo. */
function montarTextoEmail(simulacao) {
  const { profissao, entrada, pf, pj, melhorOpcao, economiaMensal, criadaEm } = simulacao;
  const partesPJ = somados(pj.memoriaCalculo).map((t) => `${t.tributo} ${moeda(t.valor)}`).join(" + ");
  return [
    "Comparativo Tributário PF x PJ — NAF Unichristus",
    `Simulado em ${new Date(criadaEm).toLocaleString("pt-BR")}`,
    "",
    `Profissão: ${profissao.nome}`,
    `Renda mensal: ${moeda(entrada.rendaMensal)}`,
    `Custos mensais: ${moeda(entrada.custosMensais)}`,
    ...(pj.fatorR !== null ? [`Folha/pró-labore mensal: ${moeda(entrada.folhaMensal)}`, `Fator R: ${pct(pj.fatorR)}`] : []),
    `Anexo aplicado: Anexo ${pj.anexo}`,
    "",
    `Pessoa Física (IRPF): ${moeda(pf.total)} por mês`,
    `Pessoa Jurídica (${partesPJ}): ${moeda(pj.total)} por mês`,
    melhorOpcao === "EMPATE"
      ? "Resultado: empate."
      : `Melhor opção: ${melhorOpcao === "PJ" ? "Pessoa Jurídica" : "Pessoa Física"} (economia de ${moeda(economiaMensal)} por mês).`,
    "",
    "Valores estimados. Não substituem a orientação de um contador.",
  ].join("\n");
}

/** Tabela da memória de cálculo (vinda do back-end): cada tributo com base, alíquota e valor. */
function MemoriaCalculo({ titulo, corTitulo, tributos, total }) {
  return (
    <div className="mb-6">
      <h5 className={`font-bold mb-2 ${corTitulo}`}>{titulo}</h5>
      <table className="w-full text-xs sm:text-sm text-[#374151] border-collapse break-words">
        <caption className="sr-only">Memória de cálculo — {titulo}</caption>
        <thead>
          <tr className="bg-[#132436] text-[#ffffff]">
            <th scope="col" className="text-left p-2">Tributo</th>
            <th scope="col" className="hidden sm:table-cell text-right p-2">Base</th>
            <th scope="col" className="text-right p-2">Alíquota</th>
            <th scope="col" className="text-right p-2">Valor</th>
          </tr>
        </thead>
        <tbody>
          {tributos.map((t) => (
            <tr key={t.tributo} className={`border-b border-[#e5e7eb] align-top ${t.somadoAoTotal === false ? "text-[#6b7280]" : ""}`}>
              <th scope="row" className="text-left p-2 font-semibold">
                {t.tributo}
                {t.somadoAoTotal === false && <span className="font-normal"> (informativo)</span>}
                <span className="sm:hidden block font-normal">Base: {moeda(t.base)}</span>
                {t.detalhe && <span className="block font-normal text-[11px] text-[#4b5563]">{t.detalhe}</span>}
              </th>
              <td className="hidden sm:table-cell text-right p-2 whitespace-nowrap">{moeda(t.base)}</td>
              <td className="text-right p-2 whitespace-nowrap">{t.aliquota === null ? "—" : pct(t.aliquota)}</td>
              <td className="text-right p-2 whitespace-nowrap">{moeda(t.valor)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row" colSpan={2} className="sm:hidden text-left p-2 font-bold text-[#132436]">Total mensal</th>
            <th scope="row" colSpan={3} className="hidden sm:table-cell text-left p-2 font-bold text-[#132436]">Total mensal</th>
            <td className="text-right p-2 font-bold text-[#132436] whitespace-nowrap">{moeda(total)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** Rota "/comparativo": resultado da última simulação feita na calculadora. */
export default function Comparativo() {
  const navigate = useNavigate();
  const { simulacaoAtual: simulacao, emailUsuario } = useSimulacao();
  const [isVisible, setIsVisible] = useState(false);
  const [mostrarEmail, setMostrarEmail] = useState(Boolean(emailUsuario));
  const [email, setEmail] = useState(emailUsuario || "");
  const [mensagemEnvio, setMensagemEnvio] = useState("");
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [emitidoEm, setEmitidoEm] = useState(() => new Date());

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Acesso direto sem dados de simulação: volta para o formulário.
  if (!simulacao) {
    return <Navigate to="/" replace state={{ aviso: "Preencha o formulário para ver o comparativo." }} />;
  }

  const { profissao, entrada, pf, pj, melhorOpcao, economiaMensal, economiaAnual, criadaEm } = simulacao;
  const siglaVencedora = melhorOpcao === "PJ" ? "PJ" : "PF";
  const maisVantajoso = nomeRegime(melhorOpcao);
  const maior = Math.max(pf.total, pj.total, 1);

  // Itens da memória de cálculo devolvida pelo back-end
  const [irpf, redutor] = pf.memoriaCalculo;
  const [das, inss] = pj.memoriaCalculo;
  const partesPJ = somados(pj.memoriaCalculo);
  const coresPJ = ["#CD371F", "var(--cor-inss, #132436)", "#d97706", "#7c3aed"];

  const enviarEmail = () => {
    if (!EMAIL_VALIDO.test(email.trim())) {
      setMensagemEnvio("Por favor, insira um e-mail válido.");
      return;
    }
    // Abre o aplicativo de e-mail do usuário com o resultado já preenchido.
    const assunto = encodeURIComponent("Comparativo Tributário PF x PJ — NAF Unichristus");
    window.location.href = `mailto:${encodeURIComponent(email.trim())}?subject=${assunto}&body=${encodeURIComponent(montarTextoEmail(simulacao))}`;
    setMensagemEnvio(`Abrimos o seu aplicativo de e-mail com os resultados para ${email.trim()}.`);
  };

  const gerarPDF = async () => {
    setGerandoPdf(true);
    setEmitidoEm(new Date());
    // Espera o React atualizar a data e hora de emissão no cabeçalho.
    await new Promise((r) => setTimeout(r, 50));
    const elemento = document.getElementById("resultado-comparativo");
    // O relatório em PDF é sempre gerado no tema claro.
    const html = document.documentElement;
    const temaEscuro = html.classList.contains("dark");
    if (temaEscuro) html.classList.remove("dark");
    try {
      // A biblioteca de PDF só é carregada quando o usuário pede o relatório.
      const { default: html2pdf } = await import("html2pdf.js");
      await html2pdf()
        .set({
          margin: 10,
          filename: `Comparativo_Tributario_${profissao.codigo}.pdf`,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, windowWidth: 1024 },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          pagebreak: { mode: ["css", "legacy"], avoid: ".evitar-quebra" },
        })
        .from(elemento)
        .save();
    } catch (error) {
      console.error("Falha ao processar o arquivo PDF:", error);
    } finally {
      if (temaEscuro) html.classList.add("dark");
      setGerandoPdf(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#EFEFEF]">
      <Navbar />

      <main className="flex-grow flex flex-col items-center py-10 px-4">
        <div className={`text-center mb-8 transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          <h1 className="text-3xl font-bold text-[#132436] mb-2">Resultado do Comparativo</h1>
          <p className="text-naf-gray-texto font-medium max-w-xl mx-auto">
            {profissao.nome} · Renda de {moeda(entrada.rendaMensal)} · Custos de {moeda(entrada.custosMensais)}
          </p>
        </div>

        <div
          className={`w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-gray-200 transition-all duration-[700ms] ease-out delay-[400ms] ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          {/* ÁREA DE RESULTADOS E PDF */}
          <div id="resultado-comparativo" className="p-6 md:p-8 bg-[#ffffff] rounded-t-3xl">
            {/* Cabeçalho do relatório (aparece no PDF) */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 border-b-4 border-[#132436] pb-3 mb-4">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#B32E19]">UNIVERSIDADE CHRISTUS</p>
                <p className="font-bold text-[#132436]">NAF — Núcleo de Apoio Contábil e Fiscal</p>
                <p className="text-lg font-bold text-[#132436]">Comparativo Tributário PF x PJ</p>
              </div>
              <p className="text-xs text-[#4b5563] sm:text-right">
                Emitido em<br />
                <span className="font-bold text-[#132436]">
                  {emitidoEm.toLocaleDateString("pt-BR")} às {emitidoEm.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                </span>
              </p>
            </div>
            <p className="mb-6 p-3 rounded-lg text-xs text-[#78350f] bg-[#fef3c7] border-l-4 border-[#d97706]">
              <strong>Aviso:</strong> os valores apresentados são <strong>estimativas</strong> com base nos dados informados e nas
              regras de 2026. Não substituem a apuração oficial nem a orientação de um contador.
            </p>

            <div className={`evitar-quebra mb-8 p-6 rounded-2xl border-2 text-center shadow-sm ${siglaVencedora === "PJ" ? "border-[#22c55e] bg-[#f0fdf4]" : "border-[#3b82f6] bg-[#eff6ff]"}`}>
              <h2 className="text-xl font-bold text-[#1f2937] mb-1">A melhor opção para você é:</h2>
              <p className={`text-3xl font-extrabold mb-2 ${siglaVencedora === "PJ" ? "text-[#15803d]" : "text-[#1d4ed8]"}`}>{maisVantajoso}</p>
              {melhorOpcao !== "EMPATE" && (
                <p className="text-[#374151] font-medium">
                  Atuando como {siglaVencedora}, você tem uma <span className="font-bold underline decoration-2">economia de {moeda(economiaMensal)}</span> todos os meses ({moeda(economiaAnual)} por ano).
                </p>
              )}
            </div>

            <h3 className="text-center font-bold text-[#132436] mb-4 uppercase tracking-wider text-sm">Resumo Detalhado dos Cálculos</h3>
            <div className="evitar-quebra grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className={`p-5 rounded-xl border-2 shadow-md ${siglaVencedora === "PF" ? "border-[#3b82f6] bg-[#ffffff]" : "border-[#e5e7eb] bg-[#f3f4f6]"}`}>
                <h4 className="font-bold text-xl text-[#132436] mb-4 border-b border-[#e5e7eb] pb-2 flex items-center justify-between">Pessoa Física (PF) {siglaVencedora === "PF" && melhorOpcao !== "EMPATE" && <span className="text-xs bg-[#eff6ff] text-[#1d4ed8] px-2 py-1 rounded-full uppercase">Recomendado</span>}</h4>
                <div className="space-y-3 text-sm text-[#374151]">
                  <div className="flex justify-between gap-2"><span>Base de Cálculo:</span> <span className="font-semibold">{moeda(irpf.base)}</span></div>
                  <div className="flex justify-between gap-2"><span>Dedução usada:</span> <span className="font-semibold">{pf.deducaoUtilizada}</span></div>
                  <div className="flex justify-between gap-2"><span>Faixa IRPF:</span> <span className="font-semibold">{irpf.aliquota === 0 ? "Isento" : pct(irpf.aliquota, 1)}</span></div>
                  <div className="flex justify-between gap-2"><span>Parcela a Deduzir:</span> <span className="font-semibold text-[#15803d]">- {moeda(irpf.parcelaDeduzir)}</span></div>
                  <div className="flex justify-between gap-2"><span>Redução Lei 15.270/2025:</span> <span className="font-semibold text-[#15803d]">- {moeda(Math.abs(redutor.valor))}</span></div>
                </div>
                <div className="mt-5 pt-3 border-t border-[#e5e7eb] flex justify-between items-end"><span className="font-bold text-[#132436]">Custo Mensal:</span><span className="text-2xl font-black text-[#B32E19]">{moeda(pf.total)}</span></div>
              </div>

              <div className={`p-5 rounded-xl border-2 shadow-md ${siglaVencedora === "PJ" ? "border-[#22c55e] bg-[#ffffff]" : "border-[#e5e7eb] bg-[#f3f4f6]"}`}>
                <h4 className="font-bold text-xl text-[#132436] mb-4 border-b border-[#e5e7eb] pb-2 flex items-center justify-between">Pessoa Jurídica (PJ) {siglaVencedora === "PJ" && <span className="text-xs bg-[#f0fdf4] text-[#15803d] px-2 py-1 rounded-full uppercase">Recomendado</span>}</h4>
                <div className="space-y-3 text-sm text-[#374151]">
                  {pj.fatorR !== null && (
                    <div className="flex justify-between gap-2"><span>Fator R obtido:</span> <span className="font-semibold">{pct(pj.fatorR)}</span></div>
                  )}
                  <div className="flex justify-between gap-2"><span>Anexo aplicado:</span> <span className="font-semibold">Anexo {pj.anexo}</span></div>
                  <div className="flex justify-between gap-2"><span>Simples ({pct(das.aliquota)}):</span> <span className="font-semibold">{moeda(das.valor)}</span></div>
                  <div className="flex justify-between gap-2"><span>Pró-labore base:</span> <span className="font-semibold">{moeda(pj.proLabore)}</span></div>
                  <div className="flex justify-between gap-2"><span>INSS Mensal ({pct(inss.aliquota, 0)}):</span> <span className="font-semibold">{moeda(inss.valor)}</span></div>
                </div>
                {pj.fatorR !== null && (
                  <p className="mt-3 text-xs text-[#374151] bg-[#f3f4f6] rounded-lg p-2">
                    {pj.fatorR >= 0.28
                      ? "Fator R igual ou superior a 28%: tributação pelo Anexo III."
                      : "Fator R inferior a 28%: tributação pelo Anexo V."}
                  </p>
                )}
                <div className="mt-5 pt-3 border-t border-[#e5e7eb] flex justify-between items-end"><span className="font-bold text-[#132436]">Custo Mensal:</span><span className="text-2xl font-black text-[#B32E19]">{moeda(pj.total)}</span></div>
              </div>
            </div>

            {/* Gráfico comparativo PF x PJ (também vai para o PDF) */}
            <div className="evitar-quebra mt-8">
              <h3 className="text-center font-bold text-[#132436] mb-4 uppercase tracking-wider text-sm">Gráfico Comparativo Mensal</h3>
              <div role="img" aria-label={`Gráfico de barras: Pessoa Física ${moeda(pf.total)} por mês; Pessoa Jurídica ${moeda(pj.total)} por mês (${partesPJ.map((t) => `${t.tributo} ${moeda(t.valor)}`).join(", ")}).`}>
                {[
                  { nome: "Pessoa Física", total: pf.total, partes: [{ nome: "IRPF", valor: pf.total, cor: "#2563eb" }] },
                  {
                    nome: "Pessoa Jurídica",
                    total: pj.total,
                    partes: partesPJ.map((t, i) => ({
                      nome: i === 0 ? `DAS (Anexo ${pj.anexo})` : i === 1 ? "INSS pró-labore" : t.tributo,
                      valor: t.valor,
                      cor: coresPJ[i % coresPJ.length],
                    })),
                  },
                ].map((serie) => (
                  <div key={serie.nome} className="mb-4">
                    <div className="flex justify-between text-sm font-bold text-[#132436] mb-1"><span>{serie.nome}</span><span>{moeda(serie.total)}</span></div>
                    <div className="flex h-6 w-full rounded-lg overflow-hidden bg-[#f3f4f6]">
                      {serie.partes.map((p) => (
                        <div key={p.nome} style={{ width: `${(p.valor / maior) * 100}%`, backgroundColor: p.cor }} />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-x-4 text-xs text-[#4b5563] mt-1">
                      {serie.partes.map((p) => (
                        <span key={p.nome} className="flex items-center gap-1">
                          <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: p.cor }} />
                          {p.nome}: {moeda(p.valor)}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Memória de cálculo: cada tributo com base e alíquota */}
            <div className="mt-8">
              <h3 className="text-center font-bold text-[#132436] mb-4 uppercase tracking-wider text-sm">Memória de Cálculo</h3>
              <div className="evitar-quebra">
                <MemoriaCalculo titulo="Pessoa Física — IRPF (carnê-leão)" corTitulo="text-[#1d4ed8]" tributos={pf.memoriaCalculo} total={pf.total} />
              </div>
              <div className="evitar-quebra">
                <MemoriaCalculo titulo="Pessoa Jurídica — Simples Nacional" corTitulo="text-[#B32E19]" tributos={pj.memoriaCalculo} total={pj.total} />
              </div>
            </div>

            <p className="text-xs text-[#4b5563] mt-2">
              Cálculo feito pelo servidor com os parâmetros tributários de {simulacao.ano}. Simulação educativa: a receita bruta dos 12 meses foi estimada multiplicando o faturamento mensal por 12 (e a folha
              mensal por 12 no Fator R). No Anexo IV, a contribuição previdenciária patronal não está incluída no DAS nem no total exibido.
            </p>
          </div>

          {/* Gráfico de ponto de equilíbrio (funcionalidade opcional) */}
          <section aria-labelledby="titulo-equilibrio" className="px-6 md:px-8 pb-8 pt-6 border-t border-gray-200">
            <h3 id="titulo-equilibrio" className="text-center font-bold text-[#132436] mb-1 uppercase tracking-wider text-sm">Ponto de Equilíbrio</h3>
            <p className="text-center text-sm text-[#4b5563] mb-4">Projeção para outras rendas, mantendo a proporção de custos e folha da sua simulação.</p>
            <GraficoPontoEquilibrio
              entrada={{
                profissao: profissao.codigo,
                renda: entrada.rendaMensal,
                custos: entrada.custosMensais,
                folhaMensal: entrada.folhaMensal ?? 0,
              }}
            />
          </section>

          <div className="px-6 md:px-8 pb-8 pt-4 flex flex-col gap-4 border-t border-gray-200">
            <button onClick={gerarPDF} disabled={gerandoPdf} className={`w-full bg-[#132436] text-white font-bold py-3 rounded-xl transition-all duration-[400ms] shadow-md flex items-center justify-center gap-2 cursor-pointer ${gerandoPdf ? "opacity-70 cursor-wait" : "hover:bg-[#0c1825] hover:-translate-y-1"}`}>
              <svg className={`w-5 h-5 ${gerandoPdf ? "animate-bounce" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
              {gerandoPdf ? "Processando e Baixando PDF..." : "Baixar Relatório Oficial em PDF"}
            </button>

            <div className="text-center mt-2">
              <button onClick={() => setMostrarEmail(!mostrarEmail)} aria-expanded={mostrarEmail} className="text-sm font-bold text-naf-gray-texto hover:text-[#132436] transition-colors underline cursor-pointer bg-transparent border-none">Deseja enviar os resultados para o seu e-mail?</button>
            </div>

            {mostrarEmail && (
              <div className="mt-2 space-y-3 p-4 bg-white border border-gray-300 rounded-xl shadow-sm">
                <label htmlFor="email-resultado" className="block text-sm font-medium text-[#132436]">Qual e-mail deve receber a simulação?</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input id="email-resultado" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="contato@exemplo.com" className="flex-grow min-w-0 border border-gray-300 px-4 py-2 rounded-xl focus:ring-2 focus:ring-[#132436] outline-none text-sm" />
                  <button onClick={enviarEmail} className="bg-[#CD371F] text-white px-6 py-2 rounded-xl hover:bg-[#a62b18] transition text-sm font-bold cursor-pointer shadow-sm">Enviar Agora</button>
                </div>
                <p role="status" className="text-sm font-bold text-[#15803d]">{mensagemEnvio}</p>
              </div>
            )}

            <button onClick={() => navigate("/")} className="w-full bg-white border-2 border-[#CD371F] text-[#B32E19] font-bold py-3 rounded-xl hover:bg-[#CD371F] hover:text-white transition-all duration-[400ms] cursor-pointer">
              Fazer Nova Simulação
            </button>
          </div>

          <div className="px-6 md:px-8 pb-8 pt-6 border-t border-gray-200 bg-white rounded-b-3xl">
            <div className="text-center mb-4">
              <h3 className="font-bold text-[#132436] uppercase tracking-wider text-sm flex items-center justify-center gap-2">
                <svg className="w-5 h-5 text-[#CD371F]" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                Conteúdo Recomendado Para Você
              </h3>
              <p className="text-sm text-naf-gray-texto">Separamos este vídeo do Sebrae para te ajudar a entender melhor o regime {siglaVencedora}.</p>
            </div>

            <div className="aspect-video w-full max-w-2xl mx-auto rounded-xl overflow-hidden shadow-lg border border-gray-200">
              {siglaVencedora === "PJ" ? (
                <iframe className="w-full h-full" src="https://www.youtube.com/embed/yMlNDLDlk2c" title="Como funciona o Simples Nacional" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen></iframe>
              ) : (
                <iframe className="w-full h-full" src="https://www.youtube.com/embed/QtPQq3di4xI" title="Como fazer o Carnê-Leão e Livro Caixa" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen></iframe>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-naf-gray-texto mt-4">Simulação feita em {new Date(criadaEm).toLocaleString("pt-BR")} · código {simulacao.id.slice(0, 8)}.</p>
      </main>
      <Footer />
    </div>
  );
}
