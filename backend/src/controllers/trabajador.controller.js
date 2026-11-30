import { response } from '../helpers/responses.js';
import {
    changeTrabajadorStatus,
    createTrabajador,
    getAllTrabajadoresByFilterStatus,
    getOpcionesTrabajador,
    getRankingTrabajadores,
    getTrabajadorByRut,
    updateTrabajador
} from '../services/trabajador.service.js';

export const getAllTrabajadoresByFilterStatusController = async (req, res, next) => {
    try {
        const { activo } = req.validatedQuery;
        const resultado = await getAllTrabajadoresByFilterStatus(activo);
        response.success(res, 200, `Busqueda de trabajadores ${activo ? 'activos' : 'inactivos'} exitosa`, resultado);
    } catch (error) {
        next(error);
    }
};

export const getOpcionesTrabajadorController = async (req, res, next) => {
    try {
        const resultado = await getOpcionesTrabajador();
        response.success(res, 200, 'Opciones de trabajador obtenidas correctamente', resultado);
    } catch (error) {
        next(error);
    }
};

export const getTrabajadorByRutController = async (req, res, next) => {
    try {
        const { rut } = req.validatedParams;
        const resultado = await getTrabajadorByRut(rut);
        response.success(res, 200, `Busqueda de trabajador ${rut} exitosa`, resultado);
    } catch (error) {
        next(error);
    }
};

export const createTrabajadorController = async (req, res, next) => {
    try {
        const { trabajador, persona } = req.body;
        const resultado = await createTrabajador(trabajador, persona);
        response.success(res, 201, `Trabajador ${trabajador.rut} creado exitosamente`, resultado);
    } catch (error) {
        next(error);
    }
};

export const updateTrabajadorController = async (req, res, next) => {
    try {
        const { rut } = req.validatedParams;
        const { trabajador, persona } = req.body;
        const resultado = await updateTrabajador(rut, trabajador, persona);
        response.success(res, 200, `Trabajador ${rut} actualizado exitosamente`, resultado);
    } catch (error) {
        next(error);
    }
};

export const changeTrabajadorStatusController = async (req, res, next) => {
    try {
        const { rut } = req.validatedParams;
        const { activo } = req.validatedQuery;
        await changeTrabajadorStatus(rut, activo);
        response.success(res, 200, `Estado del trabajador ${rut} actualizado a ${activo ? 'activo' : 'inactivo'} exitosamente`);
    } catch (error) {
        next(error);
    }
};

export const getRankingTrabajadoresController = async (req, res, next) => {
    try {
        const resultado = await getRankingTrabajadores(req.validatedQuery);
        response.success(res, 200, 'Ranking de trabajadores obtenido correctamente', resultado);
    } catch (error) {
        next(error);
    }
};