-- Sprint 2026.2: modelos Profissao, ParametroTributario e Simulacao (seção 2.5 do edital)

-- CreateTable
CREATE TABLE "profissoes" (
    "id" SERIAL NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "usaFatorR" BOOLEAN NOT NULL DEFAULT false,
    "anexoPadrao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profissoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parametros_tributarios" (
    "id" SERIAL NOT NULL,
    "ano" INTEGER NOT NULL,
    "regime" TEXT NOT NULL,
    "grupo" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "limite" DOUBLE PRECISION,
    "aliquota" DOUBLE PRECISION,
    "deducao" DOUBLE PRECISION,
    "valor" DOUBLE PRECISION,
    "descricao" TEXT,
    "profissaoId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parametros_tributarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "simulacoes" (
    "id" TEXT NOT NULL,
    "profissaoId" INTEGER NOT NULL,
    "ano" INTEGER NOT NULL,
    "rendaMensal" DOUBLE PRECISION NOT NULL,
    "custosMensais" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "folhaMensal" DOUBLE PRECISION,
    "fatorR" DOUBLE PRECISION,
    "anexo" TEXT,
    "totalPF" DOUBLE PRECISION NOT NULL,
    "totalPJ" DOUBLE PRECISION NOT NULL,
    "melhorOpcao" TEXT NOT NULL,
    "economiaMensal" DOUBLE PRECISION NOT NULL,
    "resultado" JSONB NOT NULL,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "simulacoes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profissoes_codigo_key" ON "profissoes"("codigo");

-- CreateIndex
CREATE INDEX "parametros_tributarios_ano_regime_idx" ON "parametros_tributarios"("ano", "regime");

-- CreateIndex
CREATE UNIQUE INDEX "parametros_tributarios_ano_grupo_chave_key" ON "parametros_tributarios"("ano", "grupo", "chave");

-- CreateIndex
CREATE INDEX "simulacoes_profissaoId_idx" ON "simulacoes"("profissaoId");

-- CreateIndex
CREATE INDEX "simulacoes_createdAt_idx" ON "simulacoes"("createdAt");

-- AddForeignKey
ALTER TABLE "parametros_tributarios" ADD CONSTRAINT "parametros_tributarios_profissaoId_fkey" FOREIGN KEY ("profissaoId") REFERENCES "profissoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "simulacoes" ADD CONSTRAINT "simulacoes_profissaoId_fkey" FOREIGN KEY ("profissaoId") REFERENCES "profissoes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "simulacoes" ADD CONSTRAINT "simulacoes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
