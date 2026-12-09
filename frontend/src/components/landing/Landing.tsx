import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { revealOnScroll, seeded } from '../../lib/reveal';
import { Enlace } from '../../lib/ruta';
import { Enso, Eyebrow, Hanko, Trazo } from '../ui/Motivos';
import { ESPACIOS, GARANTIAS, IMAGEN_HERO, PASOS, PLANES, PREGUNTAS, moneda } from './datos';

const NAVEGACION = [
  { href: '#espacios', texto: 'Espacios' },
  { href: '#como-funciona', texto: 'Cómo funciona' },
  { href: '#membresias', texto: 'Membresías' },
  { href: '#preguntas', texto: 'Preguntas' },
];

const Encabezado: React.FC<{ destino: string; accion: string }> = ({ destino, accion }) => {
  const [desplazado, setDesplazado] = useState(false);

  useEffect(() => {
    const actualizar = () => setDesplazado(window.scrollY > 24);
    window.addEventListener('scroll', actualizar, { passive: true });
    actualizar();
    return () => window.removeEventListener('scroll', actualizar);
  }, []);

  return (
    <header className={`jp-header${desplazado ? ' is-scrolled' : ''}`}>
      <a className="jp-brand" href="#inicio" aria-label="KHORA, ir al inicio">
        <Hanko size={34} />
        <span className="jp-wordmark">KHORA</span>
      </a>
      <nav className="jp-links" aria-label="Secciones">
        {NAVEGACION.map((item) => (
          <a key={item.href} href={item.href}>
            {item.texto}
          </a>
        ))}
      </nav>
      <Enlace className="jp-btn jp-btn-ink jp-btn-sm" a={destino}>
        {accion}
      </Enlace>
    </header>
  );
};

const Particulas: React.FC = () => {
  const hojas = useMemo(() => {
    const azar = seeded(11);
    return Array.from({ length: 12 }, () => ({
      left: azar() * 100,
      size: 7 + azar() * 7,
      fall: 16 + azar() * 12,
      sway: 3 + azar() * 3,
      delay: -azar() * 26,
      alt: azar() < 0.35,
    }));
  }, []);

  return (
    <div className="jp-particles">
      {hojas.map((hoja, indice) => (
        <span
          key={indice}
          className="jp-fall"
          style={
            {
              left: `${hoja.left}%`,
              '--size': `${hoja.size}px`,
              '--fall': `${hoja.fall}s`,
              '--sway': `${hoja.sway}s`,
              '--delay': `${hoja.delay}s`,
            } as React.CSSProperties
          }
        >
          <i className={hoja.alt ? 'alt' : ''} />
        </span>
      ))}
    </div>
  );
};

// Every glyph here must be part of the brush font request in index.html.
const KanjiFlotantes: React.FC<{ glifos: string[] }> = ({ glifos }) => (
  <div className="jp-drift" aria-hidden="true">
    {glifos.map((glifo) => (
      <span key={glifo} lang="ja">
        {glifo}
      </span>
    ))}
  </div>
);

const Palabra: React.FC<{ i: number; acento?: boolean; children: string }> = ({
  i,
  acento,
  children,
}) => (
  <span className={`jp-word${acento ? ' jp-accent' : ''}`} style={{ '--i': i } as React.CSSProperties}>
    <span>{children}</span>
    {acento && <Trazo />}
  </span>
);

