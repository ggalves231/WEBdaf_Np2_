/**
 * O Express 4 não captura erros lançados dentro de funções async.
 * Este wrapper encaminha qualquer erro (ou Promise rejeitada) para next(),
 * de modo que ele chegue ao middleware único de erros.
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
