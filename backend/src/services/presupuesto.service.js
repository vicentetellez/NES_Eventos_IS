import prisma from '../config/prisma.js';
import { AppError } from '../helpers/responses.js';
import { PAGO_FINAL, PRIMER_ABONO } from './comprobanteAbono.service.js';
import { validarStockEquiposPresupuestados } from './equipoEvento.service.js';
import {
    CATEGORIA_AJUSTE_EVENTO,
    PORCENTAJE_MARGEN_ARRIENDO,
    calcularCotizacionInicial,
    calcularPrimerAbono,
    calcularTotales,
    crearDetalle
} from './calculoPresupuesto.service.js';

const ESTADOS_EVENTO_EDITABLES = ['COTIZANDO', 'ORGANIZANDO', 'PENDIENTE_PAGO_FINAL'];
const ESTADOS_EVENTO_AJUSTABLES = ['ORGANIZANDO', 'PENDIENTE_PAGO_FINAL'];

async function ejecutarCalculo(funcionCalculo) {
    try {
        return await funcionCalculo();
    } catch (error) {
        if (error instanceof TypeError) {
            throw new AppError(error.message, 422);
        }
        throw error;
    }
}

export function calcularHorasTotalesEvento(evento) {
    return evento.horasEvento + (evento.horasMontajeDesmontaje ?? 0);
}

function formatearPresupuesto(presupuesto, evento) {
    const detalles = [...presupuesto.detalles].sort((a, b) => a.codigo - b.codigo);
    const { subtotal, montoMargen } = calcularTotales(detalles);
    const montoAbono = evento.montoAbono ?? null;

    return {
        codigo: presupuesto.codigo,
        codigoEvento: presupuesto.codigoEvento,
        estado: presupuesto.estado,
        fechaDictamen: presupuesto.fechaDictamen,
        rutUsuarioDictamen: presupuesto.rutUsuarioDictamen,
        creador: presupuesto.usuarioCreador
            ? {
                rut: presupuesto.usuarioCreador.rut,
                nombre: nombreCompleto(presupuesto.usuarioCreador.persona)
            }
            : null,
        observacionDictamen: presupuesto.observacionDictamen,
        tarifaHoraBase: presupuesto.tarifaHoraBase,
        porcentajeMargenArriendo: PORCENTAJE_MARGEN_ARRIENDO,
        detalles,
        subtotal,
        montoMargen,
        total: presupuesto.total,
        primerAbono: calcularPrimerAbono(presupuesto.total),
        montoAbono,
        saldoPendiente: montoAbono !== null ? presupuesto.total - montoAbono : null
    };
}

function nombreCompleto(persona) {
    return [persona.nombre, persona.primerApellido, persona.segundoApellido].filter(Boolean).join(' ');
}

async function obtenerEventoOError(codigoEvento, cliente = prisma) {
    const evento = await cliente.evento.findUnique({ where: { codigo: codigoEvento } });
    if (!evento) {
        throw new AppError(`Evento con código ${codigoEvento} no encontrado`, 404);
    }
    return evento;
}

async function obtenerPresupuestoDeEventoOError(codigoEvento, cliente = prisma) {
    const presupuesto = await cliente.presupuesto.findUnique({
        where: { codigoEvento },
        include: {
            detalles: true,
            usuarioCreador: { include: { persona: true } },
            evento: { include: {
                cliente: { include: { persona: true } },
                comprobantesAbono: { select: { etapa: true, estado: true, observacion: true, fechaCarga: true, fechaRevision: true } }
            } }
        }
    });
    if (!presupuesto) {
        throw new AppError(`El evento ${codigoEvento} aún no tiene presupuesto`, 404);
    }
    return presupuesto;
}

