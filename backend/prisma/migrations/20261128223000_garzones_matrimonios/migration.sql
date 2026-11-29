UPDATE "plantilla"
SET "cantidad_fija" = 8, "ratio_invitados" = 0
WHERE "codigo_tipo_evento" = (SELECT "codigo" FROM "tipo_evento" WHERE "nombre" = 'Matrimonios')
  AND "codigo_especialidad" = (SELECT "codigo" FROM "especialidad" WHERE "nombre" = 'Garzon')
  AND "codigo_equipo" IS NULL;
