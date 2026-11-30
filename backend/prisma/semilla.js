import prisma from '../src/config/prisma.js';
import argon2 from "argon2";
import { getRutCheckDigit } from 'rut-kit';
import { readFileSync } from 'node:fs';
import { ARGON2_TYPE, ARGON2_MEMORY_COST, ARGON2_TIME_COST, ARGON2_PARALLELISM } from '../src/config/configEnv.js';

// Imagen por defecto de los trabajadores: la misma que usa el frontend para "desconocido"
const IMAGEN_TRABAJADOR_DEFECTO = `data:image/jpeg;base64,${readFileSync(
    new URL('../../frontend/src/assets/desconocido.jpg', import.meta.url)
).toString('base64')}`;

async function asignarImagenPorDefectoTrabajadores(ruts) {
    await prisma.trabajador.updateMany({
        where: { rut: { in: ruts }, imagen: null },
        data: { imagen: IMAGEN_TRABAJADOR_DEFECTO }
    });
}

async function seedRegiones(){
    try {
        const countRegion = await prisma.region.count();
        if (countRegion === 0){
            const regiones = [
                { nombre: 'Región de Arica y Parinacota' },
                { nombre: 'Región de Tarapacá' },
                { nombre: 'Región de Antofagasta' },
                { nombre: 'Región de Atacama' },
                { nombre: 'Región de Coquimbo' },
                { nombre: 'Región de Valparaíso' },
                { nombre: 'Región del Libertador General Bernardo O\'Higgins' },
                { nombre: 'Región del Maule' },
                { nombre: 'Región de Ñuble' },
                { nombre: 'Región del Biobío' },
                { nombre: 'Región de la Araucanía' },
                { nombre: 'Región de los Ríos' },
                { nombre: 'Región de los Lagos' },
                { nombre: 'Región Aysén del General Carlos Ibáñez del Campo' },
                { nombre: 'Región de Magallanes y Antártica Chilena' },
                { nombre: 'Región Metropolitana de Santiago' }
            ];
            await prisma.region.createMany({ data: regiones });
            console.log('Regiones sembradas correctamente.');
        }
        else {
            console.log('Regiones ya existen en la base de datos.');
        }

    } catch (error) {
        console.error('Error al sembrar regiones:', error);
    }
}

