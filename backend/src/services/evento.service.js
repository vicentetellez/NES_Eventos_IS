import crypto from 'node:crypto';
import prisma from '../config/prisma.js';
import { AppError } from '../helpers/responses.js'
import { esFechaEventoConAnticipacion } from '../schemas/evento.schema.js';
import { obtenerOrCrearCliente } from './cliente.service.js';
import { crearAsignacionesBanqueteria } from './banqueteria.service.js';
import { calcularPrimerAbono } from './calculoPresupuesto.service.js';
import { inicializarEquiposPresupuestados } from './equipoEvento.service.js';
import { PAGO_FINAL, PRIMER_ABONO } from './comprobanteAbono.service.js';

// Estadísticas públicas para la landing page (sin datos sensibles)
export async function getEstadisticasPublicas() {
    const [eventosRealizados, totalEvaluaciones, recomendaciones, centrosEvento, tiposEvento, banqueterias] = await Promise.all([
        prisma.evento.count({ where: { estado: 'FINALIZADO' } }),
        prisma.evaluacionEvento.count(),
        prisma.evaluacionEvento.count({ where: { recomendacion: true } }),
        prisma.centroEvento.count({ where: { activo: true } }),
        prisma.tipoEvento.count({ where: { activo: true } }),
        prisma.banqueteria.count({ where: { activo: true } })
    ]);

    const satisfaccionPromedio = totalEvaluaciones > 0
        ? Math.round((recomendaciones / totalEvaluaciones) * 100)
        : null;

    return {
        eventosRealizados,
        totalEvaluaciones,
        satisfaccionPromedio,
        centrosEvento,
        tiposEvento,
        banqueterias
    };
}

// Lo que devuelva va a poder variar un un futuro, va a depender de lo que mostremos en el front xd
export async function getAllEventosByFilterEstado(estado) {
    const eventos = await prisma.evento.findMany({
        select: {
            codigo: true,
            numeroVisible: true,
            codigoEvaluacion: true,
            fechaEvento: true,
            cliente: {
                select: {
                    persona: {
                        select: {
                            rut: true,
                            nombre: true,
                        }
                    }
                }
            }
        },
        where: {
            estado: estado
        }
    });
    if (!eventos || eventos.length === 0) {
        throw new AppError(`No se encontraron eventos con el estado especificado (${estado})`, 404);
    }

    return ({ eventos });
};

export async function getAlertasPagoPendiente(diasAnticipacion = 3) {
    const ahora = new Date();
    const hoy = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate()));
    const fechaMaxima = new Date(hoy);
    fechaMaxima.setUTCDate(fechaMaxima.getUTCDate() + diasAnticipacion);

    const eventos = await prisma.evento.findMany({
        where: {
            OR: [
                {
                    estado: 'PENDIENTE_PAGO_ABONO',
                    fechaPagoAbono: null,
                    fechaLimiteAbono: { not: null, lte: fechaMaxima },
                    montoAbono: { not: null }
                },
                {
                    estado: 'PENDIENTE_PAGO_FINAL',
                    fechaPagoAbono: { not: null },
                    fechaPagoFinal: null,
                    montoAbono: { not: null }
                }
            ]
        },
        orderBy: { fechaLimiteAbono: 'asc' },
        select: {
            codigo: true,
            fechaEvento: true,
            fechaLimiteAbono: true,
            montoAbono: true,
            tipoEvento: { select: { nombre: true } },
            tipoEventoCliente: true,
            presupuesto: { select: { total: true } },
            cliente: {
                select: {
                    persona: {
                        select: {
                            nombre: true,
                            primerApellido: true,
                            segundoApellido: true
                        }
                    }
                }
            }
        }
    });

    const alertas = eventos.map((evento) => {
        const esPagoFinal = evento.estado === 'PENDIENTE_PAGO_FINAL';
        const fechaLimite = evento.fechaLimiteAbono
            ? new Date(evento.fechaLimiteAbono)
            : null;
        const diasRestantes = fechaLimite
            ? Math.round((fechaLimite - hoy) / 86400000)
            : null;
        const persona = evento.cliente.persona;

        return {
            codigoEvento: evento.codigo,
            nombreEvento: evento.tipoEvento?.nombre ?? evento.tipoEventoCliente ?? `Evento #${evento.codigo}`,
            fechaEvento: evento.fechaEvento,
            nombreCliente: [persona.nombre, persona.primerApellido, persona.segundoApellido]
                .filter(Boolean)
                .join(' '),
            tipoPago: esPagoFinal ? 'PAGO_FINAL' : 'ABONO',
            montoPendiente: esPagoFinal
                ? evento.presupuesto ? evento.presupuesto.total - evento.montoAbono : null
                : evento.montoAbono,
            fechaLimiteAbono: fechaLimite,
            diasRestantes,
            estadoAlerta: esPagoFinal
                ? 'PENDIENTE'
                : diasRestantes < 0 ? 'VENCIDO' : 'POR_VENCER'
        };
    });

    return { fechaConsulta: ahora, diasAnticipacion, total: alertas.length, alertas };
}

