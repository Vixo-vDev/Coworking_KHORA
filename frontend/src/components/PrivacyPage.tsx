import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Enlace } from '../lib/ruta';
import { Eyebrow, Hanko } from './ui/Motivos';

const SECCIONES = [
  {
    titulo: 'Sobre este sitio',
    texto:
      'KHORA Coworking Spaces es un proyecto académico. No es un servicio comercial y no debe usarse para contratar espacios reales.',
  },
  {
    titulo: 'Datos que guardamos',
    texto:
      'Nombre, apellidos, correo electrónico, membresía, créditos, reservas, cargos, pagos registrados y facturas internas. Si decides capturarlos, también tus datos fiscales.',
  },
  {
    titulo: 'Datos que no pedimos',
    texto:
      'No solicitamos ni guardamos identificaciones oficiales, CURP, fotografías, fecha de nacimiento ni datos de tarjetas. Tu contraseña la administra Amazon Cognito y no se guarda en nuestras bases de datos.',
  },
  {
    titulo: 'Para qué los usamos',
    texto:
      'Para crear tu cuenta, identificarte, administrar tus reservas, calcular tu saldo y generar tus facturas internas. No los vendemos ni los usamos para publicidad.',
  },
  {
    titulo: 'Dónde se almacenan',
    texto:
      'En servicios de Amazon Web Services ubicados en Estados Unidos (región de Ohio). Solo las personas con rol de recepción o finanzas ven la información necesaria para su función.',
  },
  {
    titulo: 'Tus opciones',
    texto:
      'Puedes pedir a recepción que consulte, corrija o elimine tus datos. Como es un entorno de práctica, la información puede borrarse cuando termine el proyecto.',
  },
];

export const PrivacyPage: React.FC = () => (
  <div className="jp-privacy">
    <main className="jp-privacy-inner">
      <Enlace className="ink-link jp-privacy-back" a="/">
        <ArrowLeft aria-hidden="true" /> Volver al inicio
      </Enlace>
      <div className="jp-access-brand">
        <Hanko size={42} />
        <span className="jp-wordmark">KHORA</span>
      </div>
      <Eyebrow numeral="一" etiqueta="Privacidad" kanji="安心" />
      <h1>
        Aviso de <em>privacidad</em>.
      </h1>
      <p className="jp-privacy-lede">Qué información guardamos, para qué la usamos y qué puedes hacer con ella.</p>
      <div className="jp-privacy-list">
        {SECCIONES.map((seccion) => (
          <section key={seccion.titulo}>
            <h2>{seccion.titulo}</h2>
            <p>{seccion.texto}</p>
          </section>
        ))}
      </div>
    </main>
  </div>
);
