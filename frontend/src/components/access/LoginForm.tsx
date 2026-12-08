import React, { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { PasoAcceso, mensajeDeError } from '../../auth/cognito';
import { Aviso, Campo, CampoContrasena } from './Campos';

interface LoginFormProps {
  emailInicial: string;
  aviso: string | null;
  onPaso: (paso: PasoAcceso, email: string) => void;
  onOlvido: (email: string) => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ emailInicial, aviso, onPaso, onOlvido }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState(emailInicial);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const paso = await login(email, password);
      setPassword('');
      onPaso(paso, email);
    } catch (fallo) {
      setPassword('');
      setError(mensajeDeError(fallo));
      setEnviando(false);
    }
  };

  return (
    <form className="jp-access-form" onSubmit={enviar}>
      {aviso && <Aviso tipo="ok">{aviso}</Aviso>}
      {error && <Aviso>{error}</Aviso>}
      <Campo
        id="acceso-email"
        etiqueta="Correo electrónico"
        type="email"
        name="username"
        autoComplete="username"
        inputMode="email"
        required
        value={email}
        onChange={(evento) => setEmail(evento.target.value)}
      />
      <CampoContrasena
        id="acceso-password"
        etiqueta="Contraseña"
        name="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(evento) => setPassword(evento.target.value)}
      />
      <button type="button" className="ink-link jp-access-link" onClick={() => onOlvido(email)}>
        Olvidé mi contraseña
      </button>
      <button type="submit" className="jp-btn jp-btn-accent jp-access-button" disabled={enviando}>
        {enviando ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
};
