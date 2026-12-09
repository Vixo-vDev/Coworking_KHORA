import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Calendar,
  Clock,
  CreditCard,
  Laptop,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  MapPin,
  XCircle,
} from 'lucide-react';
import { MEMBERSHIP_SPECS } from '../../data/membresias';
import { OPC_HORA, ZONA_SEDE } from '../../lib/fechas';
import { Booking } from '../../types';
import { Resultado, useConfirmar } from '../ui/Dialogo';
import { subirAlInicio } from '../../lib/ruta';

interface CoworkerDashboardProps {
  onNavigateTab: (tab: 'catalog' | 'statement') => void;
}

export const CoworkerDashboard: React.FC<CoworkerDashboardProps> = ({ onNavigateTab }) => {
  const { currentUser, bookings, getUserBalance, cancelBooking } = useApp();

  const balance = getUserBalance(currentUser.id);
  const membershipSpec = MEMBERSHIP_SPECS[currentUser.membership];

  // User confirmed bookings sorted by date
  const userBookings = bookings
    .filter(
      (b) =>
        b.userId === currentUser.id &&
        b.status === 'confirmed' &&
        new Date(b.endDateTime).getTime() > Date.now(),
    )
    .sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());

  const nextBooking = userBookings[0];
  const [errorCancelar, setErrorCancelar] = useState<string | null>(null);

  const { confirmar, dialogo } = useConfirmar();
  const [cancelada, setCancelada] = useState<string | null>(null);

  const cancelar = async (reserva: Booking) => {
    const acepto = await confirmar({
      titulo: '¿Cancelar la reserva?',
      texto: `La reserva ${reserva.code} de ${reserva.spaceName} dejará de estar apartada.`,
      accion: 'Cancelar reserva',
      volver: 'Conservarla',
      peligro: true,
    });
    if (!acepto) return;
    setErrorCancelar(null);
    const resultado = await cancelBooking(reserva.id);
    if (!resultado.success) setErrorCancelar(resultado.error ?? 'No se pudo cancelar la reserva.');
    else setCancelada(reserva.code);
    subirAlInicio();
  };

  return (
    <div className="space-y-8">
      {dialogo}
      {errorCancelar && (
        <Resultado tipo="error" titulo="No se pudo cancelar" texto={errorCancelar} onCerrar={() => setErrorCancelar(null)} />
      )}
      {cancelada && (
        <Resultado tipo="ok" titulo="Reserva cancelada" texto={`La reserva ${cancelada} se canceló.`} onCerrar={() => setCancelada(null)} />
      )}
      {/* Welcome Banner */}
      <div className="jp-welcome rounded-2xl p-6 md:p-8 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white text-slate-600 border border-[var(--hairline-strong)]">
              Miembro KHORA
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[var(--accent-strong)] text-white">
              {membershipSpec.label}
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            Hola, {currentUser.name}
          </h1>

          <p className="text-sm md:text-base text-slate-600 leading-relaxed">
            {membershipSpec.description} Reserva salas, cabinas y escritorios a cualquier hora.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigateTab('catalog')}
              className="px-5 py-2.5 rounded-lg bg-[var(--ink)] text-white font-semibold text-sm hover:bg-[var(--ink-2)] transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span>Nueva Reservación 24/7</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigateTab('statement')}
              className="px-5 py-2.5 rounded-lg bg-white text-[var(--ink)] font-medium text-sm transition-all border border-[var(--hairline-strong)] cursor-pointer"
            >
              Consultar Estado de Cuenta
            </button>
          </div>
        </div>

        {/* Ambient watermark pattern */}
        <div className="absolute right-0 top-0 bottom-0 w-80 opacity-5 pointer-events-none flex items-center justify-center">
          <span className="jp-watermark" lang="ja">間</span>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stat 1: Saldo */}
        <div className="bg-white p-5 rounded-xl border border-[var(--hairline-strong)] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Saldo en Cuenta</span>
            <CreditCard className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold font-mono tracking-tight text-[var(--ink)] tnum">
            ${balance.netBalance.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            <span className="text-xs font-normal text-slate-500 ml-1">MXN</span>
          </p>
          <div className="flex items-center gap-1.5 pt-1">
            {balance.netBalance > 0 ? (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Saldo pendiente por pagar
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Cuenta al corriente
              </span>
            )}
          </div>
        </div>

        {/* Stat 2: Créditos para Escritorios */}
        <div className="bg-white p-5 rounded-xl border border-[var(--hairline-strong)] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Créditos de Escritorio</span>
            <Laptop className="w-4 h-4 text-[var(--accent-strong)]" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold font-mono tracking-tight text-[var(--ink)] tnum">
              {currentUser.deskCredits}
            </p>
            <span className="text-xs text-slate-500 font-medium">
              / {membershipSpec.monthlyDeskCredits} al mes
            </span>
          </div>
          <p className="text-[11px] text-slate-500 pt-1">
            Canjeables por horas en estaciones de trabajo iMac y PC dual.
          </p>
        </div>

        {/* Stat 3: Reservas Activas */}
        <div className="bg-white p-5 rounded-xl border border-[var(--hairline-strong)] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Próximas Reservas</span>
            <Calendar className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold font-mono tracking-tight text-[var(--ink)] tnum">
            {userBookings.length}
          </p>
          <p className="text-[11px] text-slate-500 pt-1">
            Programadas en el motor sin conflictos de horario.
          </p>
        </div>

        {/* Stat 4: Beneficio Membresía */}
        <div className="bg-white p-5 rounded-xl border border-[var(--hairline-strong)] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Descuento en Salas</span>
            <Sparkles className="w-4 h-4 text-[var(--accent-strong)]" />
          </div>
          <p className="text-2xl font-bold font-mono tracking-tight text-emerald-600 tnum">
            {membershipSpec.roomDiscount}% OFF
          </p>
          <p className="text-[11px] text-slate-500 pt-1">
            Aplicado en tiempo real en cada cotización de salas de juntas.
          </p>
        </div>
      </div>

      {/* Próxima Reserva Destacada */}
      {nextBooking ? (
        <div className="bg-white rounded-xl border border-[var(--hairline-strong)] p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--paper-deep)] pb-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h3 className="font-bold text-[var(--ink)] text-base">Próxima Reservación Inmediata</h3>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Confirmada • Folio {nextBooking.code}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-slate-500 mb-0.5">Espacio Reservado:</p>
              <p className="font-bold text-[var(--ink)] text-sm">{nextBooking.spaceName}</p>
              <p className="text-slate-400 text-[11px]">{nextBooking.spaceType.toUpperCase()}</p>
            </div>

            <div>
              <p className="text-slate-500 mb-0.5">Fecha y Horario:</p>
              <p className="font-semibold text-slate-800">
                {new Date(nextBooking.startDateTime).toLocaleDateString('es-MX', { timeZone: ZONA_SEDE,
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
              <p className="text-[var(--accent-strong)] font-mono font-medium">
                {new Date(nextBooking.startDateTime).toLocaleTimeString('es-MX', OPC_HORA)}{' '}
                -{' '}
                {new Date(nextBooking.endDateTime).toLocaleTimeString('es-MX', OPC_HORA)}{' '}
                ({nextBooking.durationHours} hrs)
              </p>
            </div>

            <div>
              <p className="text-slate-500 mb-0.5">Servicios Adicionales:</p>
              {nextBooking.extras.length > 0 ? (
                <ul className="text-slate-700 space-y-0.5">
                  {nextBooking.extras.map((ex, idx) => (
                    <li key={idx} className="truncate">
                      • {ex.name}
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-slate-400 italic">Sin extras añadidos</span>
              )}
            </div>

            <div className="md:text-right flex flex-col justify-between">
              <div>
                <p className="text-slate-500 mb-0.5">Importe de Reserva:</p>
                <p className="text-lg font-bold font-mono text-[var(--ink)]">
                  ${nextBooking.totalCalculado.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
                </p>
                {nextBooking.creditsUsed > 0 && (
                  <p className="text-[11px] text-emerald-700 font-semibold">
                    (Pagado con {nextBooking.creditsUsed} créditos)
                  </p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => cancelar(nextBooking)}
                  className="text-xs text-red-600 hover:text-red-800 font-medium transition-colors cursor-pointer"
                >
                  Cancelar Reservación
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[var(--hairline-strong)] p-8 text-center space-y-3">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-semibold text-slate-800">No tienes reservaciones próximas</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Explora el catálogo de salas, cabinas y escritorios disponibles a cualquier hora.
          </p>
          <button
            onClick={() => onNavigateTab('catalog')}
            className="px-4 py-2 bg-[var(--ink)] text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Reservar Ahora
          </button>
        </div>
      )}

      {/* Historial de Todas las Reservaciones */}
      <div className="bg-white rounded-xl border border-[var(--hairline-strong)] overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-[var(--hairline-strong)] flex items-center justify-between">
          <h3 className="font-bold text-[var(--ink)] text-sm">Historial de Reservas del Miembro</h3>
          <span className="text-xs text-slate-500 font-medium">
            {bookings.filter((b) => b.userId === currentUser.id).length} registros totales
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--paper)] border-b border-[var(--hairline-strong)] text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Folio</th>
                <th className="py-3 px-4">Espacio</th>
                <th className="py-3 px-4">Fecha y Horario</th>
                <th className="py-3 px-4">Duración</th>
                <th className="py-3 px-4">Extras</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-center">Estado</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-strong)]">
              {bookings
                .filter((b) => b.userId === currentUser.id)
                .map((bk) => (
                  <tr key={bk.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{bk.code}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">{bk.spaceName}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {new Date(bk.startDateTime).toLocaleDateString('es-MX', { timeZone: ZONA_SEDE,
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      <span className="text-[var(--accent-strong)] font-mono">
                        {new Date(bk.startDateTime).toLocaleTimeString('es-MX', OPC_HORA)} -{' '}
                        {new Date(bk.endDateTime).toLocaleTimeString('es-MX', OPC_HORA)}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">{bk.durationHours} hrs</td>
                    <td className="py-3 px-4 text-slate-500">
                      {bk.extras.length > 0 ? `${bk.extras.length} extra(s)` : '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      ${bk.totalCalculado.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          bk.status === 'confirmed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {bk.status === 'confirmed' ? 'Confirmada' : 'Cancelada'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {bk.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => cancelar(bk)}
                          className="text-red-500 hover:text-red-700 text-xs font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