const Hero: React.FC<{ destino: string; accion: string }> = ({ destino, accion }) => (
  <section className="jp-hero" id="inicio">
    <div className="jp-backdrop" aria-hidden="true">
      <span className="jp-sun" />
      <span className="jp-vertical" lang="ja">
        空間
      </span>
      <KanjiFlotantes glifos={['空', '間', '予', '約', '働', '机']} />
      <Particulas />
    </div>
    <div className="jp-wrap jp-hero-grid">
      <div className="jp-copy">
        <p className="jp-kicker">
          <Hanko size={46} />
          <span>
            <span lang="ja">間</span> · <i>ma</i>, el espacio entre las cosas
          </span>
        </p>
        <h1>
          <Palabra i={0}>Un</Palabra> <Palabra i={1}>lugar</Palabra> <Palabra i={2}>para</Palabra>{' '}
          <Palabra i={3}>trabajar</Palabra>{' '}
          <Palabra i={4} acento>
            en calma.
          </Palabra>
        </h1>
        <p className="jp-lede">
          Salas, cabinas y escritorios que reservas en minutos, a cualquier hora y sin choques de
          horario.
        </p>
        <div className="jp-cta">
          <Enlace className="jp-btn jp-btn-accent" a={destino}>
            {accion}
          </Enlace>
          <a className="ink-link" href="#espacios">
            Ver espacios <span aria-hidden="true">↓</span>
          </a>
        </div>
        <ul className="jp-facts">
          <li>Reservas 24/7</li>
          <li>Desde ${moneda(ESPACIOS[2].desde)} por hora</li>
          <li>Membresías con créditos</li>
        </ul>
      </div>
      <figure className="jp-visual">
        <img
          src={IMAGEN_HERO}
          alt="Sala de juntas amplia con mesa central y luz natural"
          width={600}
          height={420}
          fetchPriority="high"
        />
        <figcaption>Sala Cúpula Boardroom, hasta 16 personas</figcaption>
      </figure>
    </div>
  </section>
);

