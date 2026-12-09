import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Space, SpaceType } from '../../types';
import {
  Layers,
  Plus,
  Edit2,
  AlertCircle,
  CheckCircle2,
  Users,
  MapPin,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  X,
  Save,
} from 'lucide-react';
import { subirAlInicio } from '../../lib/ruta';
import { Resultado, useConfirmar } from '../ui/Dialogo';

export const SpacesManager: React.FC = () => {
  const { spaces, updateSpace, addSpace, extras } = useApp();

  const [editingSpace, setEditingSpace] = useState<Space | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [errorEspacio, setErrorEspacio] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  // Form state for editing or creating
  const [formData, setFormData] = useState<Omit<Space, 'id'>>({
    name: '',
    code: '',
    type: 'basic',
    typeLabel: 'Sala Básica',
    capacity: 4,
    hourlyRate: 300,
    features: ['WiFi 6', 'Smart TV 55"'],
    status: 'active',
    floor: 'Nivel 2',
    description: '',
    imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&auto=format&fit=crop&q=80',
  });

  const [featuresInput, setFeaturesInput] = useState('');

  const handleOpenEdit = (space: Space) => {
    setErrorEspacio(null);
    setEditingSpace(space);
    setIsCreatingNew(false);
    setFormData({
      name: space.name,
      code: space.code,
      type: space.type,
      typeLabel: space.typeLabel,
      capacity: space.capacity,
      hourlyRate: space.hourlyRate,
      features: space.features,
      status: space.status,
      floor: space.floor,
      description: space.description,
      imageUrl: space.imageUrl,
    });
    setFeaturesInput(space.features.join(', '));
  };

  const handleOpenCreate = () => {
    setErrorEspacio(null);
    setEditingSpace(null);
    setIsCreatingNew(true);
    setFormData({
      name: '',
      code: `KH-SP-0${spaces.length + 1}`,
      type: 'basic',
      typeLabel: 'Sala Básica',
      capacity: 6,
      hourlyRate: 350,
      features: ['WiFi 6', 'Pizarrón de cristal', 'Smart TV 4K'],
      status: 'active',
      floor: 'Nivel 2',
      description: 'Espacio de trabajo moderno con iluminación natural y acústica controlada.',
      imageUrl: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=600&auto=format&fit=crop&q=80',
    });
    setFeaturesInput('WiFi 6, Pizarrón de cristal, Smart TV 4K');
  };

  const { confirmar, dialogo } = useConfirmar();

  const handleToggleStatus = async (space: Space) => {
    const newStatus = space.status === 'active' ? 'maintenance' : 'active';
    const acepto = await confirmar({
      titulo: newStatus === 'maintenance' ? '¿Poner en mantenimiento?' : '¿Reactivar el espacio?',
      texto: newStatus === 'maintenance'
        ? `Nadie podrá reservar ${space.name} mientras esté en mantenimiento.`
        : `${space.name} volverá a estar disponible para reservar.`,
      accion: newStatus === 'maintenance' ? 'Bloquear espacio' : 'Reactivar',
      peligro: newStatus === 'maintenance',
    });
    if (!acepto) return;
    setErrorEspacio(null);
    const resultado = await updateSpace({ ...space, status: newStatus });
    if (!resultado.success) {
      setErrorEspacio(resultado.error ?? 'No se pudo actualizar el espacio.');
      return;
    }
    setSuccessToast(`El espacio "${space.name}" ahora está en: ${newStatus === 'maintenance' ? 'Mantenimiento (bloqueado)' : 'Activo (disponible 24/7)'}`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedFeatures = featuresInput
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);

    setErrorEspacio(null);
    setGuardando(true);
    const resultado = isCreatingNew
      ? await addSpace({ ...formData, features: parsedFeatures })
      : await updateSpace({ ...(editingSpace as Space), ...formData, features: parsedFeatures });
    setGuardando(false);

    if (!resultado.success) {
      setErrorEspacio(resultado.error ?? 'No se pudo guardar el espacio.');
      return;
    }
    subirAlInicio();
    setSuccessToast(`Espacio "${formData.name}" ${isCreatingNew ? 'creado' : 'actualizado'} con éxito.`);
    setEditingSpace(null);
    setIsCreatingNew(false);
  };

  return (
    <div className="space-y-6">
      {dialogo}
      {successToast && (
        <Resultado tipo="ok" titulo="Espacio actualizado" texto={successToast} onCerrar={() => setSuccessToast(null)} />
      )}
      {errorEspacio && !editingSpace && !isCreatingNew && (
        <Resultado tipo="error" titulo="No se pudo guardar" texto={errorEspacio} onCerrar={() => setErrorEspacio(null)} />
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[var(--hairline-strong)]">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">
            Gestión de Espacios, Salas y Tarifas
          </h2>
          <p className="text-xs text-[var(--ink-3)] mt-1">
            Administra capacidades, tarifas por hora base, amenidades y desactiva salas por mantenimiento.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 rounded-lg bg-[var(--ink)] text-white font-semibold text-xs hover:bg-slate-800 transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Dar de Alta Nuevo Espacio</span>
        </button>
      </div>

      {/* Spaces Table / List */}
      <div className="bg-white rounded-xl border border-[var(--hairline-strong)] overflow-hidden shadow-xs">
        <div className="p-4 border-b border-[var(--hairline-strong)] flex items-center justify-between">
          <h3 className="font-bold text-sm text-[var(--ink)]">Catálogo Oficial de Espacios ({spaces.length})</h3>
          <span className="text-xs text-slate-500">
            Los cambios se reflejan inmediatamente en el motor de reservas
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--paper)] border-b border-[var(--hairline-strong)] text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Espacio / Imagen</th>
                <th className="py-3 px-4">Tipo</th>
                <th className="py-3 px-4">Ubicación</th>
                <th className="py-3 px-4">Capacidad</th>
                <th className="py-3 px-4">Tarifa Base</th>
                <th className="py-3 px-4 text-center">Estado Operativo</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-strong)]">
              {spaces.map((space) => {
                const isMaintenance = space.status === 'maintenance';
                return (
                  <tr key={space.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={space.imageUrl}
                          alt={space.name}
                          className="w-12 h-10 rounded-md object-cover border border-slate-200 shrink-0"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{space.name}</p>
                          <span className="font-mono text-[11px] text-[var(--accent-strong)] font-semibold">
                            {space.code}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700 capitalize">
                      {space.typeLabel}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {space.floor}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-slate-800">
                      {space.capacity} {space.capacity === 1 ? 'persona' : 'personas'}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-[var(--ink)]">
                      ${space.hourlyRate} <span className="text-[11px] text-slate-400 font-normal">MXN/h</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(space)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                          isMaintenance
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                        title="Haz clic para alternar entre Activo y Mantenimiento"
                      >
                        {isMaintenance ? (
                          <>
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Mantenimiento</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Activo 24/7</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(space)}
                        className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Editar</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Extras Catalog Preview */}
      <div className="bg-white rounded-xl border border-[var(--hairline-strong)] p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h3 className="font-bold text-sm text-[var(--ink)]">
              Catálogo de Servicios Adicionales & Extras
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Costo por reserva o por hora.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
            {extras.length} extras activos
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {extras.map((ex) => (
            <div key={ex.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs flex justify-between items-start">
              <div>
                <p className="font-bold text-slate-900">{ex.name}</p>
                <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{ex.description}</p>
                <span className="inline-block mt-1 text-[11px] font-semibold uppercase px-1.5 py-0.2 bg-white rounded border text-slate-600">
                  {ex.chargeType === 'per_hour' ? 'Cobro por hora' : 'Cobro por reserva'}
                </span>
              </div>
              <p className="font-mono font-bold text-slate-900 shrink-0">
                ${ex.unitCost} MXN
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Edit / Create Space Modal */}
      {(editingSpace || isCreatingNew) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="jp-book" role="dialog" aria-modal="true" aria-label="Datos del espacio">
            <header className="jp-book-hero">
              <img src={formData.imageUrl} alt="" />
              <button
                type="button"
                className="jp-book-close"
                aria-label="Cerrar"
                onClick={() => {
                  setEditingSpace(null);
                  setIsCreatingNew(false);
                }}
              >
                <X />
              </button>
              <div>
                <h3>{formData.name || (isCreatingNew ? 'Nuevo espacio' : editingSpace?.name)}</h3>
                <p>
                  <span><Users /> {formData.capacity}</span>
                  <span><MapPin /> {formData.floor}</span>
                  <span className="jp-book-rate">${formData.hourlyRate} MXN/hr</span>
                </p>
              </div>
            </header>

            <form onSubmit={handleSave} className="jp-book-body jp-book-form">
              {errorEspacio && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorEspacio}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nombre del Espacio</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Código Identificador</label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 font-mono text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tipo</label>
                  <select
                    value={formData.type}
                    onChange={(e) => {
                      const t = e.target.value as SpaceType;
                      const labels: Record<SpaceType, string> = {
                        basic: 'Sala Básica',
                        medium: 'Sala Mediana',
                        premium: 'Boardroom Premium',
                        individual: 'Cabina Individual',
                        desk: 'Escritorio con Computadora',
                      };
                      setFormData({ ...formData, type: t, typeLabel: labels[t] });
                    }}
                    className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                  >
                    <option value="basic">Básica</option>
                    <option value="medium">Mediana</option>
                    <option value="premium">Premium Boardroom</option>
                    <option value="individual">Cabina Individual</option>
                    <option value="desk">Escritorio PC</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Capacidad (pers)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 1 })}
                    className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 font-mono text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tarifa Base ($/h)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.hourlyRate}
                    onChange={(e) => setFormData({ ...formData, hourlyRate: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 font-mono text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nivel / Piso</label>
                  <input
                    type="text"
                    value={formData.floor}
                    onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                    className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Estado</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'maintenance' })}
                    className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                  >
                    <option value="active">Activo (Disponible 24/7)</option>
                    <option value="maintenance">Mantenimiento (Bloqueado)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Amenidades / Equipamiento (separados por coma)
                </label>
                <input
                  type="text"
                  value={featuresInput}
                  onChange={(e) => setFeaturesInput(e.target.value)}
                  placeholder="Ej. Smart TV 55, Pizarrón magnético, Herman Miller, WiFi 6"
                  className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Descripción</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">URL de Imagen</label>
                <input
                  type="url"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 font-mono text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                />
              </div>

              <div className="jp-book-actions">
                <button
                  type="button"
                  className="jp-btn jp-btn-line"
                  onClick={() => {
                    setEditingSpace(null);
                    setIsCreatingNew(false);
                  }}
                >
                  Cancelar
                </button>
                <button type="submit" disabled={guardando} className="jp-btn jp-btn-accent">
                  <Save /> {guardando ? 'Guardando…' : isCreatingNew ? 'Crear espacio' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
