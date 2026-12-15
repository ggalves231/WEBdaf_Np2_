# 🧮 Calculadora Tributária NAF - Comparativo PF vs PJ (2026)

Este projeto consiste em uma aplicação web full-stack desenvolvida para o **Núcleo de Apoio Contábil e Fiscal (NAF)**. O objetivo é automatizar a simulação e análise de vantagem tributária para prestadores de serviços autônomos (**Psicologia, Arquitetura, Advocacia, Medicina e Odontologia**), comparando os cenários de atuação como Pessoa Física (IRPF/Livro Caixa) e Pessoa Jurídica (Simples Nacional/Fator R) com base nas regras fiscais do ano-calendário **2026**.

## 🏗️ Estrutura do Projeto
* **/frontend**: Interface do usuário desenvolvida em ReactJS, Vite e Tailwind CSS.
* **/backend**: Servidor Node.js com Express, Prisma ORM e banco de dados PostgreSQL.

## 🚀 Como Executar o Ecossistema Completo (Via Docker)
A forma recomendada e homologada de rodar o projeto completo (Frontend, Backend e Banco de Dados) é utilizando o Docker Compose a partir da raiz:

### 📋 Pré-requisitos
* Docker Desktop instalado e ativo.

### 🔌 Passo a Passo
1. Na raiz do projeto, construa as imagens e inicie os serviços orquestrados:
   ```bash
   docker compose up --build
   ```
2. O Docker irá configurar e subir automaticamente:
* Frontend: http://localhost:5173
* Backend: http://localhost:3000
* Banco de Dados: PostgreSQL (Instância interna)

_Nota: Para instruções de desenvolvimento isolado ou scripts específicos de cada serviço, consulte os arquivos README de suas respectivas pastas._


## 🆕 Sprint 2026.2 (NP3)

Nesta sprint a aplicação passa a ter front-end (React) e back-end próprio (Node.js + Express + Prisma + PostgreSQL).

### Back-end (seção 2.5 do edital)

* **API REST em Node.js + Express** — rotas, controllers e regras de negócio em arquivos separados; CORS habilitado; porta e banco lidos do `.env`; `GET /health` para verificação.
* **Prisma + PostgreSQL** — modelos `Profissao`, `ParametroTributario` e `Simulacao`, migrations versionadas e seed com as profissões e os parâmetros tributários de 2026.
* **Consulta de parâmetros** — `GET /api/profissoes` e `GET /api/parametros`: as alíquotas ficam no banco e podem ser alteradas sem mudar o código.
* **Simulação e histórico** — `POST /api/simulacoes` calcula no servidor o comparativo PF x PJ (Fator R, redutor do IRPF da Lei 15.270/2025 e CBS/IBS da LC 214/2025), grava e devolve a memória de cálculo; `GET`, `GET /{id}` e `DELETE /{id}` para o histórico.
* **Validação e erros** — 400 para renda ≤ 0 ou acima de R$ 15.000,00, custos negativos, profissão inexistente ou falta da folha quando a profissão usa o Fator R; 404 para recurso inexistente; 500 por um middleware único; todas as respostas de erro no mesmo formato.

📄 Instalação, banco, migrations, seed, execução e todos os endpoints com exemplos: **[backend/README.md](backend/README.md)**.

### Front-end

Novas funcionalidades, mantendo as telas e o visual da versão 2026.1:

* **Médico e dentista com Fator R** — o campo de despesa mensal com pró-labore/folha aparece só para profissões com Fator R (médico, dentista, psicólogo e arquiteto). O resultado mostra o Fator R obtido e o anexo aplicado (III se ≥ 28%, V se < 28%). Advocacia continua no Anexo IV.
* **Rotas (React Router)** — `/` formulário, `/comparativo` resultado, `/historico` simulações da sessão, `/faq`, `/sobre` (NAF e contato por e-mail) e página 404. Acessar `/comparativo` sem simulação volta para o formulário. Menu em todas as páginas. Páginas mantidas: `/inicio` (antiga página inicial), `/Home` (painel), `/calculo-pf`, `/calculo-pj`, `/login`, `/cadastro`, `/recuperar-senha`.
* **Responsividade e acessibilidade** — telas a partir de 320 px sem rolagem horizontal; rótulos associados; erros anunciados a leitores de tela; navegação por teclado com foco visível; contraste AA. Lighthouse (acessibilidade): 100.
* **PDF do comparativo** — cabeçalho NAF/Unichristus, data e hora de emissão, aviso de estimativa, gráfico PF x PJ e memória de cálculo.

Opcionais: gráfico de ponto de equilíbrio, exportação do histórico em CSV, PWA (instalação e uso offline) e modo escuro com a preferência salva entre visitas (botão no menu; o PDF sai sempre no tema claro).

A calculadora não exige mais login. Com login, as simulações também são salvas no banco.

As cinco profissões estão disponíveis em todas as telas (Calculadora, Cálculo PF e Cálculo PJ). A API de simulação (`POST /api/simulacoes`) aceita renda mensal de até R$ 15.000,00, conforme o edital.

### Rodar só o frontend (sem Docker)

```bash
cd frontend
npm install
npm run dev
```

Variáveis opcionais em `frontend/.env`: `VITE_API_URL` (padrão `http://localhost:3000`) e `VITE_EMAIL_NAF` (e-mail de contato do NAF).

Regras de cálculo da API: `backend/src/services/motorCalculo.js`, com os parâmetros lidos do banco. As regras da versão anterior continuam em `frontend/src/utils/calculoTributario.js` (cópia em `backend/src/services/calculoTributario.js`), usadas pelas telas atuais e pela rota `/calculos`.
