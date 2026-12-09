import React, { useState } from 'react';
import { Coins, Sparkles, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MEMBERSHIP_SPECS } from '../../data/membresias';
import { MembershipTier } from '../../types';
import { Dialogo, Resultado } from '../ui/Dialogo';
import { subirAlInicio } from '../../lib/ruta';

const PLANES = Object.keys(MEMBERSHIP_SPECS) as MembershipTier[];

export const MembersManager: React.FC = () => {
  const { allUsers, assignMembership } = useApp();
  const [editando, setEditando] = useState<(typeof allUsers)[number] | null>(null);
  const [elegido, setElegido] = useState<MembershipTier>('none');
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const abrir = (usuario: (typeof allUsers)[number]) => {
    setElegido(usuario.membership);
    setEditando(usuario);
  };

  const asignar = async () => {
    if (!editando) return;
    setGuardando(true);
    const resultado = await assignMembership(editando.id, elegido);
    setGuardando(false);
    setEditando(null);
    subirAlInicio();
    setAviso(
      resultado.success
        ? { tipo: 'ok', texto: `${editando.name} ahora tiene ${MEMBERSHIP_SPECS[elegido].label}.` }
        : { tipo: 'error', texto: resultado.error ?? 'No se pudo asignar el plan.' },
    );
  };

  const conPlan = allUsers.filter((usuario) => usuario.membership !== 'none').length;
  const creditos = allUsers.reduce((suma, usuario) => suma + usuario.deskCredits, 0);

  return (
    <div className="jp-sobrio space-y-6">
      <div className="pb-2 border-b border-[var(--hairline-strong)]">
        <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">Miembros y Membresías</h2>
        <p className="text-xs text-[var(--ink-3)] mt-1">
          Consulta quién usa el espacio y asigna su plan. Una persona aparece aquí después de su primer ingreso.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="jp-money is-charges">
          <Users aria-hidden="true" />
          <span>Miembros</span>
          <p>{allUsers.length}</p>
          <em>Personas que ya ingresaron.</em>
        </div>
        <div className="jp-money is-due">
          <Sparkles aria-hidden="true" />
          <span>Con plan activo</span>
          <p>{conPlan}</p>
          <em>{allUsers.length - conPlan} sin membresía.</em>
        </div>
        <div className="jp-money is-payments">
          <Coins aria-hidden="true" />
          <span>Créditos disponibles</span>
          <p>{creditos}</p>
          <em>Suma de todos los miembros.</em>
        </div>
      </div>

      {aviso && (
        <Resultado
          tipo={aviso.tipo}
          titulo={aviso.tipo === 'ok' ? 'Membresía actualizada' : 'No se pudo asignar'}
          texto={aviso.texto}
          onCerrar={() => setAviso(null)}
        />
      )}

      {editando && (
        <Dialogo titulo={`Membresía de ${editando.name}`} onCerrar={() => setEditando(null)}>
          <h3>Membresía de {editando.name}</h3>
          <p>Elige un plan. Sus créditos se ajustarán al cupo del plan.</p>
          <div className="jp-plan-picker" role="radiogroup" aria-label="Planes">
            {PLANES.map((plan) => {
              const datos = MEMBERSHIP_SPECS[plan];
              return (
                <label key={plan} className="jp-plan-option">
                  <input type="radio" name="plan" checked={elegido === plan} onChange={() => setElegido(plan)} />
                  <strong>{datos.label}</strong>
                  <b>{datos.price ? `$${datos.price.toLocaleString('es-MX')} /mes` : 'Sin costo'}</b>
                  <span>{datos.roomDiscount}% en salas · {datos.monthlyDeskCredits} créditos</span>
                  {editando.membership === plan && <em>Plan actual</em>}
                </label>
              );
            })}
          </div>
          <div className="jp-dialog-actions">
            <button type="button" className="jp-btn jp-btn-line" onClick={() => setEditando(null)}>
              Volver
            </button>
            <button
              type="button"
              className="jp-btn jp-btn-accent"
              onClick={asignar}
              disabled={guardando || elegido === editando.membership}
            >
              {guardando ? 'Asignando…' : 'Asignar plan'}
            </button>
          </div>
        </Dialogo>
      )}

      <div className="bg-white rounded-xl border border-[var(--hairline-strong)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="jp-thead uppercase tracking-wider font-semibold">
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
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <span className="jp-person">
                        <span className="jp-dot" aria-hidden="true">
                          {(usuario.name || usuario.email).charAt(0).toUpperCase()}
                        </span>
                        {usuario.name}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{usuario.email}</td>
                    <td className="py-3 px-4 font-mono">
                      {usuario.deskCredits} / {usuario.monthlyCredits}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`jp-badge ${usuario.membership === 'none' ? 'is-none' : ''}`}>
                        {MEMBERSHIP_SPECS[usuario.membership].label}
                      </span>
                      <button
                        type="button"
                        onClick={() => abrir(usuario)}
                        className="jp-btn jp-btn-accent whitespace-nowrap"
                      >
                        Cambiar plan
                      </button>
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
