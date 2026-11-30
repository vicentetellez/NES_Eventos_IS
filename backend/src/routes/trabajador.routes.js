import { Router } from 'express';
import { validate } from '../middlewares/validate.middlewares.js';
import { authenticateJwt } from '../middlewares/authentication.middleware.js';
import {
    blockIfNotActive,
    blockIfPasswordChangeRequired,
    verifyRoles
} from '../middlewares/authorization.middleware.js';
import {
    changeTrabajadorStatusSchema,
    createTrabajadorSchema,
    getAllTrabajadoresByFilterStatusSchema,
    getRankingTrabajadoresSchema,
    rutTrabajadorSchema,
    updateTrabajadorSchema
} from '../schemas/trabajador.schema.js';
import {
    changeTrabajadorStatusController,
    createTrabajadorController,
    getAllTrabajadoresByFilterStatusController,
    getOpcionesTrabajadorController,
    getRankingTrabajadoresController,
    getTrabajadorByRutController,
    updateTrabajadorController
} from '../controllers/trabajador.controller.js';

const router = Router();

router.get('/ranking',
    authenticateJwt,
    blockIfPasswordChangeRequired,
    blockIfNotActive,
    verifyRoles('ADMIN', 'STAFF'),
    validate(getRankingTrabajadoresSchema, 'query'),
    getRankingTrabajadoresController);

router.get('/opciones',
    authenticateJwt,
    blockIfPasswordChangeRequired,
    blockIfNotActive,
    verifyRoles('ADMIN', 'GERENTE'),
    getOpcionesTrabajadorController);

router.get('/',
    authenticateJwt,
    blockIfPasswordChangeRequired,
    blockIfNotActive,
    verifyRoles('ADMIN', 'GERENTE'),
    validate(getAllTrabajadoresByFilterStatusSchema, 'query'),
    getAllTrabajadoresByFilterStatusController);

router.get('/:rut',
    authenticateJwt,
    blockIfPasswordChangeRequired,
    blockIfNotActive,
    verifyRoles('ADMIN', 'GERENTE'),
    validate(rutTrabajadorSchema, 'params'),
    getTrabajadorByRutController);

router.post('/',
    authenticateJwt,
    blockIfPasswordChangeRequired,
    blockIfNotActive,
    verifyRoles('ADMIN', 'GERENTE'),
    validate(createTrabajadorSchema, 'body'),
    createTrabajadorController);

router.patch('/:rut',
    authenticateJwt,
    blockIfPasswordChangeRequired,
    blockIfNotActive,
    verifyRoles('ADMIN', 'GERENTE'),
    validate(rutTrabajadorSchema, 'params'),
    validate(updateTrabajadorSchema, 'body'),
    updateTrabajadorController);

router.patch('/:rut/status',
    authenticateJwt,
    blockIfPasswordChangeRequired,
    blockIfNotActive,
    verifyRoles('ADMIN', 'GERENTE'),
    validate(rutTrabajadorSchema, 'params'),
    validate(changeTrabajadorStatusSchema, 'query'),
    changeTrabajadorStatusController);

export default router;
