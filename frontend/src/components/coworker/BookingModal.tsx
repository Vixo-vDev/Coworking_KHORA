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
import { ResumenReserva } from '../ui/Dialogo';
import { useRefresco } from '../../lib/refresco';

interface BookingModalProps {
  space: Space | null;
  fechaInicial?: string;
  onClose: () => void;
  onSuccess: (reserva: ResumenReserva) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({ space, fechaInicial, onClose, onSuccess }) => {
  const { currentUser, extras, consultarOcupados, createBooking } = useApp();

  const [selectedDate, setSelectedDate] = useState(() => fechaInicial || sumarDias(hoyEnSede(), 1));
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

  // Someone else may book while this modal is open.
  useRefresco(() => {
    if (space) consultarOcupados(space.id, selectedDate).then(setOcupados).catch(() => undefined);
  });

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
      onSuccess({
        espacio: space.name,
        fecha: selectedDate.split('-').reverse().join('/'),
        fechaIso: selectedDate,
        horario: `${startTime} - ${endTime}`,
        total: calculations.subtotal,
      });
      return;
    }
    setErrorMsg(result.error || 'Ocurrió un error al reservar.');
    // Otro miembro pudo tomar el horario: se actualiza la disponibilidad.
    consultarOcupados(space.id, selectedDate).then(setOcupados).catch(() => undefined);
  };

  const horas = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`);
  const bloqueado = guardando || overlapCheck.hasConflict || durationHours <= 0;
  const dinero = (valor: number) => `$${valor.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="jp-book" role="dialog" aria-modal="true" aria-labelledby="titulo-reserva">
        <header className="jp-book-hero">
          <img src={space.imageUrl} alt="" />
          <button type="button" className="jp-book-close" onClick={onClose} aria-label="Cerrar">
            <X />
          </button>
          <div>
            <h3 id="titulo-reserva">{space.name}</h3>
            <p>
              <span><Users /> {space.capacity} {space.capacity === 1 ? 'persona' : 'personas'}</span>
              <span><MapPin /> {space.floor}</span>
              {!isDesk && membershipSpec.roomDiscount > 0 && <s>${space.hourlyRate}</s>}
              <span className="jp-book-rate">
                ${isDesk ? space.hourlyRate : Math.round(space.hourlyRate * (100 - membershipSpec.roomDiscount)) / 100} MXN/hr
              </span>
            </p>
          </div>
        </header>

        <div className="jp-book-body">
          {calculations.discountAmount > 0 && (
            <div className="jp-offer">
              <strong>-{calculations.discountPercent}%</strong>
              <p>
                <b>Ahorras {dinero(calculations.discountAmount)} MXN</b>
                Descuento de tu {membershipSpec.label}.
              </p>
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="jp-book-status is-busy">
              <AlertTriangle /> {errorMsg}
            </p>
          )}

          <section>
            <h4><Calendar /> ¿Cuándo?</h4>
            <div className="jp-book-when">
              <label>
                Fecha
                <input type="date" min={hoyEnSede()} value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
              </label>
              <label>
                Desde
                <select value={startTime} onChange={(e) => setStartTime(e.target.value)}>
                  {horas.map((hora) => <option key={hora} value={hora}>{hora}</option>)}
                </select>
              </label>
              <label>
                Hasta
                <select value={endTime} onChange={(e) => setEndTime(e.target.value)}>
                  {horas.map((hora) => <option key={hora} value={hora}>{hora}</option>)}
                </select>
              </label>
            </div>
            <p role="status" className={`jp-book-status${overlapCheck.hasConflict ? ' is-busy' : ''}`}>
              {overlapCheck.hasConflict ? <AlertTriangle /> : <CheckCircle2 />}
              <span>{overlapCheck.message}</span>
              <b>{durationHours} h</b>
            </p>
          </section>

          {isDesk && (
            <section>
              <h4><Laptop /> Créditos de escritorio</h4>
              {canUseCredits ? (
                <label className="jp-book-chip">
                  <input type="checkbox" checked={useDeskCredits} onChange={(e) => setUseDeskCredits(e.target.checked)} />
                  <span>Canjear {creditsRequired} de {currentUser.deskCredits} créditos</span>
                </label>
              ) : (
                <p className="jp-book-note">
                  {currentUser.deskCredits === 0 ? 'Sin créditos: se cobrará por hora.' : 'Créditos insuficientes para esta duración.'}
                </p>
              )}
            </section>
          )}

          <section>
            <h4><Sparkles /> Súmale algo <small>opcional</small></h4>
            <div className="jp-book-chips">
              {extras.map((extra) => (
                <label key={extra.id} className="jp-book-chip" title={extra.description}>
                  <input type="checkbox" checked={Boolean(selectedExtras[extra.id])} onChange={() => toggleExtra(extra.id)} />
                  <span>{extra.name}</span>
                  <b>+${extra.unitCost.toLocaleString('es-MX')}{extra.chargeType === 'per_hour' ? '/h' : ''}</b>
                </label>
              ))}
            </div>
          </section>

          <section>
            <label className="jp-book-field">
              Notas (opcional)
              <input type="text" value={bookingNotes} onChange={(e) => setBookingNotes(e.target.value)} placeholder="Ej. Presentación a socios" />
            </label>
          </section>

          <details className="jp-book-detail">
            <summary>Ver desglose del precio</summary>
            <dl>
              <div>
                <dt>Espacio ({durationHours} h)</dt>
                <dd>{calculations.creditsUsed > 0 ? `${calculations.creditsUsed} créditos` : dinero(calculations.baseCost)}</dd>
              </div>
              {calculations.discountAmount > 0 && (
                <div><dt>Descuento de membresía ({calculations.discountPercent}%)</dt><dd>-{dinero(calculations.discountAmount)}</dd></div>
              )}
              {calculations.extrasCost > 0 && (
                <div><dt>Extras</dt><dd>+{dinero(calculations.extrasCost)}</dd></div>
              )}
              <div><dt>Subtotal</dt><dd>{dinero(calculations.subtotal)}</dd></div>
              <div><dt>IVA estimado (16%)</dt><dd>+{dinero(calculations.ivaEstimate)}</dd></div>
              <div><dt>Total con IVA</dt><dd>{dinero(calculations.totalWithIva)}</dd></div>
            </dl>
          </details>
        </div>

        <footer className="jp-book-footer">
          <div>
            {calculations.discountAmount > 0 && (
              <s className="jp-was">{dinero(calculations.subtotal + calculations.discountAmount)}</s>
            )}
            <strong key={calculations.subtotal}>{dinero(calculations.subtotal)}</strong>
            <span>MXN + IVA · se carga a tu cuenta</span>
          </div>
          <button type="button" className="jp-btn jp-btn-accent" onClick={handleConfirm} disabled={bloqueado}>
            <CheckCircle2 /> {guardando ? 'Confirmando…' : 'Reservar'}
          </button>
        </footer>
      </div>
    </div>
  );
};