async function seedComunas(){
    try {
        const countComuna = await prisma.comuna.count();
        if (countComuna === 0){
            const comunas = [
                { nombre: 'Arica', codigoRegion: 1 },
                { nombre: 'Camarones', codigoRegion: 1 },
                { nombre: 'Putre', codigoRegion: 1 },
                { nombre: 'General Lagos', codigoRegion: 1 },

                { nombre: 'Alto Hospicio', codigoRegion: 2 },
                { nombre: 'Iquique', codigoRegion: 2 },
                { nombre: 'Huara', codigoRegion: 2 },
                { nombre: 'Camiña', codigoRegion: 2 },
                { nombre: 'Colchane', codigoRegion: 2 },
                { nombre: 'Pica', codigoRegion: 2 },
                { nombre: 'Pozo Almonte', codigoRegion: 2 },

                { nombre: 'Tocopilla', codigoRegion: 3 },
                { nombre: 'María Elena', codigoRegion: 3 },
                { nombre: 'Calama', codigoRegion: 3 },
                { nombre: 'Ollagüe', codigoRegion: 3 },
                { nombre: 'San Pedro de Atacama', codigoRegion: 3 },
                { nombre: 'Antofagasta', codigoRegion: 3 },
                { nombre: 'Mejillones', codigoRegion: 3 },
                { nombre: 'Sierra Gorda', codigoRegion: 3 },
                { nombre: 'Taltal', codigoRegion: 3 },

                { nombre: 'Chañaral', codigoRegion: 4 },
                { nombre: 'Diego de Almagro', codigoRegion: 4 },
                { nombre: 'Copiapó', codigoRegion: 4 },
                { nombre: 'Caldera', codigoRegion: 4 },
                { nombre: 'Tierra Amarilla', codigoRegion: 4 },
                { nombre: 'Vallenar', codigoRegion: 4 },
                { nombre: 'Freirina', codigoRegion: 4 },
                { nombre: 'Huasco', codigoRegion: 4 },
                { nombre: 'Alto del Carmen', codigoRegion: 4 },

                { nombre: 'La Serena', codigoRegion: 5 },
                { nombre: 'La Higuera', codigoRegion: 5 },
                { nombre: 'Coquimbo', codigoRegion: 5 },
                { nombre: 'Andacollo', codigoRegion: 5 },
                { nombre: 'Vicuña', codigoRegion: 5 },
                { nombre: 'Paihuano', codigoRegion: 5 },
                { nombre: 'Ovalle', codigoRegion: 5 },
                { nombre: 'Río Hurtado', codigoRegion: 5 },
                { nombre: 'Monte Patria', codigoRegion: 5 },
                { nombre: 'Combarbalá', codigoRegion: 5 },
                { nombre: 'Punitaqui', codigoRegion: 5 },
                { nombre: 'Illapel', codigoRegion: 5 },
                { nombre: 'Salamanca', codigoRegion: 5 },
                { nombre: 'Los Vilos', codigoRegion: 5 },
                { nombre: 'Canela', codigoRegion: 5 },

                { nombre: 'La Ligua', codigoRegion: 6 },
                { nombre: 'Petorca', codigoRegion: 6 },
                { nombre: 'Cabildo', codigoRegion: 6 },
                { nombre: 'Zapallar', codigoRegion: 6 },
                { nombre: 'Papudo', codigoRegion: 6 },
                { nombre: 'Los Andes', codigoRegion: 6 },
                { nombre: 'San Esteban', codigoRegion: 6 },
                { nombre: 'Calle Larga', codigoRegion: 6 },
                { nombre: 'Rinconada', codigoRegion: 6 },
                { nombre: 'San Felipe', codigoRegion: 6 },
                { nombre: 'Putaendo', codigoRegion: 6 },
                { nombre: 'Santa María', codigoRegion: 6 },
                { nombre: 'Panquehue', codigoRegion: 6 },
                { nombre: 'Llaillay', codigoRegion: 6 },
                { nombre: 'Catemu', codigoRegion: 6 },
                { nombre: 'Quillota', codigoRegion: 6 },
                { nombre: 'La Cruz', codigoRegion: 6 },
                { nombre: 'Calera', codigoRegion: 6 },
                { nombre: 'Nogales', codigoRegion: 6 },
                { nombre: 'Hijuelas', codigoRegion: 6 },
                { nombre: 'Limache', codigoRegion: 6 },
                { nombre: 'Olmué', codigoRegion: 6 },
                { nombre: 'Valparaíso', codigoRegion: 6 },
                { nombre: 'Viña del Mar', codigoRegion: 6 },
                { nombre: 'Quintero', codigoRegion: 6 },
                { nombre: 'Puchuncaví', codigoRegion: 6 },
                { nombre: 'Quilpué', codigoRegion: 6 },
                { nombre: 'Villa Alemana', codigoRegion: 6 },
                { nombre: 'Casablanca', codigoRegion: 6 },
                { nombre: 'Concón', codigoRegion: 6 },
                { nombre: 'Juan Fernández', codigoRegion: 6 },
                { nombre: 'San Antonio', codigoRegion: 6 },
                { nombre: 'Cartagena', codigoRegion: 6 },
                { nombre: 'El Tabo', codigoRegion: 6 },
                { nombre: 'El Quisco', codigoRegion: 6 },
                { nombre: 'Algarrobo', codigoRegion: 6 },
                { nombre: 'Santo Domingo', codigoRegion: 6 },
                { nombre: 'Isla de Pascua', codigoRegion: 6 },

                { nombre: 'Rancagua', codigoRegion: 7 },
                { nombre: 'Graneros', codigoRegion: 7 },
                { nombre: 'Mostazal', codigoRegion: 7 },
                { nombre: 'Codegua', codigoRegion: 7 },
                { nombre: 'Machalí', codigoRegion: 7 },
                { nombre: 'Olivar', codigoRegion: 7 },
                { nombre: 'Requinoa', codigoRegion: 7 },
                { nombre: 'Rengo', codigoRegion: 7 },
                { nombre: 'Malloa', codigoRegion: 7 },
                { nombre: 'Quinta de Tilcoco', codigoRegion: 7 },
                { nombre: 'San Vicente', codigoRegion: 7 },
                { nombre: 'Pichidegua', codigoRegion: 7 },
                { nombre: 'Peumo', codigoRegion: 7 },
                { nombre: 'Coltauco', codigoRegion: 7 },
                { nombre: 'Coinco', codigoRegion: 7 },
                { nombre: 'Doñihue', codigoRegion: 7 },
                { nombre: 'Las Cabras', codigoRegion: 7 },
                { nombre: 'San Fernando', codigoRegion: 7 },
                { nombre: 'Chimbarongo', codigoRegion: 7 },
                { nombre: 'Placilla', codigoRegion: 7 },
                { nombre: 'Nancagua', codigoRegion: 7 },
                { nombre: 'Chépica', codigoRegion: 7 },
                { nombre: 'Santa Cruz', codigoRegion: 7 },
                { nombre: 'Lolol', codigoRegion: 7 },
                { nombre: 'Pumanque', codigoRegion: 7 },
                { nombre: 'Palmilla', codigoRegion: 7 },
                { nombre: 'Peralillo', codigoRegion: 7 },
                { nombre: 'Pichilemu', codigoRegion: 7 },
                { nombre: 'Navidad', codigoRegion: 7 },
                { nombre: 'Litueche', codigoRegion: 7 },
                { nombre: 'La Estrella', codigoRegion: 7 },
                { nombre: 'Marchihue', codigoRegion: 7 },
                { nombre: 'Paredones', codigoRegion: 7 },

                { nombre: 'Curicó', codigoRegion: 8 },
                { nombre: 'Teno', codigoRegion: 8 },
                { nombre: 'Romeral', codigoRegion: 8 },
                { nombre: 'Molina', codigoRegion: 8 },
                { nombre: 'Sagrada Familia', codigoRegion: 8 },
                { nombre: 'Hualañé', codigoRegion: 8 },
                { nombre: 'Licantén', codigoRegion: 8 },
                { nombre: 'Vichuquén', codigoRegion: 8 },
                { nombre: 'Rauco', codigoRegion: 8 },
                { nombre: 'Talca', codigoRegion: 8 },
                { nombre: 'Pelarco', codigoRegion: 8 },
                { nombre: 'Río Claro', codigoRegion: 8 },
                { nombre: 'San Clemente', codigoRegion: 8 },
                { nombre: 'Maule', codigoRegion: 8 },
                { nombre: 'San Rafael', codigoRegion: 8 },
                { nombre: 'Empedrado', codigoRegion: 8 },
                { nombre: 'Pencahue', codigoRegion: 8 },
                { nombre: 'Constitución', codigoRegion: 8 },
                { nombre: 'Curepto', codigoRegion: 8 },
                { nombre: 'Linares', codigoRegion: 8 },
                { nombre: 'Yerbas Buenas', codigoRegion: 8 },
                { nombre: 'Colbún', codigoRegion: 8 },
                { nombre: 'Longaví', codigoRegion: 8 },
                { nombre: 'Parral', codigoRegion: 8 },
                { nombre: 'Retiro', codigoRegion: 8 },
                { nombre: 'Villa Alegre', codigoRegion: 8 },
                { nombre: 'San Javier', codigoRegion: 8 },
                { nombre: 'Cauquenes', codigoRegion: 8 },
                { nombre: 'Pelluhue', codigoRegion: 8 },
                { nombre: 'Chanco', codigoRegion: 8 },

                { nombre: 'Bulnes', codigoRegion: 9 },
                { nombre: 'Chillán', codigoRegion: 9 },
                { nombre: 'Chillán Viejo', codigoRegion: 9 },
                { nombre: 'El Carmen', codigoRegion: 9 },
                { nombre: 'Pemuco', codigoRegion: 9 },
                { nombre: 'Pinto', codigoRegion: 9 },
                { nombre: 'Quillón', codigoRegion: 9 },
                { nombre: 'San Ignacio', codigoRegion: 9 },
                { nombre: 'Yungay', codigoRegion: 9 },
                { nombre: 'San Carlos', codigoRegion: 9 },
                { nombre: 'Coihueco', codigoRegion: 9 },
                { nombre: 'Ñiquén', codigoRegion: 9 },
                { nombre: 'San Fabián', codigoRegion: 9 },
                { nombre: 'San Nicolás', codigoRegion: 9 },
                { nombre: 'Quirihue', codigoRegion: 9 },
                { nombre: 'Cobquecura', codigoRegion: 9 },
                { nombre: 'Coelemu', codigoRegion: 9 },
                { nombre: 'Ninhue', codigoRegion: 9 },
                { nombre: 'Portezuelo', codigoRegion: 9 },
                { nombre: 'Ránquil', codigoRegion: 9 },
                { nombre: 'Trehuaco', codigoRegion: 9 },

                { nombre: 'Alto Biobío', codigoRegion: 10 },
                { nombre: 'Los Angeles', codigoRegion: 10 },
                { nombre: 'Cabrero', codigoRegion: 10 },
                { nombre: 'Tucapel', codigoRegion: 10 },
                { nombre: 'Antuco', codigoRegion: 10 },
                { nombre: 'Quilleco', codigoRegion: 10 },
                { nombre: 'Santa Bárbara', codigoRegion: 10 },
                { nombre: 'Quilaco', codigoRegion: 10 },
                { nombre: 'Mulchén', codigoRegion: 10 },
                { nombre: 'Negrete', codigoRegion: 10 },
                { nombre: 'Nacimiento', codigoRegion: 10 },
                { nombre: 'Laja', codigoRegion: 10 },
                { nombre: 'San Rosendo', codigoRegion: 10 },
                { nombre: 'Yumbel', codigoRegion: 10 },
                { nombre: 'Concepción', codigoRegion: 10 },
                { nombre: 'Talcahuano', codigoRegion: 10 },
                { nombre: 'Penco', codigoRegion: 10 },
                { nombre: 'Tomé', codigoRegion: 10 },
                { nombre: 'Florida', codigoRegion: 10 },
                { nombre: 'Hualpén', codigoRegion: 10 },
                { nombre: 'Hualqui', codigoRegion: 10 },
                { nombre: 'Santa Juana', codigoRegion: 10 },
                { nombre: 'Lota', codigoRegion: 10 },
                { nombre: 'Coronel', codigoRegion: 10 },
                { nombre: 'San Pedro de la Paz', codigoRegion: 10 },
                { nombre: 'Chiguayante', codigoRegion: 10 },
                { nombre: 'Lebu', codigoRegion: 10 },
                { nombre: 'Arauco', codigoRegion: 10 },
                { nombre: 'Curanilahue', codigoRegion: 10 },
                { nombre: 'Los Alamos', codigoRegion: 10 },
                { nombre: 'Cañete', codigoRegion: 10 },
                { nombre: 'Contulmo', codigoRegion: 10 },
                { nombre: 'Tirua', codigoRegion: 10 },

                { nombre: 'Angol', codigoRegion: 11 },
                { nombre: 'Renaico', codigoRegion: 11 },
                { nombre: 'Collipulli', codigoRegion: 11 },
                { nombre: 'Lonquimay', codigoRegion: 11 },
                { nombre: 'Curacautín', codigoRegion: 11 },
                { nombre: 'Ercilla', codigoRegion: 11 },
                { nombre: 'Victoria', codigoRegion: 11 },
                { nombre: 'Traiguén', codigoRegion: 11 },
                { nombre: 'Lumaco', codigoRegion: 11 },
                { nombre: 'Purén', codigoRegion: 11 },
                { nombre: 'Los Sauces', codigoRegion: 11 },
                { nombre: 'Temuco', codigoRegion: 11 },
                { nombre: 'Lautaro', codigoRegion: 11 },
                { nombre: 'Perquenco', codigoRegion: 11 },
                { nombre: 'Vilcún', codigoRegion: 11 },
                { nombre: 'Cholchol', codigoRegion: 11 },
                { nombre: 'Cunco', codigoRegion: 11 },
                { nombre: 'Melipeuco', codigoRegion: 11 },
                { nombre: 'Curarrehue', codigoRegion: 11 },
                { nombre: 'Pucón', codigoRegion: 11 },
                { nombre: 'Villarrica', codigoRegion: 11 },
                { nombre: 'Freire', codigoRegion: 11 },
                { nombre: 'Pitrufquén', codigoRegion: 11 },
                { nombre: 'Gorbea', codigoRegion: 11 },
                { nombre: 'Loncoche', codigoRegion: 11 },
                { nombre: 'Toltén', codigoRegion: 11 },
                { nombre: 'Teodoro Schmidt', codigoRegion: 11 },
                { nombre: 'Saavedra', codigoRegion: 11 },
                { nombre: 'Carahue', codigoRegion: 11 },
                { nombre: 'Nueva Imperial', codigoRegion: 11 },
                { nombre: 'Galvarino', codigoRegion: 11 },
                { nombre: 'Padre las Casas', codigoRegion: 11 },

                { nombre: 'Valdivia', codigoRegion: 12 },
                { nombre: 'Mariquina', codigoRegion: 12 },
                { nombre: 'Lanco', codigoRegion: 12 },
                { nombre: 'Máfil', codigoRegion: 12 },
                { nombre: 'Corral', codigoRegion: 12 },
                { nombre: 'Los Lagos', codigoRegion: 12 },
                { nombre: 'Panguipulli', codigoRegion: 12 },
                { nombre: 'Paillaco', codigoRegion: 12 },
                { nombre: 'La Unión', codigoRegion: 12 },
                { nombre: 'Futrono', codigoRegion: 12 },
                { nombre: 'Río Bueno', codigoRegion: 12 },
                { nombre: 'Lago Ranco', codigoRegion: 12 },

                { nombre: 'Osorno', codigoRegion: 13 },
                { nombre: 'San Pablo', codigoRegion: 13 },
                { nombre: 'Puyehue', codigoRegion: 13 },
                { nombre: 'Puerto Octay', codigoRegion: 13 },
                { nombre: 'Purranque', codigoRegion: 13 },
                { nombre: 'Río Negro', codigoRegion: 13 },
                { nombre: 'San Juan de la Costa', codigoRegion: 13 },
                { nombre: 'Puerto Montt', codigoRegion: 13 },
                { nombre: 'Puerto Varas', codigoRegion: 13 },
                { nombre: 'Cochamó', codigoRegion: 13 },
                { nombre: 'Calbuco', codigoRegion: 13 },
                { nombre: 'Maullín', codigoRegion: 13 },
                { nombre: 'Los Muermos', codigoRegion: 13 },
                { nombre: 'Fresia', codigoRegion: 13 },
                { nombre: 'Llanquihue', codigoRegion: 13 },
                { nombre: 'Frutillar', codigoRegion: 13 },
                { nombre: 'Castro', codigoRegion: 13 },
                { nombre: 'Ancud', codigoRegion: 13 },
                { nombre: 'Quemchi', codigoRegion: 13 },
                { nombre: 'Dalcahue', codigoRegion: 13 },
                { nombre: 'Curaco de Vélez', codigoRegion: 13 },
                { nombre: 'Quinchao', codigoRegion: 13 },
                { nombre: 'Puqueldón', codigoRegion: 13 },
                { nombre: 'Chonchi', codigoRegion: 13 },
                { nombre: 'Queilén', codigoRegion: 13 },
                { nombre: 'Quellón', codigoRegion: 13 },
                { nombre: 'Chaitén', codigoRegion: 13 },
                { nombre: 'Hualaihué', codigoRegion: 13 },
                { nombre: 'Futaleufú', codigoRegion: 13 },
                { nombre: 'Palena', codigoRegion: 13 },

                { nombre: 'Coyhaique', codigoRegion: 14 },
                { nombre: 'Lago Verde', codigoRegion: 14 },
                { nombre: 'Aysén', codigoRegion: 14 },
                { nombre: 'Cisnes', codigoRegion: 14 },
                { nombre: 'Guaitecas', codigoRegion: 14 },
                { nombre: 'Chile Chico', codigoRegion: 14 },
                { nombre: 'Río Ibánez', codigoRegion: 14 },
                { nombre: 'Cochrane', codigoRegion: 14 },
                { nombre: 'O\'Higgins', codigoRegion: 14 },
                { nombre: 'Tortel', codigoRegion: 14 },

                { nombre: 'Natales', codigoRegion: 15 },
                { nombre: 'Torres del Paine', codigoRegion: 15 },
                { nombre: 'Punta Arenas', codigoRegion: 15 },
                { nombre: 'Río Verde', codigoRegion: 15 },
                { nombre: 'Laguna Blanca', codigoRegion: 15 },
                { nombre: 'San Gregorio', codigoRegion: 15 },
                { nombre: 'Porvenir', codigoRegion: 15 },
                { nombre: 'Primavera', codigoRegion: 15 },
                { nombre: 'Timaukel', codigoRegion: 15 },
                { nombre: 'Cabo de Hornos', codigoRegion: 15 },
                { nombre: 'Antártica', codigoRegion: 15 },

                { nombre: 'Santiago', codigoRegion: 16 },
                { nombre: 'Independencia', codigoRegion: 16 },
                { nombre: 'Conchalí', codigoRegion: 16 },
                { nombre: 'Huechuraba', codigoRegion: 16 },
                { nombre: 'Recoleta', codigoRegion: 16 },
                { nombre: 'Providencia', codigoRegion: 16 },
                { nombre: 'Vitacura', codigoRegion: 16 },
                { nombre: 'Lo Barnechea', codigoRegion: 16 },
                { nombre: 'Las Condes', codigoRegion: 16 },
                { nombre: 'Ñuñoa', codigoRegion: 16 },
                { nombre: 'La Reina', codigoRegion: 16 },
                { nombre: 'Macul', codigoRegion: 16 },
                { nombre: 'Peñalolén', codigoRegion: 16 },
                { nombre: 'La Florida', codigoRegion: 16 },
                { nombre: 'San Joaquín', codigoRegion: 16 },
                { nombre: 'La Granja', codigoRegion: 16 },
                { nombre: 'La Pintana', codigoRegion: 16 },
                { nombre: 'San Ramón', codigoRegion: 16 },
                { nombre: 'San Miguel', codigoRegion: 16 },
                { nombre: 'La Cisterna', codigoRegion: 16 },
                { nombre: 'El Bosque', codigoRegion: 16 },
                { nombre: 'Pedro Aguirre Cerda', codigoRegion: 16 },
                { nombre: 'Lo Espejo', codigoRegion: 16 },
                { nombre: 'Estación Central', codigoRegion: 16 },
                { nombre: 'Cerrillos', codigoRegion: 16 },
                { nombre: 'Maipú', codigoRegion: 16 },
                { nombre: 'Quinta Normal', codigoRegion: 16 },
                { nombre: 'Lo Prado', codigoRegion: 16 },
                { nombre: 'Pudahuel', codigoRegion: 16 },
                { nombre: 'Cerro Navia', codigoRegion: 16 },
                { nombre: 'Renca', codigoRegion: 16 },
                { nombre: 'Quilicura', codigoRegion: 16 },
                { nombre: 'Colina', codigoRegion: 16 },
                { nombre: 'Lampa', codigoRegion: 16 },
                { nombre: 'Tiltil', codigoRegion: 16 },
                { nombre: 'Puente Alto', codigoRegion: 16 },
                { nombre: 'San José de Maipo', codigoRegion: 16 },
                { nombre: 'Pirque', codigoRegion: 16 },
                { nombre: 'San Bernardo', codigoRegion: 16 },
                { nombre: 'Buin', codigoRegion: 16 },
                { nombre: 'Paine', codigoRegion: 16 },
                { nombre: 'Calera de Tango', codigoRegion: 16 },
                { nombre: 'Melipilla', codigoRegion: 16 },
                { nombre: 'María Pinto', codigoRegion: 16 },
                { nombre: 'Curacaví', codigoRegion: 16 },
                { nombre: 'Alhué', codigoRegion: 16 },
                { nombre: 'San Pedro', codigoRegion: 16 },
                { nombre: 'Talagante', codigoRegion: 16 },
                { nombre: 'Peñaflor', codigoRegion: 16 },
                { nombre: 'Isla de Maipo', codigoRegion: 16 },
                { nombre: 'El Monte', codigoRegion: 16 },
                { nombre: 'Padre Hurtado', codigoRegion: 16 }
            ];
            await prisma.comuna.createMany({ data: comunas });
            console.log('Comunas sembradas correctamente.');
        }
        else {
            console.log('Comunas ya existen en la base de datos.');
        }
    } catch (error) {
        console.error('Error al sembrar comunas:', error);
    }
}

