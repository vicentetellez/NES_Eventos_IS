import { useEffect, useMemo, useState } from 'react';
import { ImagePlus, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  changeTrabajadorStatus,
  createTrabajador,
  getOpcionesTrabajador,
  getTrabajadoresByStatus,
  updateTrabajador,
} from '../services/trabajador.service.js';
import { useAuth } from '../context/AuthContext.jsx';
import imagenPorDefecto from '../assets/desconocido.jpg';

const IMAGE_SIZE = 256;
const inputClass = 'w-full rounded-lg border border-white/10 bg-[#0a0c10] px-3 py-2.5 text-sm text-[#f0ece4] outline-none transition placeholder:text-[#f0ece4]/30 focus:border-[#c9a84c] disabled:opacity-50';

const emptyForm = {
  rut: '',
  nombre: '',
  primerApellido: '',
  segundoApellido: '',
  fechaNacimiento: '',
  telefono: '',
  email: '',
  codigoComuna: '',
  esExterno: 'false',
  sueldo: '',
  aniosExperiencia: '',
  especialidades: [],
  imagen: null,
};

const normalize = (text) => String(text ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

const getFullName = (trabajador) => [trabajador.nombre, trabajador.primerApellido, trabajador.segundoApellido]
  .filter(Boolean)
  .join(' ');

function buildFormValues(trabajador) {
  if (!trabajador) return { ...emptyForm };
  return {
    rut: trabajador.rut,
    nombre: trabajador.nombre ?? '',
    primerApellido: trabajador.primerApellido ?? '',
    segundoApellido: trabajador.segundoApellido ?? '',
    fechaNacimiento: trabajador.fechaNacimiento ? trabajador.fechaNacimiento.slice(0, 10) : '',
    telefono: trabajador.telefono ?? '',
    email: trabajador.email ?? '',
    codigoComuna: String(trabajador.codigoComuna ?? ''),
    esExterno: String(trabajador.esExterno),
    sueldo: trabajador.sueldo ?? '',
    aniosExperiencia: trabajador.aniosExperiencia ?? '',
    especialidades: trabajador.especialidades.map(({ codigo }) => codigo),
    imagen: trabajador.imagen ?? null,
  };
}

function buildPayload(values, { editing, imageChanged }) {
  const esExterno = values.esExterno === 'true';
  const trabajador = {
    esExterno,
    sueldo: esExterno || values.sueldo === '' ? null : Number(values.sueldo),
    aniosExperiencia: values.aniosExperiencia === '' ? null : Number(values.aniosExperiencia),
    especialidades: values.especialidades,
  };
  if (!editing || imageChanged) trabajador.imagen = values.imagen;
  if (!editing && trabajador.imagen === null) delete trabajador.imagen;

  const persona = {
    nombre: values.nombre.trim(),
    primerApellido: values.primerApellido.trim(),
    telefono: values.telefono.trim(),
    email: values.email.trim(),
    codigoComuna: Number(values.codigoComuna),
  };
  if (values.segundoApellido.trim()) persona.segundoApellido = values.segundoApellido.trim();
  if (values.fechaNacimiento) persona.fechaNacimiento = values.fechaNacimiento;

  if (editing) return { trabajador, persona };
  return { trabajador: { rut: values.rut.trim(), ...trabajador }, persona };
}

// Recorta al centro y reduce la imagen para que el data URL sea liviano
async function resizeImage(file) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = IMAGE_SIZE;
  canvas.height = IMAGE_SIZE;
  canvas.getContext('2d').drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    IMAGE_SIZE,
    IMAGE_SIZE,
  );
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

