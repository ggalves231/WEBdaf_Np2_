import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import useTema from "../hooks/useTema";

// Menu presente em todas as páginas (edital 2026.2). As rotas "/", "/comparativo",
// "/historico", "/faq" e "/sobre" são as exigidas; as demais vêm da versão 2026.1.
const LINKS = [
  { to: "/", label: "Calculadora", end: true },
  { to: "/calculo-pf", label: "Cálculo PF" },
  { to: "/calculo-pj", label: "Cálculo PJ" },
  { to: "/comparativo", label: "Comparativo" },
  { to: "/historico", label: "Histórico" },
  { to: "/faq", label: "FAQ" },
  { to: "/sobre", label: "Sobre o NAF" },
];

export default function Navbar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuAberto, setMenuAberto] = useState(false);
  const logado = Boolean(localStorage.getItem("token"));
  const { tema, alternarTema } = useTema();

  // Fecha o menu do celular ao trocar de página.
  useEffect(() => {
    setMenuAberto(false);
  }, [pathname]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  const classeLink = ({ isActive }) =>
    `block px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-300 cursor-pointer whitespace-nowrap ${
      isActive ? "bg-naf-red text-white" : "text-naf-light hover:bg-naf-red hover:text-white"
    }`;

  const botaoConta = logado ? (
    <button
      onClick={handleLogout}
      className="px-4 py-2 bg-transparent border-2 border-naf-red text-naf-light rounded-lg text-sm font-bold hover:bg-naf-red hover:text-white hover:scale-105 transition-all duration-300 cursor-pointer whitespace-nowrap"
    >
      Sair
    </button>
  ) : (
    <button
      onClick={() => navigate("/login")}
      className="px-4 py-2 bg-transparent border-2 border-naf-red text-naf-light rounded-lg text-sm font-bold hover:bg-naf-red hover:text-white hover:scale-105 transition-all duration-300 cursor-pointer whitespace-nowrap"
    >
      Entrar
    </button>
  );

  // Botão do modo escuro (funcionalidade opcional 2026.2).
  const botaoTema = (
    <button
      type="button"
      onClick={alternarTema}
      aria-pressed={tema === "escuro"}
      title={tema === "escuro" ? "Ativar modo claro" : "Ativar modo escuro"}
      className="flex items-center gap-2 px-3 py-2 border-2 border-naf-gray/40 text-naf-light rounded-lg text-sm font-medium hover:bg-naf-red hover:border-naf-red hover:text-white transition-all duration-300 cursor-pointer whitespace-nowrap"
    >
      {tema === "escuro" ? (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
      ) : (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
      )}
      <span className="xl:sr-only">Modo escuro</span>
    </button>
  );

  return (
    <nav aria-label="Navegação principal" className="w-full bg-naf-blue shadow-lg border-b border-naf-gray/20">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <NavLink
            to="/inicio"
            className="flex-shrink-0 text-xl font-bold text-white tracking-wide cursor-pointer hover:text-naf-gray transition-colors duration-300"
            title="Ir para a página inicial"
          >
            Calculadora Tributária
          </NavLink>

          {/* Menu completo em telas grandes */}
          <div className="hidden xl:flex items-center">
            <ul className="flex items-center space-x-1">
              {LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to} end={link.end} className={classeLink}>
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="ml-4 flex items-center gap-2">{botaoTema}{botaoConta}</div>
          </div>

          {/* Botão do menu em celulares e tablets */}
          <button
            type="button"
            onClick={() => setMenuAberto(!menuAberto)}
            aria-expanded={menuAberto}
            aria-controls="menu-celular"
            aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
            className="xl:hidden p-2 rounded-lg text-white hover:bg-naf-red transition-colors duration-300 cursor-pointer"
          >
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              {menuAberto ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {menuAberto && (
          <div id="menu-celular" className="xl:hidden pb-4 border-t border-naf-gray/20 pt-2">
            <ul className="space-y-1">
              {LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to} end={link.end} className={classeLink}>
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-3 px-1 flex flex-wrap gap-2">{botaoTema}{botaoConta}</div>
          </div>
        )}
      </div>
    </nav>
  );
}
