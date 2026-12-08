import React from 'react';
import { Invoice } from '../../types';
import { ZONA_SEDE } from '../../lib/fechas';
import { Printer, X } from 'lucide-react';

interface InvoiceDetailModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

const dinero = (monto: number) =>
  monto.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({ invoice, onClose }) => {
  if (!invoice) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="jp-factura relative w-full max-w-3xl bg-white rounded-xl shadow-2xl border border-[var(--hairline-strong)] overflow-hidden my-8"
        role="dialog"
        aria-modal="true"
        aria-label={`Factura ${invoice.invoiceNumber}`}
      >
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[var(--hairline-strong)] bg-[var(--paper)]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-[var(--ink)] text-lg">Factura interna</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                invoice.status === 'paid'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              {invoice.status === 'paid' ? 'Pagada' : 'Pendiente de pago'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar factura"
            className="jp-no-print p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 md:p-8 space-y-6 text-sm text-[var(--ink)]">
          <div className="flex flex-col md:flex-row justify-between items-start gap-4 pb-6 border-b border-[var(--hairline-strong)]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-2xl font-bold tracking-tight text-[var(--ink)]">KHORA</span>
                <span className="text-xs uppercase tracking-widest text-[var(--accent-strong)] font-semibold border-l pl-2 border-[var(--hairline-strong)]">
                  Coworking Spaces
                </span>
              </div>
              <p className="text-xs text-slate-500">Documento interno sin validez fiscal.</p>
            </div>

            <div className="md:text-right bg-slate-50 p-3 rounded-lg border border-slate-200 w-full md:w-auto">
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Folio</p>
              <p className="text-base font-mono font-bold text-[var(--accent-strong)]">{invoice.invoiceNumber}</p>
              <p className="text-xs text-slate-500 mt-1">
                Periodo: <span className="font-semibold text-slate-700">{invoice.period}</span>
              </p>
              <p className="text-xs text-slate-500">
                Emisión:{' '}
                {new Date(invoice.issueDate).toLocaleDateString('es-MX', {
                  timeZone: ZONA_SEDE,
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[var(--hairline-strong)] p-4 rounded-lg">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Cliente</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500">Nombre o razón social:</p>
                <p className="font-semibold text-slate-900">{invoice.userRazonSocial || invoice.userName}</p>
              </div>
              <div>
                <p className="text-slate-500">RFC:</p>
                <p className="font-mono font-semibold text-slate-900">{invoice.userRfc || 'Sin registrar'}</p>
              </div>
            </div>
          </div>

          <div className="border border-[var(--hairline-strong)] rounded-lg overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[var(--paper)] border-b border-[var(--hairline-strong)] text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Concepto</th>
                  <th className="py-2.5 px-3 text-right">Importe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-strong)]">
                {invoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{item.description}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold whitespace-nowrap">
                      {item.total < 0 ? '-' : ''}${dinero(Math.abs(item.total))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <div className="w-full md:w-72 space-y-1.5 text-xs bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal:</span>
                <span className="font-mono font-semibold">${dinero(invoice.subtotal)} MXN</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>IVA (16%):</span>
                <span className="font-mono font-semibold">+${dinero(invoice.ivaAmount)} MXN</span>
              </div>
              {invoice.retencionIva > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Retención IVA:</span>
                  <span className="font-mono">-${dinero(invoice.retencionIva)}</span>
                </div>
              )}
              {invoice.retencionIsr > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Retención ISR:</span>
                  <span className="font-mono">-${dinero(invoice.retencionIsr)}</span>
                </div>
              )}
              <div className="border-t border-slate-300 pt-2 mt-2 flex justify-between text-sm font-bold text-[var(--ink)]">
                <span>Total:</span>
                <span className="font-mono text-base text-[var(--accent-strong)]">${dinero(invoice.total)} MXN</span>
              </div>
            </div>
          </div>
        </div>

        <div className="jp-no-print px-6 py-4 bg-[var(--paper)] border-t border-[var(--hairline-strong)] flex justify-end">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-white hover:bg-[var(--ink-2)] transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir o guardar PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
