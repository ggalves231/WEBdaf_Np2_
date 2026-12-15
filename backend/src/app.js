const express = require('express');
const cors = require('cors');

const healthRoutes = require('./routes/healthRoutes');
const apiRoutes = require('./routes/index');
const authRoutes = require('./routes/authRoutes');
const calculoRoutes = require('./routes/calculoRoutes');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');

/**
 * Montagem da aplicação Express (sem abrir porta).
 * Separada do server.js para permitir testes automatizados com Supertest.
 */
const app = express();

// CORS habilitado para o front-end. Em produção, CORS_ORIGIN pode restringir
// a origem (ex.: http://localhost:5173); sem a variável, aceita qualquer origem.
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    mensagem: 'API da Calculadora NAF. Verificação: GET /health',
  });
});

app.use('/health', healthRoutes);
app.use('/api', apiRoutes);

// Caminhos da versão 2026.1 mantidos para não quebrar o front-end atual
app.use('/auth', authRoutes);
app.use('/calculos', calculoRoutes);

// Precisam ficar por último: rota inexistente (404) e tratamento único de erros
app.use(notFound);
app.use(errorHandler);

module.exports = app;
