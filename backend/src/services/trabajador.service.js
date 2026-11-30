import prisma from '../config/prisma.js';
import { AppError } from '../helpers/responses.js';

const trabajadorSelect = {
    rut: true,
    esExterno: true,
    sueldo: true,
    aniosExperiencia: true,
    imagen: true,
    activo: true,
    fechaRegistro: true,
    persona: {
        select: {
            nombre: true,
            primerApellido: true,
            segundoApellido: true,
            fechaNacimiento: true,
            telefono: true,
            email: true,
            codigoComuna: true
        }
    },
    especialidades: {
        select: { especialidad: { select: { codigo: true, nombre: true } } }
    }
};

function formatTrabajador({ persona, especialidades, ...trabajador }) {
    return {
        ...trabajador,
        ...persona,
        especialidades: especialidades.map(({ especialidad }) => especialidad)
    };
}

function toPersonaData({ fechaNacimiento, ...persona }) {
    return {
        ...persona,
        ...(fechaNacimiento ? { fechaNacimiento: new Date(fechaNacimiento) } : {})
    };
}

async function getTrabajadorFormateado(client, rut) {
    const trabajador = await client.trabajador.findUnique({ where: { rut }, select: trabajadorSelect });
    if (!trabajador) throw new AppError('Trabajador no encontrado', 404);
    return formatTrabajador(trabajador);
}

async function validateEspecialidadesExisten(client, codigos) {
    const existentes = await client.especialidad.count({ where: { codigo: { in: codigos } } });
    if (existentes !== codigos.length) throw new AppError('Alguna de las especialidades indicadas no existe', 400);
}

async function validateEmailDisponible(client, email, rutExcluido) {
    const existente = await client.persona.findFirst({
        where: { email, ...(rutExcluido ? { NOT: { rut: rutExcluido } } : {}) }
    });
    if (existente) throw new AppError('El email ya está registrado por otra persona', 400);
}

export async function getAllTrabajadoresByFilterStatus(filtroActivo) {
    const trabajadores = await prisma.trabajador.findMany({
        where: { activo: filtroActivo },
        select: trabajadorSelect
    });

    return {
        trabajadores: trabajadores
            .map(formatTrabajador)
            .sort((a, b) => `${a.nombre} ${a.primerApellido}`.localeCompare(`${b.nombre} ${b.primerApellido}`, 'es'))
    };
}

export async function getOpcionesTrabajador() {
    const [especialidades, comunas] = await Promise.all([
        prisma.especialidad.findMany({ select: { codigo: true, nombre: true }, orderBy: { nombre: 'asc' } }),
        prisma.comuna.findMany({
            select: { codigo: true, nombre: true, region: { select: { nombre: true } } },
            orderBy: { nombre: 'asc' }
        })
    ]);

    return {
        especialidades,
        comunas: comunas.map(({ region, ...comuna }) => ({ ...comuna, region: region.nombre }))
    };
}

export async function getTrabajadorByRut(rut) {
    return { trabajador: await getTrabajadorFormateado(prisma, rut) };
}

// Si la persona ya existe (por ejemplo como cliente o usuario) se reutiliza sin modificarla.
export async function createTrabajador({ rut, especialidades, ...datos }, persona) {
    return prisma.$transaction(async (tx) => {
        const existente = await tx.trabajador.findUnique({ where: { rut } });
        if (existente) throw new AppError('El trabajador ya existe', 400);

        await validateEspecialidadesExisten(tx, especialidades);

        const personaExistente = await tx.persona.findUnique({ where: { rut } });
        if (!personaExistente) {
            if (!persona) throw new AppError(`No existe persona en el sistema con el RUT ${rut}; indique sus datos personales`, 400);
            await validateEmailDisponible(tx, persona.email);
            await tx.persona.create({ data: { rut, ...toPersonaData(persona) } });
        }

        await tx.trabajador.create({
            data: {
                rut,
                ...datos,
                especialidades: { create: especialidades.map((codigoEspecialidad) => ({ codigoEspecialidad })) }
            }
        });

        return { trabajador: await getTrabajadorFormateado(tx, rut) };
    });
}

export async function updateTrabajador(rut, datos, persona) {
    return prisma.$transaction(async (tx) => {
        const existente = await tx.trabajador.findUnique({ where: { rut } });
        if (!existente) throw new AppError('Trabajador no encontrado', 404);

        if (persona) {
            if (persona.email) await validateEmailDisponible(tx, persona.email, rut);
            await tx.persona.update({ where: { rut }, data: toPersonaData(persona) });
        }

        if (datos) {
            const { especialidades, ...resto } = datos;
            if (especialidades) await validateEspecialidadesExisten(tx, especialidades);

            await tx.trabajador.update({
                where: { rut },
                data: {
                    ...resto,
                    ...(especialidades ? {
                        especialidades: {
                            deleteMany: {},
                            create: especialidades.map((codigoEspecialidad) => ({ codigoEspecialidad }))
                        }
                    } : {})
                }
            });
        }

        return { trabajador: await getTrabajadorFormateado(tx, rut) };
    });
}

