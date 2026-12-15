const prisma = require('../config/prisma');

/**
 * GET /health
 * Responde sempre com 200 enquanto o servidor estiver no ar.
 * Também informa se o banco de dados respondeu, o que ajuda na apresentação
 * a diagnosticar rapidamente um problema de conexão.
 */
const healthController = {
  check: async (req, res) => {
    let banco = 'conectado';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      banco = 'indisponível';
    }

    res.status(200).json({
      status: 'ok',
      servico: 'calculadora-naf-backend',
      banco,
      uptimeSegundos: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  },
};

module.exports = healthController;