const personasTrabajadoresEvento = [
    { rut: '11223344-K', nombre: 'Pedro', primerApellido: 'García', segundoApellido: 'Fernández', fechaNacimiento: new Date('1985-03-03'), telefono: '112233445', email: 'pedro.garcia@example.com', codigoComuna: 181 },
    { rut: '66778899-4', nombre: 'Luis', primerApellido: 'Ramírez', segundoApellido: 'Soto', fechaNacimiento: new Date('1988-05-05'), telefono: '667788990', email: 'luis.ramirez@example.com', codigoComuna: 181 },
    { rut: '77889900-0', nombre: 'Carla', primerApellido: 'Muñoz', segundoApellido: 'Rojas', fechaNacimiento: new Date('1993-06-06'), telefono: '778899001', email: 'carla.munoz@example.com', codigoComuna: 181 }
];

async function seedPersonas(){
    try {
        const  countPersona = await prisma.persona.count();
        if(countPersona === 0){
            const personas = [
                { rut: '11111111-1', nombre: 'ADMIN', primerApellido: 'ADMIN', segundoApellido: 'ADMIN', fechaNacimiento: new Date('2000-01-01'), telefono: '000000000', email: 'default.user@example.com', codigoComuna: 295 },
                { rut: '12345678-5', nombre: 'Juan', primerApellido: 'Pérez', segundoApellido: 'Gómez', fechaNacimiento: new Date('1990-01-01'), telefono: '123456789', email: 'juan.perez@example.com', codigoComuna: 181 },
                { rut: '98765432-5', nombre: 'María', primerApellido: 'López', segundoApellido: 'Martínez', fechaNacimiento: new Date('1992-02-02'), telefono: '987654321', email: 'maria.lopez@example.com', codigoComuna: 181 },
                ...personasTrabajadoresEvento,
                { rut: '55667788-3', nombre: 'Ana', primerApellido: 'Torres', segundoApellido: 'Vega', fechaNacimiento: new Date('1995-04-04'), telefono: '556677889', email: 'ana.torres@example.com', codigoComuna: 181 },
                { rut: '15167826-2', nombre: 'Jorge', primerApellido: 'Hernández', segundoApellido: 'Cruz', fechaNacimiento: new Date('1991-07-07'), telefono: '889900112', email: 'jorge.hernandez@example.com', codigoComuna: 181 },
                { rut: '13166479-6', nombre: 'Lucía', primerApellido: 'Vargas', segundoApellido: 'Molina', fechaNacimiento: new Date('1994-08-08'), telefono: '990011223', email: 'lucia.vargas@example.com', codigoComuna: 181 },
                { rut: '16376527-6', nombre: 'Miguel', primerApellido: 'Castro', segundoApellido: 'Pérez', fechaNacimiento: new Date('1990-09-09'), telefono: '101112131', email: 'miguel.castro@example.com', codigoComuna: 181 },
                { rut: '20126066-3', nombre: 'Sofía', primerApellido: 'Rivas', segundoApellido: 'Lara', fechaNacimiento: new Date('1992-10-10'), telefono: '121314151', email: 'sofia.rivas@example.com', codigoComuna: 181 },
                { rut: '13073408-1', nombre: 'Valentina', primerApellido: 'Silva', segundoApellido: 'Morales', fechaNacimiento: new Date('1993-11-11'), telefono: '131415161', email: 'valentina.silva@example.com', codigoComuna: 181 },
                { rut: '29999999-8', nombre: 'Danilo', primerApellido: 'Fuentes', segundoApellido: 'Hidalgo', fechaNacimiento: new Date('1980-01-01'), telefono: '911111111', email: 'gerente@example.com', codigoComuna: 181 }
            ];  
            await prisma.persona.createMany({ data: personas });
            console.log('Personas sembradas correctamente.');
        }
        else {
            console.log('Personas ya existen en la base de datos.');
        }
    } catch (error) {
        console.error('Error al sembrar personas:', error);
    }
}

