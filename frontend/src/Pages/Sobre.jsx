import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ContatoNAF from "../components/ContatoNAF";

const SERVICOS = [
  { titulo: "Orientação gratuita", texto: "Atendimento à comunidade sobre Imposto de Renda, MEI, CPF, CNPJ e obrigações fiscais básicas." },
  { titulo: "Parceria com a Receita Federal", texto: "O NAF é um programa da Receita Federal executado por instituições de ensino, com alunos supervisionados por professores." },
  { titulo: "Calculadora PF x PJ", texto: "Ferramenta de extensão que compara a tributação como Pessoa Física e como Pessoa Jurídica, incluindo o Fator R." },
];

/** Rota "/sobre": informações do NAF e contato por e-mail. */
export default function Sobre() {
  const [isVisible, setIsVisible] = useState(false);
  const { hash } = useLocation();

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Rola até o formulário quando o link aponta para /sobre#contato.
  useEffect(() => {
    if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" }), 300);
  }, [hash]);

  return (
    <div className="flex flex-col min-h-screen bg-naf-light">
      <Navbar />
      <main className="flex-grow flex flex-col items-center py-10 px-4 md:px-6">
        <section className={`w-full max-w-6xl mb-12 transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          <div className="text-center mb-10">
            <h1 className="text-4xl font-bold text-naf-blue mb-3">Sobre o NAF</h1>
            <p className="text-naf-gray-texto font-medium text-lg max-w-3xl mx-auto">
              O Núcleo de Apoio Contábil e Fiscal (NAF) da Universidade Christus aproxima os estudantes da comunidade,
              oferecendo orientação contábil e fiscal gratuita a pessoas físicas, microempreendedores e entidades sem fins lucrativos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SERVICOS.map((s, i) => (
              <div key={s.titulo} className={`bg-white rounded-2xl p-6 shadow-lg border border-naf-gray/20 transition-all duration-[700ms] ease-out hover:shadow-xl hover:-translate-y-2 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"}`} style={{ transitionDelay: `${400 + i * 200}ms` }}>
                <div className="w-12 h-12 bg-naf-red/10 rounded-full flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-naf-red" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                </div>
                <h2 className="text-xl font-bold text-naf-blue mb-2">{s.titulo}</h2>
                <p className="text-sm text-naf-gray-texto">{s.texto}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 bg-white rounded-3xl shadow-md border border-naf-gray/20 p-6 md:p-8">
            <h2 className="text-2xl font-bold text-naf-blue mb-4 border-b border-naf-gray/20 pb-4">Onde encontrar o NAF</h2>
            <ul className="space-y-2 text-sm text-gray-700">
              <li><strong className="text-naf-blue">Instituição:</strong> Universidade Christus — Fortaleza/CE</li>
              <li><strong className="text-naf-blue">Instagram:</strong>{" "}
                <a href="https://www.instagram.com/naf.unichristus/" target="_blank" rel="noopener noreferrer" className="text-[#B32E19] font-bold underline">@naf.unichristus</a>
              </li>
              <li><strong className="text-naf-blue">Portal:</strong>{" "}
                <a href="https://unichristus.edu.br/" target="_blank" rel="noopener noreferrer" className="text-[#B32E19] font-bold underline">unichristus.edu.br</a>
              </li>
            </ul>
            <p className="mt-4 text-xs text-naf-gray-texto">
              Os valores da calculadora são estimativas para fins educativos e não substituem a orientação de um contador.
            </p>
          </div>
        </section>

        <ContatoNAF isVisible={isVisible} className="delay-[800ms]" />
      </main>
      <Footer />
    </div>
  );
}
