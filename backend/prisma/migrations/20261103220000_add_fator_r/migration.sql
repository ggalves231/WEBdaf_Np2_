-- Armazena os dados usados no enquadramento pelo Fator R (médico, dentista, psicólogo e arquiteto).
ALTER TABLE "calculos"
  ADD COLUMN "folhaMensal" DOUBLE PRECISION,
  ADD COLUMN "fatorR" DOUBLE PRECISION,
  ADD COLUMN "anexo" TEXT;
