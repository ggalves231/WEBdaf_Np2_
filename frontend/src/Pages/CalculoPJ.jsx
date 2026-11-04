import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import api from "../services/api";
import Dica from "../components/Dica";
import { PROFISSOES, calcularPJ, moeda, pct, usaFatorR, validarEntrada } from "../utils/calculoTributario";

export default function CalculoPJ() {
  const [renda, setRenda] = useState("");
  const [folhaMensal, setFolhaMensal] = useState("");
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState(null);
  const [isVisible, setIsVisible] = useState(false);

  const [mostrarEmail, setMostrarEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [mensagemEnvio, setMensagemEnvio] = useState("");
  const [profissao, setProfissao] = useState("psicologo");


  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const handleRendaChange = (e) => {
    setErro("");
    setRenda(e.target.value);
  };

  const calcularImpostoPJ = async () => {
    const erros = validarEntrada({ profissao, renda, folhaMensal });
    if (erros.renda || erros.folhaMensal) {
      setResultado(erros.renda || erros.folhaMensal);
      return;
    }
    const rendaNum = Number(renda);
    const folhaNum = usaFatorR(profissao) ? Number(folhaMensal) : 0;

    // Cálculo feito no navegador (mesmas regras do backend). Com login, também salva no histórico da conta.
    const pj = calcularPJ({ profissao, renda: rendaNum, folhaMensal: folhaNum });
    if (localStorage.getItem("token")) {
      try {
        await api.post("/calculos", { tipoProfissao: profissao, faturamento: rendaNum, custos: 0, folhaMensal: folhaNum });
      } catch (error) {
        console.error("Erro ao salvar cálculo PJ:", error);
      }
    }

    setResultado({
      simples: pj.das,
      aliquota: pct(pj.aliquotaEfetiva),
      salarioBase: pj.proLabore,
      inss: pj.inss,
      fatorR: pj.fatorR,
      anexo: pj.anexo,
      rbt12: pj.rbt12,
      total: pj.total,
    });
    setMostrarEmail(false);
    setMensagemEnvio("");
  };

  const textoEmail = () =>
    `Simulação Pessoa Jurídica — Calculadora NAF\nFaturamento: ${moeda(renda)}\n${resultado.fatorR !== null ? `Fator R: ${pct(resultado.fatorR)}\n` : ""}Anexo aplicado: Anexo ${resultado.anexo}\nSimples (${resultado.aliquota}): ${moeda(resultado.simples)}\nINSS (11%): ${moeda(resultado.inss)}\nTotal a pagar: ${moeda(resultado.total)}\n\nValores estimados.`;

  const enviarEmail = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMensagemEnvio("Por favor, insira um e-mail válido.");
      return;
    }
    // Abre o aplicativo de e-mail do usuário com o resultado já preenchido.
    const assunto = encodeURIComponent("Simulação Pessoa Jurídica — Calculadora NAF Unichristus");
    window.location.href = `mailto:${encodeURIComponent(email.trim())}?subject=${assunto}&body=${encodeURIComponent(textoEmail())}`;
    setMensagemEnvio(`Abrimos o seu aplicativo de e-mail com os resultados para ${email.trim()}.`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-naf-light">
      <Navbar />
      <main className="flex-grow flex flex-col items-center justify-center p-6">
        <div className={`w-full max-w-md bg-white rounded-3xl shadow-xl p-8 border border-naf-gray/20 transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          <h1 className={`text-2xl font-bold text-center mb-6 text-naf-blue transition-all duration-[700ms] ease-out delay-[400ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}>
            Cálculo IR Pessoa Jurídica
          </h1>

          <div className="space-y-4">
            <div className={`transition-all duration-[700ms] ease-out delay-[500ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
              <label htmlFor="profissao" className="block mb-1 text-sm font-medium text-naf-blue">Profissão</label>
              <select id="profissao" value={profissao} onChange={(e) => setProfissao(e.target.value)} className="w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none transition delay-[80ms] duration-[400ms] ease-in-out">
                {PROFISSOES.map((p) => (
                  <option key={p.valor} value={p.valor}>{p.nome}</option>
                ))}
              </select>
            </div>

            <div className={`transition-all duration-[700ms] ease-out delay-[600ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
              <div className="relative flex items-center gap-1 mb-1">
                <label htmlFor="renda" className="text-sm font-medium text-naf-blue">Faturamento Mensal (R$)</label>
                <Dica texto="É o valor total bruto recebido no mês pelas notas fiscais emitidas no seu CNPJ." />
              </div>
              <input id="renda" type="number" inputMode="decimal" min="0" aria-invalid={erro ? true : undefined} aria-describedby={erro ? "renda-erro" : undefined} value={renda} onChange={handleRendaChange} placeholder="Ex: 3000" className="w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none transition delay-[80ms] duration-[400ms] ease-in-out hover:shadow-sm" />
              {erro && <p id="renda-erro" role="alert" className="text-[#B32E19] text-sm mt-1 font-medium">{erro}</p>}
            </div>

            {usaFatorR(profissao) && (
              <div className="transition-all duration-[500ms]">
                <div className="relative flex items-center gap-1 mb-1">
                  <label htmlFor="folhaMensal" className="text-sm font-medium text-naf-blue">
                    Despesa Mensal com Pró-labore e Folha (R$)
                  </label>
                  <Dica texto="Usada no Fator R: folha ÷ receita bruta (12 meses). Igual ou acima de 28%: Anexo III. Abaixo de 28%: Anexo V." />
                </div>
                <input
                  id="folhaMensal"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={folhaMensal}
                  onChange={(e) => setFolhaMensal(e.target.value)}
                  placeholder="Ex: 1400"
                  aria-describedby="folhaMensal-ajuda"
                  className="w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none"
                />
                <p id="folhaMensal-ajuda" className="text-xs text-naf-gray-texto mt-1">
                  Inclua o seu pró-labore e os salários pagos no mês.
                </p>
              </div>
            )}

            <div className={`transition-all duration-[700ms] ease-out delay-[800ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
              <button type="button" onClick={calcularImpostoPJ} className="w-full bg-naf-blue text-white font-bold py-3 rounded-xl hover:bg-[#0c1825] hover:scale-105 transition-all duration-[400ms] ease-out shadow-md">
                Calcular
              </button>
            </div>

            {resultado && (
              <div className={`bg-gray-50 border border-naf-gray/20 rounded-xl shadow-inner mt-4 p-5 transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0"}`}>
                {typeof resultado === "string" ? (
                  <p role="alert" className="text-[#B32E19] font-medium">{resultado}</p>
                ) : (
                  <>
                    <div className="space-y-2 text-sm text-naf-blue">
                      {resultado.fatorR !== null && (
                        <>
                          <p><strong>Fator R obtido:</strong> {pct(resultado.fatorR)}</p>
                          <p><strong>Receita bruta 12 meses (estimada):</strong> R$ {resultado.rbt12.toFixed(2)}</p>
                        </>
                      )}
                      <p><strong>Anexo aplicado:</strong> Anexo {resultado.anexo}</p>
                      <p><strong>Simples Nacional — alíquota efetiva ({resultado.aliquota}):</strong> R$ {resultado.simples.toFixed(2)}</p>
                      <p><strong>Pró-labore base:</strong> R$ {resultado.salarioBase.toFixed(2)}</p>
                      <p><strong>INSS (11%):</strong> R$ {resultado.inss.toFixed(2)}</p>
                    </div>
                    <p className="text-xs text-naf-gray-texto mt-3">
                      Simulação educativa: a receita dos 12 meses foi estimada multiplicando o faturamento mensal por 12. O INSS sobre o pró-labore é uma estimativa. No Anexo IV, a contribuição previdenciária patronal não está incluída no DAS nem neste total.
                    </p>
                    <p className="text-lg font-bold text-[#B32E19] mt-3 pt-3 border-t border-naf-gray/30">
                      Total a pagar: R$ {resultado.total.toFixed(2)}
                    </p>

                    <div className="mt-5 pt-3 border-t border-naf-gray/30">
                      <p className="text-sm font-medium text-naf-blue mb-3 text-center">Deseja receber os resultados por e-mail?</p>
                      <div className="flex gap-3 justify-center">
                        <button type="button" onClick={() => setMostrarEmail(true)} className="bg-naf-blue text-white px-5 py-2 rounded-xl hover:bg-[#0c1825] transition shadow-sm text-sm font-medium">Sim</button>
                        <button type="button" onClick={() => setMostrarEmail(false)} className="bg-white border border-naf-gray text-naf-blue px-5 py-2 rounded-xl hover:bg-gray-100 transition shadow-sm text-sm font-medium">Não</button>
                      </div>

                      {mostrarEmail && (
                        <div className="mt-4 space-y-3">
                          <label htmlFor="email-simulacao" className="sr-only">Seu e-mail</label>
                          <input id="email-simulacao" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Digite seu e-mail" className="w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none text-sm" />
                          <button type="button" onClick={enviarEmail} className="w-full bg-naf-red text-white py-2 rounded-xl hover:bg-[#a62b18] transition text-sm font-bold shadow-sm">Enviar resultados</button>
                        </div>
                      )}

                      <p role="status" className="text-[#15803d] mt-3 text-sm font-bold text-center">{mensagemEnvio}</p>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
