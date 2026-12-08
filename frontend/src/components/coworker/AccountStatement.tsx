import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Invoice, TransactionType } from '../../types';
import { InvoiceDetailModal } from '../common/InvoiceDetailModal';
import { ZONA_SEDE } from '../../lib/fechas';
import {
  CreditCard,
  FileText,
  DollarSign,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  Building,
  Save,
  Clock,
  Printer,
} from 'lucide-react';

const ETIQUETAS: Record<TransactionType, string> = {
  booking_charge: 'Reserva',
  booking_reversal: 'Cancelación',
  membership_charge: 'Membresía',
  invoice_tax: 'Impuestos',
  manual_payment: 'Pago',
};

export const AccountStatement: React.FC = () => {
  const { currentUser, transactions, invoices, getUserBalance, updateFiscalData } = useApp();

  const [activeTab, setActiveTab] = useState<'transactions' | 'invoices' | 'fiscal'>('transactions');
  const [txFilter, setTxFilter] = useState<string>('all');
  const [selectedInvoiceForModal, setSelectedInvoiceForModal] = useState<Invoice | null>(null);

  // Fiscal form state
  const [fiscalForm, setFiscalForm] = useState(currentUser.fiscalData);
  const [fiscalSavedSuccess, setFiscalSavedSuccess] = useState(false);
  const [fiscalError, setFiscalError] = useState<string | null>(null);
  const [fiscalSaving, setFiscalSaving] = useState(false);

  const balance = getUserBalance(currentUser.id);

  // User transactions
  const userTransactions = transactions
    .filter((t) => t.userId === currentUser.id)
    .filter((t) => {
      if (txFilter === 'all') return true;
      return t.type === txFilter;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // User invoices
  const userInvoices = invoices.filter((inv) => inv.userId === currentUser.id);

  const handleSaveFiscal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFiscalError(null);
    setFiscalSaving(true);
    const resultado = await updateFiscalData(fiscalForm);
    setFiscalSaving(false);
    if (!resultado.success) {
      setFiscalError(resultado.error ?? 'No se pudieron guardar los datos.');
      return;
    }
    setFiscalSavedSuccess(true);
    setTimeout(() => setFiscalSavedSuccess(false), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[var(--hairline-strong)]">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">
            Estado de Cuenta & Facturación
          </h2>
          <p className="text-xs text-[var(--ink-3)] mt-1">
            Consulta tus movimientos, cargos de reservas, pagos registrados y facturas internas.
          </p>
        </div>

              </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Cargos */}
        <div className="bg-white p-5 rounded-xl border border-[var(--hairline-strong)] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Cargos Acumulados</span>
            <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-700">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono text-[var(--ink)] tnum">
            ${balance.totalCharges.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            <span className="text-xs font-normal text-slate-500 ml-1">MXN</span>
          </p>
          <p className="text-[11px] text-slate-400">
            Membresías, reservas, extras e impuestos, menos cancelaciones.
          </p>
        </div>

        {/* Total Pagos Registrados */}
        <div className="bg-white p-5 rounded-xl border border-[var(--hairline-strong)] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Pagos Registrados</span>
            <div className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono text-emerald-600 tnum">
            ${balance.totalPayments.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            <span className="text-xs font-normal text-slate-500 ml-1">MXN</span>
          </p>
          <p className="text-[11px] text-slate-400">
            Pagos en transferencia, terminal, efectivo o cheque registrados por finanzas.
          </p>
        </div>

        {/* Saldo Actual */}
        <div className={`p-5 rounded-xl border shadow-xs space-y-2 ${
          balance.netBalance > 0
            ? 'bg-amber-50/50 border-amber-200'
            : 'bg-emerald-50/50 border-emerald-200'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
              Saldo Actual Neto
            </span>
            <DollarSign className={`w-4 h-4 ${balance.netBalance > 0 ? 'text-amber-600' : 'text-emerald-600'}`} />
          </div>
          <p className={`text-2xl font-bold font-mono tnum ${
            balance.netBalance > 0 ? 'text-[var(--accent-strong)]' : 'text-emerald-800'
          }`}>
            ${balance.netBalance.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            <span className="text-xs font-normal text-slate-600 ml-1">MXN</span>
          </p>
          <div className="flex items-center gap-1.5 text-xs font-medium">
            {balance.netBalance > 0 ? (
              <span className="text-amber-800 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Pendiente de pago
              </span>
            ) : (
              <span className="text-emerald-800 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Al corriente sin adeudos
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hairline-strong)] pb-2">
        <button
          onClick={() => setActiveTab('transactions')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'transactions'
              ? 'bg-[var(--ink)] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Libro de Movimientos ({userTransactions.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('invoices')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'invoices'
              ? 'bg-[var(--ink)] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Facturas Emitidas ({userInvoices.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('fiscal')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'fiscal'
              ? 'bg-[var(--ink)] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Building className="w-3.5 h-3.5" />
          <span>Datos Fiscales</span>
        </button>
      </div>

      {/* Tab 1: Movimientos / Transacciones */}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-xl border border-[var(--hairline-strong)] overflow-hidden shadow-xs space-y-4 p-5">
          {/* Quick Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-700">Filtrar por tipo de registro:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'Todos' },
                { id: 'booking_charge', label: 'Cargos de Reservas' },
                { id: 'booking_reversal', label: 'Cancelaciones' },
                { id: 'membership_charge', label: 'Cuotas de Membresía' },
                { id: 'invoice_tax', label: 'Impuestos' },
                { id: 'manual_payment', label: 'Pagos Registrados' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setTxFilter(f.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    txFilter === f.id
                      ? 'bg-slate-200 text-[var(--ink)] font-semibold'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--paper)] border-y border-[var(--hairline-strong)] text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Fecha</th>
                  <th className="py-2.5 px-3">Concepto / Descripción</th>
                  <th className="py-2.5 px-3">Tipo</th>
                  <th className="py-2.5 px-3">Método / Folio</th>
                  <th className="py-2.5 px-3 text-right">Importe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-strong)]">
                {userTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No se encontraron movimientos registrados en este filtro.
                    </td>
                  </tr>
                ) : (
                  userTransactions.map((tx) => {
                    const isPayment = tx.type === 'manual_payment';
                    const reduceSaldo = tx.signedAmount < 0;
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 text-slate-600 font-mono whitespace-nowrap">
                          {new Date(tx.date).toLocaleDateString('es-MX', { timeZone: ZONA_SEDE,
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-medium text-slate-900">{tx.description}</p>
                          {tx.notes && <p className="text-[11px] text-slate-500 italic mt-0.5">{tx.notes}</p>}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              isPayment
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : tx.type === 'membership_charge'
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {ETIQUETAS[tx.type]}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">
                          {tx.folioComprobante || tx.referenceId || '-'}
                        </td>
                        <td className={`py-3 px-3 text-right font-mono font-bold whitespace-nowrap ${
                          reduceSaldo ? 'text-emerald-600' : 'text-[var(--ink)]'
                        }`}>
                          {reduceSaldo ? '-' : '+'}${tx.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Facturas Emitidas */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-xl border border-[var(--hairline-strong)] overflow-hidden shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[var(--ink)]">Facturas internas</h3>
            <p className="text-xs text-slate-500">Con IVA del 16% desglosado</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--paper)] border-y border-[var(--hairline-strong)] text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Folio</th>
                  <th className="py-2.5 px-3">Periodo</th>
                  <th className="py-2.5 px-3">Fecha Emisión</th>
                  <th className="py-2.5 px-3">Subtotal</th>
                  <th className="py-2.5 px-3">IVA (16%)</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-center">Estado</th>
                  <th className="py-2.5 px-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-strong)]">
                {userInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No hay facturas emitidas para este usuario aún.
                    </td>
                  </tr>
                ) : (
                  userInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-[var(--accent-strong)]">{inv.invoiceNumber}</td>
                      <td className="py-3 px-3 font-medium text-slate-800">{inv.period}</td>
                      <td className="py-3 px-3 text-slate-600 font-mono">
                        {new Date(inv.issueDate).toLocaleDateString('es-MX', { timeZone: ZONA_SEDE })}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600">
                        ${inv.subtotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600">
                        +${inv.ivaAmount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-[var(--ink)]">
                        ${inv.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            inv.status === 'paid'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {inv.status === 'paid' ? 'Pagada' : 'Pendiente'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedInvoiceForModal(inv)}
                          className="px-2.5 py-1 rounded bg-[var(--ink)] text-white hover:bg-slate-800 font-semibold text-[11px] transition-colors cursor-pointer"
                        >
                          Ver factura
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Datos Fiscales Form */}
      {activeTab === 'fiscal' && (
        <div className="bg-white rounded-xl border border-[var(--hairline-strong)] p-6 shadow-xs max-w-2xl">
          <div className="mb-4">
            <h3 className="font-bold text-sm text-[var(--ink)]">Datos Fiscales del Contribuyente</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Estos datos aparecerán en tus facturas internas al cierre de periodo.
            </p>
          </div>

          {fiscalSavedSuccess && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Datos fiscales actualizados correctamente.</span>
            </div>
          )}

          {fiscalError && (
            <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{fiscalError}</span>
            </div>
          )}

          <form onSubmit={handleSaveFiscal} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                RFC (Registro Federal de Contribuyentes)
              </label>
              <input
                type="text"
                required
                maxLength={13}
                value={fiscalForm.rfc}
                onChange={(e) => setFiscalForm({ ...fiscalForm, rfc: e.target.value.toUpperCase() })}
                className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 font-mono uppercase text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Razón Social / Nombre Fiscal
              </label>
              <input
                type="text"
                required
                value={fiscalForm.razonSocial}
                onChange={(e) => setFiscalForm({ ...fiscalForm, razonSocial: e.target.value })}
                className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Régimen Fiscal
              </label>
              <select
                value={fiscalForm.regimenFiscal}
                onChange={(e) => setFiscalForm({ ...fiscalForm, regimenFiscal: e.target.value })}
                className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
              >
                <option value="601 - General de Ley Personas Morales">601 - General de Ley Personas Morales</option>
                <option value="626 - Régimen Simplificado de Confianza (RESICO)">626 - Régimen Simplificado de Confianza (RESICO)</option>
                <option value="612 - Personas Físicas con Actividades Empresariales">612 - Personas Físicas con Actividades Empresariales</option>
                <option value="605 - Sueldos y Salarios">605 - Sueldos y Salarios</option>
                <option value="608 - Demás ingresos">608 - Demás ingresos</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Código Postal Fiscal
                </label>
                <input
                  type="text"
                  maxLength={5}
                  value={fiscalForm.codigoPostal}
                  onChange={(e) => setFiscalForm({ ...fiscalForm, codigoPostal: e.target.value })}
                  className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 font-mono text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Uso de la factura
                </label>
                <select
                  value={fiscalForm.usoCfdi}
                  onChange={(e) => setFiscalForm({ ...fiscalForm, usoCfdi: e.target.value })}
                  className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                >
                  <option value="G03 - Gastos en general">G03 - Gastos en general</option>
                  <option value="G01 - Adquisición de mercancías">G01 - Adquisición de mercancías</option>
                  <option value="S01 - Sin efectos fiscales">S01 - Sin efectos fiscales</option>
                </select>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={fiscalSaving}
                className="px-4 py-2.5 rounded-lg bg-[var(--ink)] text-white font-semibold text-xs hover:bg-slate-800 transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{fiscalSaving ? 'Guardando…' : 'Guardar Datos Fiscales'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice Viewer Modal */}
      {selectedInvoiceForModal && (
        <InvoiceDetailModal
          invoice={selectedInvoiceForModal}
          onClose={() => setSelectedInvoiceForModal(null)}
        />
      )}
    </div>
  );
};