export async function getEventoByCodigo(codigo) {
    const evento = await prisma.evento.findUnique({
        where: {
            codigo: codigo
        },
        select: {
            cliente: {
                select: {
                    persona: {
                        select: {
                            rut: true,
                            nombre: true,
                        }
                    }
                }
            }
        }
    });

    if (!evento) {
        throw new AppError(`No se encontró un evento con el código especificado (${codigo})`, 404);
    }
    return ({ evento });
}

export async function getEventoByCodigoEvaluacion(codigoEvaluacion) {
    const evento = await prisma.evento.findUnique({
        select: { codigo: true, numeroVisible: true },
        where: { codigoEvaluacion }
    });

    if (!evento) {
        throw new AppError(`No se encontró un evento con el código de evaluación especificado (${codigoEvaluacion})`, 404);
    }

    return ({ evento });
}

function generarCodigoEvaluacionUnico(){
  const bytes = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `EV-${bytes}`;
}

async function crearEventoEnTransaccion(prismaTransaction, rutCliente, datosEventoNuevo) {
    let codigoEvaluacion, existe;

    do {
        codigoEvaluacion = generarCodigoEvaluacionUnico();
        existe = await prismaTransaction.evento.findUnique({ 
            where: { codigoEvaluacion } 
        });
    } while(existe);

    let horasMontajeDesmontaje = null;
    if (datosEventoNuevo.codigoCentroEvento) {
        const centro = await prismaTransaction.centroEvento.findUnique({
            where: { codigo: datosEventoNuevo.codigoCentroEvento },
            select: { horasMontajeDesmontaje: true }
        });
        if (!centro) throw new AppError('Centro de evento no encontrado', 404);
        if (centro.horasMontajeDesmontaje === null) {
            throw new AppError('El centro de evento no tiene configuradas las horas de montaje/desmontaje', 409);
        }
        horasMontajeDesmontaje = centro.horasMontajeDesmontaje;
    }

    const newEvento = await prismaTransaction.evento.create({
        data: {
            ...datosEventoNuevo,
            rutCliente,
            horasMontajeDesmontaje,
            estado: 'SOLICITADO',
            codigoEvaluacion: codigoEvaluacion,
            fechaEvento: new Date(datosEventoNuevo.fechaEvento),
            horaInicio: new Date(`2000-01-01T${datosEventoNuevo.horaInicio}:00Z`),
        }
    });
    return newEvento;
}

export async function updateEvento(codigo, datosEvento) {
    if (datosEvento.horasMontajeDesmontaje !== undefined) {
        throw new AppError('Las horas de montaje/desmontaje no se pueden modificar por esta ruta', 409);
    }
    if (datosEvento.horasEvento !== undefined) {
        throw new AppError('La duración solo se puede ajustar durante ORGANIZANDO desde el presupuesto', 409);
    }
    if (datosEvento.cantidadPersonas !== undefined) {
        const evento = await prisma.evento.findUnique({
            where: { codigo },
            select: { estado: true, presupuesto: { select: { codigo: true } } }
        });
        if (evento?.presupuesto && evento.estado !== 'COTIZANDO') {
            throw new AppError(
                'La cantidad de personas y las horas del evento no se pueden modificar aquí una vez cotizado. Use PATCH /presupuestos/evento/:codigo/ajustar-evento',
                409
            );
        }
    }

    const updatedEvento = await prisma.evento.update({
        where: { codigo },
        data: datosEvento
    });

    if (!updatedEvento) {
        throw new AppError(`No se encontró un evento con el código especificado (${codigo})`, 404);
    }

    return ({ evento: updatedEvento, datoModificado: datosEvento });
}

export async function fijarHorasMontaje(codigoEvento, horasMontajeDesmontaje) {
    return prisma.$transaction(async (tx) => {
        const evento = await tx.evento.findUnique({
            where: { codigo: codigoEvento },
            include: { presupuesto: { select: { codigo: true } } }
        });
        if (!evento) throw new AppError('Evento no encontrado', 404);
        if (evento.estado !== 'COTIZANDO' || evento.codigoCentroEvento !== null ||
            evento.horasMontajeDesmontaje !== null || evento.presupuesto) {
            throw new AppError('Las horas solo se pueden fijar una vez para un recinto del cliente, antes de guardar el presupuesto', 409);
        }
        return tx.evento.update({
            where: { codigo: codigoEvento },
            data: { horasMontajeDesmontaje }
        });
    });
}

export async function deleteEvento(codigo) {
    const deletedEvento = await prisma.evento.delete({
        where: { codigo }
    });

    if (!deletedEvento) {
        throw new AppError(`No se encontró un evento con el código especificado (${codigo})`, 404);
    }

    return ({ evento: deletedEvento });
}

const transicionesPermitidas = {
    SOLICITADO: ['COTIZANDO', 'CANCELADO'],
    COTIZANDO: ['PENDIENTE_PAGO_ABONO', 'CANCELADO'],
    PENDIENTE_PAGO_ABONO: ['ORGANIZANDO', 'CANCELADO'],
    ORGANIZANDO: ['PENDIENTE_PAGO_FINAL', 'CANCELADO'],
    PENDIENTE_PAGO_FINAL: ['EN_PREPARACION', 'CANCELADO'],
    EN_PREPARACION: ['EN_EJECUCION', 'CANCELADO'],
    EN_EJECUCION: ['FINALIZADO', 'CANCELADO'],
    FINALIZADO: [],
    CANCELADO: []
};

