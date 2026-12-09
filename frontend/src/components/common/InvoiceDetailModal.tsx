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
    <div className="jp-sobrio fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div
        className="jp-factura relative flex flex-col w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[var(--hairline-strong)] overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={`Factura ${invoice.invoiceNumber}`}
      >
        <div className="jp-factura-head flex items-center justify-between gap-3 px-5 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-base">Factura interna</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                invoice.status === 'paid'
                  ? 'jp-chip-ok'
                  : 'jp-chip-warn'
              }`}
            >
              {invoice.status === 'paid' ? 'Pagada' : 'Pendiente de pago'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar factura"
            className="jp-no-print p-1.5 rounded-md hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="jp-factura-body p-5 space-y-3 text-sm text-[var(--ink)]">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-3 pb-3 border-b border-[var(--hairline-strong)]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-2xl font-bold tracking-tight text-[var(--ink)]">KHORA</span>
                <span className="text-xs uppercase tracking-widest text-[var(--accent-strong)] font-semibold border-l pl-2 border-[var(--hairline-strong)]">
                  Coworking Spaces
                </span>
              </div>
              <p className="text-xs text-slate-500">Documento interno sin validez fiscal.</p>
            </div>

            <div className="sm:text-right bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 w-full sm:w-auto">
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

          <div className="bg-white border border-[var(--hairline-strong)] px-3 py-2 rounded-lg">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Cliente</h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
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
                    <td className="py-1.5 px-3 font-medium text-slate-900">{item.description}</td>
                    <td className="py-1.5 px-3 text-right font-mono font-semibold whitespace-nowrap">
                      {item.total < 0 ? '-' : ''}${dinero(Math.abs(item.total))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <div className="w-full sm:w-64 space-y-1 text-xs bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal:</span>
                <span className="font-mono font-semibold">${dinero(invoice.subtotal)} MXN</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>IVA (16%):</span>
                <span className="font-mono font-semibold">+${dinero(invoice.ivaAmount)} MXN</span>
              </div>
              {invoice.retencionIva > 0 && (
                <div className="flex justify-between jp-warn-text">
                  <span>Retención IVA:</span>
                  <span className="font-mono">-${dinero(invoice.retencionIva)}</span>
                </div>
              )}
              {invoice.retencionIsr > 0 && (
                <div className="flex justify-between jp-warn-text">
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

        <div className="jp-no-print px-5 py-3 bg-[var(--paper)] border-t border-[var(--hairline-strong)] flex justify-end">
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