export async function changeTrabajadorStatus(rut, activo) {
    const existente = await prisma.trabajador.findUnique({ where: { rut } });
    if (!existente) throw new AppError('Trabajador no encontrado', 404);
    if (existente.activo === activo) {
        throw new AppError(activo ? 'El trabajador ya está activo' : 'El trabajador ya está inactivo', 400);
    }

    await prisma.trabajador.update({ where: { rut }, data: { activo } });
}

function calcularPromedio(evaluaciones) {
    if (evaluaciones.length === 0) return null;
    const total = evaluaciones.reduce((suma, evaluacion) => suma + Number(evaluacion.calificacion), 0);
    return Number((total / evaluaciones.length).toFixed(2));
}

export async function getRankingTrabajadores(filtros = {}) {
    const { nombre, especialidad, aniosExperienciaMin, aniosExperienciaMax } = filtros;
    const where = {
        activo: true,
        evaluaciones: { some: {} },
        especialidades: { some: {} }
    };

    if (nombre) {
        where.persona = {
            is: {
                AND: nombre.split(/\s+/).map((parteNombre) => ({
                    OR: [
                        { nombre: { contains: parteNombre, mode: 'insensitive' } },
                        { primerApellido: { contains: parteNombre, mode: 'insensitive' } },
                        { segundoApellido: { contains: parteNombre, mode: 'insensitive' } }
                    ]
                }))
            }
        };
    }

    if (especialidad) {
        where.especialidades = {
            some: {
                especialidad: {
                    is: { nombre: { contains: especialidad, mode: 'insensitive' } }
                }
            }
        };
    }

    if (aniosExperienciaMin !== undefined || aniosExperienciaMax !== undefined) {
        where.aniosExperiencia = {
            ...(aniosExperienciaMin !== undefined ? { gte: aniosExperienciaMin } : {}),
            ...(aniosExperienciaMax !== undefined ? { lte: aniosExperienciaMax } : {})
        };
    }

    const trabajadores = await prisma.trabajador.findMany({
        where,
        select: {
            rut: true,
            esExterno: true,
            aniosExperiencia: true,
            persona: {
                select: {
                    nombre: true,
                    primerApellido: true,
                    segundoApellido: true
                }
            },
            especialidades: {
                select: {
                    especialidad: { select: { codigo: true, nombre: true } }
                }
            },
            evaluaciones: {
                select: {
                    calificacion: true,
                    codigoEspecialidad: true,
                    especialidad: { select: { codigo: true, nombre: true } }
                }
            }
        }
    });

    const ranking = trabajadores.map((trabajador) => {
        const evaluacionesPorEspecialidad = new Map();
        for (const evaluacion of trabajador.evaluaciones) {
            const codigo = evaluacion.codigoEspecialidad;
            const grupo = evaluacionesPorEspecialidad.get(codigo) ?? {
                codigoEspecialidad: codigo,
                nombre: evaluacion.especialidad.nombre,
                calificaciones: []
            };
            grupo.calificaciones.push(evaluacion);
            evaluacionesPorEspecialidad.set(codigo, grupo);
        }

        const persona = trabajador.persona;
        return {
            rut: trabajador.rut,
            nombre: [persona.nombre, persona.primerApellido, persona.segundoApellido]
                .filter(Boolean)
                .join(' '),
            esExterno: trabajador.esExterno,
            aniosExperiencia: trabajador.aniosExperiencia,
            activo: true,
            calificacionPromedio: calcularPromedio(trabajador.evaluaciones),
            totalEvaluaciones: trabajador.evaluaciones.length,
            especialidades: trabajador.especialidades.map(({ especialidad: item }) => ({
                codigo: item.codigo,
                nombre: item.nombre
            })),
            evaluacionesPorEspecialidad: [...evaluacionesPorEspecialidad.values()].map((grupo) => ({
                codigoEspecialidad: grupo.codigoEspecialidad,
                nombre: grupo.nombre,
                calificacionPromedio: calcularPromedio(grupo.calificaciones),
                totalEvaluaciones: grupo.calificaciones.length
            }))
        };
    });

    ranking.sort((primero, segundo) =>
        (segundo.calificacionPromedio ?? -1) - (primero.calificacionPromedio ?? -1)
        || segundo.totalEvaluaciones - primero.totalEvaluaciones
        || primero.nombre.localeCompare(segundo.nombre, 'es')
    );

    return {
        total: ranking.length,
        filtros: {
            nombre: nombre ?? null,
            especialidad: especialidad ?? null,
            aniosExperienciaMin: aniosExperienciaMin ?? null,
            aniosExperienciaMax: aniosExperienciaMax ?? null
        },
        trabajadores: ranking
    };
}