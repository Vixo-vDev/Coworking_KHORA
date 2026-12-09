import React, { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { PaymentMethod } from '../../types';
import { ZONA_SEDE } from '../../lib/fechas';
import {
  CreditCard,
  DollarSign,
  Search,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  User,
  Clock,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { subirAlInicio } from '../../lib/ruta';
import { Resultado, useConfirmar } from '../ui/Dialogo';

export const PaymentManager: React.FC = () => {
  const { accounts, payments, recordManualPayment, currentUser } = useApp();

  const coworkers = accounts;
  // Se conserva hasta que el pago se guarda, para que un reintento no lo duplique.
  const idPago = useRef(crypto.randomUUID());
  const [guardando, setGuardando] = useState(false);

  // Form State
  const [selectedUserId, setSelectedUserId] = useState<string>(coworkers[0]?.id || '');
  const [amount, setAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transfer');
  const [folioComprobante, setFolioComprobante] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedUser = coworkers.find((u) => u.id === selectedUserId);
  const userBalance = selectedUser ?? { netBalance: 0, totalCharges: 0, totalPayments: 0 };

  // Fill outstanding balance
  const handlePayFullBalance = () => {
    if (userBalance.netBalance > 0) {
      setAmount(userBalance.netBalance.toFixed(2));
    }
  };

  const { confirmar, dialogo } = useConfirmar();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setErrorMessage('Por favor ingresa un monto válido mayor a 0.');
      return;
    }
    if (!selectedUserId) {
      setErrorMessage('Selecciona un usuario válido.');
      return;
    }

    const acepto = await confirmar({
      titulo: '¿Registrar el pago?',
      texto: `$${numAmount.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN a nombre de ${selectedUser?.name}. Los movimientos no se pueden editar ni borrar.`,
      accion: 'Registrar pago',
    });
    if (!acepto) return;

    setGuardando(true);
    const result = await recordManualPayment({
      paymentId: idPago.current,
      userId: selectedUserId,
      amount: numAmount,
      paymentMethod,
      folioComprobante: folioComprobante.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    setGuardando(false);

    subirAlInicio();
    if (result.success) {
      idPago.current = crypto.randomUUID();
      setSuccessMessage(
        `Pago de $${numAmount.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN registrado para ${selectedUser?.name}.`
      );
      setAmount('');
      setFolioComprobante('');
      setNotes('');
    } else {
      setErrorMessage(result.error ?? 'Error al registrar el pago.');
    }
  };

  const recentPayments = payments;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[var(--hairline-strong)]">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">
            Gestión y Registro Manual de Cobranza
          </h2>
          <p className="text-xs text-[var(--ink-3)] mt-1">
            Registra pagos recibidos por transferencia, terminal, efectivo o cheque.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[var(--paper-deep)] px-3 py-1.5 rounded-full border border-[var(--hairline-strong)] text-xs">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span className="font-semibold text-slate-800">Operador:</span>
          <span className="text-slate-600">{currentUser.name}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Register Payment Form (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[var(--hairline-strong)] p-6 shadow-xs space-y-5">
          <div className="border-b border-[var(--paper-deep)] pb-3">
            <h3 className="font-bold text-sm text-[var(--ink)] flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[var(--accent-strong)]" />
              <span>Registrar Nuevo Pago Recibido</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Se aplica al saldo del miembro al guardarlo.
            </p>
          </div>

          {dialogo}
          {successMessage && (
            <Resultado tipo="ok" titulo="Pago registrado" texto={successMessage} onCerrar={() => setSuccessMessage(null)} />
          )}
          {errorMessage && (
            <Resultado tipo="error" titulo="No se registró el pago" texto={errorMessage} onCerrar={() => setErrorMessage(null)} />
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* User Selector */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Seleccionar Miembro
              </label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)] cursor-pointer"
              >
                {coworkers.map((u) => {
                  const b = u;
                  return (
                    <option key={u.id} value={u.id}>
                      {u.name} — Saldo pendiente: ${b.netBalance.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
                    </option>
                  );
                })}
              </select>
              {coworkers.length === 0 && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Un miembro aparece aquí cuando tiene su primera reserva o membresía.
                </p>
              )}
            </div>

            {/* Selected User Balance Card */}
            {selectedUser && (
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[var(--ink)]">{selectedUser.name}</p>
                  <p className="text-[11px] text-slate-500">{selectedUser.email}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Plan: <span className="font-semibold uppercase">{selectedUser.membership}</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-slate-500">Saldo por Liquidar:</p>
                  <p className={`text-base font-bold font-mono ${
                    userBalance.netBalance > 0 ? 'text-[var(--accent-strong)]' : 'text-emerald-700'
                  }`}>
                    ${userBalance.netBalance.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </p>
                  {userBalance.netBalance > 0 && (
                    <button
                      type="button"
                      onClick={handlePayFullBalance}
                      className="text-[11px] font-semibold text-[var(--ink)] hover:underline cursor-pointer"
                    >
                      Pagar saldo total
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Amount */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Monto del Pago (MXN)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 font-mono font-bold">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg pl-7 pr-3 py-2 text-xs font-mono font-bold text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Método Físico / Canal de Pago
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'transfer', label: 'SPEI / Bancario' },
                  { id: 'pos_terminal', label: 'Terminal Tarjeta' },
                  { id: 'cash', label: 'Efectivo Recepción' },
                  { id: 'check', label: 'Cheque Certificado' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                    className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                      paymentMethod === m.id
                        ? 'border-[var(--ink)] bg-slate-100 font-bold text-[var(--ink)]'
                        : 'border-[var(--hairline-strong)] text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Folio / Reference */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Folio de Comprobante / Rastreo SPEI / Voucher POS
              </label>
              <input
                type="text"
                placeholder="Ej. SPEI-884920 o AUTH-94812"
                value={folioComprobante}
                onChange={(e) => setFolioComprobante(e.target.value)}
                className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 font-mono text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Observaciones u Horario de Recepción
              </label>
              <input
                type="text"
                placeholder="Ej. Recibido en turno vespertino"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
              />
            </div>

            <button
              type="submit"
              disabled={guardando || !selectedUserId}
              className="w-full py-2.5 rounded-lg bg-[var(--ink)] text-white font-semibold text-xs hover:bg-slate-800 transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{guardando ? 'Registrando…' : 'Registrar Pago en Sistema'}</span>
            </button>
          </form>
        </div>

        {/* Right Column: Recent Payments Audit Table (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[var(--hairline-strong)] overflow-hidden shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--paper-deep)] pb-3">
            <div>
              <h3 className="font-bold text-sm text-[var(--ink)]">
                Bitácora de Pagos Manuales Recientes
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Historial de pagos registrados por finanzas.
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
              {recentPayments.length} pagos
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--paper)] border-y border-[var(--hairline-strong)] text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Fecha</th>
                  <th className="py-2.5 px-3">Miembro</th>
                  <th className="py-2.5 px-3">Método / Folio</th>
                  <th className="py-2.5 px-3">Registrado Por</th>
                  <th className="py-2.5 px-3 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-strong)]">
                {recentPayments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No hay pagos registrados aún.
                    </td>
                  </tr>
                ) : (
                  recentPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3 text-slate-600 font-mono whitespace-nowrap">
                        {new Date(p.date).toLocaleDateString('es-MX', { timeZone: ZONA_SEDE,
                          day: '2-digit',
                          month: 'short',
                        })}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-slate-900">{p.userName}</p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-medium text-slate-700 capitalize">
                          {p.paymentMethod === 'pos_terminal'
                            ? 'Terminal Tarjeta'
                            : p.paymentMethod === 'transfer'
                            ? 'SPEI'
                            : p.paymentMethod === 'cash'
                            ? 'Efectivo'
                            : 'Cheque'}
                        </p>
                        {p.folioComprobante && (
                          <span className="font-mono text-[11px] text-[var(--accent-strong)]">
                            Ref: {p.folioComprobante}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-500 text-[11px]">
                        {p.staffName || 'Finanzas'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600 whitespace-nowrap">
                        +${p.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
