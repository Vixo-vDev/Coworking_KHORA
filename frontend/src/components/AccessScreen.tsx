import React, { useEffect, useState } from 'react';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { PasoAcceso, isAuthConfigured } from '../auth/cognito';
import { Enlace, subirAlInicio } from '../lib/ruta';
import { Aviso } from './access/Campos';
import { LoginForm } from './access/LoginForm';
import { NewPasswordForm } from './access/NewPasswordForm';
import { RegisterForm } from './access/RegisterForm';
import { RecoverForm } from './access/RecoverForm';
import { Enso, Eyebrow, Hanko } from './ui/Motivos';

type Modo = 'entrar' | 'registro' | 'nueva' | 'recuperar';

const TEXTOS: Record<Modo, { titulo: React.ReactNode; texto: string; etiqueta: string }> = {
  entrar: {
    titulo: <>Bienvenido <em>de vuelta</em>.</>,
    texto: 'Entra para reservar espacios, consultar tu cuenta y administrar tu día.',
    etiqueta: 'Acceso',
  },
  registro: {
    titulo: <>Crea tu <em>cuenta</em>.</>,
    texto: 'Regístrate con tu nombre completo y confirma tu correo para empezar a reservar.',
    etiqueta: 'Registro',
  },
  nueva: {
    titulo: <>Crea tu <em>contraseña</em>.</>,
    texto: 'Es tu primer ingreso. Cambia la contraseña temporal que recibiste por correo.',
    etiqueta: 'Primer ingreso',
  },
  recuperar: {
    titulo: <>Recupera tu <em>acceso</em>.</>,
    texto: 'Te enviaremos un código a tu correo para crear una contraseña nueva.',
    etiqueta: 'Recuperación',
  },
};

export const AccessScreen: React.FC<{ modoInicial?: Modo }> = ({ modoInicial = 'entrar' }) => {
  const { session, error, logout } = useAuth();
  const sinRol = Boolean(session && session.groups.length === 0);
  const [modo, setModo] = useState<Modo>(modoInicial);
  const [email, setEmail] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);

  const atenderPaso = (paso: PasoAcceso, correo = email) => {
    setEmail(correo);
    setAviso(null);
    if (paso === 'nueva-contrasena') setModo('nueva');
    if (paso === 'recuperar') setModo('recuperar');
  };

  const volver = (correo = email) => {
    setEmail(correo);
    setAviso(null);
    setModo('entrar');
  };

  useEffect(subirAlInicio, [modo]);

  const textos = TEXTOS[modo];

  return (
    <div className="jp-access">
      <aside className="jp-access-art" aria-hidden="true">
        <span className="jp-sun" />
        <span className="jp-access-vertical" lang="ja">
          ようこそ
        </span>
        <div className="jp-access-word is-revealed">
          <Enso />
          <span lang="ja">間</span>
        </div>
        <p className="jp-reading">
          <i>ma</i> · <span>sustantivo</span> · el espacio entre las cosas
        </p>
      </aside>

      <main className="jp-access-main">
        <Enlace className="ink-link jp-access-back" a="/">
          <ArrowLeft aria-hidden="true" /> Volver al inicio
        </Enlace>

        <section className="jp-access-card" aria-labelledby="titulo-acceso">
          <div className="jp-access-brand">
            <Hanko size={46} />
            <span className="jp-wordmark">KHORA</span>
          </div>

          <Eyebrow numeral="一" etiqueta={sinRol ? 'Acceso' : textos.etiqueta} kanji="入口" />

          <h1 id="titulo-acceso">{sinRol ? <>Falta tu <em>rol</em>.</> : textos.titulo}</h1>

          <p className="jp-access-text">
            {sinRol
              ? `Tu cuenta (${session?.email}) todavía no tiene un rol asignado. Pide a recepción que lo configure.`
              : textos.texto}
          </p>

          {error && !sinRol && <Aviso>{error}</Aviso>}
          {!isAuthConfigured && <Aviso>Falta configurar Cognito en las variables VITE_ del frontend.</Aviso>}

          {sinRol ? (
            <button type="button" className="jp-btn jp-btn-accent jp-access-button" onClick={logout}>
              Cerrar sesión
            </button>
          ) : (
            isAuthConfigured && (
              <>
                {modo === 'entrar' && (
                  <LoginForm
                    emailInicial={email}
                    aviso={aviso}
                    onPaso={atenderPaso}
                    onOlvido={(correo) => {
                      setEmail(correo);
                      setAviso(null);
                      setModo('recuperar');
                    }}
                  />
                )}
                {modo === 'registro' && (
                  <RegisterForm
                    onVolver={volver}
                    onListo={(correo) => {
                      volver(correo);
                      setAviso('Cuenta confirmada. Ya puedes entrar.');
                    }}
                  />
                )}
                {modo === 'nueva' && (
                  <NewPasswordForm email={email} onPaso={(paso) => atenderPaso(paso)} onVolver={() => volver()} />
                )}
                {modo === 'recuperar' && (
                  <RecoverForm
                    emailInicial={email}
                    onVolver={volver}
                    onListo={(correo) => {
                      volver(correo);
                      setAviso('Contraseña actualizada. Ya puedes entrar.');
                    }}
                  />
                )}
              </>
            )
          )}

          {!sinRol && (
            <p className="jp-access-note">
              <LockKeyhole aria-hidden="true" />
              <span>Tu conexión es cifrada y la sesión termina al cerrar esta pestaña.</span>
            </p>
          )}
        </section>

        {modo === 'entrar' && !sinRol && (
          <p className="jp-access-help">
            ¿Aún no tienes cuenta?{' '}
            <button
              type="button"
              className="ink-link jp-inline-link"
              onClick={() => {
                setAviso(null);
                setModo('registro');
              }}
            >
              Crear cuenta
            </button>
          </p>
        )}
      </main>
    </div>
  );
};
