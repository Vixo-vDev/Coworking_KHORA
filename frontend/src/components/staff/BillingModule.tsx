import React, { useEffect, useState } from 'react';
import { etiquetaPeriodo, periodoActual } from '../../lib/fechas';
import { mensajeApi } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { BillingPreview, Invoice } from '../../types';
import { InvoiceDetailModal } from '../common/InvoiceDetailModal';
import {
  FileText,
  Settings,
  Play,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Percent,
  Receipt,
  Download,
  Eye,
  Building,
} from 'lucide-react';

export const BillingModule: React.FC = () => {
  const { billingConfig, saveBillingConfig, invoices, previewInvoices, generatePeriodInvoices } = useApp();

  const [periodo, setPeriodo] = useState(periodoActual);
  const periodName = etiquetaPeriodo(periodo);
  const [configForm, setConfigForm] = useState(billingConfig);
  const [selectedInvoiceForModal, setSelectedInvoiceForModal] = useState<Invoice | null>(null);
  const [executionResult, setExecutionResult] = useState<{ count: number; totalBilled: number } | null>(null);
  const [batchProjection, setBatchProjection] = useState<BillingPreview>({
    period: periodo,
    usersCount: 0,
    subtotal: 0,
    iva: 0,
    retIva: 0,
    retIsr: 0,
    total: 0,
  });
  const [cargandoPrevia, setCargandoPrevia] = useState(true);
  const [errorFacturacion, setErrorFacturacion] = useState<string | null>(null);
  const [guardandoConfig, setGuardandoConfig] = useState(false);
  const [configGuardada, setConfigGuardada] = useState(false);
  const [ejecutando, setEjecutando] = useState(false);

  useEffect(() => setConfigForm(billingConfig), [billingConfig]);

  const cargarPrevia = async () => {
    setCargandoPrevia(true);
    try {
      setBatchProjection(await previewInvoices(periodo));
      setErrorFacturacion(null);
    } catch (error) {
      setErrorFacturacion(mensajeApi(error));
    } finally {
      setCargandoPrevia(false);
    }
  };

  useEffect(() => {
    if (periodo) cargarPrevia();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodo, billingConfig.applyRetentionMoral]);

  const guardarReglas = async () => {
    setErrorFacturacion(null);
    setConfigGuardada(false);
    setGuardandoConfig(true);
    const resultado = await saveBillingConfig(configForm);
    setGuardandoConfig(false);
    if (!resultado.success) {
      setErrorFacturacion(resultado.error ?? 'No se pudieron guardar las reglas.');
      return;
    }
    setConfigGuardada(true);
    setTimeout(() => setConfigGuardada(false), 3000);
  };

  const handleRunBatch = async () => {
    if (!confirm(`¿Generar las facturas internas del periodo "${periodName}"?`)) return;
    setErrorFacturacion(null);
    setEjecutando(true);
    const result = await generatePeriodInvoices(periodo);
    setEjecutando(false);
    if (!result.success) {
      setErrorFacturacion(result.error ?? 'No se pudieron generar las facturas.');
      return;
    }
    setExecutionResult({ count: result.count ?? 0, totalBilled: result.totalBilled ?? 0 });
    setTimeout(() => setExecutionResult(null), 6000);
    await cargarPrevia();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[var(--hairline-strong)]">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">
            Módulo de Facturación
          </h2>
          <p className="text-xs text-[var(--ink-3)] mt-1">
            Cálculo con IVA del 16%, configuración de cortes y generación de facturas internas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">Último corte ejecutado:</span>
          <span className="px-3 py-1 bg-slate-100 border border-slate-200 text-slate-800 text-xs font-mono font-bold rounded-full">
            {billingConfig.lastExecutionDate || 'Pendiente'}
          </span>
        </div>
      </div>

      {executionResult && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold text-sm">Facturación ejecutada</p>
              <p className="text-emerald-700">
                Se generaron {executionResult.count} facturas internas por un total de{' '}
                <span className="font-mono font-bold">${executionResult.totalBilled.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</span>.
              </p>
            </div>
          </div>
          <span className="font-bold uppercase text-[11px] bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded">
            Sin CFDI
          </span>
        </div>
      )}

      {errorFacturacion && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs">
          {errorFacturacion}
        </div>
      )}

      {/* Grid: Config Panel + Batch Projection Trigger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Configuration Panel (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[var(--hairline-strong)] p-6 shadow-xs space-y-4">
          <div className="border-b border-[var(--paper-deep)] pb-3 flex items-center justify-between">
            <h3 className="font-bold text-sm text-[var(--ink)] flex items-center gap-2">
              <Settings className="w-4 h-4 text-[var(--accent-strong)]" />
              <span>Reglas de Facturación & Impuestos</span>
            </h3>
            <span className="text-[11px] font-bold uppercase bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
              IVA 16%
            </span>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Día de Corte Mensual (1 al 28)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="28"
                  value={configForm.cutOffDay}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, cutOffDay: parseInt(e.target.value) || 1 })
                  }
                  className="w-24 bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 font-mono font-bold text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
                />
                <span className="text-slate-500">de cada mes</span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Tasa de IVA Trasladado (Ley Mexicana)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value="16% (Tasa General)"
                  className="w-44 bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 font-bold text-slate-700"
                />
                <span className="text-[11px] text-slate-400">Art. 1° LIVA</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={configForm.applyRetentionMoral}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, applyRetentionMoral: e.target.checked })
                  }
                  className="mt-0.5 rounded text-[var(--accent-strong)] focus:ring-[var(--accent-strong)]"
                />
                <div>
                  <span className="font-bold text-slate-900 block">
                    Aplicar Retenciones para Personas Morales
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Calcula 10.6667% de retención de IVA y 10% de ISR. Es un supuesto del proyecto, no un cálculo fiscal validado.
                  </span>
                </div>
              </label>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={configForm.autoGenerateInvoices}
                  onChange={(e) => setConfigForm({ ...configForm, autoGenerateInvoices: e.target.checked })}
                  className="mt-0.5 rounded"
                />
                <div>
                  <span className="font-bold text-slate-900 block">Facturación automática</span>
                  <span className="text-[11px] text-slate-500">
                    Genera las facturas del mes en el día de corte. Está desactivada por defecto.
                  </span>
                </div>
              </label>
            </div>

            <button
              type="button"
              onClick={guardarReglas}
              disabled={guardandoConfig || configForm.cutOffDay < 1 || configForm.cutOffDay > 28}
              className="w-full px-4 py-2 rounded-lg bg-[var(--ink)] text-white font-semibold hover:bg-[var(--ink-2)] transition-colors cursor-pointer disabled:opacity-50"
            >
              {guardandoConfig ? 'Guardando…' : configGuardada ? 'Reglas guardadas' : 'Guardar reglas'}
            </button>

            <div>
              <label htmlFor="periodo-facturacion" className="block font-semibold text-slate-700 mb-1">
                Periodo a procesar
              </label>
              <input
                id="periodo-facturacion"
                type="month"
                max={periodoActual()}
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value)}
                className="w-full bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-strong)]"
              />
            </div>
          </div>
        </div>

        {/* Right: Batch Execution Simulation Card (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[var(--hairline-strong)] p-6 shadow-xs flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--paper-deep)] pb-3">
              <div>
                <h3 className="font-bold text-sm text-[var(--ink)] flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-600" />
                  <span>Previsualización del Periodo: {periodName}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {cargandoPrevia ? 'Calculando…' : 'Calculado por el servidor con reservas confirmadas y membresías.'}
                </p>
              </div>

              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--mist)] text-[var(--ink)]">
                {batchProjection.usersCount} usuarios con actividad
              </span>
            </div>

            {/* Tax Calculation breakdown grid */}
            <div className="bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Neto Proyectado:</span>
                <span className="font-mono font-semibold">${batchProjection.subtotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>+ IVA Trasladado (16% LIVA):</span>
                <span className="font-mono font-semibold">+${batchProjection.iva.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</span>
              </div>

              {billingConfig.applyRetentionMoral && (
                <>
                  <div className="flex justify-between text-amber-800">
                    <span>- Retención de IVA (10.6667%):</span>
                    <span className="font-mono">-${batchProjection.retIva.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</span>
                  </div>
                  <div className="flex justify-between text-amber-800">
                    <span>- Retención de ISR (10.0000%):</span>
                    <span className="font-mono">-${batchProjection.retIsr.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</span>
                  </div>
                </>
              )}

              <div className="border-t border-slate-300 pt-2 flex justify-between items-baseline">
                <div>
                  <span className="text-sm font-bold text-[var(--ink)]">Total a facturar en el periodo:</span>
                  <p className="text-[11px] text-slate-400">Incluye impuestos. Sin timbrado CFDI.</p>
                </div>
                <span className="text-2xl font-bold font-mono text-[var(--accent-strong)]">
                  ${batchProjection.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })} <span className="text-xs text-slate-500 font-normal">MXN</span>
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleRunBatch}
              disabled={ejecutando || cargandoPrevia || batchProjection.usersCount === 0}
              className={`w-full py-3 rounded-lg text-xs font-semibold text-white transition-all flex items-center justify-center gap-2 cursor-pointer ${
                ejecutando || cargandoPrevia || batchProjection.usersCount === 0
                  ? 'bg-slate-300 cursor-not-allowed'
                  : 'bg-[var(--accent-strong)] hover:bg-[var(--accent)] shadow-[0_2px_4px_rgba(194,65,12,0.25)]'
              }`}
            >
              <Play className="w-4 h-4 fill-white" />
              <span>{ejecutando ? 'Generando…' : 'Generar facturas del periodo'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* History of All Invoices Issued */}
      <div className="bg-white rounded-xl border border-[var(--hairline-strong)] overflow-hidden shadow-xs space-y-4 p-6">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h3 className="font-bold text-sm text-[var(--ink)]">
              Repositorio de Facturas Emitidas ({invoices.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Facturas internas generadas por periodo.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Total histórico: ${invoices.reduce((s, i) => s + i.total, 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--paper)] border-y border-[var(--hairline-strong)] text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-2.5 px-3">Folio</th>
                <th className="py-2.5 px-3">Cliente / Receptor</th>
                <th className="py-2.5 px-3">RFC</th>
                <th className="py-2.5 px-3">Periodo</th>
                <th className="py-2.5 px-3">Subtotal</th>
                <th className="py-2.5 px-3">IVA (16%)</th>
                <th className="py-2.5 px-3 text-right">Total Facturado</th>
                <th className="py-2.5 px-3 text-center">Estado</th>
                <th className="py-2.5 px-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-strong)]">
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    Todavía no hay facturas emitidas.
                  </td>
                </tr>
              )}
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-[var(--accent-strong)] whitespace-nowrap">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-slate-900">{inv.userRazonSocial || inv.userName}</p>
                    <p className="text-[11px] text-slate-400 truncate max-w-xs">{inv.userName}</p>
                  </td>
                  <td className="py-3 px-3 font-mono font-semibold text-slate-700">
                    {inv.userRfc || 'Sin registrar'}
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-800">
                    {inv.period}
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-600">
                    ${inv.subtotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-600">
                    +${inv.ivaAmount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-[var(--ink)] whitespace-nowrap">
                    ${inv.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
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
                      className="px-2.5 py-1 rounded bg-[var(--ink)] text-white hover:bg-slate-800 font-semibold text-[11px] transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Ver factura</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Modal */}
      {selectedInvoiceForModal && (
        <InvoiceDetailModal
          invoice={selectedInvoiceForModal}
          onClose={() => setSelectedInvoiceForModal(null)}
        />
      )}
    </div>
  );
};