async function seedClientes(){
    try {
        const countCliente = await prisma.cliente.count();
        if(countCliente === 0){
            const clientes = [
                { rut: '12345678-5'},
                { rut: '98765432-5'},
                { rut: '15167826-2'},
                { rut: '13166479-6'},
                { rut: '16376527-6'},
                { rut: '20126066-3'},
                { rut: '13073408-1'},

            ];
            await prisma.cliente.createMany({ data: clientes });
            console.log('Clientes sembrados correctamente.');
        }
        else {
            console.log('Clientes ya existen en la base de datos.');
        }
    } catch (error) {
        console.error('Error al sembrar clientes:', error);
    }
}

async function seedTrabajadores(){
    try {
        const countTrabajador = await prisma.trabajador.count();
        if(countTrabajador === 0){
            const trabajadores = [
                { rut: '11223344-K', esExterno: false, sueldo: 900000, imagen: IMAGEN_TRABAJADOR_DEFECTO },
                { rut: '55667788-3', esExterno: true, imagen: IMAGEN_TRABAJADOR_DEFECTO }
            ];
            await prisma.trabajador.createMany({ data: trabajadores });
            console.log('Trabajadores sembrados correctamente.');
        }
        else {
            await asignarImagenPorDefectoTrabajadores(['11223344-K', '55667788-3']);
            console.log('Trabajadores ya existen en la base de datos.');
        }
    } catch (error) {
        console.error('Error al sembrar trabajadores:', error);
    }

    const ejemplos = [
        { nombre: 'Alba', apellido: 'Campos', especialidad: 'Garzon', esExterno: false },
        { nombre: 'Bruno', apellido: 'Reyes', especialidad: 'Garzon', esExterno: false },
        { nombre: 'Camila', apellido: 'Vidal', especialidad: 'Garzon', esExterno: false },
        { nombre: 'Diego', apellido: 'Bravo', especialidad: 'Garzon', esExterno: false },
        { nombre: 'Elena', apellido: 'Soto', especialidad: 'Garzon', esExterno: true },
        { nombre: 'Felipe', apellido: 'Lagos', especialidad: 'Garzon', esExterno: true },
        { nombre: 'Gabriela', apellido: 'Pinto', especialidad: 'Garzon', esExterno: true },
        { nombre: 'Hugo', apellido: 'Mora', especialidad: 'Garzon', esExterno: true },
        { nombre: 'Isabel', apellido: 'Rojas', especialidad: 'Tecnico de sonido', esExterno: false },
        { nombre: 'Javier', apellido: 'Silva', especialidad: 'Tecnico de sonido', esExterno: false },
        { nombre: 'Karina', apellido: 'Vega', especialidad: 'Tecnico de sonido', esExterno: true },
        { nombre: 'Leonardo', apellido: 'Cruz', especialidad: 'Tecnico de sonido', esExterno: true },
        { nombre: 'Marcela', apellido: 'Fuentes', especialidad: 'Iluminador', esExterno: false },
        { nombre: 'Nicolas', apellido: 'Vargas', especialidad: 'Iluminador', esExterno: false },
        { nombre: 'Olivia', apellido: 'Torres', especialidad: 'Electrico', esExterno: false },
        { nombre: 'Pablo', apellido: 'Castro', especialidad: 'Electrico', esExterno: false },
        { nombre: 'Rocio', apellido: 'Navarro', especialidad: 'Auxiliar', esExterno: false },
        { nombre: 'Samuel', apellido: 'Molina', especialidad: 'Auxiliar', esExterno: false },
        { nombre: 'Tamara', apellido: 'Diaz', especialidad: 'Personal de apoyo', esExterno: false },
        { nombre: 'Vicente', apellido: 'Flores', especialidad: 'Personal de apoyo', esExterno: false }
    ].map((ejemplo, indice) => {
        const numeroRut = String(30001001 + indice);
        return {
            ...ejemplo,
            rut: `${numeroRut}-${getRutCheckDigit(numeroRut)}`,
            email: `trabajador.ejemplo.${indice + 1}@example.com`
        };
    });

    await prisma.$transaction(async (tx) => {
        const especialidades = await tx.especialidad.findMany({
            where: { nombre: { in: [...new Set(ejemplos.map(({ especialidad }) => especialidad))] } },
            select: { codigo: true, nombre: true }
        });
        const codigosEspecialidad = new Map(especialidades.map(({ nombre, codigo }) => [nombre, codigo]));
        for (const { especialidad } of ejemplos) {
            if (!codigosEspecialidad.has(especialidad)) {
                throw new Error(`No se encontró la especialidad "${especialidad}" para los trabajadores de ejemplo`);
            }
        }

        const ruts = ejemplos.map(({ rut }) => rut);
        const personasExistentes = await tx.persona.findMany({
            where: { rut: { in: ruts } },
            select: { rut: true, email: true }
        });
        const personasPorRut = new Map(personasExistentes.map((persona) => [persona.rut, persona]));
        for (const ejemplo of ejemplos) {
            const persona = personasPorRut.get(ejemplo.rut);
            if (persona && persona.email !== ejemplo.email) {
                throw new Error(`El RUT ${ejemplo.rut} ya pertenece a otra persona`);
            }
        }

        await tx.persona.createMany({
            data: ejemplos.filter(({ rut }) => !personasPorRut.has(rut)).map((ejemplo) => ({
                rut: ejemplo.rut,
                nombre: ejemplo.nombre,
                primerApellido: ejemplo.apellido,
                telefono: '900000000',
                email: ejemplo.email,
                codigoComuna: 181
            }))
        });
        await tx.trabajador.createMany({
            data: ejemplos.map(({ rut, esExterno }) => ({
                rut,
                esExterno,
                sueldo: esExterno ? null : 900000,
                imagen: IMAGEN_TRABAJADOR_DEFECTO
            })),
            skipDuplicates: true
        });
        await tx.trabajadorTieneEspecialidad.createMany({
            data: ejemplos.map(({ rut, especialidad }) => ({
                rutTrabajador: rut,
                codigoEspecialidad: codigosEspecialidad.get(especialidad)
            })),
            skipDuplicates: true
        });
    });
    await asignarImagenPorDefectoTrabajadores(ejemplos.map(({ rut }) => rut));
    console.log('Trabajadores de ejemplo y sus especialidades sembrados correctamente.');
}

