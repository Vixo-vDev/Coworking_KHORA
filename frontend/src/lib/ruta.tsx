import React, { useEffect, useSyncExternalStore } from 'react';

const EVENTO = 'khora:ruta';

const suscribir = (aviso: () => void) => {
  window.addEventListener('popstate', aviso);
  window.addEventListener(EVENTO, aviso);
  return () => {
    window.removeEventListener('popstate', aviso);
    window.removeEventListener(EVENTO, aviso);
  };
};

export const useRuta = () => useSyncExternalStore(suscribir, () => window.location.pathname);

export const navegar = (destino: string, reemplazar = false) => {
  if (reemplazar) window.history.replaceState({}, '', destino);
  else window.history.pushState({}, '', destino);
  window.scrollTo(0, 0);
  window.dispatchEvent(new Event(EVENTO));
};

/** Brings the page back to the top after a form changes the screen or shows its result. */
export const subirAlInicio = (): void => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

export const Redirigir: React.FC<{ a: string }> = ({ a }) => {
  useEffect(() => navegar(a, true), [a]);
  return null;
};

type EnlaceProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & { a: string };

/** Enlace real que cambia de ruta sin recargar la página. */
export const Enlace: React.FC<EnlaceProps> = ({ a, onClick, children, ...resto }) => (
  <a
    href={a}
    onClick={(evento) => {
      onClick?.(evento);
      if (evento.defaultPrevented || evento.metaKey || evento.ctrlKey || evento.shiftKey) return;
      evento.preventDefault();
      navegar(a);
    }}
    {...resto}
  >
    {children}
  </a>
);
