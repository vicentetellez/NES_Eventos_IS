import api from './root.service.js';

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message
  || error.response?.data?.detalles?.[0]?.mensaje
  || fallback;

export const getTrabajadoresByStatus = async (activo) => {
  try {
    const { data } = await api.get('/trabajador', { params: { activo } });
    return data.data.trabajadores;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Error al obtener los trabajadores'), { cause: error });
  }
};

export const getOpcionesTrabajador = async () => {
  try {
    const { data } = await api.get('/trabajador/opciones');
    return data.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Error al obtener las opciones de trabajador'), { cause: error });
  }
};

export const getTrabajadorByRut = async (rut) => {
  try {
    const { data } = await api.get(`/trabajador/${encodeURIComponent(rut)}`);
    return data.data.trabajador;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Error al obtener el trabajador'), { cause: error });
  }
};

export const createTrabajador = async ({ trabajador, persona }) => {
  try {
    const { data } = await api.post('/trabajador', { trabajador, persona });
    return data.data.trabajador;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Error al crear el trabajador'), { cause: error });
  }
};

export const updateTrabajador = async (rut, { trabajador, persona }) => {
  try {
    const { data } = await api.patch(`/trabajador/${encodeURIComponent(rut)}`, { trabajador, persona });
    return data.data.trabajador;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Error al actualizar el trabajador'), { cause: error });
  }
};

export const changeTrabajadorStatus = async (rut, activo) => {
  try {
    await api.patch(`/trabajador/${encodeURIComponent(rut)}/status`, {}, { params: { activo } });
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Error al cambiar el estado del trabajador'), { cause: error });
  }
};

export const getRankingTrabajadores = async (filtros = {}) => {
  try {
    const params = Object.fromEntries(
      Object.entries(filtros).filter(([, value]) => value !== ''),
    );
    const { data } = await api.get('/trabajador/ranking', { params });
    const resultado = data?.data;

    if (!Array.isArray(resultado?.trabajadores)) {
      throw new Error('El servidor no entregó el ranking de trabajadores.');
    }

    return resultado;
  } catch (error) {
    const mensaje = error.response?.data?.message
      || error.message
      || 'Error al obtener el ranking de trabajadores';
    throw new Error(mensaje, { cause: error });
  }
};
