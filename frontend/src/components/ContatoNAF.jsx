import { useState } from "react";

// E-mail do NAF. Confirme o endereço oficial; pode ser trocado em VITE_EMAIL_NAF (.env do frontend).
const EMAIL_NAF = import.meta.env.VITE_EMAIL_NAF || "naf@unichristus.edu.br";

/**
 * Formulário "Fale com o NAF" (mesmo visual da versão 2026.1, que ficava no Painel).
 * Agora abre o aplicativo de e-mail do usuário com a mensagem pronta para o NAF.
 */
export default function ContatoNAF({ className = "", isVisible = true }) {
  const [formData, setFormData] = useState({ nome: "", email: "", mensagem: "" });
  const [status, setStatus] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const assunto = encodeURIComponent(`Dúvida sobre a Calculadora Tributária — ${formData.nome}`);
    const corpo = encodeURIComponent(`${formData.mensagem}\n\n—\nNome: ${formData.nome}\nE-mail para resposta: ${formData.email}`);
    window.location.href = `mailto:${EMAIL_NAF}?subject=${assunto}&body=${corpo}`;
    setStatus("Abrimos o seu aplicativo de e-mail com a mensagem pronta para o NAF. É só enviar!");
  };

  return (
    <section
      id="contato"
      aria-labelledby="titulo-contato-naf"
      className={`w-full max-w-2xl bg-white rounded-3xl shadow-lg border border-naf-gray/20 p-6 md:p-8 mb-4 transition-all duration-[700ms] ease-out ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"} ${className}`}
    >
      <div className="text-center mb-6">
        <h2 id="titulo-contato-naf" className="text-2xl font-bold text-naf-blue">Fale com o NAF</h2>
        <p className="text-sm text-naf-gray-texto mt-1">
          Sua situação é muito complexa? Envie uma mensagem para nossa equipe ({EMAIL_NAF}).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="contato-nome" className="block text-sm font-medium text-naf-blue mb-1">Nome Completo</label>
            <input id="contato-nome" type="text" name="nome" autoComplete="name" value={formData.nome} onChange={handleChange} required
              className="w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none transition" />
          </div>
          <div>
            <label htmlFor="contato-email" className="block text-sm font-medium text-naf-blue mb-1">E-mail</label>
            <input id="contato-email" type="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} required
              className="w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none transition" />
          </div>
        </div>
        <div>
          <label htmlFor="contato-mensagem" className="block text-sm font-medium text-naf-blue mb-1">Sua Mensagem / Dúvida</label>
          <textarea id="contato-mensagem" name="mensagem" value={formData.mensagem} onChange={handleChange} required rows="3"
            className="w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none transition resize-none"></textarea>
        </div>
        <button type="submit" className="cursor-pointer w-full bg-naf-blue text-white py-3 rounded-xl hover:bg-[#0c1825] transition-all duration-[400ms] ease-out text-base font-bold shadow-md hover:scale-[1.02]">
          Enviar Mensagem
        </button>
        <p role="status" className="text-sm font-bold text-[#15803d] text-center">{status}</p>
      </form>
    </section>
  );
}