export async function avanzarEstadoEvento(codigoEvento, estadoDestino, rutUsuario, datosAbono = {}) {
    return prisma.$transaction(async (tx) => {
        const evento = await tx.evento.findUnique({ where: { codigo: codigoEvento } });
        if (!evento) {
            throw new AppError(`Evento con código ${codigoEvento} no encontrado`, 404);
        }

        if (!transicionesPermitidas[evento.estado].includes(estadoDestino)) {
            throw new AppError(`No se puede cambiar de ${evento.estado} a ${estadoDestino}`, 400);
        }

        const datosActualizacion = { estado: estadoDestino };
        if (estadoDestino === 'PENDIENTE_PAGO_ABONO') {
            const presupuesto = await tx.presupuesto.findUnique({ where: { codigoEvento } });
            if (!presupuesto || presupuesto.estado !== 'VALIDADO') {
                throw new AppError('El evento necesita un presupuesto validado por el gerente para pasar a PENDIENTE_PAGO_ABONO', 409);
            }
            const fechaLimiteAbono = datosAbono.fechaLimiteAbono;
            const ahora = new Date();
            const hoy = Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
            const limite = Date.UTC(
                fechaLimiteAbono.getUTCFullYear(),
                fechaLimiteAbono.getUTCMonth(),
                fechaLimiteAbono.getUTCDate()
            );
            if (limite < hoy) {
                throw new AppError('La fecha límite del abono no puede ser anterior a hoy', 400);
            }
            if (limite >= new Date(evento.fechaEvento).getTime()) {
                throw new AppError('La fecha límite del abono debe ser anterior a la fecha del evento', 400);
            }
            datosActualizacion.fechaLimiteAbono = fechaLimiteAbono;
            datosActualizacion.montoAbono = calcularPrimerAbono(presupuesto.total);
        }
        if (estadoDestino === 'ORGANIZANDO' || estadoDestino === 'EN_PREPARACION') {
            const usuario = await tx.usuario.findUnique({ where: { rut: rutUsuario }, select: { rol: true } });
            if (usuario?.rol !== 'GERENTE') {
                throw new AppError('Solo el gerente puede aprobar el comprobante y confirmar el pago', 403);
            }
            const aprobado = await tx.comprobanteAbono.updateMany({
                where: { codigoEvento, etapa: estadoDestino === 'ORGANIZANDO' ? PRIMER_ABONO : PAGO_FINAL, estado: 'PENDIENTE' },
                data: { estado: 'APROBADO', rutUsuarioRevision: rutUsuario, fechaRevision: new Date() }
            });
            if (aprobado.count !== 1) {
                throw new AppError('Se necesita un comprobante pendiente de revisión para confirmar el pago', 409);
            }
        }
        if (estadoDestino === 'ORGANIZANDO') {
            datosActualizacion.rutUsuarioPagoAbono = rutUsuario;
            datosActualizacion.fechaPagoAbono = new Date();
        }
        if (estadoDestino === 'EN_PREPARACION') {
            datosActualizacion.rutUsuarioPagoFinal = rutUsuario;
            datosActualizacion.fechaPagoFinal = new Date();
        }

        const eventoActualizado = await tx.evento.update({
            where: { codigo: codigoEvento },
            data: datosActualizacion
        });
        if (estadoDestino === 'ORGANIZANDO') {
            await inicializarEquiposPresupuestados(tx, codigoEvento);
        }
        return eventoActualizado;
    });
}













async function crearEventoTransaccion(prismaTransaction, rutCliente, datosClienteNuevo, datosEventoNuevo) {
    const cliente = await obtenerOrCrearCliente(prismaTransaction, rutCliente, datosClienteNuevo);
    const evento = await crearEventoEnTransaccion(prismaTransaction, rutCliente, datosEventoNuevo);

    return evento;
}
async function asignarBanqueteriasTransaccion(prismaTransaction, codigoEvento, listaBanqueterias) {
    const banquete = await crearAsignacionesBanqueteria(prismaTransaction, codigoEvento, listaBanqueterias);
    
    return banquete;
}

export async function solicitudEvento(rutCliente, datosClienteNuevo, datosEventoNuevo, listaBanqueterias) {
    if (!esFechaEventoConAnticipacion(datosEventoNuevo?.fechaEvento)) {
        throw new AppError('La fecha del evento debe ser al menos 1 mes y medio después de hoy', 400);
    }
    return prisma.$transaction(async (x) => {
        const nuevoEvento = await crearEventoTransaccion(x, rutCliente, datosClienteNuevo, datosEventoNuevo);

        const banquetesAsignados = await asignarBanqueteriasTransaccion(x, nuevoEvento.codigo, listaBanqueterias);

        return { nuevoEvento, banquetesAsignados };
    });
}