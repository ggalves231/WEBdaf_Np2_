/*
  Carga inicial (seed): cadastra as profissões e os parâmetros tributários de 2026.
  Executar com:  npx prisma db seed   (ou npm run seed)

  O seed pode ser rodado várias vezes sem duplicar dados: ele só CRIA o que
  ainda não existe. Valores já cadastrados não são sobrescritos — assim, uma
  alíquota alterada diretamente no banco continua valendo após reiniciar.
*/
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { ANO, profissoes, parametros, parametrosPorProfissao } = require('./dados2026');

async function executarSeed(prisma) {
  // 1) Profissões
  const idsPorCodigo = {};
  for (const p of profissoes) {
    const registro = await prisma.profissao.upsert({
      where: { codigo: p.codigo },
      update: {},
      create: p,
    });
    idsPorCodigo[p.codigo] = registro.id;
  }

  // 2) Parâmetros gerais do ano
  const linhas = [
    ...parametros.map((p) => ({ ...p, ano: ANO })),
    ...parametrosPorProfissao.map(({ codigoProfissao, ...p }) => ({
      ...p,
      ano: ANO,
      profissaoId: idsPorCodigo[codigoProfissao],
    })),
  ];

  for (const linha of linhas) {
    await prisma.parametroTributario.upsert({
      where: { ano_grupo_chave: { ano: linha.ano, grupo: linha.grupo, chave: linha.chave } },
      update: {},
      create: linha,
    });
  }

  return { profissoes: profissoes.length, parametros: linhas.length };
}

// Executa apenas quando chamado pela linha de comando (permite reaproveitar em testes)
if (require.main === module) {
  const prisma = new PrismaClient();
  executarSeed(prisma)
    .then((total) => {
      console.log(`Seed concluído: ${total.profissoes} profissões e ${total.parametros} parâmetros de ${ANO}.`);
    })
    .catch((erro) => {
      console.error('Erro ao executar o seed:', erro);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}

module.exports = { executarSeed };
