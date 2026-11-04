import { useNavigate, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

/** Página 404 personalizada para qualquer rota inexistente. */
export default function NaoEncontrada() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <div className="flex flex-col min-h-screen bg-naf-light">
      <Navbar />
      <main className="flex-grow flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 border border-naf-gray/20 text-center">
          <p className="text-7xl font-black text-naf-red" aria-hidden="true">404</p>
          <h1 className="text-2xl font-bold text-naf-blue mt-4 mb-2">Página não encontrada</h1>
          <p className="text-naf-gray-texto text-sm mb-6 break-all">
            O endereço <strong className="text-naf-blue">{pathname}</strong> não existe na Calculadora Tributária.
          </p>
          <div className="flex flex-col gap-3">
            <button type="button" onClick={() => navigate("/")} className="w-full bg-naf-red text-white font-bold py-3 rounded-xl hover:bg-[#a62b18] hover:scale-105 transition-all duration-[400ms] shadow-md cursor-pointer">
              Ir para a Calculadora
            </button>
            <button type="button" onClick={() => navigate("/faq")} className="w-full bg-white border border-naf-gray text-naf-blue font-medium py-3 rounded-xl hover:bg-gray-100 transition cursor-pointer">
              Ver Dúvidas Frequentes
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