async function seedUsuarios(){
    try {
        const countUsuario = await prisma.usuario.count();
        if(countUsuario === 0){
            const usuarios = [
                { rut: '11111111-1', password: 'admin123', rol: 'ADMIN', ultimoAcceso: new Date(), debeCambiarPassword: false },
                { rut: '66778899-4', password: 'password123', rol: 'STAFF', ultimoAcceso: new Date(), debeCambiarPassword: false },
                { rut: '77889900-0', password: 'password123', rol: 'STAFF', ultimoAcceso: new Date(), debeCambiarPassword: true },
                { rut: '29999999-8', password: 'password123', rol: 'GERENTE', ultimoAcceso: new Date(), debeCambiarPassword: false }
            ];
            for (const usuario of usuarios) {
                const passwordHash = await argon2.hash(usuario.password, {
                    type: ARGON2_TYPE,
                    memoryCost: parseInt(ARGON2_MEMORY_COST),
                    timeCost: parseInt(ARGON2_TIME_COST),
                    parallelism: parseInt(ARGON2_PARALLELISM),
                });
                usuario.password = passwordHash;
            }
            await prisma.usuario.createMany({ data: usuarios });
            console.log('Usuarios sembrados correctamente.');
        } 
        else {
            console.log('Usuarios ya existen en la base de datos.');
        }
    } catch (error) {
        console.error('Error al sembrar usuarios:', error);
    }
}

async function seedTipoEventos(){
    try {
        const countTipoEvento = await prisma.tipoEvento.count();
        if(countTipoEvento === 0){
            const tiposEvento = [
                { nombre: 'Arriendo de Escenarios y Mobiliario', descripcion: 'Usted puede alquilar equipamiento y mobiliario para sus eventos (No incluye producción del evento)', tarifaHoraBaseReferencial: 0 },
                { nombre: 'Seminarios', descripcion: 'Eventos educativos o formativos que reúnen a un grupo de personas para tratar un tema específico', tarifaHoraBaseReferencial: 30000 },
                { nombre: 'Congresos', descripcion: 'Reuniones formales de profesionales de un mismo sector para discutir temas de interés común', tarifaHoraBaseReferencial: 30000 },
                { nombre: 'Licenciaturas', descripcion: 'Ceremonias de graduación de estudiantes', tarifaHoraBaseReferencial: 35000 },
                { nombre: 'Ceremonias Academicas', descripcion: 'Eventos formales relacionados con instituciones educativas', tarifaHoraBaseReferencial: 35000 },
                { nombre: 'Shows Artísticos', descripcion: 'Presentaciones en vivo de artistas y grupos musicales', tarifaHoraBaseReferencial: 60000 },
                { nombre: 'Conciertos', descripcion: 'Eventos musicales en vivo con gran afluencia de público', tarifaHoraBaseReferencial: 60000 },
                { nombre: 'Fiestas Empresariales', descripcion: 'Eventos corporativos para celebrar logros o motivar al personal', tarifaHoraBaseReferencial: 30000 },
                { nombre: 'Cenas de Gala', descripcion: 'Eventos formales con cena incluida', tarifaHoraBaseReferencial: 35000 },
                { nombre: 'Corporativos', descripcion: 'Eventos organizados por empresas para diversos fines', tarifaHoraBaseReferencial: 20000 },
                { nombre: 'Matrimonios', descripcion: 'Ceremonias y celebraciones de bodas', tarifaHoraBaseReferencial: 20000 },
                { nombre: 'Aniversarios', descripcion: 'Celebraciones de aniversarios personales o corporativos', tarifaHoraBaseReferencial: 20000 },
            ];
            await prisma.tipoEvento.createMany({ data: tiposEvento });
            console.log('Tipos de eventos sembrados correctamente.');
        }
        else {
            console.log('Tipos de eventos ya existen en la base de datos.');
        }
    } catch(error) {
        console.error('Error al sembrar tipos de eventos:', error);
    }
}

