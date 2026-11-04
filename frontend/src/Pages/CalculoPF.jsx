import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import api from "../services/api";
import Dica from "../components/Dica";
import { PROFISSOES, calcularPF, moeda, pct, usaFatorR, validarEntrada } from "../utils/calculoTributario";

function CalculoPF() {
  const [renda, setRenda] = useState("");
  const [custos, setCustos] = useState("");
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState("");
  const [isVisible, setIsVisible] = useState(false);

  const [mostrarEmail, setMostrarEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [mensagemEnvio, setMensagemEnvio] = useState("");
  const [profissao, setProfissao] = useState("psicologo");


  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const handleRendaChange = (e) => {
    setErro("");
    setRenda(e.target.value);
  };

  const calcularIRPF = async () => {
    // Na Pessoa Física não há teto de renda (o limite do Simples Nacional vale só para a PJ).
    const erros = validarEntrada({ profissao, renda, custos }, { limiteSimples: false });
    if (erros.renda || erros.custos) {
      setResultado(erros.renda || erros.custos);
      return;
    }
    const custosNum = custos === "" ? 0 : Number(custos);

    // Cálculo feito no navegador (mesmas regras do backend). Com login, também salva no histórico da conta.
    const pf = calcularPF({ renda: Number(renda), custos: custosNum });
    if (localStorage.getItem("token")) {
      try {
        await api.post("/calculos", { tipoProfissao: profissao, faturamento: Number(renda), custos: custosNum, folhaMensal: usaFatorR(profissao) ? Number(renda) * 0.28 : 0 });
      } catch (error) {
        console.error("Erro ao salvar cálculo PF:", error);
      }
    }

    setResultado({
      base: pf.base,
      faixa: pf.faixa.aliquota === 0 ? "Isento" : pct(pf.faixa.aliquota, 1),
      parcelaDedutivel: pf.faixa.deducao,
      reducao: pf.reducao,
      imposto: pf.total,
    });
    setMostrarEmail(false);
    setMensagemEnvio("");
  };

  const textoEmail = () =>
    `Simulação Pessoa Física — Calculadora NAF\nRenda: ${moeda(renda)}\nCustos: ${moeda(custos)}\nBase de cálculo: ${moeda(resultado.base)}\nFaixa: ${resultado.faixa}\nIR a pagar: ${moeda(resultado.imposto)}\n\nValores estimados.`;

  const enviarEmail = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMensagemEnvio("Por favor, insira um e-mail válido.");
      return;
    }
    // Abre o aplicativo de e-mail do usuário com o resultado já preenchido.
    const assunto = encodeURIComponent("Simulação Pessoa Física — Calculadora NAF Unichristus");
    window.location.href = `mailto:${encodeURIComponent(email.trim())}?subject=${assunto}&body=${encodeURIComponent(textoEmail())}`;
    setMensagemEnvio(`Abrimos o seu aplicativo de e-mail com os resultados para ${email.trim()}.`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-naf-light">
      <Navbar />
      <main className="flex-grow flex flex-col items-center justify-center p-6">
        <div className={`w-full max-w-md bg-white rounded-3xl shadow-xl p-8 border border-naf-gray/20 transition-all duration-[700ms] ease-out delay-[100ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"}`}>
          <h1 className={`text-2xl font-bold text-center mb-6 text-naf-blue transition-all duration-[700ms] ease-out delay-[300ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}>
            Cálculo IR Pessoa Física
          </h1>

          <div className="space-y-4">
            <div className={`transition-all duration-[700ms] ease-out delay-[500ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}>
              <label htmlFor="profissao" className="block mb-1 text-sm font-medium text-naf-blue">Profissão</label>
              <select id="profissao" value={profissao} onChange={(e) => setProfissao(e.target.value)} className="w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none transition delay-[80ms] duration-[400ms] ease-in-out">
                {PROFISSOES.map((p) => (
                  <option key={p.valor} value={p.valor}>{p.nome}</option>
                ))}
              </select>
            </div>

            <div className={`transition-all duration-[700ms] ease-out delay-[600ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}>
              <div className="relative flex items-center gap-1 mb-1">
                <label htmlFor="renda" className="text-sm font-medium text-naf-blue">Renda Mensal Bruta (R$)</label>
                <Dica texto="É o valor total que você espera receber por mês com o seu trabalho, antes de qualquer desconto." />
              </div>
              <input id="renda" type="number" inputMode="decimal" min="0" aria-invalid={erro ? true : undefined} aria-describedby={erro ? "renda-erro" : undefined} value={renda} onChange={handleRendaChange} placeholder="Ex: 3000" className="w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none transition delay-[80ms] duration-[400ms] ease-in-out hover:shadow-sm" />
              {erro && <p id="renda-erro" role="alert" className="text-[#B32E19] text-sm mt-1 font-medium">{erro}</p>}
            </div>

            <div className={`transition-all duration-[700ms] ease-out delay-[700ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}>
              <div className="relative flex items-center gap-1 mb-1">
                <label htmlFor="custos" className="text-sm font-medium text-naf-blue">Despesas Dedutíveis (Livro Caixa)</label>
                <Dica texto="São os gastos essenciais para o seu trabalho acontecer (ex: aluguel de consultório/escritório, internet, energia). Eles reduzem a base de cálculo do imposto." />
              </div>
              <input id="custos" type="number" inputMode="decimal" min="0" value={custos} onChange={(e) => setCustos(e.target.value)} placeholder="Ex: 750" className="w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none transition delay-[80ms] duration-[400ms] ease-in-out hover:shadow-sm" />
            </div>

            <div className={`transition-all duration-[700ms] ease-out delay-[900ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}>
              <button type="button" onClick={calcularIRPF} className="w-full bg-naf-blue text-white font-bold py-3 rounded-xl hover:bg-[#0c1825] hover:scale-105 transition-all duration-[400ms] ease-out shadow-md">
                Calcular
              </button>
            </div>

            {resultado && (
              <div className={`bg-gray-50 border border-naf-gray/20 rounded-xl shadow-inner mt-4 p-5 transition-all duration-[400ms] ease-out ${isVisible ? "opacity-100" : "opacity-0"}`}>
                {typeof resultado === "string" ? (
                  <p role="alert" className="text-[#B32E19] font-medium">{resultado}</p>
                ) : (
                  <>
                    <div className="space-y-2 text-sm text-naf-blue">
                      <p><strong>Base de cálculo:</strong> R$ {resultado.base.toFixed(2)}</p>
                      <p><strong>Faixa IRPF:</strong> {resultado.faixa}</p>
                      <p><strong>Parcela a deduzir:</strong> R$ {resultado.parcelaDedutivel.toFixed(2)}</p>
                      <p><strong>Redução Lei 15.270/2025:</strong> R$ {resultado.reducao.toFixed(2)}</p>
                    </div>
                    <p className="text-lg font-bold text-[#B32E19] mt-3 pt-3 border-t border-naf-gray/30">
                      IR a pagar: R$ {resultado.imposto.toFixed(2)}
                    </p>

                    <div className="mt-5 pt-3 border-t border-naf-gray/30">
                      <p className="text-sm font-medium text-naf-blue mb-3 text-center">Deseja enviar essa simulação por e-mail?</p>
                      <div className="flex gap-3 justify-center">
                        <button type="button" onClick={() => setMostrarEmail(true)} className="bg-naf-blue text-white px-5 py-2 rounded-xl hover:bg-[#0c1825] transition shadow-sm text-sm font-medium">Sim, enviar</button>
                        <button type="button" onClick={() => setMostrarEmail(false)} className="bg-white border border-naf-gray text-naf-blue px-5 py-2 rounded-xl hover:bg-gray-100 transition shadow-sm text-sm font-medium">Não, obrigado</button>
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

export default CalculoPF;
