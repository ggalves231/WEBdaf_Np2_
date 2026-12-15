const prisma = require('../config/prisma');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Erros previstos são lançados como AppError; os demais caem no errorHandler (500).
const authController = {
  register: asyncHandler(async (req, res) => {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      throw new AppError(400, 'Todos os campos (name, email, password) são obrigatórios.');
    }

    const userExists = await prisma.user.findUnique({ where: { email } });
    if (userExists) {
      throw new AppError(400, 'Este e-mail já está cadastrado.');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await prisma.user.create({
      data: { name, email, password: hashedPassword },
      select: { id: true, name: true, email: true, createdAt: true },
    });

    return res.status(201).json({
      message: 'Usuário cadastrado com sucesso!',
      user: newUser,
    });
  }),

  login: asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !password) {
      throw new AppError(400, 'E-mail e senha são obrigatórios.');
    }

    const user = await prisma.user.findUnique({ where: { email } });
    // Mesma mensagem para e-mail inexistente e senha errada (não revela qual falhou)
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new AppError(401, 'Credenciais inválidas.');
    }

    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '1d' }
    );

    return res.status(200).json({
      message: 'Login realizado com sucesso!',
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  }),

  me: asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, name: true, email: true },
    });
    if (!user) throw new AppError(404, 'Usuário não encontrado.');
    res.json({ message: 'Você está autenticado!', user });
  }),
};

module.exports = authController;
