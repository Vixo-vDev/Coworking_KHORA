import React, { useEffect, useRef, useState } from 'react';
import { ChevronUp, LogOut } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useConfirmar } from './ui/Dialogo';

const GROUP_LABELS = { miembro: 'Miembro', admin: 'Recepción', finanzas: 'Finanzas' };

export const PerfilMenu: React.FC = () => {
  const { session, logout } = useAuth();
  const raiz = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const [abierto, setAbierto] = useState(false);

  const email = session?.email ?? '';
  const nombre = session?.nombre ?? '';
  const visible = nombre || email;
  const roles = (session?.groups ?? []).map((group) => GROUP_LABELS[group]).join(', ');

  const { confirmar, dialogo } = useConfirmar();

  const salir = async () => {
    setAbierto(false);
    const acepto = await confirmar({
      titulo: '¿Cerrar sesión?',
      texto: 'Tendrás que volver a entrar con tu correo y contraseña.',
      accion: 'Cerrar sesión',
      volver: 'Seguir aquí',
    });
    if (acepto) await logout();
  };

  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (evento: MouseEvent) => {
      if (!raiz.current?.contains(evento.target as Node)) setAbierto(false);
    };
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        setAbierto(false);
        boton.current?.focus();
      }
    };
    document.addEventListener('mousedown', alPulsar);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('mousedown', alPulsar);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [abierto]);

  return (
    <div className="jp-profile" ref={raiz}>
      <button
        ref={boton}
        type="button"
        className="jp-profile-trigger"
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-label={`Perfil de ${visible}`}
        onClick={() => setAbierto((actual) => !actual)}
      >
        <span className="jp-avatar" aria-hidden="true">
          {visible.charAt(0) || '?'}
        </span>
        <span className="jp-side-who">
          <span title={visible}>{visible}</span>
          <span>{roles}</span>
        </span>
        <ChevronUp className="jp-profile-chevron" aria-hidden="true" />
      </button>

      {abierto && (
        <div className="jp-profile-panel" role="dialog" aria-label="Tu perfil">
          <div className="jp-profile-head">
            <span className="jp-avatar jp-avatar-lg" aria-hidden="true">
              {visible.charAt(0) || '?'}
            </span>
            <span className="jp-tag-role">{roles}</span>
          </div>

          <dl className="jp-profile-data">
            <div>
              <dt>Nombre completo</dt>
              <dd className={nombre ? '' : 'is-empty'}>
                <span>{nombre || 'Sin registrar'}</span>
              </dd>
            </div>
            <div>
              <dt>Correo vinculado</dt>
              <dd>
                <span className="jp-profile-email">{email}</span>
              </dd>
            </div>
          </dl>
          <p className="jp-profile-note">Para corregir tu nombre, solicítalo a recepción.</p>

          <div className="jp-profile-actions">
            <button type="button" className="jp-profile-logout" onClick={salir}>
              <LogOut aria-hidden="true" /> Cerrar sesión
            </button>
          </div>
        </div>
      )}
      {dialogo}
    </div>
  );
};
