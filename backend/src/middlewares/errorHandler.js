const AppError = require('../utils/AppError');

/**
 * Middleware ÚNICO de tratamento de erros.
 * Todas as respostas de erro da API seguem o mesmo formato:
 *
 *   {
 *     "erro": {
 *       "status": 400,
 *       "mensagem": "Texto descritivo do erro",
 *       "detalhes": { ... }          // opcional
 *     }
 *   }
 *
 * - AppError: erro previsto, usa o status e a mensagem informados;
 * - JSON malformado no corpo: 400;
 * - qualquer outro erro: 500, sem expor detalhes internos ao cliente.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = 500;
  let mensagem = 'Erro interno do servidor.';
  let detalhes;

  if (err instanceof AppError) {
    status = err.status;
    mensagem = err.message;
    detalhes = err.detalhes;
  } else if (err.type === 'entity.parse.failed') {
    // corpo da requisição com JSON inválido (lançado pelo express.json())
    status = 400;
    mensagem = 'O corpo da requisição não é um JSON válido.';
  } else {
    // erro não previsto: registra no console do servidor para depuração
    console.error('[erro não tratado]', err);
  }

  const corpo = { erro: { status, mensagem } };
  if (detalhes !== undefined) corpo.erro.detalhes = detalhes;

  res.status(status).json(corpo);
};

module.exports = errorHandler;