function resumirEvento(evento) {
    return {
        codigo: evento.codigo,
        numeroVisible: evento.numeroVisible,
        estado: evento.estado,
        fechaEvento: evento.fechaEvento,
        horasEvento: evento.horasEvento,
        horasMontajeDesmontaje: evento.horasMontajeDesmontaje ?? 0,
        horasMontajeDefinidas: evento.horasMontajeDesmontaje !== null,
        recintoDelCliente: evento.codigoCentroEvento === null,
        cantidadPersonas: evento.cantidadPersonas,
        fechaLimiteAbono: evento.fechaLimiteAbono ?? null,
        montoAbono: evento.montoAbono ?? null,
        clienteNombre: evento.cliente?.persona ? nombreCompleto(evento.cliente.persona) : null,
        cliente: evento.cliente?.persona ? {
            nombre: nombreCompleto(evento.cliente.persona),
            rut: evento.cliente.persona.rut,
            telefono: evento.cliente.persona.telefono,
            email: evento.cliente.persona.email
        } : null,
        comprobante: evento.comprobantesAbono?.find(({ etapa }) => etapa === PRIMER_ABONO) ?? null,
        comprobantePagoFinal: evento.comprobantesAbono?.find(({ etapa }) => etapa === PAGO_FINAL) ?? null
    };
}

function resumirEventoConSolicitud(evento) {
    return {
        ...resumirEvento(evento),
        restriccionesAlimentarias: evento.restriccionesAlimentarias,
        comentariosAlcohol: evento.comentariosAlcohol,
        comentariosAdicionales: evento.comentariosAdicionales
    };
}

export async function listarPresupuestos(estado) {
    const presupuestos = await prisma.presupuesto.findMany({
        where: estado ? { estado } : undefined,
        include: { evento: { include: {
            cliente: { include: { persona: true } },
            comprobantesAbono: { select: { etapa: true, estado: true, observacion: true, fechaCarga: true, fechaRevision: true } }
        } } },
        orderBy: { codigo: 'desc' }
    });

    return {
        presupuestos: presupuestos.map((presupuesto) => ({
            codigo: presupuesto.codigo,
            codigoEvento: presupuesto.codigoEvento,
            estado: presupuesto.estado,
            total: presupuesto.total,
            evento: resumirEvento(presupuesto.evento)
        }))
    };
}

export async function recalcularTotalPresupuesto(cliente, codigoPresupuesto, datosExtra = {}) {
    const presupuesto = await cliente.presupuesto.findUnique({
        where: { codigo: codigoPresupuesto },
        include: { detalles: true }
    });
    const { total } = await ejecutarCalculo(() => calcularTotales(presupuesto.detalles));

    if (total !== presupuesto.total) {
        const comprobante = await cliente.comprobanteAbono.findUnique({
            where: { codigoEvento_etapa: { codigoEvento: presupuesto.codigoEvento, etapa: PAGO_FINAL } },
            select: { estado: true }
        });
        if (comprobante?.estado === 'PENDIENTE') {
            throw new AppError('No se puede cambiar el saldo mientras el comprobante del pago final está pendiente de revisión', 409);
        }
    }

    return cliente.presupuesto.update({
        where: { codigo: codigoPresupuesto },
        data: { ...datosExtra, total },
        include: { detalles: true }
    });
}