async function seedCentroEventos(){
    try {
        const countCentroEvento = await prisma.centroEvento.count();
        if(countCentroEvento === 0){
            const centrosEvento = [
                { nombre: 'Centro de Eventos la Cúpula', direccionExacta: 'Concepción', capacidadPersonas: 1000, horasMontajeDesmontaje: 4 },
                { nombre: 'Espacio Pérgola', direccionExacta: 'Concepción', capacidadPersonas: 500, horasMontajeDesmontaje: 3 },
                { nombre: 'Salón los Nogales', direccionExacta: 'Concepción', capacidadPersonas: 300, horasMontajeDesmontaje: 3 },
                { nombre: 'Centro Cultural el Parque', direccionExacta: 'Concepción', capacidadPersonas: 400, horasMontajeDesmontaje: 3 },
                { nombre: 'Bodega 15', direccionExacta: 'Concepción', capacidadPersonas: 800, horasMontajeDesmontaje: 4 },
                { nombre: 'Hotel Kennedy', direccionExacta: 'Concepción', capacidadPersonas: 250, horasMontajeDesmontaje: 2 },
                { nombre: 'Espacio Riesco', direccionExacta: 'Concepción', capacidadPersonas: 2000, horasMontajeDesmontaje: 4 }
            ];
            await prisma.centroEvento.createMany({ data: centrosEvento });
            console.log('Centros de eventos sembrados correctamente.');
        }
        else {
            console.log('Centros de eventos ya existen en la base de datos.');
        }
    } catch(error) {
        console.error('Error al sembrar centros de eventos:', error);
    }
}

async function seedBanqueteria(){
    try {
        const countBanqueteria = await prisma.banqueteria.count();
        if(countBanqueteria === 0){
            const banqueterias = [
                { nombre: 'Menú 3 tiempos', descripcion: 'Incluye entrada, plato principal y postre, alimentos conversables', precioPersonaReferencial: 27000 },
                { nombre: 'Coctel liviano', descripcion: 'Incluye una variedad de picoteos y aperitivos', precioPersonaReferencial: 10000 },
                { nombre: 'Coctel premium', descripcion: 'Picoteos fríos y calientes, mini brochetas, empanaditas gourmet y estación de tragos de autor', precioPersonaReferencial: 18000 },
                { nombre: 'Buffet criollo', descripcion: 'Estaciones de comida típica chilena: cazuelas, pastel de choclo, asado al palo y ensaladas de temporada', precioPersonaReferencial: 24000 },
                { nombre: 'Menú vegetariano / vegano', descripcion: 'Entrada, plato principal y postre 100% vegetales, con opciones sin gluten bajo solicitud', precioPersonaReferencial: 25000 },
                { nombre: 'Asado completo', descripcion: 'Cortes de vacuno, cerdo y pollo a la parrilla, choripanes de bienvenida, papas cocidas y ensaladas', precioPersonaReferencial: 29000 },
                { nombre: 'Coffee break', descripcion: 'Café, té, jugos naturales, kuchenes, mini sándwiches y fruta de estación', precioPersonaReferencial: 8000 },
                { nombre: 'Brunch dominical', descripcion: 'Mesa de panes amasados, huevos revueltos, repostería, frutas, yogurt y estación de café', precioPersonaReferencial: 15000 },
                { nombre: 'Menú infantil', descripcion: 'Nuggets, papas fritas, mini hamburguesas, brochetas de fruta y postres para los más pequeños', precioPersonaReferencial: 12000 },
                { nombre: 'Mesa dulce y postres', descripcion: 'Variedad de mini postres, mousse, cheesecakes, brownie bites y fuente de chocolate', precioPersonaReferencial: 9000 }
            ];
            await prisma.banqueteria.createMany({ data: banqueterias });
            console.log('Banqueteria sembrada correctamente.');
        }
        else {
            console.log('Banqueteria ya existe en la base de datos.');
        }
    } catch(error) {
        console.error('Error al sembrar banqueteria:', error);
    }
}