const Espacios: React.FC = () => (
  <section className="section" id="espacios">
    <div className="jp-wrap">
      <header className="jp-head jp-center" data-reveal>
        <Eyebrow numeral="一" etiqueta="Espacios" kanji="空間" />
        <h2>
          Cada tarea pide su <em>propio lugar</em>.
        </h2>
        <p className="jp-head-lede">Elige según cuántas personas son y qué necesitan hacer hoy.</p>
      </header>
      <ul className="jp-cards">
        {ESPACIOS.map((espacio) => (
          <li key={espacio.nombre} data-reveal>
            <article className="jp-card">
              <img src={espacio.imagen} alt={espacio.alt} width={600} height={400} loading="lazy" />
              <div className="jp-card-body">
                <span className="jp-card-kanji" lang="ja" aria-hidden="true">
                  {espacio.kanji}
                </span>
                <h3>{espacio.nombre}</h3>
                <p>{espacio.texto}</p>
                <p className="jp-price">
                  Desde ${moneda(espacio.desde)} <small>MXN por hora + IVA</small>
                </p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const ComoFunciona: React.FC = () => (
  <section className="section jp-band" id="como-funciona">
    <div className="jp-wrap">
      <header className="jp-head jp-center" data-reveal>
        <Eyebrow numeral="二" etiqueta="Cómo funciona" kanji="仕組み" />
        <h2>
          Tres pasos y <em>listo</em>.
        </h2>
      </header>
      <ol className="jp-flow" data-reveal>
        {PASOS.map((paso, indice) => (
          <React.Fragment key={paso.etiqueta}>
            {indice > 0 && (
              <li className="jp-wire" aria-hidden="true">
                <i />
              </li>
            )}
            <li className={`jp-node${indice === 1 ? ' jp-main' : ''}`}>
              <span className="jp-tag">{paso.etiqueta}</span>
              <span className="jp-node-kanji" lang="ja" aria-hidden="true">
                {paso.kanji}
              </span>
              <b>{paso.titulo}</b>
              <span className="jp-node-text">{paso.texto}</span>
            </li>
          </React.Fragment>
        ))}
      </ol>
    </div>
  </section>
);

const Interludio: React.FC = () => (
  <section className="jp-interlude" aria-labelledby="palabra-ma">
    <KanjiFlotantes glifos={['安', '心', '会', '議', '室', '選']} />
    <div className="jp-wrap jp-interlude-inner">
      <div className="jp-interlude-title" data-reveal>
        <Enso />
        <h2 id="palabra-ma" lang="ja">
          間
        </h2>
      </div>
      <p className="jp-reading" data-reveal>
        <i>ma</i> · <span>sustantivo</span> · el espacio entre las cosas
      </p>
      <p className="jp-interlude-text" data-reveal>
        Buen trabajo también necesita pausa, silencio y un lugar donde pueda suceder.
      </p>
    </div>
  </section>
);

const Membresias: React.FC<{ destino: string }> = ({ destino }) => (
  <section className="section" id="membresias">
    <div className="jp-wrap">
      <header className="jp-head jp-center" data-reveal>
        <Eyebrow numeral="三" etiqueta="Membresías" kanji="料金" />
        <h2>
          Ven cuando quieras, o <em>quédate</em>.
        </h2>
        <p className="jp-head-lede">Sin membresía pagas solo por hora. Con una, cada reserva rinde más.</p>
      </header>
      <ul className="jp-plans">
        {PLANES.map((plan) => (
          <li key={plan.id} data-reveal>
            <article className={`jp-plan${plan.destacado ? ' jp-featured' : ''}`}>
              {plan.destacado && <Hanko texto="おすすめ" size={54} escala={0.2} />}
              <h3>{plan.nombre}</h3>
              <p className="jp-amount">
                ${moneda(plan.precio)} <small>MXN al mes + IVA</small>
              </p>
              <ul className="dots">
                {plan.beneficios.map((beneficio) => (
                  <li key={beneficio}>{beneficio}</li>
                ))}
              </ul>
              <Enlace
                className={`jp-btn ${plan.destacado ? 'jp-btn-ink' : 'jp-btn-line'}`}
                a={destino}
                aria-label={`Comenzar con ${plan.nombre}`}
              >
                Comenzar
              </Enlace>
            </article>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const Garantias: React.FC = () => (
  <section className="section jp-band">
    <div className="jp-wrap">
      <header className="jp-head" data-reveal>
        <Eyebrow numeral="四" etiqueta="Tranquilidad" kanji="安心" />
        <h2>
          Tu horario <em>es tuyo</em>.
        </h2>
      </header>
      <ul className="jp-ruled">
        {GARANTIAS.map((garantia) => (
          <li key={garantia.titulo} data-reveal>
            <article>
              <h3>{garantia.titulo}</h3>
              <p>{garantia.texto}</p>
            </article>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const Preguntas: React.FC = () => (
  <section className="section" id="preguntas">
    <div className="jp-wrap jp-faq-wrap">
      <header className="jp-head" data-reveal>
        <Eyebrow numeral="五" etiqueta="Preguntas" kanji="質問" />
        <h2>
          Antes de <em>venir</em>.
        </h2>
      </header>
      <div className="jp-faq">
        {PREGUNTAS.map((item) => (
          <details key={item.pregunta} data-reveal>
            <summary>{item.pregunta}</summary>
            <p>{item.respuesta}</p>
          </details>
        ))}
      </div>
    </div>
  </section>
);

const Cierre: React.FC<{ destino: string; accion: string }> = ({ destino, accion }) => (
  <section className="jp-closing">
    <div className="jp-wrap jp-closing-inner" data-reveal>
      <Hanko size={64} />
      <h2>
        Tu próximo espacio <em>te espera</em>.
      </h2>
      <Enlace className="jp-btn jp-btn-accent" a={destino}>
        {accion}
      </Enlace>
    </div>
  </section>
);

const Pie: React.FC = () => (
  <footer className="jp-footer">
    <div className="jp-footer-edge" aria-hidden="true" />
    <div className="jp-wrap jp-footer-inner">
      <span className="jp-brand">
        <Hanko size={30} />
        <span className="jp-wordmark">KHORA</span>
      </span>
      <nav aria-label="Pie de página">
        {NAVEGACION.map((item) => (
          <a key={item.href} className="ink-link" href={item.href}>
            {item.texto}
          </a>
        ))}
        <Enlace className="ink-link" a="/privacidad">
          Privacidad
        </Enlace>
      </nav>
      <p>© {new Date().getFullYear()} KHORA Coworking Spaces</p>
    </div>
  </footer>
);

export const Landing: React.FC = () => {
  const { session } = useAuth();
  const raiz = useRef<HTMLDivElement>(null);
  const destino = session ? '/app' : '/registro';
  const accion = session ? 'Ir a mi panel' : 'Crear mi cuenta';

  useEffect(() => {
    if (!raiz.current) return;
    return revealOnScroll(raiz.current);
  }, []);

  return (
    <div className="jp-landing" ref={raiz}>
      <a className="jp-skip" href="#espacios">
        Saltar al contenido
      </a>
      <Encabezado destino={session ? '/app' : '/acceso'} accion={session ? 'Mi panel' : 'Entrar'} />
      <main>
        <Hero destino={destino} accion={accion} />
        <Espacios />
        <ComoFunciona />
        <Interludio />
        <Membresias destino={destino} />
        <Garantias />
        <Preguntas />
        <Cierre destino={destino} accion={accion} />
      </main>
      <Pie />
    </div>
  );
};
