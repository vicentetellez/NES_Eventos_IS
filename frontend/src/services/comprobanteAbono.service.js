import api from './root.service.js';

const ejecutar = async (peticion, mensaje) => {
  try {
    const { data } = await peticion();
    return data.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || mensaje, { cause: error });
  }
};

const rutaComprobante = (codigoEvento, pagoFinal) =>
  `/evento/${codigoEvento}/${pagoFinal ? 'comprobante-pago-final' : 'comprobante-abono'}`;

export const subirComprobante = (codigoEvento, archivo, pagoFinal = false) => {
  const datos = new FormData();
  datos.append('comprobante', archivo);
  return ejecutar(
    () => api.post(rutaComprobante(codigoEvento, pagoFinal), datos, {
      headers: { 'Content-Type': undefined },
    }),
    'No se pudo subir el comprobante'
  );
};

export const rechazarComprobante = (codigoEvento, observacion, pagoFinal = false) =>
  ejecutar(
    () => api.patch(`${rutaComprobante(codigoEvento, pagoFinal)}/rechazar`, { observacion }),
    'No se pudo rechazar el comprobante'
  );

export const descargarComprobante = async (codigoEvento, pagoFinal = false) => {
  try {
    const respuesta = await api.get(`${rutaComprobante(codigoEvento, pagoFinal)}/archivo`, { responseType: 'blob' });
    const url = URL.createObjectURL(respuesta.data);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = respuesta.data.type === 'image/png' ? 'comprobante.png' : 'comprobante.pdf';
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    throw new Error('No se pudo descargar el comprobante', { cause: error });
  }
};
