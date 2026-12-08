import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Booking } from '../../types';
import {
  OPC_HORA,
  fechaLarga,
  fechaSede,
  horaDecimalSede,
  hoyEnSede,
  sumarDias,
} from '../../lib/fechas';
import {
  Calendar as CalendarIcon,
  Clock,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Users,
  Eye,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

export const StaffDashboard: React.FC = () => {
  const { spaces, bookings, allUsers, cancelBooking } = useApp();

  const [selectedDate, setSelectedDate] = useState(hoyEnSede);
  const [errorCancelar, setErrorCancelar] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const [selectedBookingDetails, setSelectedBookingDetails] = useState<Booking | null>(null);

  // Operational metrics
  const activeSpacesCount = spaces.filter((s) => s.status === 'active').length;
  const maintenanceCount = spaces.filter((s) => s.status === 'maintenance').length;

  // Bookings on the selected date
  const dateBookings = useMemo(() => {
    return bookings.filter(
      (b) => b.status === 'confirmed' && fechaSede(b.startDateTime) === selectedDate
    );
  }, [bookings, selectedDate]);

  const horasReservadas = dateBookings.reduce((suma, b) => suma + b.durationHours, 0);

  // Línea de tiempo de 24 horas en la zona de la sede
  const hours = Array.from({ length: 24 }, (_, i) => i);

  const handlePrevDay = () => setSelectedDate((fecha) => sumarDias(fecha, -1));
  const handleNextDay = () => setSelectedDate((fecha) => sumarDias(fecha, 1));

  const cancelarSeleccionada = async () => {
    if (!selectedBookingDetails) return;
    if (!confirm(`¿Seguro que deseas cancelar la reserva ${selectedBookingDetails.code}?`)) return;
    setErrorCancelar(null);
    setCancelando(true);
    const resultado = await cancelBooking(selectedBookingDetails.id);
    setCancelando(false);
    if (resultado.success) setSelectedBookingDetails(null);
    else setErrorCancelar(resultado.error ?? 'No se pudo cancelar la reserva.');
  };

  return (
    <div className="space-y-6">
      {/* Staff Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[var(--hairline-strong)]">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--ink)] text-white">
              Staff KHORA
            </span>
            <span className="text-xs text-slate-500 font-medium">Consola Maestra de Operaciones</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink)] mt-1">
            Calendario Maestro de Ocupación 24/7
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Espacios en servicio:</span>
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            {activeSpacesCount} Activos
          </span>
          {maintenanceCount > 0 && (
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
              {maintenanceCount} Mantenimiento
            </span>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[var(--hairline-strong)] shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            Reservas del Día
          </span>
          <p className="text-2xl font-bold font-mono text-[var(--ink)] tnum">
            {dateBookings.length}
          </p>
          <p className="text-[11px] text-slate-400">Sesiones programadas en el motor</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[var(--hairline-strong)] shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            Horas Reservadas
          </span>
          <p className="text-2xl font-bold font-mono text-emerald-600 tnum">
            {horasReservadas.toLocaleString('es-MX', { maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-slate-400">En la fecha seleccionada</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[var(--hairline-strong)] shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            En Mantenimiento
          </span>
          <p className="text-2xl font-bold font-mono text-[var(--accent-strong)] tnum">
            {maintenanceCount}
          </p>
          <p className="text-[11px] text-slate-400">Espacios bloqueados para reservar</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[var(--hairline-strong)] shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            Miembros Registrados
          </span>
          <p className="text-2xl font-bold font-mono text-[var(--ink)] tnum">
            {allUsers.length}
          </p>
          <p className="text-[11px] text-slate-400">Personas que ya ingresaron</p>
        </div>
      </div>

      {/* Date Navigation Bar */}
      <div className="bg-white p-4 rounded-xl border border-[var(--hairline-strong)] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevDay}
            className="p-1.5 rounded-md border border-[var(--hairline-strong)] hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 border border-[var(--hairline-strong)] rounded-lg">
            <CalendarIcon className="w-4 h-4 text-[var(--accent-strong)]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs font-bold text-[var(--ink)] bg-transparent focus:outline-none cursor-pointer"
            />
          </div>
          <button
            type="button"
            onClick={handleNextDay}
            className="p-1.5 rounded-md border border-[var(--hairline-strong)] hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(hoyEnSede())}
            className="text-xs font-semibold px-2.5 py-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
          >
            Hoy
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-emerald-500/20 border border-emerald-500" />
            <span className="text-slate-600 font-medium">Reserva Confirmada</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-amber-500/20 border border-amber-500" />
            <span className="text-slate-600 font-medium">Mantenimiento</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-slate-50 border border-dashed border-slate-300" />
            <span className="text-slate-600 font-medium">Libre / Disponible</span>
          </div>
        </div>
      </div>

      {/* Master 24/7 Timeline View */}
      <div className="bg-white rounded-xl border border-[var(--hairline-strong)] overflow-hidden shadow-xs">
        <div className="p-4 border-b border-[var(--hairline-strong)] flex items-center justify-between">
          <h3 className="font-bold text-sm text-[var(--ink)]">
            Ocupación por Espacio • {fechaLarga(selectedDate)}
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            {dateBookings.length} reservas activas
          </span>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[1360px]">
            {/* Hours Header */}
            <div className="grid grid-cols-[220px_repeat(24,minmax(46px,1fr))] bg-[var(--paper)] border-b border-[var(--hairline-strong)] text-[11px] font-mono text-slate-500">
              <div className="py-2.5 px-4 font-sans font-semibold text-slate-700">Espacio / Sala</div>
              {hours.map((h) => (
                <div key={h} className="py-2.5 text-center border-l border-[var(--hairline-strong)]">
                  {h}:00
                </div>
              ))}
            </div>

            {/* Space Rows */}
            <div className="divide-y divide-[var(--hairline-strong)]">
              {spaces.map((space) => {
                const spaceBookings = dateBookings.filter((b) => b.spaceId === space.id);
                const isMaintenance = space.status === 'maintenance';

                return (
                  <div
                    key={space.id}
                    className="grid grid-cols-[220px_repeat(24,minmax(46px,1fr))] relative items-center hover:bg-slate-50/40 transition-colors"
                  >
                    {/* Space Info Cell */}
                    <div className="p-3 px-4 flex items-center justify-between border-r border-[var(--hairline-strong)] bg-white z-10">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold text-[var(--ink)]">{space.name}</p>
                          <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                            {space.code}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {space.floor} • Cap. {space.capacity}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-slate-700">
                        ${space.hourlyRate}
                      </span>
                    </div>

                    {/* Timeline Grid (13 hours) */}
                    <div className="col-span-24 grid grid-cols-24 h-14 relative bg-[var(--paper)]/30">
                      {hours.map((h) => (
                        <div key={h} className="border-l border-[var(--hairline-strong)] h-full" />
                      ))}

                      {/* If in maintenance */}
                      {isMaintenance ? (
                        <div className="absolute inset-0 bg-amber-100/50 flex items-center justify-center text-xs font-semibold text-amber-800">
                          Bloqueado por Mantenimiento Operativo
                        </div>
                      ) : (
                        /* Render bookings as floating blocks */
                        spaceBookings.map((b) => {
                          const sDate = new Date(b.startDateTime);
                          const eDate = new Date(b.endDateTime);
                          const startHour = horaDecimalSede(b.startDateTime);
                          const endHour =
                            fechaSede(b.endDateTime) === selectedDate ? horaDecimalSede(b.endDateTime) : 24;
                          const leftPercent = (startHour / 24) * 100;
                          const widthPercent = Math.min(100 - leftPercent, ((endHour - startHour) / 24) * 100);

                          return (
                            <div
                              key={b.id}
                              onClick={() => {
                                setErrorCancelar(null);
                                setSelectedBookingDetails(b);
                              }}
                              style={{
                                left: `${leftPercent}%`,
                                width: `${widthPercent}%`,
                              }}
                              className="absolute top-1.5 bottom-1.5 bg-[var(--ink)] hover:bg-[var(--accent-strong)] text-white rounded-md p-1.5 shadow-sm text-xs cursor-pointer transition-all duration-150 flex flex-col justify-between overflow-hidden z-20 group"
                              title={`${b.userName} (${sDate.toLocaleTimeString('es-MX', OPC_HORA)} - ${eDate.toLocaleTimeString('es-MX', OPC_HORA)})`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-bold text-[11px] truncate">{b.userName}</span>
                                <span className="text-[11px] font-mono bg-white/20 px-1 rounded shrink-0">
                                  {b.durationHours}h
                                </span>
                              </div>
                              <div className="text-[11px] font-mono text-slate-300 truncate">
                                {sDate.toLocaleTimeString('es-MX', OPC_HORA)} -{' '}
                                {eDate.toLocaleTimeString('es-MX', OPC_HORA)}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Booking Details Inspector Drawer / Modal */}
      {selectedBookingDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl border border-[var(--hairline-strong)] p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Detalle de la reserva
                </span>
                <h4 className="font-bold text-base text-[var(--ink)]">
                  Reserva {selectedBookingDetails.code}
                </h4>
              </div>
              <button
                onClick={() => setSelectedBookingDetails(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Miembro:</span>
                <span className="font-bold text-slate-900">{selectedBookingDetails.userName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Email:</span>
                <span className="font-mono">{selectedBookingDetails.userEmail}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Espacio:</span>
                <span className="font-semibold">{selectedBookingDetails.spaceName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Horario:</span>
                <span className="font-mono text-[var(--accent-strong)]">
                  {new Date(selectedBookingDetails.startDateTime).toLocaleTimeString('es-MX', OPC_HORA)} -{' '}
                  {new Date(selectedBookingDetails.endDateTime).toLocaleTimeString('es-MX', OPC_HORA)}{' '}
                  ({selectedBookingDetails.durationHours} hrs)
                </span>
              </div>
              <div className="py-1 border-b border-slate-100">
                <span className="text-slate-500 block mb-1">Extras Añadidos:</span>
                {selectedBookingDetails.extras.length > 0 ? (
                  <ul className="space-y-0.5 pl-2">
                    {selectedBookingDetails.extras.map((ex, i) => (
                      <li key={i} className="text-slate-800">
                        • {ex.name} (${ex.calculatedCost})
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-slate-400 italic">Ningún extra</span>
                )}
              </div>
              <div className="flex justify-between py-1 font-bold text-sm text-[var(--ink)]">
                <span>Total Registrado:</span>
                <span className="font-mono text-[var(--accent-strong)]">
                  ${selectedBookingDetails.totalCalculado.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
                </span>
              </div>
            </div>

            {errorCancelar && (
              <p role="alert" className="p-2 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs">
                {errorCancelar}
              </p>
            )}

            <div className="pt-2 flex justify-between gap-2">
              <button
                type="button"
                onClick={cancelarSeleccionada}
                disabled={cancelando}
                className="px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              >
                Cancelar Reserva
              </button>
              <button
                type="button"
                onClick={() => setSelectedBookingDetails(null)}
                className="px-4 py-1.5 bg-[var(--ink)] text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
