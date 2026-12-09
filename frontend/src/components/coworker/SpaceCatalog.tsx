import React, { useEffect, useState } from 'react';
import { Space, SpaceType } from '../../types';
import { useApp } from '../../context/AppContext';
import { BookingModal } from './BookingModal';
import { ReservaExitosa, ResumenReserva } from '../ui/Dialogo';
import { subirAlInicio } from '../../lib/ruta';
import { horaSede, hoyEnSede } from '../../lib/fechas';
import { useRefresco } from '../../lib/refresco';
import { Users, MapPin, Check, Sparkles, AlertCircle } from 'lucide-react';
import { MEMBERSHIP_SPECS } from '../../data/membresias';

export const SpaceCatalog: React.FC = () => {
  const { spaces, currentUser, consultarOcupados } = useApp();
  const [fecha, setFecha] = useState(hoyEnSede);
  // Busy slots per space for the chosen date. null means the request failed.
  const [ocupacion, setOcupacion] = useState<Record<string, { inicio: string; fin: string }[] | null>>({});
  const [selectedType, setSelectedType] = useState<string>('all');
  const [activeSpaceForBooking, setActiveSpaceForBooking] = useState<Space | null>(null);
  const [reservaCreada, setReservaCreada] = useState<ResumenReserva | null>(null);

  const membershipInfo = MEMBERSHIP_SPECS[currentUser.membership];

  const filteredSpaces = spaces.filter((space) => {
    if (selectedType === 'all') return true;
    return space.type === selectedType;
  });

  const idsEspacios = spaces.map((space) => space.id).join(',');
  const [version, setVersion] = useState(0);

  useRefresco(() => setVersion((previa) => previa + 1));

  // Clear only when the date changes, so periodic refreshes do not flicker.
  useEffect(() => {
    setOcupacion({});
  }, [fecha]);

  useEffect(() => {
    let activo = true;
    if (!fecha) return;
    idsEspacios.split(',').filter(Boolean).forEach((id) => {
      consultarOcupados(id, fecha)
        .catch(() => null)
        .then((horarios) => {
          if (activo) setOcupacion((previa) => ({ ...previa, [id]: horarios }));
        });
    });
    return () => {
      activo = false;
    };
    // consultarOcupados changes identity on every render; reservaCreada forces a refresh after booking.
  }, [fecha, idsEspacios, reservaCreada, version]);

  const handleBookingSuccess = (reserva: ResumenReserva) => {
    setActiveSpaceForBooking(null);
    setReservaCreada(reserva);
    // Show the booked day so the card reflects the new reservation.
    setFecha(reserva.fechaIso);
    subirAlInicio();
  };

  const filterButtons: { id: string; label: string }[] = [
    { id: 'all', label: 'Todos los Espacios' },
    { id: 'basic', label: 'Salas Básicas' },
    { id: 'medium', label: 'Salas Medianas' },
    { id: 'premium', label: 'Executive Boardrooms' },
    { id: 'individual', label: 'Cabinas Focus' },
    { id: 'desk', label: 'Escritorios PC' },
  ];

  return (
    <div className="space-y-6">
      {reservaCreada && (
        <ReservaExitosa reserva={reservaCreada} onCerrar={() => setReservaCreada(null)} />
      )}

      {/* Catalog Header & Membership Discount Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[var(--hairline-strong)]">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">
            Catálogo de Espacios & Salas de Juntas
          </h2>
          <p className="text-xs text-[var(--ink-3)] mt-1">
            Motor de reservas 24/7 con disponibilidad en tiempo real y prevención automática de traslapes.
          </p>
        </div>

        {/* Member Discount Pill */}
        <div className="flex items-center gap-2 bg-[var(--paper-deep)] px-3.5 py-1.5 rounded-full border border-[var(--hairline-strong)] text-xs">
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-strong)]" />
          <span className="text-[var(--ink-3)]">Membresía activa:</span>
          <span className="font-bold text-[var(--ink)]">{membershipInfo.label}</span>
          {membershipInfo.roomDiscount > 0 && (
            <span className="bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded-full border border-emerald-200 text-[11px]">
              {membershipInfo.roomDiscount}% OFF en Salas
            </span>
          )}
        </div>
      </div>

      {membershipInfo.roomDiscount > 0 && (
        <div className="jp-offer">
          <strong>-{membershipInfo.roomDiscount}%</strong>
          <p>
            <b>Tu {membershipInfo.label} está activo.</b>
            Todas las salas y cabinas ya muestran tu precio con descuento.
          </p>
        </div>
      )}

      <label className="jp-date-filter">
        Ver disponibilidad del
        <input type="date" min={hoyEnSede()} value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </label>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {filterButtons.map((btn) => (
          <button
            key={btn.id}
            onClick={() => setSelectedType(btn.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
              selectedType === btn.id
                ? 'bg-[var(--ink)] text-white shadow-xs'
                : 'bg-white text-[var(--ink-3)] border border-[var(--hairline-strong)] hover:text-[var(--ink)] hover:border-slate-300'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Space Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSpaces.map((space) => {
          const isMaintenance = space.status === 'maintenance';
          const isDesk = space.type === 'desk';
          const ocupados = ocupacion[space.id];
          const ocupadaAhora = ocupados?.some(
            (h) => new Date(h.inicio).getTime() <= Date.now() && Date.now() < new Date(h.fin).getTime(),
          );
          const [estado, color] =
            ocupados === undefined
              ? ['Consultando…', 'bg-slate-500']
              : ocupados === null
                ? ['Sin información', 'bg-slate-500']
                : ocupadaAhora
                  ? ['Ocupada ahora', 'bg-red-600']
                  : ocupados.length > 0
                    ? ['Con reservas', 'bg-amber-600']
                    : ['Libre todo el día', 'bg-emerald-600'];
          const descuento = isDesk ? 0 : membershipInfo.roomDiscount;
          const precio = Math.round(space.hourlyRate * (100 - descuento)) / 100;
          return (
            <div
              key={space.id}
              className={`group bg-white rounded-xl border border-[var(--hairline-strong)] overflow-hidden transition-all duration-200 flex flex-col justify-between ${
                isMaintenance
                  ? 'opacity-70 bg-slate-50'
                  : 'hover:shadow-[0_10px_20px_-4px_rgba(15,23,42,0.06)] hover:border-[var(--hairline-strong)]'
              }`}
            >
              <div>
                {/* Image & Badges */}
                <div className="relative aspect-16/10 w-full overflow-hidden bg-slate-100">
                  <img
                    src={space.imageUrl}
                    alt={space.name}
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--ink)]/85 text-white backdrop-blur-xs">
                      {space.code}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/90 text-slate-800 backdrop-blur-xs flex items-center gap-1 shadow-xs">
                      <Users className="w-3 h-3 text-[var(--accent-strong)]" />
                      <span>{space.capacity} {space.capacity === 1 ? 'persona' : 'personas'}</span>
                    </span>
                  </div>

                  {descuento > 0 && !isMaintenance && <span className="jp-ribbon">-{descuento}% para ti</span>}

                  <div className="absolute top-3 right-3">
                    {isMaintenance ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-white flex items-center gap-1 shadow-xs">
                        <AlertCircle className="w-3 h-3" /> Mantenimiento
                      </span>
                    ) : (
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold text-white shadow-xs ${color}`}>{estado}</span>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-[var(--ink)] text-base group-hover:text-[var(--accent-strong)] transition-colors">
                        {space.name}
                      </h3>
                      <p className="text-xs text-[var(--ink-3)] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" /> {space.floor} • {space.typeLabel}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      {descuento > 0 && <p className="jp-was">${space.hourlyRate}</p>}
                      <p className={`text-lg font-bold font-mono leading-none ${descuento > 0 ? 'jp-now' : 'text-[var(--ink)]'}`}>
                        ${precio}
                      </p>
                      <p className="text-[11px] text-[var(--ink-3)] font-medium mt-0.5">MXN / hora</p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {space.description}
                  </p>

                  {/* Amenities / Features */}
                  <div className="pt-2 border-t border-[var(--paper-deep)]">
                    <p className="text-[11px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">
                      Equipamiento & Amenidades
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {space.features.map((feat, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded text-[11px] bg-[var(--paper-deep)] text-slate-700 border border-[var(--hairline-strong)]"
                        >
                          {feat}
                        </span>
                      ))}
                    </div>
                  </div>

                  {!isMaintenance && ocupados && ocupados.length > 0 && (
                    <div className="jp-slots">
                      <p>Horarios ya reservados</p>
                      <ul>
                        {ocupados.map((h) => (
                          <li key={h.inicio}>{horaSede(h.inicio)} - {horaSede(h.fin)}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Desk Credit Note */}
                  {isDesk && (
                    <div className="p-2 bg-amber-50 rounded-lg border border-amber-200/60 text-[11px] text-amber-800 flex items-center justify-between">
                      <span>Acepta Créditos de Membresía</span>
                      <span className="font-bold font-mono">1 crédito / hora</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Button */}
              <div className="p-5 pt-0">
                <button
                  type="button"
                  disabled={isMaintenance}
                  onClick={() => setActiveSpaceForBooking(space)}
                  className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer ${
                    isMaintenance
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-[var(--ink)] text-white hover:bg-[var(--ink-2)] shadow-[0_1px_3px_rgba(15,23,42,0.1)] active:scale-98'
                  }`}
                >
                  <span>Reservar Horario</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Booking Modal */}
      {activeSpaceForBooking && (
        <BookingModal
          space={activeSpaceForBooking}
          fechaInicial={fecha}
          onClose={() => setActiveSpaceForBooking(null)}
          onSuccess={handleBookingSuccess}
        />
      )}
    </div>
  );
};
