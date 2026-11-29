import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { avanzarEstadoEvento } from '../services/evento.service.js';
import { descargarComprobante, rechazarComprobante } from '../services/comprobanteAbono.service.js';
import { listarPresupuestos } from '../services/presupuesto.service.js';
import { formatoCLP, formatoFecha, numeroEvento } from '../utils/presupuesto.js';

export default function ValidacionPresupuestos() {
  const [presupuestos, setPresupuestos] = useState([]);
  const [eventosPendientesPago, setEventosPendientesPago] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [confirmando, setConfirmando] = useState(null);
  const [eventoRechazo, setEventoRechazo] = useState(null);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [errorRechazo, setErrorRechazo] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const obtenerDatos = useCallback(async () => {
    const [pendientes, validados] = await Promise.all([
      listarPresupuestos('PENDIENTE_VALIDACION'),
      listarPresupuestos('VALIDADO'),
    ]);
    return {
      pendientes: pendientes.presupuestos,
      pendientesPago: validados.presupuestos.filter(
        (presupuesto) => ['PENDIENTE_PAGO_ABONO', 'PENDIENTE_PAGO_FINAL'].includes(presupuesto.evento.estado)
      ),
    };
  }, []);

  useEffect(() => {
    let activo = true;

    obtenerDatos()
      .then((datos) => {
        if (!activo) return;
        setPresupuestos(datos.pendientes);
        setEventosPendientesPago(datos.pendientesPago);
      })
      .catch((errorCarga) => {
        if (activo) setError(errorCarga.message);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [obtenerDatos]);

  const confirmarAbono = async (presupuesto) => {
    const esPagoFinal = presupuesto.evento.estado === 'PENDIENTE_PAGO_FINAL';
    const destino = esPagoFinal ? 'EN_PREPARACION' : 'ORGANIZANDO';
    setConfirmando(presupuesto.codigoEvento);
    setError('');
    setAviso('');
    try {
      await avanzarEstadoEvento(presupuesto.codigoEvento, { estadoDestino: destino });
      if (eventoRechazo === presupuesto.codigoEvento) {
        setEventoRechazo(null);
        setMotivoRechazo('');
        setErrorRechazo('');
      }
      const datos = await obtenerDatos();
      setPresupuestos(datos.pendientes);
      setEventosPendientesPago(datos.pendientesPago);
      setAviso(`Evento ${numeroEvento(presupuesto.evento.numeroVisible)} pasó a ${destino}.`);
    } catch (errorAccion) {
      setError(errorAccion.message);
    } finally {
      setConfirmando(null);
    }
  };

  const rechazarAbono = async (presupuesto) => {
    if (confirmando !== null) return;
    if (eventoRechazo !== presupuesto.codigoEvento) {
      setEventoRechazo(presupuesto.codigoEvento);
      setMotivoRechazo('');
      setErrorRechazo('');
      setError('');
      setAviso('');
      return;
    }
    const observacion = motivoRechazo.trim();
    if (observacion.length < 10 || observacion.length > 100) {
      setErrorRechazo('El motivo debe tener entre 10 y 100 caracteres.');
      return;
    }
    setConfirmando(presupuesto.codigoEvento);
    setError('');
    setErrorRechazo('');
    setAviso('');
    let rechazado = false;
    try {
      await rechazarComprobante(presupuesto.codigoEvento, observacion, presupuesto.evento.estado === 'PENDIENTE_PAGO_FINAL');
      rechazado = true;
      setEventoRechazo(null);
      setMotivoRechazo('');
      const datos = await obtenerDatos();
      setPresupuestos(datos.pendientes);
      setEventosPendientesPago(datos.pendientesPago);
      setAviso('Comprobante rechazado. El staff podrá subir uno nuevo.');
    } catch (errorAccion) {
      if (rechazado) {
        setError(`Comprobante rechazado, pero no se pudo actualizar la lista: ${errorAccion.message}`);
      } else {
        setErrorRechazo(errorAccion.message);
      }
    } finally {
      setConfirmando(null);
    }
  };

  const descargarAbono = async (presupuesto) => {
    setError('');
    try {
      await descargarComprobante(presupuesto.codigoEvento, presupuesto.evento.estado === 'PENDIENTE_PAGO_FINAL');
    } catch (errorAccion) {
      setError(errorAccion.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0c10] px-4 py-8 text-[#f0ece4] sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-7xl">
        <header className="mb-8 flex flex-col justify-between gap-5 border-b border-white/10 pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#c9a84c]">
              Gerencia
            </p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Validación de presupuestos</h1>
            <p className="mt-2 text-sm text-[#f0ece4]/50">
              Presupuestos enviados por el staff que esperan tu aprobación o rechazo.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#131622] px-5 py-3 sm:min-w-40">
            <strong className="block text-2xl font-semibold text-[#c9a84c]">{presupuestos.length}</strong>
            <span className="text-xs text-[#f0ece4]/50">pendientes</span>
          </div>
        </header>

        {error && (
          <div className="mb-6 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300" role="alert">
            {error}
          </div>
        )}
        {aviso && (
          <div className="mb-6 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300" role="status">
            {aviso}
          </div>
        )}

        {cargando ? (
          <p className="text-sm text-[#f0ece4]/50">Cargando presupuestos...</p>
        ) : presupuestos.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-[#131622] px-5 py-4 text-sm text-[#f0ece4]/50">
            No hay presupuestos pendientes de validación.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {presupuestos.map((presupuesto) => (
              <Link
                key={presupuesto.codigo}
                to={`/panel/presupuestos/${presupuesto.codigoEvento}`}
                className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#131622] p-6 transition hover:-translate-y-1 hover:border-[#c9a84c]/50 focus:outline-none focus:ring-2 focus:ring-[#c9a84c]"
              >
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#f0ece4]/50">
                    Evento {numeroEvento(presupuesto.evento.numeroVisible)}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold transition-colors group-hover:text-[#c9a84c]">
                    {presupuesto.evento.clienteNombre ?? 'Cliente'}
                  </h2>
                  <p className="mt-1 text-sm text-[#f0ece4]/50">
                    {formatoFecha(presupuesto.evento.fechaEvento)} · {presupuesto.evento.cantidadPersonas} invitados
                  </p>
                </div>
                <div className="mt-6 flex items-end justify-between">
                  <div>
                    <p className="text-xs text-[#f0ece4]/50">Total</p>
                    <p className="text-xl font-semibold text-[#c9a84c]">{formatoCLP(presupuesto.total)}</p>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#c9a84c]">
                    Revisar →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {!cargando && (
          <section className="mt-12">
            <div className="mb-4 border-b border-white/10 pb-4">
              <h2 className="text-lg font-semibold">
                Comprobantes de pago{' '}
                <span className="text-sm font-normal text-[#f0ece4]/50">({eventosPendientesPago.length})</span>
              </h2>
              <p className="mt-1 text-sm text-[#f0ece4]/50">
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#131622]">
              <table className="w-full min-w-[44rem] text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-[#f0ece4]/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Evento</th>
                    <th className="px-4 py-3 font-medium">Cliente</th>
                    <th className="px-4 py-3 font-medium">Fecha evento</th>
                    <th className="px-4 py-3 font-medium">Límite primer abono</th>
                    <th className="px-4 py-3 font-medium">Etapa de pago</th>
                    <th className="px-4 py-3 text-right font-medium">Monto</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {eventosPendientesPago.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-[#f0ece4]/50">
                        No hay eventos esperando comprobantes de pago.
                      </td>
                    </tr>
                  )}
                  {eventosPendientesPago.map((presupuesto) => (
                    <tr key={presupuesto.codigo} className="border-b border-white/5 last:border-0">
                      <td className="px-4 py-3">
                        <Link
                          to={`/panel/presupuestos/${presupuesto.codigoEvento}`}
                          className="text-[#c9a84c] hover:underline"
                        >
                          {numeroEvento(presupuesto.evento.numeroVisible)}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{presupuesto.evento.clienteNombre ?? '—'}</td>
                      <td className="px-4 py-3">{formatoFecha(presupuesto.evento.fechaEvento)}</td>
                      <td className="px-4 py-3">{formatoFecha(presupuesto.evento.fechaLimiteAbono)}</td>
                      <td className="px-4 py-3">{presupuesto.evento.estado === 'PENDIENTE_PAGO_FINAL' ? 'Pago final' : 'Primer abono'}</td>
                      <td className="px-4 py-3 text-right font-semibold text-[#c9a84c]">
                        {presupuesto.evento.montoAbono === null
                          ? '—'
                          : formatoCLP(presupuesto.evento.estado === 'PENDIENTE_PAGO_FINAL'
                            ? presupuesto.total - presupuesto.evento.montoAbono
                            : presupuesto.evento.montoAbono)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {(presupuesto.evento.estado === 'PENDIENTE_PAGO_FINAL'
                          ? presupuesto.evento.comprobantePagoFinal
                          : presupuesto.evento.comprobante)?.estado === 'PENDIENTE' ? (
                          <div className="flex flex-wrap justify-end gap-2">
                            <button type="button" onClick={() => descargarAbono(presupuesto)} className="text-[#c9a84c] hover:underline">
                              Descargar comprobante
                            </button>
                            <div className="flex items-start justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => rechazarAbono(presupuesto)}
                                disabled={confirmando !== null}
                                aria-expanded={eventoRechazo === presupuesto.codigoEvento}
                                aria-controls={eventoRechazo === presupuesto.codigoEvento ? `motivo-rechazo-${presupuesto.codigoEvento}` : undefined}
                                className="text-red-300 disabled:opacity-50"
                              >
                                {confirmando === presupuesto.codigoEvento && eventoRechazo === presupuesto.codigoEvento ? 'Procesando...' : 'Rechazar'}
                              </button>
                              {eventoRechazo === presupuesto.codigoEvento && (
                                <div id={`motivo-rechazo-${presupuesto.codigoEvento}`} className="w-56 text-left">
                                  <label className="grid gap-1 text-xs text-[#f0ece4]/65">
                                    Motivo del rechazo (10 a 100 caracteres)
                                    <textarea
                                      rows={2}
                                      maxLength={100}
                                      value={motivoRechazo}
                                      onChange={(event) => {
                                        setMotivoRechazo(event.target.value);
                                        setErrorRechazo('');
                                      }}
                                      disabled={confirmando !== null}
                                      className="w-full rounded-lg border border-white/10 bg-[#0a0c10] px-3 py-2 text-sm text-[#f0ece4] outline-none focus:border-[#c9a84c]"
                                    />
                                  </label>
                                  {errorRechazo && <p className="mt-1 text-xs text-red-300" role="alert">{errorRechazo}</p>}
                                  <button
                                    type="button"
                                    disabled={confirmando !== null}
                                    onClick={() => {
                                      setEventoRechazo(null);
                                      setMotivoRechazo('');
                                      setErrorRechazo('');
                                    }}
                                    className="mt-1 text-xs text-[#f0ece4]/65 hover:text-[#f0ece4] disabled:opacity-50"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => confirmarAbono(presupuesto)}
                              disabled={confirmando !== null}
                              className="h-9 rounded-lg bg-[#c9a84c] px-4 text-xs font-bold text-[#0a0c10] transition hover:bg-[#d8b85d] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {confirmando === presupuesto.codigoEvento && eventoRechazo !== presupuesto.codigoEvento
                                ? 'Procesando...'
                                : presupuesto.evento.estado === 'PENDIENTE_PAGO_FINAL' ? 'Aprobar y preparar' : 'Aprobar y organizar'}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#f0ece4]/50">
                            {(presupuesto.evento.estado === 'PENDIENTE_PAGO_FINAL'
                              ? presupuesto.evento.comprobantePagoFinal
                              : presupuesto.evento.comprobante)?.estado === 'RECHAZADO' ? 'Comprobante rechazado' : 'Esperando comprobante'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