export async function obtenerPrecargaPresupuesto(codigoEvento, cantidadPersonasSimulada = undefined) {
    const evento = await prisma.evento.findUnique({
        where: { codigo: codigoEvento },
        include: {
            tipoEvento: {
                include: {
                    plantillas: { include: { equipo: true, especialidad: true } }
                }
            },
            banqueterias: { include: { banqueteria: true } },
            cliente: { include: { persona: true } },
            comprobantesAbono: { select: { etapa: true, estado: true, observacion: true, fechaCarga: true, fechaRevision: true } }
        }
    });

    if (!evento) {
        throw new AppError(`Evento con código ${codigoEvento} no encontrado`, 404);
    }
    if (evento.tipoEvento && !evento.tipoEvento.activo) {
        throw new AppError('No se puede cotizar un tipo de evento inactivo', 400);
    }

    const cotizacion = await ejecutarCalculo(() => calcularCotizacionInicial({
        tipoEvento: evento.tipoEvento
            ? { tarifaHoraBaseReferencial: evento.tipoEvento.tarifaHoraBaseReferencial }
            : null,
        horasEvento: evento.horasEvento,
        horasMontajeDesmontaje: evento.horasMontajeDesmontaje ?? 0,
        cantidadPersonas: cantidadPersonasSimulada ?? evento.cantidadPersonas,
        plantillas: evento.tipoEvento?.plantillas ?? [],
        banqueterias: evento.banqueterias
    }));

    return {
        evento: {
            ...resumirEventoConSolicitud(evento),
            cantidadPersonas: cantidadPersonasSimulada ?? evento.cantidadPersonas
        },
        tipoEvento: evento.tipoEvento
            ? { codigo: evento.tipoEvento.codigo, nombre: evento.tipoEvento.nombre }
            : null,
        cotizacion
    };
}

export async function obtenerPresupuesto(codigoEvento) {
    const presupuesto = await obtenerPresupuestoDeEventoOError(codigoEvento);
    return {
        presupuesto: formatearPresupuesto(presupuesto, presupuesto.evento),
        evento: resumirEventoConSolicitud(presupuesto.evento)
    };
}

export async function obtenerVistaPreviaCantidadPersonas(codigoEvento, cantidadPersonas) {
    const presupuesto = await obtenerPresupuestoDeEventoOError(codigoEvento);

    if (!ESTADOS_EVENTO_EDITABLES.includes(presupuesto.evento.estado)) {
        throw new AppError(`No se puede simular cambios en un evento en estado ${presupuesto.evento.estado}`, 409);
    }

    const { cotizacion } = await obtenerPrecargaPresupuesto(codigoEvento, cantidadPersonas);

    return {
        cantidadPersonasActual: presupuesto.evento.cantidadPersonas,
        cantidadPersonasSimulada: cantidadPersonas,
        presupuestoActual: formatearPresupuesto(presupuesto, presupuesto.evento),
        propuesta: cotizacion
    };
}

function calcularCostoEstimadoEvento(evento, { cantidadPersonas, horasEvento, horasMontajeDesmontaje }) {
    return ejecutarCalculo(() => calcularCotizacionInicial({
        tipoEvento: evento.tipoEvento
            ? { tarifaHoraBaseReferencial: evento.tipoEvento.tarifaHoraBaseReferencial }
            : null,
        horasEvento,
        horasMontajeDesmontaje,
        cantidadPersonas,
        plantillas: evento.tipoEvento?.plantillas ?? []
    }));
}

