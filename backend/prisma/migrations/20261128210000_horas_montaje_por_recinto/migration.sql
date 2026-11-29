ALTER TABLE "centro_evento" ADD COLUMN "horas_montaje_desmontaje" INTEGER;

UPDATE "centro_evento"
SET "horas_montaje_desmontaje" = CASE "nombre"
    WHEN 'Centro de Eventos la Cúpula' THEN 4
    WHEN 'Espacio Pérgola' THEN 3
    WHEN 'Salón los Nogales' THEN 3
    WHEN 'Centro Cultural el Parque' THEN 3
    WHEN 'Bodega 15' THEN 4
    WHEN 'Hotel Kennedy' THEN 2
    WHEN 'Espacio Riesco' THEN 4
END
WHERE "nombre" IN (
    'Centro de Eventos la Cúpula', 'Espacio Pérgola', 'Salón los Nogales',
    'Centro Cultural el Parque', 'Bodega 15', 'Hotel Kennedy', 'Espacio Riesco'
);

UPDATE "evento" AS e
SET "horas_montaje_desmontaje" = c."horas_montaje_desmontaje"
FROM "centro_evento" AS c
WHERE e."codigo_centro_evento" = c."codigo"
  AND c."horas_montaje_desmontaje" IS NOT NULL
  AND e."horas_montaje_desmontaje" IS NULL
  AND e."estado" IN ('SOLICITADO', 'COTIZANDO')
  AND NOT EXISTS (SELECT 1 FROM "presupuesto" AS p WHERE p."codigo_evento" = e."codigo");
