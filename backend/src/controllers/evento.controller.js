import { response } from '../helpers/responses.js';
import {
    getAllEventosByFilterEstado,
    getAlertasPagoPendiente,
    getEventoByCodigo,
    getEventoByCodigoEvaluacion,
    getEstadisticasPublicas,
    solicitudEvento,
    updateEvento,
    deleteEvento,
    avanzarEstadoEvento,
    fijarHorasMontaje
} from '../services/evento.service.js';

export const getEstadisticasPublicasController = async (req, res, next) => {
    try {
        const estadisticas = await getEstadisticasPublicas();
        response.success(res, 200, 'Estadísticas públicas obtenidas correctamente', estadisticas);
    } catch (error) {
        next(error);
    }
};

export const getAlertasPagoPendienteController = async (req, res, next) => {
    try {
        const { diasAnticipacion } = req.validatedQuery;
        const resultado = await getAlertasPagoPendiente(diasAnticipacion);
        response.success(res, 200, 'Alertas de pagos pendientes obtenidas correctamente', resultado);
    } catch (error) {
        next(error);
    }
};

export const getAllEventosByFilterEstadoController = async (req, res, next) => {
    try {
        const { estado } = req.validatedQuery;
        const eventos = await getAllEventosByFilterEstado(estado);
        response.success(res, 200, `Eventos con estado ${estado} obtenidos correctamente`, eventos);
    } catch (error) {
        next(error);
    }
};

export const getEventoByCodigoController = async (req, res, next) => {
    try {
        const { codigo } = req.validatedParams;
        const evento = await getEventoByCodigo(codigo);
        response.success(res, 200, `Evento con código ${codigo} obtenido correctamente`, evento);
    } catch (error) {
        next(error);
    }
};

export const getEventoByCodigoEvaluacionController = async (req, res, next) => {
    try {
        const { codigoEvaluacion } = req.validatedParams;
        const evento = await getEventoByCodigoEvaluacion(codigoEvaluacion);
        response.success(res, 200, `Evento con código ${codigoEvaluacion} obtenido correctamente`, evento);
    } catch (error) {
        next(error);
    }
};

export const solicitudEventoController = async (req, res, next) => {
    try {
        const { eventoData, banqueterias } = req.body;
        const { rutCliente, datosClienteNuevo, datosEventoNuevo } = eventoData;
        const solicitud = await solicitudEvento(
            rutCliente,
            datosClienteNuevo,
            datosEventoNuevo,
            banqueterias
        );
        response.success(res, 201, 'Solicitud de evento creada correctamente', solicitud);
    } catch (error) {
        next(error);
    }
};

export const updateEventoController = async (req, res, next) => {
    try {
        const { codigo } = req.validatedParams;
        const { eventoData } = req.body;
        const updatedEvento = await updateEvento(codigo, eventoData);
        response.success(res, 200, `Evento con código ${codigo} actualizado correctamente`, updatedEvento);
    } catch (error) {
        next(error);
    }
};

export const fijarHorasMontajeController = async (req, res, next) => {
    try {
        const evento = await fijarHorasMontaje(req.validatedParams.codigo, req.body.horasMontajeDesmontaje);
        response.success(res, 200, 'Horas de montaje/desmontaje establecidas', { evento });
    } catch (error) {
        next(error);
    }
};

export const deleteEventoController = async (req, res, next) => {
    try {
        const { codigo } = req.validatedParams;
        const deletedEvento = await deleteEvento(codigo);
        response.success(res, 200, `Evento con código ${codigo} eliminado correctamente`, deletedEvento);
    } catch (error) {
        next(error);
    }
};

export const avanzarEstadoEventoController = async (req, res, next) => {
    try {
        const { codigo } = req.validatedParams;
        const { estadoDestino, fechaLimiteAbono } = req.body;
        const evento = await avanzarEstadoEvento(codigo, estadoDestino, req.user.rut, {
            fechaLimiteAbono
        });
        response.success(res, 200, `Estado del evento con código ${codigo} actualizado correctamente`, { evento });
    } catch (error) {
        next(error);
    }
};
