import { z } from 'zod';
import { rutSchema } from 'rut-kit/zod';
import { datosClienteNuevoCompletoSchema } from './cliente.schema.js';

const textoFiltroSchema = z.string().trim().min(1).max(100).optional();
const aniosExperienciaSchema = z.coerce.number().int().min(0).max(80).optional();

// La imagen viaja como data URL base64; el frontend la reduce antes de enviarla
const IMAGEN_MAX_LENGTH = 300000;
const imagenSchema = z.string()
    .max(IMAGEN_MAX_LENGTH, 'La imagen es demasiado pesada.')
    .regex(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/, 'La imagen debe ser PNG, JPEG o WEBP.');

const especialidadesSchema = z.array(z.number().int().positive(), {
    errorMap: () => ({ message: 'Las especialidades deben ser una lista de códigos válidos.' })
})
    .min(1, 'Debe indicar al menos una especialidad.')
    .max(50, 'No se pueden asignar más de 50 especialidades.')
    .refine((codigos) => new Set(codigos).size === codigos.length, {
        message: 'Las especialidades no pueden repetirse.'
    });

const datosTrabajadorSchema = z.object({
    esExterno: z.boolean(),
    sueldo: z.number().int().min(0).max(100000000).nullable(),
    aniosExperiencia: z.number().int().min(0).max(80).nullable(),
    imagen: imagenSchema.nullable(),
    especialidades: especialidadesSchema
});

export const rutTrabajadorSchema = z.object({
    rut: rutSchema
}).strict();

export const getAllTrabajadoresByFilterStatusSchema = z.object({
    activo: z
        .string({ required_error: 'El estado activo es obligatorio.' })
        .refine((value) => value === 'true' || value === 'false', {
            message: "El estado activo debe ser 'true' o 'false'."
        })
        .transform((value) => value === 'true')
}).strict();

export const createTrabajadorSchema = z.object({
    trabajador: datosTrabajadorSchema.partial({
        esExterno: true,
        sueldo: true,
        aniosExperiencia: true,
        imagen: true
    }).extend({ rut: rutSchema }).strict(),
    // Solo es obligatoria si la persona no existe aún en el sistema
    persona: datosClienteNuevoCompletoSchema.optional()
}).strict();

export const updateTrabajadorSchema = z.object({
    trabajador: datosTrabajadorSchema.partial().strict().optional(),
    persona: datosClienteNuevoCompletoSchema.partial().optional()
}).strict().refine(({ trabajador, persona }) => trabajador || persona, {
    message: 'Debe enviar datos del trabajador o de la persona para actualizar.'
});

export const changeTrabajadorStatusSchema = getAllTrabajadoresByFilterStatusSchema;

export const getRankingTrabajadoresSchema = z.object({
    nombre: textoFiltroSchema,
    especialidad: textoFiltroSchema,
    aniosExperienciaMin: aniosExperienciaSchema,
    aniosExperienciaMax: aniosExperienciaSchema
}).strict().superRefine((filtros, context) => {
    if (filtros.aniosExperienciaMin !== undefined
        && filtros.aniosExperienciaMax !== undefined
        && filtros.aniosExperienciaMin > filtros.aniosExperienciaMax) {
        context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['aniosExperienciaMin'],
            message: 'La experiencia mínima no puede superar la experiencia máxima.'
        });
    }
});