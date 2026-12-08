import React, { useState } from 'react';
import {
  confirmarRecuperacion,
  mensajeDeError,
  solicitarCodigo,
  validarContrasena,
} from '../../auth/cognito';
import { Aviso, Campo, CampoContrasena } from './Campos';

interface RecoverFormProps {
  emailInicial: string;
  onListo: (email: string) => void;
  onVolver: (email: string) => void;
}

const esLimite = (fallo: unknown) => {
  const nombre = (fallo as { name?: string })?.name;
  return nombre === 'LimitExceededException' || nombre === 'TooManyRequestsException';
};

export const RecoverForm: React.FC<RecoverFormProps> = ({ emailInicial, onListo, onVolver }) => {
  const [etapa, setEtapa] = useState<'correo' | 'codigo'>('correo');
  const [email, setEmail] = useState(emailInicial);
  const [codigo, setCodigo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const pedirCodigo = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await solicitarCodigo(email);
      setEtapa('codigo');
    } catch (fallo) {
      // Salvo por límite de intentos, la respuesta no revela si la cuenta existe.
      if (esLimite(fallo)) setError(mensajeDeError(fallo));
      else setEtapa('codigo');
    } finally {
      setEnviando(false);
    }
  };

  const guardar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    const invalida = validarContrasena(password);
    if (invalida) return setError(invalida);
    if (password !== confirmar) return setError('Las contraseñas no coinciden.');

    setError(null);
    setEnviando(true);
    try {
      await confirmarRecuperacion(email, codigo, password);
      setPassword('');
      setConfirmar('');
      onListo(email);
    } catch (fallo) {
      const nombre = (fallo as { name?: string })?.name;
      setError(
        nombre === 'NotAuthorizedException' || nombre === 'UserNotFoundException'
          ? 'El código no es correcto.'
          : mensajeDeError(fallo),
      );
      setEnviando(false);
    }
  };

  if (etapa === 'correo') {
    return (
      <form className="jp-access-form" onSubmit={pedirCodigo}>
        {error && <Aviso>{error}</Aviso>}
        <Campo
          id="recuperar-email"
          etiqueta="Correo electrónico"
          type="email"
          name="username"
          autoComplete="username"
          inputMode="email"
          required
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
        />
        <button type="submit" className="jp-btn jp-btn-accent jp-access-button" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar código'}
        </button>
        <button
          type="button"
          className="ink-link jp-access-link jp-center-link"
          onClick={() => onVolver(email)}
        >
          Volver al inicio de sesión
        </button>
      </form>
    );
  }

  return (
    <form className="jp-access-form" onSubmit={guardar}>
      <Aviso tipo="ok">
        Si la cuenta existe y su correo está verificado, enviamos un código a {email}. Si no llega
        en unos minutos, pide ayuda a recepción.
      </Aviso>
      {error && <Aviso>{error}</Aviso>}
      <Campo
        id="recuperar-codigo"
        etiqueta="Código de verificación"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        value={codigo}
        onChange={(evento) => setCodigo(evento.target.value)}
      />
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <CampoContrasena
        id="recuperar-password"
        etiqueta="Contraseña nueva"
        autoComplete="new-password"
        required
        ayuda="Mínimo 8 caracteres, con mayúscula, minúscula y número."
        value={password}
        onChange={(evento) => setPassword(evento.target.value)}
      />
      <CampoContrasena
        id="recuperar-confirmar"
        etiqueta="Confirma tu contraseña"
        autoComplete="new-password"
        required
        value={confirmar}
        onChange={(evento) => setConfirmar(evento.target.value)}
      />
      <button type="submit" className="jp-btn jp-btn-accent jp-access-button" disabled={enviando}>
        {enviando ? 'Guardando…' : 'Cambiar contraseña'}
      </button>
      <button
        type="button"
        className="ink-link jp-access-link jp-center-link"
        onClick={() => onVolver(email)}
      >
        Volver al inicio de sesión
      </button>
    </form>
  );
};
