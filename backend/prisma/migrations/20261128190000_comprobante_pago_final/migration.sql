ALTER TABLE "comprobante_abono"
ADD COLUMN "etapa" VARCHAR(20) NOT NULL DEFAULT 'PRIMER_ABONO';

DROP INDEX "comprobante_abono_codigo_evento_key";
CREATE UNIQUE INDEX "comprobante_abono_codigo_evento_etapa_key"
ON "comprobante_abono"("codigo_evento", "etapa");
