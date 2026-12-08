import React, { createContext, useContext, useEffect, useState } from 'react';
import { navegar, useRuta } from '../lib/ruta';
import {
  AuthSession,
  PasoAcceso,
  cerrarSesion,
  confirmarNuevaContrasena,
  iniciarSesion,
  isAuthConfigured,
  readStoredSession,
  renovarSesion,
  restaurarSesion,
} from './cognito';

interface AuthContextType {
  status: 'loading' | 'ready';
  session: AuthSession | null;
  error: string | null;
  login: (email: string, password: string) => Promise<PasoAcceso>;
  completarNuevaContrasena: (password: string) => Promise<PasoAcceso>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ruta = useRuta();
  const requiereAmplify = ruta !== '/' && ruta !== '/privacidad' && isAuthConfigured;
  const [restaurada, setRestaurada] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(readStoredSession);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!requiereAmplify || restaurada) return;
    let activo = true;
    restaurarSesion().then((actual) => {
      if (!activo) return;
      setSession(actual);
      setRestaurada(true);
    });
    return () => {
      activo = false;
    };
  }, [requiereAmplify, restaurada]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(async () => {
      const renovada = await renovarSesion();
      setSession(renovada);
      if (!renovada) setError('Tu sesión expiró. Inicia sesión de nuevo.');
    }, Math.max(0, session.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session]);

  const aplicar = ({ paso, session: nueva }: { paso: PasoAcceso; session: AuthSession | null }) => {
    if (nueva) {
      setSession(nueva);
      setError(null);
    }
    return paso;
  };

  const login = async (email: string, password: string) =>
    aplicar(await iniciarSesion(email, password));

  const completarNuevaContrasena = async (password: string) =>
    aplicar(await confirmarNuevaContrasena(password));

  const logout = async () => {
    await cerrarSesion();
    setSession(null);
    setError(null);
    navegar('/');
  };

  const status = requiereAmplify && !restaurada ? 'loading' : 'ready';

  return (
    <AuthContext.Provider
      value={{ status, session, error, login, completarNuevaContrasena, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