async function seedEventos(){
    try {
        const countEventos = await prisma.evento.count();
        if(countEventos === 0){
            const eventos = [
                {   codigoEvaluacion: 'EV-1A2B3C', 
                    estado: 'SOLICITADO', 
                    fechaEvento: new Date('2026-12-24'),
                    horaInicio: new Date('1970-01-01T10:00:00.000Z'), 
                    horasEvento: 8, 
                    horasMontajeDesmontaje: 3,
                    cantidadPersonas: 900,

                    codigoTipoEvento: 7,
                    codigoCentroEvento: 1,
                    rutCliente: '13073408-1',
                },
                {   codigoEvaluacion: 'EV-4D5E6F', 
                    estado: 'SOLICITADO', 
                    fechaEvento: new Date('2027-11-20'), 
                    horaInicio: new Date('1970-01-01T12:00:00.000Z'), 
                    horasEvento: 7, 
                    horasMontajeDesmontaje: 3,
                    cantidadPersonas: 400, 

                    codigoTipoEvento: 6,
                    codigoCentroEvento: 4,
                    rutCliente: '98765432-5',
                },
                {   codigoEvaluacion: 'EV-7G8H9I', 
                    estado: 'PENDIENTE_PAGO_ABONO', 
                    fechaEvento: new Date('2025-10-15'), 
                    horaInicio: new Date('1970-01-01T16:00:00.000Z'), 
                    horasEvento: 6,
                    horasMontajeDesmontaje: 2,
                    cantidadPersonas: 200, 

                    fechaPagoAbono: new Date('2025-09-15'),
                    rutUsuarioPagoAbono: '66778899-4',

                    codigoTipoEvento: 8,
                    codigoCentroEvento: 5,
                    rutCliente: '15167826-2',
                },
                {   codigoEvaluacion: 'EV-0J1K2L', 
                    estado: 'ORGANIZANDO', 
                    fechaEvento: new Date('2026-01-10'), 
                    horaInicio: new Date('1970-01-01T10:00:00.000Z'), 
                    horasEvento: 4, 
                    horasMontajeDesmontaje: 2,
                    cantidadPersonas: 100, 

                    fechaPagoAbono: new Date('2025-09-15'),
                    rutUsuarioPagoAbono: '77889900-0',

                    codigoTipoEvento: 7,
                    codigoCentroEvento: 3,
                    rutCliente: '13166479-6',
                },
                {   codigoEvaluacion: 'EV-3M4N5O', 
                    estado: 'PENDIENTE_PAGO_FINAL', 
                    fechaEvento: new Date('2026-02-20'), 
                    horaInicio: new Date('1970-01-01T15:00:00.000Z'), 
                    horasEvento: 5, 
                    horasMontajeDesmontaje: 2,
                    cantidadPersonas: 250, 

                    fechaPagoAbono: new Date('2025-09-15'),
                    rutUsuarioPagoAbono: '66778899-4',

                    codigoTipoEvento: 9,
                    codigoCentroEvento: 6,
                    rutCliente: '16376527-6',
                },
                {   codigoEvaluacion: 'EV-6P7Q8R', 
                    estado: 'EN_PREPARACION', 
                    fechaEvento: new Date('2025-09-05'), 
                    horaInicio: new Date('1970-01-01T13:00:00.000Z'), 
                    horasMontajeDesmontaje: 2,
                    horasEvento: 6, 
                    cantidadPersonas: 300, 

                    fechaPagoAbono: new Date('2025-09-15'),
                    rutUsuarioPagoAbono: '66778899-4',
                    fechaPagoFinal: new Date('2025-10-20'),
                    rutUsuarioPagoFinal: '77889900-0',

                    codigoTipoEvento: 8,
                    codigoCentroEvento: 5,
                    rutCliente: '20126066-3',
                },
                {   codigoEvaluacion: 'EV-9S0T1U', 
                    estado: 'FINALIZADO', 
                    fechaEvento: new Date('2025-12-12'), 
                    horaInicio: new Date('1970-01-01T12:00:00.000Z'), 
                    horasMontajeDesmontaje: 3,
                    horasEvento: 7, 
                    cantidadPersonas: 500, 

                    fechaPagoAbono: new Date('2025-09-15'),
                    rutUsuarioPagoAbono: '77889900-0',
                    fechaPagoFinal: new Date('2025-10-20'),
                    rutUsuarioPagoFinal: '66778899-4',

                    codigoTipoEvento: 9,
                    codigoCentroEvento: 6,
                    rutCliente: '12345678-5',
                }
            ];
            await prisma.evento.createMany({ data: eventos });
            console.log('Eventos sembrados correctamente.');
        }
        else {
            console.log('Eventos ya existen en la base de datos.');
        }
    } catch(error) {
        console.error('Error al sembrar eventos:', error);
    }
}
async function seedCatalogosPresupuesto(){
    const categorias = [
        { nombre: 'Audio' },
        { nombre: 'Iluminacion' },
        { nombre: 'Escenario' },
        { nombre: 'Estructuras' },
        { nombre: 'Energia' },
        { nombre: 'Mobiliario' },
        { nombre: 'Servicios sanitarios' },
        { nombre: 'Herramientas' }
    ];

    const categoriasCreadas = {};
    for (const categoria of categorias) {
        categoriasCreadas[categoria.nombre] = await prisma.categoria.upsert({
            where: { nombre: categoria.nombre },
            update: {},
            create: categoria
        });
    }

    const equipos = [
        { nombre: 'Juegos de escenarios modulares', categoria: 'Escenario', stockTotal: 2 },
        { nombre: 'Carpas y toldos', categoria: 'Estructuras', stockTotal: 3 },
        { nombre: 'Generadores eléctricos', categoria: 'Energia', stockTotal: 3 },
        { nombre: 'Sistemas de sonido completos', categoria: 'Audio', stockTotal: 2 },
        { nombre: 'Consolas digitales', categoria: 'Audio', stockTotal: 2 },
        { nombre: 'Unidades de microfonía', categoria: 'Audio', stockTotal: 12 },
        { nombre: 'Unidades de iluminación (cabezas móviles y PAR LED)', categoria: 'Iluminacion', stockTotal: 20 },
        { nombre: 'Pantallas LED', categoria: 'Iluminacion', stockTotal: 2 },
        { nombre: 'Mesas', categoria: 'Mobiliario', stockTotal: 50 },
        { nombre: 'Sillas', categoria: 'Mobiliario', stockTotal: 200 },
        { nombre: 'Taburetes', categoria: 'Mobiliario', stockTotal: 30 },
        { nombre: 'Proyectores', categoria: 'Iluminacion', stockTotal: 3 },
        { nombre: 'Baños químicos', categoria: 'Servicios sanitarios', stockTotal: 4 },
        { nombre: 'Kits de herramientas básicas', categoria: 'Herramientas', stockTotal: 3 }
    ];

    const equiposCreados = {};
    for (const equipo of equipos) {
        equiposCreados[equipo.nombre] = await prisma.equipo.upsert({
            where: { nombre: equipo.nombre },
            update: {
                esExterno: false,
                stockTotal: equipo.stockTotal,
                arriendoHoraReferencial: null,
                codigoCategoria: categoriasCreadas[equipo.categoria].codigo
            },
            create: {
                nombre: equipo.nombre,
                esExterno: false,
                stockTotal: equipo.stockTotal,
                stockNoDisponible: 0,
                arriendoHoraReferencial: null,
                codigoCategoria: categoriasCreadas[equipo.categoria].codigo
            }
        });
    }

    const equiposRetirados = [
        {
            nombreAnterior: 'Parlante activo',
            nombreNuevo: 'Sistemas de sonido completos',
            cantidadFija: 2,
            ratioInvitados: 0
        },
        {
            nombreAnterior: 'Consola de sonido',
            nombreNuevo: 'Consolas digitales',
            cantidadFija: 2,
            ratioInvitados: 0
        },
        {
            nombreAnterior: 'Pantalla LED',
            nombreNuevo: 'Pantallas LED',
            cantidadFija: 1,
            ratioInvitados: 0
        }
    ];
    for (const equipoRetirado of equiposRetirados) {
        const anterior = await prisma.equipo.findUnique({ where: { nombre: equipoRetirado.nombreAnterior } });
        if (!anterior) continue;

        const reemplazo = equiposCreados[equipoRetirado.nombreNuevo];
        const plantillasAnteriores = await prisma.plantilla.findMany({
            where: { codigoEquipo: anterior.codigo }
        });
        for (const plantilla of plantillasAnteriores) {
            const plantillaReemplazo = await prisma.plantilla.findFirst({
                where: {
                    codigoTipoEvento: plantilla.codigoTipoEvento,
                    codigoEquipo: reemplazo.codigo,
                    codigoEspecialidad: plantilla.codigoEspecialidad
                }
            });
            if (plantillaReemplazo) {
                await prisma.plantilla.delete({ where: { codigo: plantilla.codigo } });
            } else {
                await prisma.plantilla.update({
                    where: { codigo: plantilla.codigo },
                    data: {
                        codigoEquipo: reemplazo.codigo,
                        cantidadFija: equipoRetirado.cantidadFija,
                        ratioInvitados: equipoRetirado.ratioInvitados
                    }
                });
            }
        }

        const [asignaciones, detallesPresupuesto] = await Promise.all([
            prisma.eventoUtilizaEquipo.count({ where: { codigoEquipo: anterior.codigo } }),
            prisma.detallePresupuesto.count({ where: { codigoEquipo: anterior.codigo } })
        ]);
        if (asignaciones === 0 && detallesPresupuesto === 0) {
            await prisma.equipo.delete({ where: { codigo: anterior.codigo } });
        } else {
            await prisma.equipo.update({
                where: { codigo: anterior.codigo },
                data: {
                    nombre: `${equipoRetirado.nombreAnterior} (inventario anterior)`,
                    stockTotal: 0,
                    stockNoDisponible: 0,
                    arriendoHoraReferencial: null
                }
            });
        }
    }

    const especialidades = [
        { nombre: 'Tecnico de sonido', tarifaHoraReferencial: 15000 },
        { nombre: 'Garzon', tarifaHoraReferencial: 8000 },
        { nombre: 'Productor general', tarifaHoraReferencial: 22000 },
        { nombre: 'Iluminador', tarifaHoraReferencial: 0 },
        { nombre: 'Auxiliar', tarifaHoraReferencial: 0 },
        { nombre: 'Electrico', tarifaHoraReferencial: 0 },
        { nombre: 'Personal de apoyo', tarifaHoraReferencial: 0 }
    ];

    const especialidadesCreadas = {};
    for (const especialidad of especialidades) {
        especialidadesCreadas[especialidad.nombre] = await prisma.especialidad.upsert({
            where: { nombre: especialidad.nombre },
            update: {},
            create: especialidad
        });
    }

    const tiposEvento = {};
    for (const nombre of ['Conciertos', 'Matrimonios', 'Seminarios']) {
        tiposEvento[nombre] = await prisma.tipoEvento.findUnique({ where: { nombre } });
    }

    const plantillas = [
        { tipo: 'Conciertos', equipo: 'Sistemas de sonido completos', cantidadFija: 2, ratioInvitados: 0 },
        { tipo: 'Conciertos', especialidad: 'Tecnico de sonido', cantidadFija: 1, ratioInvitados: 0 },
        { tipo: 'Matrimonios', equipo: 'Sistemas de sonido completos', cantidadFija: 1, ratioInvitados: 0 },
        { tipo: 'Matrimonios', especialidad: 'Garzon', cantidadFija: 8, ratioInvitados: 0 },
        { tipo: 'Seminarios', equipo: 'Pantallas LED', cantidadFija: 1, ratioInvitados: 0 },
        { tipo: 'Seminarios', especialidad: 'Tecnico de sonido', cantidadFija: 1, ratioInvitados: 0 }
    ];

    for (const plantilla of plantillas) {
        const tipoEvento = tiposEvento[plantilla.tipo];
        if (!tipoEvento) continue;

        const codigoEquipo = plantilla.equipo ? equiposCreados[plantilla.equipo].codigo : null;
        const codigoEspecialidad = plantilla.especialidad ? especialidadesCreadas[plantilla.especialidad].codigo : null;
        const existingPlantilla = await prisma.plantilla.findFirst({
            where: { codigoTipoEvento: tipoEvento.codigo, codigoEquipo, codigoEspecialidad }
        });

        if (!existingPlantilla) {
            await prisma.plantilla.create({
                data: {
                    codigoTipoEvento: tipoEvento.codigo,
                    codigoEquipo,
                    codigoEspecialidad,
                    cantidadFija: plantilla.cantidadFija,
                    ratioInvitados: plantilla.ratioInvitados
                }
            });
        }
    }

    console.log('Inventario de equipos y plantillas sembrado correctamente.');
}