export async function ajustarEventoYPresupuesto(codigoEvento, cambios) {
    return prisma.$transaction(async (tx) => {
        const existente = await obtenerPresupuestoDeEventoOError(codigoEvento, tx);

        if (!ESTADOS_EVENTO_AJUSTABLES.includes(existente.evento.estado)) {
            throw new AppError(
                `Los cambios de invitados u horas con cobro adicional solo se permiten en ${ESTADOS_EVENTO_AJUSTABLES.join(' o ')} (estado actual: ${existente.evento.estado})`,
                409
            );
        }
        if (existente.estado === 'PENDIENTE_VALIDACION') {
            throw new AppError('El presupuesto está pendiente de validación del gerente y no se puede modificar', 409);
        }
        if (cambios.horasMontajeDesmontaje !== undefined) {
            throw new AppError('Las horas de montaje/desmontaje no se pueden modificar', 409);
        }
        if (cambios.horasEvento !== undefined && existente.evento.estado !== 'ORGANIZANDO') {
            throw new AppError('La duración del evento solo se puede ajustar durante ORGANIZANDO', 409);
        }

        const evento = await tx.evento.findUnique({
            where: { codigo: codigoEvento },
            include: {
                tipoEvento: { include: { plantillas: { include: { equipo: true, especialidad: true } } } }
            }
        });

        const actual = {
            cantidadPersonas: evento.cantidadPersonas,
            horasEvento: evento.horasEvento,
            horasMontajeDesmontaje: evento.horasMontajeDesmontaje ?? 0
        };
        const nuevo = { ...actual, ...cambios };

        for (const campo of Object.keys(actual)) {
            if (nuevo[campo] < actual[campo]) {
                throw new AppError(`No se permite reducir ${campo} (actual: ${actual[campo]}). Solo se pueden aumentar`, 409);
            }
        }
        if (Object.keys(actual).every((campo) => nuevo[campo] === actual[campo])) {
            throw new AppError('Los valores enviados no aumentan invitados ni horas del evento', 409);
        }

        const costoActual = await calcularCostoEstimadoEvento(evento, actual);
        const costoNuevo = await calcularCostoEstimadoEvento(evento, nuevo);
        const diferencia = costoNuevo.total - costoActual.total;

        await tx.evento.update({
            where: { codigo: codigoEvento },
            data: {
                cantidadPersonas: nuevo.cantidadPersonas,
                horasEvento: nuevo.horasEvento,
                horasMontajeDesmontaje: nuevo.horasMontajeDesmontaje
            }
        });

        if (diferencia > 0) {
            const partes = [];
            if (nuevo.cantidadPersonas !== actual.cantidadPersonas) {
                partes.push(`${actual.cantidadPersonas} invitados -> ${nuevo.cantidadPersonas} invitados`);
            }
            if (nuevo.horasEvento !== actual.horasEvento) {
                partes.push(`${actual.horasEvento} horas de duración -> ${nuevo.horasEvento} horas de duración`);
            }
            if (nuevo.horasMontajeDesmontaje !== actual.horasMontajeDesmontaje) {
                partes.push(`${actual.horasMontajeDesmontaje} horas de montaje/desmontaje -> ${nuevo.horasMontajeDesmontaje} horas de montaje/desmontaje`);
            }

            const detalle = await ejecutarCalculo(() => crearDetalle({
                categoria: CATEGORIA_AJUSTE_EVENTO,
                descripcion: `Ajuste por cambio del evento: ${partes.join('; ')}`,
                cantidad: 1,
                precioUnitario: diferencia
            }));
            await tx.detallePresupuesto.create({
                data: { ...detalle, codigoPresupuesto: existente.codigo }
            });
        }

        const actualizado = await recalcularTotalPresupuesto(tx, existente.codigo, {
            ...(existente.estado === 'RECHAZADO' ? { estado: 'BORRADOR' } : {})
        });
        const eventoActualizado = await tx.evento.findUnique({ where: { codigo: codigoEvento } });

        return {
            montoAjuste: Math.max(diferencia, 0),
            presupuesto: formatearPresupuesto(actualizado, eventoActualizado)
        };
    });
}

