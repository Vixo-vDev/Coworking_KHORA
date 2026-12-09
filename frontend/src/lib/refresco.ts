import { useEffect, useRef } from 'react';

/**
 * Runs `refrescar` periodically and when the tab regains focus. Hidden tabs are skipped so
 * idle users do not consume the API rate limit.
 */
export const useRefresco = (refrescar: () => void, milisegundos = 10000) => {
  const actual = useRef(refrescar);
  actual.current = refrescar;

  useEffect(() => {
    const ejecutar = () => {
      if (document.visibilityState === 'visible') actual.current();
    };
    const intervalo = window.setInterval(ejecutar, milisegundos);
    window.addEventListener('focus', ejecutar);
    document.addEventListener('visibilitychange', ejecutar);
    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('focus', ejecutar);
      document.removeEventListener('visibilitychange', ejecutar);
    };
  }, [milisegundos]);
};
