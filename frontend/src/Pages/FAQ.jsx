import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import FaqAcordeao from "../components/FaqAcordeao";
import { FAQS_EXTRAS, FAQS_PRINCIPAIS } from "../data/faq";

/** Rota "/faq": perguntas frequentes (mesmo visual do FAQ da página inicial). */
export default function FAQ() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-naf-light">
      <Navbar />
      <main className="flex-grow w-full py-12 px-4 md:px-6">
        <div className={`max-w-3xl mx-auto transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          <h1 className="text-3xl font-bold text-center text-naf-blue mb-2">Dúvidas Frequentes (FAQ)</h1>
          <p className="text-center text-naf-gray-texto mb-10 font-medium">Entenda como a nossa ferramenta pode ajudar na sua rotina</p>

          <h2 className="text-xl font-bold text-naf-blue mb-4">Sobre a calculadora</h2>
          <FaqAcordeao faqs={FAQS_PRINCIPAIS} prefixo="faq-principal" />

          <h2 className="text-xl font-bold text-naf-blue mt-10 mb-4">Fator R, cálculos e relatórios</h2>
          <FaqAcordeao faqs={FAQS_EXTRAS} prefixo="faq-extra" />

          <div className="mt-10 bg-white rounded-2xl shadow-sm border border-naf-gray/20 p-6 text-center">
            <p className="text-naf-blue font-medium">Não encontrou sua resposta?</p>
            <Link to="/sobre#contato" className="inline-block mt-3 bg-naf-red text-white px-6 py-2.5 rounded-xl font-bold hover:bg-[#a62b18] transition shadow-md">
              Enviar dúvida ao NAF
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
