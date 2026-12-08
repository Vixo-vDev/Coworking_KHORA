import React, { useEffect, useState, useMemo } from 'react';
import { Space, ExtraItem, BookingExtra } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  X,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Layers,
  Users,
  MapPin,
  Laptop,
} from 'lucide-react';
import { MEMBERSHIP_SPECS } from '../../data/membresias';
import { aIsoSede, horaSede, hoyEnSede, sumarDias } from '../../lib/fechas';
import { mensajeApi } from '../../lib/api';

interface BookingModalProps {
  space: Space | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({ space, onClose, onSuccess }) => {
  const { currentUser, extras, consultarOcupados, createBooking } = useApp();

  const [selectedDate, setSelectedDate] = useState(() => sumarDias(hoyEnSede(), 1));
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [selectedExtras, setSelectedExtras] = useState<Record<string, boolean>>({});
  const [useDeskCredits, setUseDeskCredits] = useState(false);
  const [bookingNotes, setBookingNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ocupados, setOcupados] = useState<{ inicio: string; fin: string }[]>([]);
  const [consultando, setConsultando] = useState(true);
  const [errorDisponibilidad, setErrorDisponibilidad] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  if (!space) return null;

  const isDesk = space.type === 'desk';
  const membershipSpec = MEMBERSHIP_SPECS[currentUser.membership];

  // Calculate duration in hours (supports fractional hours e.g. 1.25, 1.5, 2.75)
  const durationHours = useMemo(() => {
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const startTotalMinutes = startH * 60 + startM;
    const endTotalMinutes = endH * 60 + endM;
    const diffMinutes = endTotalMinutes - startTotalMinutes;
    return diffMinutes > 0 ? Number((diffMinutes / 60).toFixed(2)) : 0;
  }, [startTime, endTime]);

  // Se guarda en UTC a partir de la hora de la sede.
  const startIso = aIsoSede(selectedDate, startTime);
  const endIso = aIsoSede(selectedDate, endTime);

  useEffect(() => {
    let activo = true;
    setConsultando(true);
    setErrorDisponibilidad(null);
    consultarOcupados(space.id, selectedDate)
      .then((horarios) => {
        if (activo) setOcupados(horarios);
      })
      .catch((error) => {
        if (activo) setErrorDisponibilidad(mensajeApi(error));
      })
      .finally(() => {
        if (activo) setConsultando(false);
      });
    return () => {
      activo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [space.id, selectedDate]);

  const overlapCheck = useMemo(() => {
    if (durationHours <= 0) return { hasConflict: true, message: 'La hora final debe ser posterior a la de inicio.' };
    if (new Date(startIso).getTime() < Date.now()) return { hasConflict: true, message: 'Elige un horario futuro.' };
    if (consultando) return { hasConflict: true, message: 'Consultando disponibilidad…' };
    if (errorDisponibilidad) return { hasConflict: true, message: errorDisponibilidad };
    const inicio = new Date(startIso).getTime();
    const fin = new Date(endIso).getTime();
    const choque = ocupados.find(
      (horario) => inicio < new Date(horario.fin).getTime() && fin > new Date(horario.inicio).getTime(),
    );
    if (choque) {
      return {
        hasConflict: true,
        message: `Este espacio ya está reservado de ${horaSede(choque.inicio)} a ${horaSede(choque.fin)}. Elige otro horario.`,
      };
    }
    return { hasConflict: false, message: 'Horario disponible.' };
  }, [startIso, endIso, durationHours, consultando, errorDisponibilidad, ocupados]);

  // Credits required for desk booking
  const creditsRequired = Math.ceil(durationHours);
  const canUseCredits = isDesk && currentUser.deskCredits >= creditsRequired && creditsRequired > 0;

  // Rate calculation
  const calculations = useMemo(() => {
    // 1. Base rate
    let baseCost = space.hourlyRate * durationHours;
    let creditsUsed = 0;

    if (isDesk && useDeskCredits && canUseCredits) {
      baseCost = 0; // Covered 100% by credits
      creditsUsed = creditsRequired;
    }

    // 2. Extras calculation
    const bookingExtrasList: BookingExtra[] = [];
    let extrasCost = 0;

    extras.forEach((ext) => {
      if (selectedExtras[ext.id]) {
        const cost = ext.chargeType === 'per_hour' ? ext.unitCost * durationHours : ext.unitCost;
        extrasCost += cost;
        bookingExtrasList.push({
          extraId: ext.id,
          name: ext.name,
          unitCost: ext.unitCost,
          chargeType: ext.chargeType,
          quantity: ext.chargeType === 'per_hour' ? durationHours : 1,
          calculatedCost: Number(cost.toFixed(2)),
        });
      }
    });

    // 3. Membership room discount (only applied on room base cost, not extras)
    const discountPercent = isDesk ? 0 : membershipSpec.roomDiscount;
    const discountAmount = Number(((baseCost * discountPercent) / 100).toFixed(2));

    // 4. Subtotal & Total
    const subtotal = Number((baseCost - discountAmount + extrasCost).toFixed(2));
    const ivaEstimate = Number((subtotal * 0.16).toFixed(2));
    const totalWithIva = Number((subtotal + ivaEstimate).toFixed(2));

    return {
      baseCost: Number(baseCost.toFixed(2)),
      extrasCost: Number(extrasCost.toFixed(2)),
      bookingExtrasList,
      discountPercent,
      discountAmount,
      subtotal,
      ivaEstimate,
      totalWithIva,
      creditsUsed,
    };
  }, [space, durationHours, isDesk, useDeskCredits, canUseCredits, creditsRequired, extras, selectedExtras, membershipSpec]);

  const toggleExtra = (extraId: string) => {
    setSelectedExtras((prev) => ({
      ...prev,
      [extraId]: !prev[extraId],
    }));
  };

  const handleConfirm = async () => {
    setErrorMsg(null);
    if (durationHours <= 0) {
      setErrorMsg('Selecciona un horario válido con duración mayor a 0 minutos.');
      return;
    }
    if (overlapCheck.hasConflict) {
      setErrorMsg(overlapCheck.message);
      return;
    }

    setGuardando(true);
    const result = await createBooking({
      spaceId: space.id,
      startIso,
      endIso,
      extras: calculations.bookingExtrasList.map((extra) => extra.extraId),
      useCredits: calculations.creditsUsed > 0,
      notes: bookingNotes.trim(),
    });
    setGuardando(false);

    if (result.success) {
      onSuccess();
      return;
    }
    setErrorMsg(result.error || 'Ocurrió un error al reservar.');
    // Otro miembro pudo tomar el horario: se actualiza la disponibilidad.
    consultarOcupados(space.id, selectedDate).then(setOcupados).catch(() => undefined);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-[var(--hairline-strong)] overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--hairline-strong)] bg-[var(--paper)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-200 shrink-0">
              <img src={space.imageUrl} alt={space.name} className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-[var(--ink)] text-base">{space.name}</h3>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--mist)] text-[var(--ink)]">
                  {space.code}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-[var(--ink-3)] mt-0.5">
                <span className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> Cap. {space.capacity} {space.capacity === 1 ? 'persona' : 'personas'}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {space.floor}
                </span>
                <span className="font-semibold text-[var(--ink)]">
                  ${space.hourlyRate} MXN/hr
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-sm">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. Date & Fractional Hours Picker */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-3)] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>1. Fecha y horario (hora de la sede)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--ink)] mb-1">Fecha</label>
                <input
                  type="date"
                  min={hoyEnSede()}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink)] mb-1">Hora Inicio</label>
                <select
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                >
                  {Array.from({ length: 48 }).map((_, i) => {
                    const h = Math.floor(i / 2).toString().padStart(2, '0');
                    const m = i % 2 === 0 ? '00' : '30';
                    const time = `${h}:${m}`;
                    return (
                      <option key={`start-${time}`} value={time}>
                        {time} hrs
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink)] mb-1">Hora Fin</label>
                <select
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                >
                  {Array.from({ length: 48 }).map((_, i) => {
                    const h = Math.floor(i / 2).toString().padStart(2, '0');
                    const m = i % 2 === 0 ? '00' : '30';
                    const time = `${h}:${m}`;
                    return (
                      <option key={`end-${time}`} value={time}>
                        {time} hrs
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Overlap Status Banner */}
            <div
              className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
                overlapCheck.hasConflict
                  ? 'bg-red-50/80 border-red-200 text-red-800'
                  : 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
              }`}
            >
              <div className="flex items-center gap-2">
                {overlapCheck.hasConflict ? (
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
                <span className="font-medium">{overlapCheck.message}</span>
              </div>
              <span className="font-mono font-semibold px-2 py-0.5 bg-white/80 rounded border text-[11px] shrink-0">
                {durationHours} {durationHours === 1 ? 'hora' : 'horas'}
              </span>
            </div>
          </div>

          {/* 2. Desk Credits Option if applicable */}
          {isDesk && (
            <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-[var(--accent-strong)]" />
                  <span className="font-semibold text-xs text-[var(--ink)]">
                    Créditos de Escritorio Mensuales
                  </span>
                </div>
                <span className="text-xs font-bold text-[var(--accent-strong)] bg-white px-2 py-0.5 rounded-full border border-amber-200">
                  {currentUser.deskCredits} créditos disponibles
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <p className="text-xs text-slate-600">
                  Esta reserva consume <span className="font-bold text-slate-900">{creditsRequired} créditos</span> (1 crédito por hora o fracción).
                </p>

                {canUseCredits ? (
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useDeskCredits}
                      onChange={(e) => setUseDeskCredits(e.target.checked)}
                      className="w-4 h-4 text-[var(--accent-strong)] rounded focus:ring-[var(--accent-strong)]"
                    />
                    <span>Canjear {creditsRequired} créditos</span>
                  </label>
                ) : (
                  <span className="text-[11px] font-medium text-amber-800 italic">
                    {currentUser.deskCredits === 0 ? 'Sin créditos suficientes (se cobrará por hora)' : 'Créditos insuficientes para la duración'}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* 3. Extras Selection */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-3)] flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>2. Servicios Adicionales & Extras</span>
              </span>
              <span className="text-[11px] font-normal text-slate-400">Opcional</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {extras.map((extra) => {
                const isSelected = Boolean(selectedExtras[extra.id]);
                const extraCalculatedCost = extra.chargeType === 'per_hour' ? extra.unitCost * durationHours : extra.unitCost;

                return (
                  <div
                    key={extra.id}
                    onClick={() => toggleExtra(extra.id)}
                    className={`p-3 rounded-lg border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'border-[var(--accent-strong)] bg-amber-50/40'
                        : 'border-[var(--hairline-strong)] hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}} // handled by parent div
                        className="mt-0.5 rounded text-[var(--accent-strong)] focus:ring-[var(--accent-strong)]"
                      />
                      <div>
                        <p className="text-xs font-semibold text-[var(--ink)]">{extra.name}</p>
                        <p className="text-[11px] text-[var(--ink-3)] line-clamp-1">{extra.description}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-mono font-bold text-[var(--ink)]">
                        +${extraCalculatedCost.toLocaleString('es-MX', { minimumFractionDigits: 0 })}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {extra.chargeType === 'per_hour' ? '/hora' : '/evento'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Notes */}
          <div>
            <label className="block text-xs font-medium text-[var(--ink)] mb-1">
              Notas u objetivo de la sesión (opcional)
            </label>
            <input
              type="text"
              value={bookingNotes}
              onChange={(e) => setBookingNotes(e.target.value)}
              placeholder="Ej. Presentación a socios, grabación de curso, junta trimestral..."
              className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
            />
          </div>

          {/* 5. Real-Time Price Calculation Breakdown */}
          <div className="bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-xl p-4 space-y-2 text-xs">
            <h5 className="font-bold text-[var(--ink)] uppercase tracking-wider text-[11px] pb-1 border-b border-[var(--hairline-strong)]">
              Desglose de Cotización en Tiempo Real
            </h5>

            <div className="flex justify-between text-slate-600">
              <span>Tarifa Espacio ({durationHours} hrs x ${space.hourlyRate}/h):</span>
              <span className="font-mono">
                {calculations.creditsUsed > 0 ? (
                  <span className="text-emerald-700 font-semibold">Cubierto con {calculations.creditsUsed} créditos ($0.00)</span>
                ) : (
                  `$${calculations.baseCost.toFixed(2)} MXN`
                )}
              </span>
            </div>

            {calculations.discountPercent > 0 && calculations.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span className="flex items-center gap-1">
                  Descuento Membresía {currentUser.membership.toUpperCase()} ({calculations.discountPercent}%):
                </span>
                <span className="font-mono font-semibold">-${calculations.discountAmount.toFixed(2)} MXN</span>
              </div>
            )}

            {calculations.extrasCost > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Extras y Adicionales:</span>
                <span className="font-mono">+${calculations.extrasCost.toFixed(2)} MXN</span>
              </div>
            )}

            <div className="border-t border-slate-200 pt-2 flex justify-between font-medium text-slate-700">
              <span>Subtotal Neto:</span>
              <span className="font-mono font-semibold">${calculations.subtotal.toFixed(2)} MXN</span>
            </div>

            <div className="flex justify-between text-slate-500 text-[11px]">
              <span>IVA Estimado (16% según ley mexicana):</span>
              <span className="font-mono">+${calculations.ivaEstimate.toFixed(2)} MXN</span>
            </div>

            <div className="border-t border-slate-300 pt-2 flex justify-between items-baseline">
              <div>
                <span className="text-sm font-bold text-[var(--ink)]">Total de la Reserva:</span>
                <p className="text-[11px] text-slate-400">Se registrará como cargo en tu estado de cuenta</p>
              </div>
              <span className="text-xl font-bold font-mono text-[var(--accent-strong)]">
                ${calculations.subtotal.toFixed(2)} <span className="text-xs text-slate-500 font-normal">MXN</span>
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[var(--paper)] border-t border-[var(--hairline-strong)] flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <button
            onClick={handleConfirm}
            disabled={guardando || overlapCheck.hasConflict || durationHours <= 0}
            className={`px-5 py-2.5 rounded-lg text-xs font-semibold text-white transition-all flex items-center gap-2 cursor-pointer ${
              guardando || overlapCheck.hasConflict || durationHours <= 0
                ? 'bg-slate-400 cursor-not-allowed opacity-60'
                : 'bg-[var(--accent-strong)] hover:bg-[var(--accent)] shadow-[0_2px_4px_rgba(194,65,12,0.25)]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{guardando ? 'Confirmando…' : 'Confirmar Reservación'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
