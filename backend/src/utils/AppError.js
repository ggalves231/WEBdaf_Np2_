/**
 * Erro "previsto" da aplicação.
 * Qualquer camada (controller, service, middleware) pode lançar um AppError
 * com o status HTTP e a mensagem que devem chegar ao cliente.
 * O middleware errorHandler transforma esse erro na resposta padronizada.
 */
class AppError extends Error {
  /**
   * @param {number} status   código HTTP (400, 401, 404...)
   * @param {string} mensagem texto descritivo exibido ao usuário
   * @param {object} [detalhes] informações extras (ex.: erros por campo)
   */
  constructor(status, mensagem, detalhes) {
    super(mensagem);
    this.name = 'AppError';
    this.status = status;
    this.detalhes = detalhes;
  }
}

module.exports = AppError;
