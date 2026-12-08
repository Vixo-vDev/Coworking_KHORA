import React, { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MEMBERSHIP_SPECS } from '../../data/membresias';
import { MembershipTier } from '../../types';

const PLANES = Object.keys(MEMBERSHIP_SPECS) as MembershipTier[];

export const MembersManager: React.FC = () => {
  const { allUsers, assignMembership } = useApp();
  const [guardando, setGuardando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const cambiarPlan = async (userId: string, nombre: string, plan: MembershipTier) => {
    const etiqueta = MEMBERSHIP_SPECS[plan].label;
    if (!confirm(`¿Asignar ${etiqueta} a ${nombre}? Sus créditos se ajustarán al cupo de ese plan.`)) {
      return;
    }
    setGuardando(userId);
    setAviso(null);
    const resultado = await assignMembership(userId, plan);
    setGuardando(null);
    setAviso(
      resultado.success
        ? { tipo: 'ok', texto: `${nombre} ahora tiene ${etiqueta}.` }
        : { tipo: 'error', texto: resultado.error ?? 'No se pudo asignar el plan.' },
    );
  };

  return (
    <div className="space-y-6">
      <div className="pb-2 border-b border-[var(--hairline-strong)]">
        <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">Miembros y Membresías</h2>
        <p className="text-xs text-[var(--ink-3)] mt-1">
          Consulta quién usa el espacio y asigna su plan. Una persona aparece aquí después de su primer ingreso.
        </p>
      </div>

      {aviso && (
        <div
          role={aviso.tipo === 'error' ? 'alert' : 'status'}
          className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            aviso.tipo === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {aviso.tipo === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{aviso.texto}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-[var(--hairline-strong)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--paper)] border-b border-[var(--hairline-strong)] text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Miembro</th>
                <th className="py-3 px-4">Correo</th>
                <th className="py-3 px-4">Créditos</th>
                <th className="py-3 px-4">Membresía</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-strong)]">
              {allUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">
                    Todavía no hay personas registradas.
                  </td>
                </tr>
              ) : (
                allUsers.map((usuario) => (
                  <tr key={usuario.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{usuario.name}</td>
                    <td className="py-3 px-4 text-slate-600">{usuario.email}</td>
                    <td className="py-3 px-4 font-mono">
                      {usuario.deskCredits} / {usuario.monthlyCredits}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Membresía de ${usuario.name}`}
                        value={usuario.membership}
                        disabled={guardando === usuario.id}
                        onChange={(evento) =>
                          cambiarPlan(usuario.id, usuario.name, evento.target.value as MembershipTier)
                        }
                        className="min-w-48 bg-[var(--paper)] border border-[var(--hairline-strong)] rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink)] cursor-pointer disabled:opacity-50"
                      >
                        {PLANES.map((plan) => (
                          <option key={plan} value={plan}>
                            {MEMBERSHIP_SPECS[plan].label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