async function calcularDetallesConEquipo(cliente, detalles, anteriores = []) {
    const codigosEquipo = [...new Set(
        detalles.map(({ codigoEquipo }) => codigoEquipo).filter((codigo) => codigo != null)
    )];
    const totalLineasConEquipo = detalles.filter(({ codigoEquipo }) => codigoEquipo != null).length;
    if (codigosEquipo.length !== totalLineasConEquipo) {
        throw new AppError('Un equipo del catálogo no puede repetirse en varias líneas', 422);
    }
    const equipos = codigosEquipo.length > 0
        ? await cliente.equipo.findMany({
            where: { codigo: { in: codigosEquipo } },
            select: { codigo: true, esExterno: true }
        })
        : [];
    const equiposPorCodigo = new Map(equipos.map((equipo) => [equipo.codigo, equipo]));

    for (const codigoEquipo of codigosEquipo) {
        if (!equiposPorCodigo.has(codigoEquipo)) {
            throw new AppError(`Equipo con código ${codigoEquipo} no encontrado`, 404);
        }
    }

    const anterioresPorEquipo = new Map(anteriores
        .filter((detalle) => detalle.categoria === 'EQUIPAMIENTO' && detalle.codigoEquipo !== null && detalle.precioUnitario > 0)
        .map((detalle) => [detalle.codigoEquipo, detalle]));

    return ejecutarCalculo(() => detalles.map((detalle) => {
        const equipo = equiposPorCodigo.get(detalle.codigoEquipo);
        const anterior = anterioresPorEquipo.get(detalle.codigoEquipo);
        if (equipo && !equipo.esExterno && detalle.precioUnitario !== 0 &&
            (!anterior || detalle.precioUnitario !== anterior.precioUnitario || detalle.cantidad !== anterior.cantidad)) {
            throw new TypeError('El equipamiento interno está incluido en la tarifa del evento y no tiene precio adicional');
        }
        return crearDetalle({
            ...detalle,
            ...(detalle.categoria === 'EQUIPAMIENTO'
                ? { esArriendoTercero: equipo ? equipo.esExterno : Boolean(detalle.esArriendoTercero) }
                : {})
        });
    }));
}

export async function crearPresupuesto(codigoEvento, { detalles }, rutUsuario, cliente = prisma) {
    const evento = await cliente.evento.findUnique({
        where: { codigo: codigoEvento },
        include: { tipoEvento: true, presupuesto: true }
    });

    if (!evento) {
        throw new AppError(`Evento con código ${codigoEvento} no encontrado`, 404);
    }
    if (evento.presupuesto) {
        throw new AppError('El evento ya tiene un presupuesto. Debe modificarlo en lugar de crear otro', 409);
    }
    if (evento.estado !== 'COTIZANDO') {
        throw new AppError('El presupuesto solo se puede crear mientras el evento está en COTIZANDO', 409);
    }
    if (evento.horasMontajeDesmontaje === null) {
        throw new AppError('Se deben establecer las horas de montaje/desmontaje antes de crear el presupuesto', 409);
    }

    const detallesCalculados = await calcularDetallesConEquipo(cliente, detalles);
    await validarStockEquiposPresupuestados(cliente, evento, detallesCalculados);
    const { total } = await ejecutarCalculo(() => calcularTotales(detallesCalculados));

    const presupuesto = await cliente.presupuesto.create({
        data: {
            estado: 'BORRADOR',
            tarifaHoraBase: evento.tipoEvento?.tarifaHoraBaseReferencial ?? 0,
            total,
            codigoEvento,
            rutUsuarioCreador: rutUsuario,
            detalles: { create: detallesCalculados }
        },
        include: { detalles: true, usuarioCreador: { include: { persona: true } } }
    });

    return { presupuesto: formatearPresupuesto(presupuesto, evento) };
}