export default function PanelTrabajadores() {
  const { user } = useAuth();
  const [recordsByStatus, setRecordsByStatus] = useState({ true: [], false: [] });
  const [options, setOptions] = useState({ especialidades: [], comunas: [] });
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showInactive, setShowInactive] = useState(false);
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formValues, setFormValues] = useState(emptyForm);
  const [imageChanged, setImageChanged] = useState(false);
  const [formError, setFormError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const canManage = user && ['GERENTE', 'ADMIN'].includes(user.rol);
  const activeRecords = recordsByStatus.true;
  const inactiveRecords = recordsByStatus.false;

  useEffect(() => {
    if (!canManage) return undefined;

    let active = true;
    Promise.all([getTrabajadoresByStatus(true), getTrabajadoresByStatus(false), getOpcionesTrabajador()])
      .then(([activeResult, inactiveResult, optionsResult]) => {
        if (!active) return;
        setRecordsByStatus({ true: activeResult, false: inactiveResult });
        setOptions(optionsResult);
        setError('');
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'No se pudieron cargar los trabajadores.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [canManage, reloadKey]);

  const visibleRecords = useMemo(() => {
    const terms = normalize(search).split(/\s+/).filter(Boolean);
    return (showInactive ? inactiveRecords : activeRecords).filter((trabajador) => {
      const searchable = normalize(`${getFullName(trabajador)} ${trabajador.rut}`);
      const matchesSearch = terms.every((term) => searchable.includes(term));
      const matchesSpecialty = !specialtyFilter
        || trabajador.especialidades.some(({ codigo }) => String(codigo) === specialtyFilter);
      return matchesSearch && matchesSpecialty;
    });
  }, [activeRecords, inactiveRecords, showInactive, search, specialtyFilter]);

  if (!canManage) {
    return (
      <main className="min-h-screen bg-[#0a0c10] p-6 text-[#f0ece4]">
        <section className="mx-auto max-w-xl rounded-xl border border-white/10 bg-[#131622] p-8 text-center">
          <h1 className="text-xl font-semibold">Acceso restringido</h1>
          <p className="mt-2 text-sm text-[#f0ece4]/50">
            Solo GERENTE y ADMIN pueden gestionar trabajadores.
          </p>
        </section>
      </main>
    );
  }

  const reload = () => {
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const openForm = (trabajador = null) => {
    setEditingItem(trabajador);
    setFormValues(buildFormValues(trabajador));
    setImageChanged(false);
    setFormError('');
    setError('');
    setNotice('');
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingItem(null);
  };

  const setField = (name, value) => setFormValues((values) => ({ ...values, [name]: value }));

  const toggleSpecialty = (codigo) => {
    setFormValues((values) => ({
      ...values,
      especialidades: values.especialidades.includes(codigo)
        ? values.especialidades.filter((item) => item !== codigo)
        : [...values.especialidades, codigo],
    }));
  };

  const handleImageChange = async (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('El archivo seleccionado debe ser una imagen.');
      return;
    }
    try {
      setField('imagen', await resizeImage(file));
      setImageChanged(true);
      setFormError('');
    } catch {
      setFormError('No se pudo procesar la imagen seleccionada.');
    }
  };

  const handleRemoveImage = () => {
    setField('imagen', null);
    setImageChanged(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setFormError('');
    if (formValues.especialidades.length === 0) {
      setFormError('Debe seleccionar al menos una especialidad.');
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload(formValues, { editing: Boolean(editingItem), imageChanged });
      if (editingItem) {
        await updateTrabajador(editingItem.rut, payload);
      } else {
        await createTrabajador(payload);
      }
      closeForm();
      setNotice(`Trabajador ${editingItem ? 'actualizado' : 'agregado'} correctamente.`);
      reload();
    } catch (saveError) {
      setFormError(saveError.message || 'No se pudo guardar el trabajador.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (trabajador) => {
    setError('');
    setNotice('');
    try {
      await changeTrabajadorStatus(trabajador.rut, !trabajador.activo);
      setNotice(`Trabajador ${trabajador.activo ? 'desactivado' : 'activado'} correctamente.`);
      reload();
    } catch (statusError) {
      setError(statusError.message || 'No se pudo cambiar el estado del trabajador.');
    }
  };

  return (
    <main className="min-h-screen bg-[#0a0c10] px-4 py-8 text-[#f0ece4] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 border-b border-white/10 pb-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-[#c9a84c]">
            Administración
          </p>
          <h1 className="text-2xl font-semibold sm:text-3xl">Gestión de trabajadores</h1>
          <p className="mt-2 text-sm text-[#f0ece4]/50">
            Administra los datos, las especialidades y la imagen del personal.
          </p>
        </header>

        <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Resumen de trabajadores">
          {[
            { label: 'Trabajadores', value: activeRecords.length + inactiveRecords.length, accent: false },
            { label: 'Activos', value: activeRecords.length, accent: true },
            { label: 'Desactivados', value: inactiveRecords.length, accent: false },
          ].map((stat) => (
            <article key={stat.label} className="rounded-xl border border-white/10 bg-[#131622] p-5">
              <p className="text-sm text-[#f0ece4]/50">{stat.label}</p>
              <p className={`mt-2 text-3xl font-semibold ${stat.accent ? 'text-[#c9a84c]' : 'text-[#f0ece4]'}`}>
                {stat.value}
              </p>
            </article>
          ))}
        </section>

        {error && (
          <p className="mb-5 rounded-lg border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="mb-5 rounded-lg border border-[#c9a84c]/20 bg-[#c9a84c]/10 px-4 py-3 text-sm text-[#f0ece4]" role="status">
            {notice}
          </p>
        )}

        <section className="overflow-hidden rounded-xl border border-white/10 bg-[#131622]">
          <div className="flex flex-col gap-3 border-b border-white/10 p-4 lg:flex-row lg:items-center lg:justify-between sm:px-5">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <label className="relative block w-full sm:max-w-xs">
                <span className="sr-only">Buscar por nombre</span>
                <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#f0ece4]/40" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar por nombre o RUT"
                  className={`${inputClass} pl-9`}
                />
              </label>
              <label className="block w-full sm:max-w-xs">
                <span className="sr-only">Filtrar por especialidad</span>
                <select
                  value={specialtyFilter}
                  onChange={(event) => setSpecialtyFilter(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Todas las especialidades</option>
                  {options.especialidades.map(({ codigo, nombre }) => (
                    <option key={codigo} value={codigo}>{nombre}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => setShowInactive((current) => !current)}
                className="rounded-lg border border-white/10 px-4 py-2.5 text-xs font-semibold text-[#f0ece4]/75 transition hover:border-[#c9a84c]/40 hover:text-[#c9a84c]"
              >
                Ver {showInactive ? 'activos' : 'desactivados'}
              </button>
              <span className="text-xs text-[#f0ece4]/40">
                {showInactive ? 'Trabajadores desactivados' : 'Trabajadores activos'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => openForm()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#c9a84c] px-4 py-2.5 text-xs font-bold text-[#0a0c10] transition hover:bg-[#d8b85d]"
            >
              <Plus size={16} aria-hidden="true" />
              Agregar trabajador
            </button>
          </div>

          {loading ? (
            <div className="px-5 py-14 text-center text-sm text-[#f0ece4]/50" role="status">
              Cargando trabajadores…
            </div>
          ) : visibleRecords.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <p className="font-medium text-[#f0ece4]/75">
                {search || specialtyFilter
                  ? 'Ningún trabajador coincide con la búsqueda.'
                  : `No hay trabajadores ${showInactive ? 'desactivados' : 'activos'}.`}
              </p>
              {!showInactive && !search && !specialtyFilter && (
                <p className="mt-2 text-sm text-[#f0ece4]/40">Puedes agregar uno con el botón superior.</p>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.07]">
              {visibleRecords.map((trabajador) => (
                <li key={trabajador.rut} className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="flex min-w-0 items-center gap-4">
                    <img
                      src={trabajador.imagen || imagenPorDefecto}
                      alt={`Foto de ${getFullName(trabajador)}`}
                      className="size-14 shrink-0 rounded-full border border-white/10 object-cover"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-[#f0ece4]">{getFullName(trabajador)}</h2>
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                          trabajador.activo
                            ? 'bg-emerald-400/10 text-emerald-300'
                            : 'bg-white/[0.07] text-[#f0ece4]/45'
                        }`}>
                          {trabajador.activo ? 'Activo' : 'Desactivado'}
                        </span>
                        <span className="rounded-full bg-[#c9a84c]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#c9a84c]">
                          {trabajador.esExterno ? 'Externo' : 'Interno'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#f0ece4]/45">
                        {[
                          trabajador.rut,
                          trabajador.email,
                          trabajador.telefono,
                          trabajador.aniosExperiencia != null ? `${trabajador.aniosExperiencia} años de experiencia` : null,
                        ].filter(Boolean).join(' · ')}
                      </p>
                      <p className="mt-1 text-sm text-[#f0ece4]/65">
                        {trabajador.especialidades.map(({ nombre }) => nombre).join(', ')}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => openForm(trabajador)}
                      aria-label={`Modificar ${getFullName(trabajador)}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-[#f0ece4]/70 transition hover:border-[#c9a84c]/40 hover:text-[#c9a84c]"
                    >
                      <Pencil size={16} aria-hidden="true" />
                      <span>Modificar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(trabajador)}
                      className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        trabajador.activo
                          ? 'border-red-400/20 text-red-200 hover:bg-red-400/10'
                          : 'border-[#c9a84c]/25 text-[#c9a84c] hover:bg-[#c9a84c]/10'
                      }`}
                    >
                      {trabajador.activo ? 'Desactivar' : 'Activar'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {formOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4" role="presentation">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="worker-form-title"
              className="my-auto w-full max-w-2xl rounded-2xl border border-white/10 bg-[#131622] p-6 shadow-2xl sm:p-8"
            >
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#c9a84c]">
                    {editingItem ? 'Modificar' : 'Nuevo registro'}
                  </p>
                  <h2 id="worker-form-title" className="text-xl font-semibold">
                    {editingItem ? 'Modificar trabajador' : 'Agregar trabajador'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeForm}
                  aria-label="Cerrar formulario"
                  className="rounded p-1 text-[#f0ece4]/50 hover:text-[#c9a84c]"
                >
                  <X size={22} aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-5">
                <div className="flex items-center gap-4">
                  <img
                    src={formValues.imagen || imagenPorDefecto}
                    alt="Vista previa de la imagen del trabajador"
                    className="size-20 shrink-0 rounded-full border border-white/10 object-cover"
                  />
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-[#f0ece4]/70 transition hover:border-[#c9a84c]/40 hover:text-[#c9a84c]">
                      <ImagePlus size={16} aria-hidden="true" />
                      Cambiar imagen
                      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageChange} className="sr-only" />
                    </label>
                    {formValues.imagen && (
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-[#f0ece4]/70 transition hover:border-red-400/30 hover:text-red-200"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        Quitar imagen
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-2 text-sm font-medium text-[#f0ece4]/75">
                    RUT *
                    <input
                      type="text"
                      value={formValues.rut}
                      onChange={(event) => setField('rut', event.target.value)}
                      required
                      disabled={Boolean(editingItem)}
                      placeholder="12345678-5"
                      maxLength={12}
                      className={inputClass}
                    />
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-[#f0ece4]/75">
                    Tipo de trabajador *
                    <select
                      value={formValues.esExterno}
                      onChange={(event) => setField('esExterno', event.target.value)}
                      className={inputClass}
                    >
                      <option value="false">Interno</option>
                      <option value="true">Externo</option>
                    </select>
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-[#f0ece4]/75">
                    Nombre *
                    <input type="text" value={formValues.nombre} onChange={(event) => setField('nombre', event.target.value)} required maxLength={200} className={inputClass} />
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-[#f0ece4]/75">
                    Primer apellido *
                    <input type="text" value={formValues.primerApellido} onChange={(event) => setField('primerApellido', event.target.value)} required maxLength={200} className={inputClass} />
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-[#f0ece4]/75">
                    Segundo apellido
                    <input type="text" value={formValues.segundoApellido} onChange={(event) => setField('segundoApellido', event.target.value)} maxLength={200} className={inputClass} />
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-[#f0ece4]/75">
                    Fecha de nacimiento
                    <input type="date" value={formValues.fechaNacimiento} onChange={(event) => setField('fechaNacimiento', event.target.value)} className={inputClass} />
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-[#f0ece4]/75">
                    Teléfono *
                    <input type="tel" value={formValues.telefono} onChange={(event) => setField('telefono', event.target.value)} required minLength={8} maxLength={15} pattern="[0-9]*" className={inputClass} />
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-[#f0ece4]/75">
                    Email *
                    <input type="email" value={formValues.email} onChange={(event) => setField('email', event.target.value)} required className={inputClass} />
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-[#f0ece4]/75 sm:col-span-2">
                    Comuna *
                    <select value={formValues.codigoComuna} onChange={(event) => setField('codigoComuna', event.target.value)} required className={inputClass}>
                      <option value="">Seleccionar comuna...</option>
                      {options.comunas.map(({ codigo, nombre, region }) => (
                        <option key={codigo} value={codigo}>{nombre} ({region})</option>
                      ))}
                    </select>
                  </label>
                  {formValues.esExterno === 'false' && (
                    <label className="block space-y-2 text-sm font-medium text-[#f0ece4]/75">
                      Sueldo
                      <input type="number" value={formValues.sueldo} onChange={(event) => setField('sueldo', event.target.value)} min="0" step="1" className={inputClass} />
                    </label>
                  )}
                  <label className="block space-y-2 text-sm font-medium text-[#f0ece4]/75">
                    Años de experiencia
                    <input type="number" value={formValues.aniosExperiencia} onChange={(event) => setField('aniosExperiencia', event.target.value)} min="0" max="80" step="1" className={inputClass} />
                  </label>
                </div>

                <fieldset>
                  <legend className="mb-2 text-sm font-medium text-[#f0ece4]/75">Especialidades *</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {options.especialidades.map(({ codigo, nombre }) => (
                      <label key={codigo} className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-[#f0ece4]/75 has-[:checked]:border-[#c9a84c]/50 has-[:checked]:text-[#c9a84c]">
                        <input
                          type="checkbox"
                          checked={formValues.especialidades.includes(codigo)}
                          onChange={() => toggleSpecialty(codigo)}
                          className="accent-[#c9a84c]"
                        />
                        {nombre}
                      </label>
                    ))}
                  </div>
                </fieldset>

                {formError && (
                  <p className="rounded-lg border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200" role="alert">
                    {formError}
                  </p>
                )}
                <div className="flex justify-end gap-3 border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-[#f0ece4]/65 hover:text-[#f0ece4]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#c9a84c] px-5 py-2.5 text-sm font-bold text-[#0a0c10] transition hover:bg-[#d8b85d] disabled:cursor-wait disabled:opacity-50"
                  >
                    {saving ? 'Guardando…' : editingItem ? 'Guardar cambios' : 'Agregar'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
