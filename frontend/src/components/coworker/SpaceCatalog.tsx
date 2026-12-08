import React, { useState } from 'react';
import { Space, SpaceType } from '../../types';
import { useApp } from '../../context/AppContext';
import { BookingModal } from './BookingModal';
import { Users, MapPin, Check, Sparkles, AlertCircle } from 'lucide-react';
import { MEMBERSHIP_SPECS } from '../../data/membresias';

export const SpaceCatalog: React.FC = () => {
  const { spaces, currentUser } = useApp();
  const [selectedType, setSelectedType] = useState<string>('all');
  const [activeSpaceForBooking, setActiveSpaceForBooking] = useState<Space | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  const membershipInfo = MEMBERSHIP_SPECS[currentUser.membership];

  const filteredSpaces = spaces.filter((space) => {
    if (selectedType === 'all') return true;
    return space.type === selectedType;
  });

  const handleBookingSuccess = () => {
    setActiveSpaceForBooking(null);
    setShowSuccessToast(true);
    setTimeout(() => {
      setShowSuccessToast(false);
    }, 4500);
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
      {/* Toast Notification */}
      {showSuccessToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[var(--ink)] text-white px-5 py-3.5 rounded-xl shadow-xl border border-slate-700 flex items-center gap-3 animate-slide-up">
          <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold">¡Reservación Confirmada Exitosamente!</p>
            <p className="text-[11px] text-slate-300">
              Registrada en tu estado de cuenta. Puedes ver los detalles en tu Dashboard.
            </p>
          </div>
        </div>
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

                  <div className="absolute top-3 right-3">
                    {isMaintenance ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-white flex items-center gap-1 shadow-xs">
                        <AlertCircle className="w-3 h-3" /> Mantenimiento
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500 text-white flex items-center gap-1 shadow-xs">
                        <Check className="w-3 h-3" /> Disponible 24/7
                      </span>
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
                      <p className="text-lg font-bold font-mono text-[var(--ink)] leading-none">
                        ${space.hourlyRate}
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
          onClose={() => setActiveSpaceForBooking(null)}
          onSuccess={handleBookingSuccess}
        />
      )}
    </div>
  );
};
