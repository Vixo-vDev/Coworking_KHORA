import React, { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { PasoAcceso, mensajeDeError, validarContrasena } from '../../auth/cognito';
import { Aviso, CampoContrasena } from './Campos';

interface NewPasswordFormProps {
  email: string;
  onPaso: (paso: PasoAcceso) => void;
  onVolver: () => void;
}

export const NewPasswordForm: React.FC<NewPasswordFormProps> = ({ email, onPaso, onVolver }) => {
  const { completarNuevaContrasena } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    const invalida = validarContrasena(password);
    if (invalida) return setError(invalida);
    if (password !== confirmar) return setError('Las contraseñas no coinciden.');

    setError(null);
    setEnviando(true);
    try {
      const paso = await completarNuevaContrasena(password);
      setPassword('');
      setConfirmar('');
      onPaso(paso);
    } catch (fallo) {
      setError(mensajeDeError(fallo));
      setEnviando(false);
    }
  };

  return (
    <form className="jp-access-form" onSubmit={enviar}>
      {error && <Aviso>{error}</Aviso>}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <CampoContrasena
        id="nueva-password"
        etiqueta="Contraseña nueva"
        autoComplete="new-password"
        required
        ayuda="Mínimo 8 caracteres, con mayúscula, minúscula y número."
        value={password}
        onChange={(evento) => setPassword(evento.target.value)}
      />
      <CampoContrasena
        id="nueva-confirmar"
        etiqueta="Confirma tu contraseña"
        autoComplete="new-password"
        required
        value={confirmar}
        onChange={(evento) => setConfirmar(evento.target.value)}
      />
      <button type="submit" className="jp-btn jp-btn-accent jp-access-button" disabled={enviando}>
        {enviando ? 'Guardando…' : 'Guardar y entrar'}
      </button>
      <button type="button" className="ink-link jp-access-link jp-center-link" onClick={onVolver}>
        Volver al inicio de sesión
      </button>
    </form>
  );
};
