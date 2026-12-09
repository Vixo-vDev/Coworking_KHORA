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
import { Dialogo, Resultado, useConfirmar } from '../ui/Dialogo';

export const StaffDashboard: React.FC = () => {
  const { spaces, bookings, allUsers, cancelBooking } = useApp();

  const [selectedDate, setSelectedDate] = useState(hoyEnSede);
  const [errorCancelar, setErrorCancelar] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const [cancelada, setCancelada] = useState<string | null>(null);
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

  const { confirmar, dialogo } = useConfirmar();

  const cancelarSeleccionada = async () => {
    if (!selectedBookingDetails) return;
    const acepto = await confirmar({
      titulo: '¿Cancelar la reserva?',
      texto: `La reserva ${selectedBookingDetails.code} de ${selectedBookingDetails.userName} dejará de estar apartada.`,
      accion: 'Cancelar reserva',
      volver: 'Conservarla',
      peligro: true,
    });
    if (!acepto) return;
    setErrorCancelar(null);
    setCancelando(true);
    const resultado = await cancelBooking(selectedBookingDetails.id);
    setCancelando(false);
    if (resultado.success) {
      setCancelada(selectedBookingDetails.code);
      setSelectedBookingDetails(null);
    } else setErrorCancelar(resultado.error ?? 'No se pudo cancelar la reserva.');
  };

  return (
    <div className="jp-sobrio space-y-6">
      {dialogo}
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
          <span className="px-2.5 py-1 rounded-full text-xs font-bold jp-chip-ok">
            {activeSpacesCount} Activos
          </span>
          {maintenanceCount > 0 && (
            <span className="px-2.5 py-1 rounded-full text-xs font-bold jp-chip-warn">
              {maintenanceCount} Mantenimiento
            </span>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="jp-money is-charges">
          <CalendarIcon aria-hidden="true" />
          <span>Reservas del día</span>
          <p>{dateBookings.length}</p>
          <em>Sesiones programadas.</em>
        </div>
        <div className="jp-money is-payments">
          <Clock aria-hidden="true" />
          <span>Horas reservadas</span>
          <p>{horasReservadas.toLocaleString('es-MX', { maximumFractionDigits: 2 })}</p>
          <em>En la fecha seleccionada.</em>
        </div>
        <div className="jp-money is-due">
          <AlertTriangle aria-hidden="true" />
          <span>En mantenimiento</span>
          <p>{maintenanceCount}</p>
          <em>Espacios bloqueados para reservar.</em>
        </div>
        <div className="jp-money is-clear">
          <Users aria-hidden="true" />
          <span>Miembros registrados</span>
          <p>{allUsers.length}</p>
          <em>Personas que ya ingresaron.</em>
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
            <span className="w-3 h-3 rounded jp-key-booked" />
            <span className="text-slate-600 font-medium">Reserva Confirmada</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded jp-key-blocked" />
            <span className="text-slate-600 font-medium">Mantenimiento</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded jp-key-free" />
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
            <div className="grid grid-cols-[220px_repeat(24,minmax(46px,1fr))] jp-thead text-[11px] font-mono">
              <div className="py-2.5 px-4 font-sans font-semibold">Espacio / Sala</div>
              {hours.map((h) => (
                <div key={h} className="py-2.5 text-center border-l border-white/20">
                  {h}:00
                </div>
              ))}
            </div>

            {/* Space Rows */}
            <div className="divide-y divide-[var(--hairline-strong)]">
              {spaces.map((space, indice) => {
                const spaceBookings = dateBookings.filter((b) => b.spaceId === space.id);
                const isMaintenance = space.status === 'maintenance';

                return (
                  <div
                    key={space.id}
                    className="grid grid-cols-[220px_repeat(24,minmax(46px,1fr))] relative items-center hover:bg-slate-50/40 transition-colors"
                  >
                    {/* Space Info Cell */}
                    <div className={`jp-space c${indice % 4} p-3 px-4 flex items-center justify-between bg-white z-10`}>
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
                        <div className="jp-blocked absolute inset-0 flex items-center justify-center text-xs font-bold">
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
                              className={`jp-booking absolute top-1.5 bottom-1.5 text-white rounded-lg p-1.5 text-xs cursor-pointer flex flex-col justify-between overflow-hidden z-20`}
                              title={`${b.userName} (${sDate.toLocaleTimeString('es-MX', OPC_HORA)} - ${eDate.toLocaleTimeString('es-MX', OPC_HORA)})`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-bold text-[11px] truncate">{b.userName}</span>
                                <span className="text-[11px] font-mono jp-hours-chip px-1 rounded shrink-0">
                                  {b.durationHours}h
                                </span>
                              </div>
                              <div className="text-[11px] font-mono truncate">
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

      {cancelada && (
        <Resultado tipo="ok" titulo="Reserva cancelada" texto={`La reserva ${cancelada} se canceló.`} onCerrar={() => setCancelada(null)} />
      )}

      {selectedBookingDetails && (
        <Dialogo titulo="Detalle de la reserva" onCerrar={() => setSelectedBookingDetails(null)}>
          <h3>Reserva {selectedBookingDetails.code}</h3>
          <dl className="jp-dialog-data">
            <div><dt>Miembro</dt><dd>{selectedBookingDetails.userName}</dd></div>
            <div><dt>Correo</dt><dd>{selectedBookingDetails.userEmail}</dd></div>
            <div><dt>Espacio</dt><dd>{selectedBookingDetails.spaceName}</dd></div>
            <div>
              <dt>Horario</dt>
              <dd>
                {new Date(selectedBookingDetails.startDateTime).toLocaleTimeString('es-MX', OPC_HORA)} -{' '}
                {new Date(selectedBookingDetails.endDateTime).toLocaleTimeString('es-MX', OPC_HORA)} ({selectedBookingDetails.durationHours} h)
              </dd>
            </div>
            <div>
              <dt>Extras</dt>
              <dd>{selectedBookingDetails.extras.map((extra) => extra.name).join(', ') || 'Ninguno'}</dd>
            </div>
            <div>
              <dt>Total registrado</dt>
              <dd>${selectedBookingDetails.totalCalculado.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</dd>
            </div>
          </dl>
          {errorCancelar && <p role="alert">{errorCancelar}</p>}
          <div className="jp-dialog-actions">
            <button type="button" className="jp-btn jp-btn-line" onClick={cancelarSeleccionada} disabled={cancelando}>
              Cancelar reserva
            </button>
            <button type="button" className="jp-btn jp-btn-ink" onClick={() => setSelectedBookingDetails(null)}>
              Cerrar
            </button>
          </div>
        </Dialogo>
      )}
    </div>
  );
};
