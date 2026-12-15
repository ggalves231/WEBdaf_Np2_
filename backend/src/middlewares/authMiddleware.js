const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

/**
 * Exige um token JWT válido no cabeçalho Authorization: Bearer <token>.
 * Os erros seguem o formato padrão (são repassados ao errorHandler).
 */
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next(new AppError(401, 'Token de acesso não fornecido.'));
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return next(new AppError(401, 'Token malformatado.'));
  }

  try {
    const decoded = jwt.verify(parts[1], process.env.JWT_SECRET || 'fallback_secret');
    req.userId = decoded.id;
    return next();
  } catch {
    return next(new AppError(401, 'Token inválido ou expirado.'));
  }
};

module.exports = authMiddleware;
