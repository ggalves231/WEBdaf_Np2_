import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Dica from "../components/Dica";
import api from "../services/api";
import { salvarSimulacao } from "../services/simulacoes";
import { PROFISSOES, calcularComparativo, usaFatorR, validarEntrada } from "../utils/calculoTributario";

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Rota "/": formulário da calculadora. Mantém o visual do formulário do
 * Comparativo da versão 2026.1; o resultado agora fica na rota "/comparativo".
 */
export default function Calculadora() {
  const navigate = useNavigate();
  const location = useLocation();
  const resumoRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [profissao, setProfissao] = useState("psicologo");
  const [renda, setRenda] = useState("");
  const [custos, setCustos] = useState("");
  const [folhaMensal, setFolhaMensal] = useState("");
  const [enviarEmail, setEnviarEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [erros, setErros] = useState({});
  const [calculando, setCalculando] = useState(false);

  // Aviso quando o usuário tenta abrir /comparativo sem ter simulado.
  const aviso = location.state?.aviso;
  const exibeFolha = usaFatorR(profissao);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const handleRendaChange = (e) => {
    setErros((atual) => {
      const resto = { ...atual };
      delete resto.renda;
      return resto;
    });
    setRenda(e.target.value);
  };

  const calcularComparativoTributario = async (e) => {
    e.preventDefault();
    const novosErros = validarEntrada({ profissao, renda, custos, folhaMensal });
    if (enviarEmail && !EMAIL_VALIDO.test(email.trim())) {
      novosErros.email = "Informe um e-mail válido para receber os cálculos.";
    }
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      setTimeout(() => resumoRef.current?.focus(), 0);
      return;
    }

    setCalculando(true);
    const entrada = {
      profissao,
      renda: Number(renda),
      custos: custos === "" ? 0 : Number(custos),
      folhaMensal: exibeFolha ? Number(folhaMensal) : 0,
    };
    const resultado = calcularComparativo(entrada);

    // Com login, a simulação também é salva no banco (como na versão anterior).
    if (localStorage.getItem("token")) {
      try {
        await api.post("/calculos", {
          tipoProfissao: profissao,
          faturamento: entrada.renda,
          custos: entrada.custos,
          folhaMensal: entrada.folhaMensal,
        });
      } catch (error) {
        console.error("Erro ao salvar comparativo no banco:", error);
      }
    }

    salvarSimulacao({ entrada, resultado, emailUsuario: enviarEmail ? email.trim() : "" });
    setCalculando(false);
    navigate("/comparativo");
  };

  const classeInput = (campo) =>
    `w-full border px-4 py-3 rounded-xl focus:ring-2 focus:ring-[#CD371F] outline-none transition ${
      erros[campo] ? "border-[#CD371F]" : "border-gray-300"
    }`;
  const descricao = (campo, ajuda) => [ajuda, erros[campo] ? `${campo}-erro` : null].filter(Boolean).join(" ") || undefined;
  const Erro = ({ campo }) =>
    erros[campo] ? (
      <p id={`${campo}-erro`} role="alert" className="text-[#B32E19] text-sm mt-1 font-medium">
        {erros[campo]}
      </p>
    ) : null;
  const listaErros = Object.entries(erros);

  return (
    <div className="flex flex-col min-h-screen bg-[#EFEFEF]">
      <Navbar />

      <main className="flex-grow flex flex-col items-center py-10 px-4">
        {/* CABEÇALHO DA PÁGINA */}
        <div className={`text-center mb-8 transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          <h1 className="text-3xl font-bold text-[#132436] mb-2">Descubra onde você paga menos impostos</h1>
          <p className="text-naf-gray-texto font-medium max-w-xl mx-auto">
            Preencha os dados abaixo e o sistema fará um raio-x completo comparando o regime como Autônomo (PF) e como Empresa (PJ).
          </p>
        </div>

        {/* CONTAINER DOS INPUTS */}
        <form
          onSubmit={calcularComparativoTributario}
          noValidate
          aria-label="Dados da simulação"
          className={`w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-gray-200 transition-all duration-[700ms] ease-out delay-[400ms] ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          {aviso && listaErros.length === 0 && (
            <p role="status" className="mx-6 md:mx-8 mt-6 p-3 rounded-xl bg-[#EFEFEF] text-[#132436] text-sm font-medium text-center">
              {aviso}
            </p>
          )}

          {listaErros.length > 0 && (
            <div ref={resumoRef} tabIndex={-1} role="alert" className="mx-6 md:mx-8 mt-6 p-4 rounded-xl border-2 border-[#CD371F] bg-white">
              <p className="font-bold text-[#B32E19]">Corrija os campos abaixo:</p>
              <ul className="list-disc pl-5 mt-1 text-sm text-[#132436]">
                {listaErros.map(([campo, msg]) => (
                  <li key={campo}><a href={`#${campo}`} className="underline">{msg}</a></li>
                ))}
              </ul>
            </div>
          )}

          <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            <div className="w-full">
              <label htmlFor="profissao" className="block mb-2 text-sm font-medium text-[#132436]">Sua Profissão</label>
              <select
                id="profissao"
                value={profissao}
                onChange={(e) => setProfissao(e.target.value)}
                className={`${classeInput("profissao")} cursor-pointer bg-white`}
              >
                {PROFISSOES.map((p) => (
                  <option key={p.valor} value={p.valor}>{p.nome}</option>
                ))}
              </select>
            </div>

            <div className="w-full">
              <div className="relative flex items-center gap-1 mb-2">
                <label htmlFor="renda" className="text-sm font-medium text-[#132436]">Renda Mensal (R$)</label>
                <Dica texto="Sua receita bruta total prevista para o mês." />
              </div>
              <input
                id="renda"
                type="number"
                inputMode="decimal"
                value={renda}
                onChange={handleRendaChange}
                min="0"
                placeholder="Ex: 5000"
                aria-required="true"
                aria-invalid={erros.renda ? true : undefined}
                aria-describedby={descricao("renda")}
                className={classeInput("renda")}
              />
              <Erro campo="renda" />
            </div>

            <div className="w-full">
              <div className="relative flex items-center gap-1 mb-2">
                <label htmlFor="custos" className="text-sm font-medium text-[#132436]">Custos Dedutíveis (R$)</label>
                <Dica lado="esquerda" texto="Despesas do seu negócio (aluguel, internet, etc). Usado apenas para abater a base da PF." />
              </div>
              <input
                id="custos"
                type="number"
                inputMode="decimal"
                min="0"
                value={custos}
                onChange={(e) => setCustos(e.target.value)}
                placeholder="Ex: 800"
                aria-invalid={erros.custos ? true : undefined}
                aria-describedby={descricao("custos")}
                className={classeInput("custos")}
              />
              <Erro campo="custos" />
            </div>

            {/* Campo extra exibido somente para profissões que usam o Fator R */}
            {exibeFolha && (
              <div className="w-full md:col-span-3">
                <div className="relative flex items-center gap-1 mb-2">
                  <label htmlFor="folhaMensal" className="text-sm font-medium text-[#132436]">
                    Despesa Mensal com Pró-labore e Folha de Pagamento (R$)
                  </label>
                  <Dica texto="Fator R = folha de pagamento ÷ receita bruta (12 meses). Igual ou acima de 28%: Anexo III. Abaixo de 28%: Anexo V." />
                </div>
                <input
                  id="folhaMensal"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={folhaMensal}
                  onChange={(e) => setFolhaMensal(e.target.value)}
                  placeholder="Ex: 1400"
                  aria-required="true"
                  aria-invalid={erros.folhaMensal ? true : undefined}
                  aria-describedby={descricao("folhaMensal", "folhaMensal-ajuda")}
                  className={classeInput("folhaMensal")}
                />
                <p id="folhaMensal-ajuda" className="text-xs text-naf-gray-texto mt-1">
                  Inclua o seu pró-labore e os salários pagos. Usado no cálculo do Fator R.
                  {Number(renda) > 0 && ` Para chegar a 28%, a folha precisa ser de pelo menos R$ ${(Number(renda) * 0.28).toFixed(2)}.`}
                </p>
                <Erro campo="folhaMensal" />
              </div>
            )}

            {/* Envio dos cálculos por e-mail (opção do usuário) */}
            <div className="w-full md:col-span-3">
              <div className="flex items-center gap-3">
                <input
                  id="enviarEmail"
                  type="checkbox"
                  checked={enviarEmail}
                  onChange={(e) => setEnviarEmail(e.target.checked)}
                  className="w-5 h-5 accent-[#CD371F] cursor-pointer"
                />
                <label htmlFor="enviarEmail" className="text-sm font-medium text-[#132436] cursor-pointer">
                  Desejo receber os cálculos por e-mail
                </label>
              </div>
              {enviarEmail && (
                <div className="mt-3">
                  <label htmlFor="email" className="block mb-2 text-sm font-medium text-[#132436]">Seu e-mail</label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contato@exemplo.com"
                    aria-required="true"
                    aria-invalid={erros.email ? true : undefined}
                    aria-describedby={descricao("email")}
                    className={classeInput("email")}
                  />
                  <Erro campo="email" />
                </div>
              )}
            </div>
          </div>

          <div className="px-6 md:px-8 pb-8">
            <button
              type="submit"
              disabled={calculando}
              className="w-full bg-[#CD371F] text-white font-bold py-4 rounded-xl hover:bg-[#a62b18] hover:scale-[1.01] transition-all duration-[400ms] ease-out shadow-md text-lg cursor-pointer"
            >
              {calculando ? "Analisando..." : "Analisar Vantagem Tributária"}
            </button>
          </div>
        </form>
      </main>
      <Footer />
    </div>
  );
}
