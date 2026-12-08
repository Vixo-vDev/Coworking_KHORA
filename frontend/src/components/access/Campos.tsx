import React, { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface CampoProps extends React.InputHTMLAttributes<HTMLInputElement> {
  etiqueta: string;
  ayuda?: string;
}

export const Campo: React.FC<CampoProps> = ({ etiqueta, ayuda, id, ...resto }) => {
  const generado = useId();
  const campoId = id ?? generado;
  const ayudaId = `${campoId}-ayuda`;

  return (
    <div className="jp-field">
      <label htmlFor={campoId}>{etiqueta}</label>
      <input id={campoId} aria-describedby={ayuda ? ayudaId : undefined} {...resto} />
      {ayuda && (
        <span className="jp-field-help" id={ayudaId}>
          {ayuda}
        </span>
      )}
    </div>
  );
};

export const CampoContrasena: React.FC<CampoProps> = ({ etiqueta, ayuda, id, ...resto }) => {
  const generado = useId();
  const campoId = id ?? generado;
  const ayudaId = `${campoId}-ayuda`;
  const [visible, setVisible] = useState(false);

  return (
    <div className="jp-field">
      <label htmlFor={campoId}>{etiqueta}</label>
      <div className="jp-password">
        <input
          id={campoId}
          type={visible ? 'text' : 'password'}
          aria-describedby={ayuda ? ayudaId : undefined}
          autoCapitalize="none"
          spellCheck={false}
          {...resto}
        />
        <button
          type="button"
          onClick={() => setVisible((actual) => !actual)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
      {ayuda && (
        <span className="jp-field-help" id={ayudaId}>
          {ayuda}
        </span>
      )}
    </div>
  );
};

export const Aviso: React.FC<{ tipo?: 'error' | 'ok'; children: React.ReactNode }> = ({
  tipo = 'error',
  children,
}) => (
  <p role={tipo === 'error' ? 'alert' : 'status'} className={`jp-access-alert${tipo === 'ok' ? ' is-ok' : ''}`}>
    {children}
  </p>
);
