import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Landing from "./Pages/Landing";
import Login from "./Pages/Login";
import Cadastro from "./Pages/Cadastro";
import RecuperarSenha from "./Pages/RecuperarSenha";
import Home from "./Pages/Home";
import Calculadora from "./Pages/Calculadora";
import CalculoPF from "./Pages/CalculoPF";
import CalculoPJ from "./Pages/CalculoPJ";
import Comparativo from "./Pages/Comparativo";
import Historico from "./Pages/Historico";
import FAQ from "./Pages/FAQ";
import Sobre from "./Pages/Sobre";
import NaoEncontrada from "./Pages/NaoEncontrada";
import { SimulacaoProvider } from "./context/SimulacaoContext";

function App() {
  return (
    <BrowserRouter>
      {/* Estado da simulação compartilhado por todas as páginas (Context API) */}
      <SimulacaoProvider>
        <Routes>
          {/* Rotas exigidas na versão 2026.2 */}
          <Route path="/" element={<Calculadora />} />
          <Route path="/comparativo" element={<Comparativo />} />
          <Route path="/historico" element={<Historico />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/sobre" element={<Sobre />} />

          {/* Páginas da versão 2026.1 (mantidas) */}
          <Route path="/inicio" element={<Landing />} />
          <Route path="/Home" element={<Home />} />
          <Route path="/calculo-pf" element={<CalculoPF />} />
          <Route path="/calculo-pj" element={<CalculoPJ />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Cadastro />} />
          <Route path="/recuperar-senha" element={<RecuperarSenha />} />
          <Route path="/RecuperarSenha" element={<Navigate to="/recuperar-senha" replace />} />

          {/* Qualquer outra rota: página 404 personalizada */}
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </SimulacaoProvider>
    </BrowserRouter>
  );
}

export default App;