export async function actualizarPresupuesto(codigoEvento, { detalles }, cliente = prisma) {
    return cliente.$transaction(async (tx) => {
        const existente = await obtenerPresupuestoDeEventoOError(codigoEvento, tx);

        if (!ESTADOS_EVENTO_EDITABLES.includes(existente.evento.estado)) {
            throw new AppError(`No se puede modificar el presupuesto de un evento en estado ${existente.evento.estado}`, 409);
        }
        if (existente.estado === 'PENDIENTE_VALIDACION') {
            throw new AppError('El presupuesto está pendiente de validación del gerente y no se puede modificar', 409);
        }

        if (detalles !== undefined) {
            const anterioresPagados = existente.evento.montoAbono != null ? existente.detalles : [];
            const equiposCobrados = await tx.equipo.findMany({
                where: {
                    esExterno: false,
                    codigo: { in: anterioresPagados
                        .filter((detalle) => detalle.categoria === 'EQUIPAMIENTO' && detalle.codigoEquipo !== null && detalle.precioUnitario > 0)
                        .map((detalle) => detalle.codigoEquipo) }
                },
                select: { codigo: true, nombre: true }
            });
            for (const equipo of equiposCobrados) {
                const anterior = anterioresPagados.find((detalle) => detalle.categoria === 'EQUIPAMIENTO' && detalle.codigoEquipo === equipo.codigo);
                const nuevo = detalles.find((detalle) => detalle.categoria === 'EQUIPAMIENTO' && detalle.codigoEquipo === equipo.codigo);
                if (!nuevo || nuevo.cantidad !== anterior.cantidad || nuevo.precioUnitario !== anterior.precioUnitario) {
                    throw new AppError(`No se puede modificar el cobro anterior del equipo interno ${equipo.nombre}`, 409);
                }
            }
            const detallesCalculados = await calcularDetallesConEquipo(tx, detalles, anterioresPagados);
            if (existente.evento.estado === 'COTIZANDO') {
                await validarStockEquiposPresupuestados(tx, existente.evento, detallesCalculados);
            }
            await tx.detallePresupuesto.deleteMany({
                where: {
                    codigoPresupuesto: existente.codigo,
                    rutTrabajador: null,
                    categoria: { not: CATEGORIA_AJUSTE_EVENTO }
                }
            });
            await tx.detallePresupuesto.createMany({
                data: detallesCalculados.map((detalle) => ({ ...detalle, codigoPresupuesto: existente.codigo }))
            });
        }

        const actualizado = await recalcularTotalPresupuesto(tx, existente.codigo, {
            ...(existente.estado === 'RECHAZADO' ? { estado: 'BORRADOR' } : {})
        });

        return { presupuesto: formatearPresupuesto(actualizado, existente.evento) };
    });
}

async function cambiarEstadoPresupuesto(codigoEvento, estadosOrigen, datosNuevos, mensajeError) {
    const resultado = await prisma.presupuesto.updateMany({
        where: { codigoEvento, estado: { in: estadosOrigen } },
        data: datosNuevos
    });

    if (resultado.count === 0) {
        await obtenerPresupuestoDeEventoOError(codigoEvento);
        throw new AppError(mensajeError, 409);
    }

    return obtenerPresupuesto(codigoEvento);
}

export async function enviarPresupuestoAValidacion(codigoEvento) {
    const presupuesto = await obtenerPresupuestoDeEventoOError(codigoEvento);

    if (presupuesto.evento.estado !== 'COTIZANDO') {
        throw new AppError('El presupuesto solo se puede enviar a validación mientras el evento está en COTIZANDO', 409);
    }
    if (presupuesto.detalles.length === 0) {
        throw new AppError('El presupuesto no tiene líneas de detalle', 422);
    }
    await calcularDetallesConEquipo(prisma, presupuesto.detalles.filter((detalle) => detalle.categoria === 'EQUIPAMIENTO'));
    await validarStockEquiposPresupuestados(prisma, presupuesto.evento, presupuesto.detalles);
    return cambiarEstadoPresupuesto(
        codigoEvento,
        ['BORRADOR', 'RECHAZADO'],
        { estado: 'PENDIENTE_VALIDACION', observacionDictamen: null },
        'Solo se puede enviar a validación un presupuesto en BORRADOR o RECHAZADO'
    );
}

export async function validarPresupuesto(codigoEvento, rutUsuario) {
    return cambiarEstadoPresupuesto(
        codigoEvento,
        ['PENDIENTE_VALIDACION'],
        { estado: 'VALIDADO', fechaDictamen: new Date(), rutUsuarioDictamen: rutUsuario, observacionDictamen: null },
        'Solo se puede validar un presupuesto que esté pendiente de validación'
    );
}

