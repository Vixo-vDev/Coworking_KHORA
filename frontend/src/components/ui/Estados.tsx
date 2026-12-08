import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Hanko } from './Motivos';

export const Cargando: React.FC<{ texto?: string }> = ({ texto = 'Cargando tu información…' }) => (
  <div className="jp-state" role="status">
    <Hanko size={46} />
    <p>{texto}</p>
  </div>
);

export const AvisoError: React.FC<{ mensaje: string; onReintentar: () => void }> = ({
  mensaje,
  onReintentar,
}) => (
  <div className="jp-state" role="alert">
    <h2>No pudimos cargar esta sección.</h2>
    <p>{mensaje}</p>
    <button type="button" className="jp-btn jp-btn-ink" onClick={onReintentar}>
      <RefreshCw aria-hidden="true" /> Reintentar
    </button>
  </div>
);

export const AvisoApagado: React.FC<{ onReintentar: () => void }> = ({ onReintentar }) => (
  <div className="jp-state">
    <Hanko size={46} />
    <h2>Reservas en pausa.</h2>
    <p>
      La base operativa está apagada por ahora. Las reservas, espacios y miembros volverán cuando se
      encienda. Tu información financiera sigue disponible.
    </p>
    <button type="button" className="jp-btn jp-btn-line" onClick={onReintentar}>
      <RefreshCw aria-hidden="true" /> Volver a comprobar
    </button>
  </div>
);
