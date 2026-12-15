import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Dica from "../components/Dica";
import { useSimulacao } from "../context/SimulacaoContext";
import { moeda } from "../utils/formatadores";

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Nomes dos campos na API (POST /api/simulacoes) → nomes dos campos do formulário
const CAMPOS_DA_API = { profissao: "profissao", rendaMensal: "renda", custosMensais: "custos", folhaMensal: "folhaMensal" };

/**
 * Conferência rápida antes de enviar (só para orientar o usuário).
 * As regras de verdade (limite de renda, profissão existente, Fator R...)
 * são validadas pelo back-end, que devolve 400 com a mensagem de cada campo.
 */
function conferirFormulario({ profissao, renda, custos, folhaMensal, exibeFolha }) {
  const erros = {};
  if (!profissao) erros.profissao = "Selecione uma profissão da lista.";
  if (renda === "" || Number(renda) <= 0) erros.renda = "Informe a renda mensal (valor maior que zero).";
  if (custos !== "" && Number(custos) < 0) erros.custos = "Os custos não podem ser negativos.";
  if (exibeFolha && folhaMensal === "") erros.folhaMensal = "Informe a despesa mensal com pró-labore e folha de pagamento.";
  return erros;
}

/**
 * Rota "/": formulário da calculadora. Mantém o visual do formulário do
 * Comparativo da versão 2026.1; o resultado agora fica na rota "/comparativo".
 * A lista de profissões e o cálculo vêm do back-end, por meio do Context.
 */
export default function Calculadora() {
  const navigate = useNavigate();
  const location = useLocation();
  const resumoRef = useRef(null);
  const { profissoes, carregarProfissoes, simular, envio } = useSimulacao();
  const [isVisible, setIsVisible] = useState(false);
  const [profissao, setProfissao] = useState("");
  const [renda, setRenda] = useState("");
  const [custos, setCustos] = useState("");
  const [folhaMensal, setFolhaMensal] = useState("");
  const [enviarEmail, setEnviarEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState("");

  // Aviso quando o usuário tenta abrir /comparativo sem ter simulado.
  const aviso = location.state?.aviso;
  const listaProfissoes = profissoes.dados;
  const profissaoSelecionada = listaProfissoes.find((p) => p.codigo === profissao);
  // O campo de folha aparece só quando a profissão escolhida usa o Fator R (informado pela API).
  const exibeFolha = Boolean(profissaoSelecionada?.usaFatorR);
  const calculando = envio.status === "carregando";

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Quando a lista chega do back-end, seleciona a primeira profissão.
  useEffect(() => {
    if (!profissao && listaProfissoes.length > 0) setProfissao(listaProfissoes[0].codigo);
  }, [listaProfissoes, profissao]);

  const handleRendaChange = (e) => {
    setErros((atual) => {
      const resto = { ...atual };
      delete resto.renda;
      return resto;
    });
    setRenda(e.target.value);
  };

  const focarResumo = () => setTimeout(() => resumoRef.current?.focus(), 0);

  const calcularComparativoTributario = async (e) => {
    e.preventDefault();
    setErroGeral("");
    const novosErros = conferirFormulario({ profissao, renda, custos, folhaMensal, exibeFolha });
    if (enviarEmail && !EMAIL_VALIDO.test(email.trim())) {
      novosErros.email = "Informe um e-mail válido para receber os cálculos.";
    }
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      focarResumo();
      return;
    }

    // O cálculo é feito no servidor: POST /api/simulacoes (via Context)
    const resposta = await simular(
      {
        profissao,
        rendaMensal: Number(renda),
        custosMensais: custos === "" ? 0 : Number(custos),
        folhaMensal: exibeFolha ? Number(folhaMensal) : undefined,
      },
      enviarEmail ? email.trim() : "",
    );

    if (resposta.ok) {
      navigate("/comparativo");
      return;
    }

    // Erros de validação do back-end (400): mostra cada mensagem no seu campo.
    const camposApi = Object.entries(resposta.erro.campos || {});
    if (camposApi.length > 0) {
      setErros(Object.fromEntries(camposApi.map(([campo, msg]) => [CAMPOS_DA_API[campo] || campo, msg])));
    } else {
      setErroGeral(resposta.erro.mensagem);
    }
    focarResumo();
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

          {erroGeral && (
            <div ref={resumoRef} tabIndex={-1} role="alert" className="mx-6 md:mx-8 mt-6 p-4 rounded-xl border-2 border-[#CD371F] bg-white">
              <p className="font-bold text-[#B32E19]">Não foi possível calcular agora.</p>
              <p className="text-sm text-[#132436] mt-1">{erroGeral}</p>
            </div>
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
              {/* Lista carregada do back-end: GET /api/profissoes */}
              <select
                id="profissao"
                value={profissao}
                onChange={(e) => setProfissao(e.target.value)}
                disabled={profissoes.status === "carregando" || listaProfissoes.length === 0}
                aria-busy={profissoes.status === "carregando"}
                aria-invalid={erros.profissao ? true : undefined}
                aria-describedby={descricao("profissao", profissoes.status === "erro" ? "profissao-falha" : undefined)}
                className={`${classeInput("profissao")} cursor-pointer bg-white disabled:cursor-wait disabled:bg-gray-100`}
              >
                {profissoes.status === "carregando" && listaProfissoes.length === 0 && <option value="">Carregando profissões...</option>}
                {profissoes.status === "erro" && listaProfissoes.length === 0 && <option value="">Lista indisponível</option>}
                {listaProfissoes.map((p) => (
                  <option key={p.codigo} value={p.codigo}>{p.nome}</option>
                ))}
              </select>
              {profissoes.status === "erro" && (
                <div id="profissao-falha" role="alert" className="mt-2 text-sm text-[#B32E19] font-medium">
                  <p>{profissoes.erro?.mensagem}</p>
                  <button type="button" onClick={carregarProfissoes} className="mt-1 underline font-bold cursor-pointer">
                    Tentar novamente
                  </button>
                </div>
              )}
              <Erro campo="profissao" />
            </div>

            <div className="w-full">
              <div className="relative flex items-center gap-1 mb-2">
                <label htmlFor="renda" className="text-sm font-medium text-[#132436]">Renda Mensal (R$)</label>
                <Dica texto="Sua receita bruta total prevista para o mês (até R$ 15.000,00)." />
              </div>
              <input
                id="renda"
                type="number"
                inputMode="decimal"
                value={renda}
                onChange={handleRendaChange}
                min="0"
                max="15000"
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
                  {Number(renda) > 0 && ` Para chegar a 28%, a folha precisa ser de pelo menos ${moeda(Number(renda) * 0.28)}.`}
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
              disabled={calculando || listaProfissoes.length === 0}
              aria-busy={calculando}
              className="w-full bg-[#CD371F] text-white font-bold py-4 rounded-xl hover:bg-[#a62b18] hover:scale-[1.01] transition-all duration-[400ms] ease-out shadow-md text-lg cursor-pointer disabled:opacity-70 disabled:cursor-wait"
            >
              {calculando ? "Calculando no servidor..." : "Analisar Vantagem Tributária"}
            </button>
          </div>
        </form>
      </main>
      <Footer />
    </div>
  );
}