export async function rechazarPresupuesto(codigoEvento, rutUsuario, observacion) {
    return cambiarEstadoPresupuesto(
        codigoEvento,
        ['PENDIENTE_VALIDACION'],
        { estado: 'RECHAZADO', fechaDictamen: new Date(), rutUsuarioDictamen: rutUsuario, observacionDictamen: observacion },
        'Solo se puede rechazar un presupuesto que esté pendiente de validación'
    );
}

function buscarLineaGenerica(cliente, codigoPresupuesto, codigoEspecialidad) {
    return cliente.detallePresupuesto.findFirst({
        where: { codigoPresupuesto, categoria: 'PERSONAL', codigoEspecialidad, rutTrabajador: null },
        orderBy: { codigo: 'asc' }
    });
}

export async function agregarLineaPersonalAsignado(cliente, { codigoEvento, trabajador, especialidad, tarifaHoraAcordada }) {
    const presupuesto = await cliente.presupuesto.findUnique({
        where: { codigoEvento },
        include: { evento: true }
    });
    if (!presupuesto) return;

    const horasTotales = calcularHorasTotalesEvento(presupuesto.evento);
    const generica = await buscarLineaGenerica(cliente, presupuesto.codigo, especialidad.codigo);

    if (generica) {
        if (generica.cantidad <= 1) {
            await cliente.detallePresupuesto.delete({ where: { codigo: generica.codigo } });
        } else {
            await cliente.detallePresupuesto.update({
                where: { codigo: generica.codigo },
                data: {
                    cantidad: generica.cantidad - 1,
                    subtotal: (generica.cantidad - 1) * generica.precioUnitario
                }
            });
        }
    }

    if (tarifaHoraAcordada > 0) {
        const detalle = await ejecutarCalculo(() => crearDetalle({
            categoria: 'PERSONAL',
            descripcion: `${especialidad.nombre} - ${trabajador.nombreCompleto} (${horasTotales} h a tarifa acordada)`,
            cantidad: 1,
            precioUnitario: tarifaHoraAcordada * horasTotales,
            codigoEspecialidad: especialidad.codigo,
            rutTrabajador: trabajador.rut
        }));
        await cliente.detallePresupuesto.create({
            data: { ...detalle, codigoPresupuesto: presupuesto.codigo }
        });
    }

    await recalcularTotalPresupuesto(cliente, presupuesto.codigo);
}

export async function quitarLineaPersonalAsignado(cliente, { codigoEvento, rutTrabajador, especialidad }) {
    const presupuesto = await cliente.presupuesto.findUnique({
        where: { codigoEvento },
        include: { evento: true }
    });
    if (!presupuesto) return;

    await cliente.detallePresupuesto.deleteMany({
        where: {
            codigoPresupuesto: presupuesto.codigo,
            codigoEspecialidad: especialidad.codigo,
            rutTrabajador
        }
    });

    const generica = await buscarLineaGenerica(cliente, presupuesto.codigo, especialidad.codigo);
    if (generica) {
        await cliente.detallePresupuesto.update({
            where: { codigo: generica.codigo },
            data: {
                cantidad: generica.cantidad + 1,
                subtotal: (generica.cantidad + 1) * generica.precioUnitario
            }
        });
    } else if (!especialidad.esPersonalFijo && especialidad.tarifaHoraReferencial > 0) {
        const horasTotales = calcularHorasTotalesEvento(presupuesto.evento);
        const detalle = await ejecutarCalculo(() => crearDetalle({
            categoria: 'PERSONAL',
            descripcion: `${especialidad.nombre} (estimado por ${horasTotales} horas)`,
            cantidad: 1,
            precioUnitario: especialidad.tarifaHoraReferencial * horasTotales,
            codigoEspecialidad: especialidad.codigo
        }));
        await cliente.detallePresupuesto.create({
            data: { ...detalle, codigoPresupuesto: presupuesto.codigo }
        });
    }

    await recalcularTotalPresupuesto(cliente, presupuesto.codigo);
}
