UPDATE "plantilla"
SET "cantidad_fija" = 1, "ratio_invitados" = 0
WHERE "codigo_tipo_evento" IN (SELECT "codigo" FROM "tipo_evento" WHERE "nombre" IN ('Conciertos', 'Seminarios'))
  AND "codigo_especialidad" = (SELECT "codigo" FROM "especialidad" WHERE "nombre" = 'Tecnico de sonido')
  AND "codigo_equipo" IS NULL;
