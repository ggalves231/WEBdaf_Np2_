const jwt = require('jsonwebtoken');

/**
 * Login opcional: se a requisição trouxer um token válido, guarda o usuário
 * em req.userId (a simulação fica ligada à conta). Sem token, ou com token
 * inválido, a requisição segue normalmente como anônima.
 */
const authOpcional = (req, res, next) => {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo === 'Bearer' && token) {
    try {
      req.userId = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret').id;
    } catch {
      req.userId = null;
    }
  }
  next();
};

module.exports = authOpcional;