const trabajadoresEvento = [
    { rut: '11223344-K', especialidades: ['Tecnico de sonido', 'Electrico'] },
    { rut: '66778899-4', especialidades: ['Iluminador', 'Conductor'] },
    { rut: '77889900-0', especialidades: ['Garzon', 'Personal de apoyo'] }
];

async function seedEspecialidadesTrabajadoresEvento() {
    for (const { rut, especialidades } of trabajadoresEvento) {
        const persona = personasTrabajadoresEvento.find(persona => persona.rut === rut);
        if (!persona) throw new Error(`No hay datos de persona para el trabajador ${rut}`);

        await prisma.persona.upsert({ where: { rut }, update: {}, create: persona });
        const trabajador = await prisma.trabajador.upsert({
            where: { rut },
            update: {},
            create: { rut, esExterno: false, sueldo: 900000, imagen: IMAGEN_TRABAJADOR_DEFECTO }
        });
        if (!trabajador.activo || trabajador.esExterno) {
            throw new Error(`El trabajador de prueba ${rut} debe estar activo y ser interno`);
        }

        for (const nombre of especialidades) {
            const especialidad = await prisma.especialidad.findUnique({ where: { nombre } });
            if (!especialidad) throw new Error(`No se encontró la especialidad "${nombre}"`);

            await prisma.trabajadorTieneEspecialidad.upsert({
                where: { rutTrabajador_codigoEspecialidad: { rutTrabajador: rut, codigoEspecialidad: especialidad.codigo } },
                update: {},
                create: { rutTrabajador: rut, codigoEspecialidad: especialidad.codigo }
            });
        }
    }
    await asignarImagenPorDefectoTrabajadores(trabajadoresEvento.map(({ rut }) => rut));
}

async function seedParticipacionesEventos() {
    const asignaciones = [
        { codigoEvaluacion: 'EV-9S0T1U', estado: 'FINALIZADO', especialidades: ['Iluminador', 'Garzon'] },
        { codigoEvaluacion: 'EV-3M4N5O', estado: 'PENDIENTE_PAGO_FINAL', especialidades: ['Tecnico de sonido', 'Conductor'] },
        { codigoEvaluacion: 'EV-6P7Q8R', estado: 'EN_PREPARACION', especialidades: ['Electrico', 'Personal de apoyo'] }
    ];

    for (const asignacion of asignaciones) {
        const evento = await prisma.evento.findUnique({
            where: { codigoEvaluacion: asignacion.codigoEvaluacion }
        });
        if (!evento || evento.estado !== asignacion.estado) continue;

        const minutosTrabajador = (
            evento.horasEvento + (evento.horasMontajeDesmontaje ?? 0)
        ) * 60;

        for (const nombreEspecialidad of asignacion.especialidades) {
            const especialidad = await prisma.especialidad.findUnique({
                where: { nombre: nombreEspecialidad }
            });
            if (!especialidad) {
                throw new Error(`No se encontró la especialidad "${nombreEspecialidad}"`);
            }

            const trabajador = trabajadoresEvento.find(trabajador => trabajador.especialidades.includes(nombreEspecialidad));
            if (!trabajador) {
                throw new Error(`No hay un trabajador de prueba para "${nombreEspecialidad}"`);
            }

            const participacionExistente = await prisma.trabajadorParticipaEvento.findFirst({
                where: { rutTrabajador: trabajador.rut, codigoEvento: evento.codigo }
            });
            if (participacionExistente && participacionExistente.codigoEspecialidad !== especialidad.codigo) {
                throw new Error(`El trabajador ${trabajador.rut} ya está asignado al evento ${evento.codigo} con otra especialidad`);
            }

            await prisma.trabajadorParticipaEvento.upsert({
                where: {
                    rutTrabajador_codigoEspecialidad_codigoEvento: {
                        rutTrabajador: trabajador.rut,
                        codigoEspecialidad: especialidad.codigo,
                        codigoEvento: evento.codigo
                    }
                },
                update: { minutosTrabajador, tarifaHoraAcordada: 0 },
                create: {
                    rutTrabajador: trabajador.rut,
                    codigoEspecialidad: especialidad.codigo,
                    codigoEvento: evento.codigo,
                    minutosTrabajador,
                    tarifaHoraAcordada: 0
                }
            });
        }
    }
    console.log('Participaciones de trabajadores de eventos de prueba sembradas correctamente.');
}






async function main(){
    console.log('Sembrando la base de datos...');
    await seedRegiones();
    await seedComunas();
    await seedPersonas();
    await seedClientes();
    await seedUsuarios();
    await seedTipoEventos();
    await seedCentroEventos();
    await seedBanqueteria();
    await seedEventos();
    await seedCatalogosPresupuesto();
    await seedTrabajadores();
    await seedEspecialidadesTrabajadoresEvento();
    await seedParticipacionesEventos();
}

main()
    .catch(e => {
        console.error('Error al sembrar la base de datos:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });