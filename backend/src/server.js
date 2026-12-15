// Carrega as variáveis do arquivo .env (no Docker elas já vêm do docker-compose)
require('dotenv').config();

const app = require('./app');

// A porta vem de variável de ambiente (PORT; BACKEND_PORT mantida por compatibilidade)
const PORT = process.env.PORT || process.env.BACKEND_PORT || 3000;

if (!process.env.DATABASE_URL) {
  console.warn('Aviso: DATABASE_URL não definida. Copie .env.example para .env e preencha.');
}

app.listen(PORT, () => {
  console.log(`Servidor Express rodando na porta ${PORT}`);
});
