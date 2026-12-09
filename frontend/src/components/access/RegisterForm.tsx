import React, { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import {
  confirmarRegistro,
  mensajeDeError,
  reenviarCodigo,
  registrarCuenta,
  validarContrasena,
} from '../../auth/cognito';
import { Aviso, Campo, CampoContrasena } from './Campos';

interface RegisterFormProps {
  onListo: (email: string) => void;
  onVolver: (email: string) => void;
}

const nombreDe = (fallo: unknown) => (fallo as { name?: string })?.name;
const esLimite = (fallo: unknown) =>
  nombreDe(fallo) === 'LimitExceededException' || nombreDe(fallo) === 'TooManyRequestsException';

export const RegisterForm: React.FC<RegisterFormProps> = ({ onListo, onVolver }) => {
  const { login } = useAuth();
  const [etapa, setEtapa] = useState<'datos' | 'codigo'>('datos');
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [privacidad, setPrivacidad] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [etapa]);

  const registrar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    const invalida = validarContrasena(password);
    if (invalida) return setError(invalida);
    if (password !== confirmar) return setError('Las contraseñas no coinciden.');
    if (!privacidad) return setError('Debes aceptar el aviso de privacidad.');

    setError(null);
    setEnviando(true);
    try {
      await registrarCuenta({ nombres, apellidos, email, password });
      setEtapa('codigo');
    } catch (fallo) {
      // Un correo ya registrado sigue el mismo camino para no revelar qué cuentas existen.
      if (nombreDe(fallo) === 'UsernameExistsException') setEtapa('codigo');
      else setError(mensajeDeError(fallo));
    } finally {
      setEnviando(false);
    }
  };

  const confirmarCodigo = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setError(null);
    setAviso(null);
    setEnviando(true);
    try {
      await confirmarRegistro(email, codigo);
    } catch (fallo) {
      setError(
        nombreDe(fallo) === 'NotAuthorizedException' ? 'El código no es correcto.' : mensajeDeError(fallo),
      );
      setEnviando(false);
      return;
    }
    try {
      const paso = await login(email, password);
      setPassword('');
      setConfirmar('');
      if (paso !== 'listo') onListo(email);
    } catch {
      setPassword('');
      setConfirmar('');
      onListo(email);
    }
  };

  const reenviar = async () => {
    setError(null);
    setAviso(null);
    try {
      await reenviarCodigo(email);
      setAviso('Si la cuenta está pendiente, enviamos un código nuevo.');
    } catch (fallo) {
      if (esLimite(fallo)) setError(mensajeDeError(fallo));
      else setAviso('Si la cuenta está pendiente, enviamos un código nuevo.');
    }
  };

  if (etapa === 'codigo') {
    return (
      <form className="jp-access-form" onSubmit={confirmarCodigo}>
        <Aviso tipo="ok">
          Si este correo es nuevo, enviamos un código a {email}. Si ya tienes cuenta, inicia sesión.
        </Aviso>
        {aviso && <Aviso tipo="ok">{aviso}</Aviso>}
        {error && <Aviso>{error}</Aviso>}
        <Campo
          id="registro-codigo"
          etiqueta="Código de verificación"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          value={codigo}
          onChange={(evento) => setCodigo(evento.target.value.trim())}
        />
        <button type="submit" className="jp-btn jp-btn-accent jp-access-button" disabled={enviando}>
          {enviando ? 'Confirmando…' : 'Confirmar y entrar'}
        </button>
        <div className="jp-access-links">
          <button type="button" className="ink-link jp-access-link" onClick={reenviar}>
            Reenviar código
          </button>
          <button type="button" className="ink-link jp-access-link" onClick={() => onVolver(email)}>
            Iniciar sesión
          </button>
        </div>
      </form>
    );
  }

  return (
    <form className="jp-access-form" onSubmit={registrar}>
      {error && <Aviso>{error}</Aviso>}
      <div className="jp-field-row">
        <Campo
          id="registro-nombres"
          etiqueta="Nombre(s)"
          name="given-name"
          autoComplete="given-name"
          autoCapitalize="words"
          maxLength={40}
          required
          value={nombres}
          onChange={(evento) => setNombres(evento.target.value)}
        />
        <Campo
          id="registro-apellidos"
          etiqueta="Apellidos"
          name="family-name"
          autoComplete="family-name"
          autoCapitalize="words"
          maxLength={40}
          required
          value={apellidos}
          onChange={(evento) => setApellidos(evento.target.value)}
        />
      </div>
      <p className="jp-field-help">Usa tu nombre real, sin apodos. No pedimos identificación oficial.</p>
      <Campo
        id="registro-email"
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
        id="registro-password"
        etiqueta="Contraseña"
        autoComplete="new-password"
        required
        ayuda="Mínimo 8 caracteres, con mayúscula, minúscula y número."
        value={password}
        onChange={(evento) => setPassword(evento.target.value)}
      />
      <CampoContrasena
        id="registro-confirmar"
        etiqueta="Confirma tu contraseña"
        autoComplete="new-password"
        required
        value={confirmar}
        onChange={(evento) => setConfirmar(evento.target.value)}
      />
      <label className="jp-check" htmlFor="registro-privacidad">
        <input
          id="registro-privacidad"
          type="checkbox"
          checked={privacidad}
          onChange={(evento) => setPrivacidad(evento.target.checked)}
        />
        <span>
          Acepto el{' '}
          <a className="ink-link" href="/privacidad" target="_blank" rel="noopener">
            aviso de privacidad
          </a>
        </span>
      </label>
      <button type="submit" className="jp-btn jp-btn-accent jp-access-button" disabled={enviando}>
        {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
      </button>
      <button
        type="button"
        className="ink-link jp-access-link jp-center-link"
        onClick={() => onVolver(email)}
      >
        Ya tengo cuenta
      </button>
    </form>
  );
};
