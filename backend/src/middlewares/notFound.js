const AppError = require('../utils/AppError');

/**
 * Executado quando nenhuma rota atendeu à requisição.
 * Gera um 404 no formato padrão de erro.
 */
const notFound = (req, res, next) => {
  next(new AppError(404, `Rota não encontrada: ${req.method} ${req.originalUrl}`));
};

module.exports = notFound;
