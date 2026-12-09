import React, { useEffect, useRef, useState } from 'react';
import { Hanko } from './Motivos';

/** Native modal dialog: focus trap, Escape and focus restore come from the browser. */
export const Dialogo: React.FC<{ titulo: string; onCerrar: () => void; children: React.ReactNode }> = ({
  titulo,
  onCerrar,
  children,
}) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="jp-dialog"
      aria-label={titulo}
      onCancel={(evento) => {
        evento.preventDefault();
        onCerrar();
      }}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) onCerrar();
      }}
    >
      <div className="jp-dialog-body">{children}</div>
    </dialog>
  );
};

interface Pregunta {
  titulo: string;
  texto: string;
  accion: string;
  volver?: string;
  peligro?: boolean;
}

type Pendiente = Pregunta & { resolver: (acepto: boolean) => void };

/** Replacement for window.confirm. Render `dialogo` and await `confirmar(...)`. */
export const useConfirmar = () => {
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);

  const confirmar = (pregunta: Pregunta) =>
    new Promise<boolean>((resolver) => setPendiente({ ...pregunta, resolver }));

  const responder = (acepto: boolean) => {
    pendiente?.resolver(acepto);
    setPendiente(null);
  };

  const dialogo = pendiente && (
    <Dialogo titulo={pendiente.titulo} onCerrar={() => responder(false)}>
      <Hanko size={54} />
      <h3>{pendiente.titulo}</h3>
      <p>{pendiente.texto}</p>
      <div className="jp-dialog-actions">
        <button type="button" className="jp-btn jp-btn-line" onClick={() => responder(false)} autoFocus>
          {pendiente.volver ?? 'Volver'}
        </button>
        <button
          type="button"
          className={`jp-btn ${pendiente.peligro ? 'jp-btn-accent' : 'jp-btn-ink'}`}
          onClick={() => responder(true)}
        >
          {pendiente.accion}
        </button>
      </div>
    </Dialogo>
  );

  return { confirmar, dialogo };
};

export interface ResumenReserva {
  espacio: string;
  fecha: string;
  fechaIso: string;
  horario: string;
  total: number;
}

export const ReservaExitosa: React.FC<{ reserva: ResumenReserva; onCerrar: () => void }> = ({
  reserva,
  onCerrar,
}) => (
  <Dialogo titulo="Reservación confirmada" onCerrar={onCerrar}>
    <div className="jp-confetti" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => (
        <i key={i} style={{ '--i': i } as React.CSSProperties} />
      ))}
    </div>
    <Hanko texto="予約" size={96} escala={0.34} />
    <h3 className="jp-dialog-title-lg">¡Tu espacio está apartado!</h3>
    <dl className="jp-dialog-data">
      <div>
        <dt>Espacio</dt>
        <dd>{reserva.espacio}</dd>
      </div>
      <div>
        <dt>Fecha</dt>
        <dd>{reserva.fecha}</dd>
      </div>
      <div>
        <dt>Horario</dt>
        <dd>{reserva.horario}</dd>
      </div>
      <div>
        <dt>Subtotal</dt>
        <dd>${reserva.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN + IVA</dd>
      </div>
    </dl>
    <div className="jp-dialog-actions">
      <button type="button" className="jp-btn jp-btn-accent" onClick={onCerrar} autoFocus>
        Entendido
      </button>
    </div>
  </Dialogo>
);

export const Resultado: React.FC<{ tipo: 'ok' | 'error'; titulo: string; texto: string; onCerrar: () => void }> = ({
  tipo,
  titulo,
  texto,
  onCerrar,
}) => (
  <Dialogo titulo={titulo} onCerrar={onCerrar}>
    <span className={`jp-result-icon${tipo === 'error' ? ' is-error' : ''}`} aria-hidden="true">
      {tipo === 'ok' ? '✓' : '!'}
    </span>
    <h3>{titulo}</h3>
    <p role={tipo === 'error' ? 'alert' : 'status'}>{texto}</p>
    <div className="jp-dialog-actions">
      <button type="button" className="jp-btn jp-btn-ink" onClick={onCerrar} autoFocus>
        Entendido
      </button>
    </div>
  </Dialogo>
);
