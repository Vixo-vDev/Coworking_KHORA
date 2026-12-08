import { MEMBERSHIP_SPECS } from '../../data/membresias';

const foto = (id: string) => `https://images.unsplash.com/photo-${id}?w=600&auto=format&fit=crop&q=80`;

export const moneda = (monto: number) =>
  new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(monto);

export const IMAGEN_HERO = foto('1517502884422-41eaead166d4');

export const ESPACIOS = [
  {
    kanji: '会議室',
    nombre: 'Salas de juntas',
    texto: 'Para 4, 8 o 16 personas, con pantalla, audio y luz pensada para conversar sin prisa.',
    desde: 280,
    imagen: foto('1542744173-8e7e53415bb0'),
    alt: 'Equipo reunido con laptops alrededor de una mesa de juntas',
  },
  {
    kanji: '個室',
    nombre: 'Cabinas de enfoque',
    texto: 'Un lugar insonorizado para una persona: llamadas privadas, entrevistas y trabajo profundo.',
    desde: 140,
    imagen: foto('1497215728101-856f4ea42174'),
    alt: 'Puesto individual con laptop junto a una ventana y plantas',
  },
  {
    kanji: '机',
    nombre: 'Escritorios con equipo',
    texto: 'Llega y empieza: estaciones con computadora que también puedes pagar con créditos.',
    desde: 90,
    imagen: foto('1518455027359-f3f8164ba6bd'),
    alt: 'Escritorio con computadora en un área abierta',
  },
];

export const PASOS = [
  {
    etiqueta: 'paso 1',
    kanji: '選ぶ',
    titulo: 'Elige tu espacio',
    texto: 'Compara capacidad, características y precio por hora.',
  },
  {
    etiqueta: 'paso 2',
    kanji: '予約',
    titulo: 'Reserva tu horario',
    texto: 'Elige fecha, hora y extras, y mira el total antes de confirmar.',
  },
  {
    etiqueta: 'paso 3',
    kanji: '働く',
    titulo: 'Llega a trabajar',
    texto: 'Tu lugar queda apartado y tu cuenta se actualiza sola.',
  },
];

export const PLANES = (['flex', 'professional', 'business'] as const).map((plan) => {
  const datos = MEMBERSHIP_SPECS[plan];
  return {
    id: plan,
    nombre: datos.label,
    precio: datos.price,
    destacado: plan === 'professional',
    beneficios: [
      `${datos.roomDiscount}% de descuento en salas`,
      `${datos.monthlyDeskCredits} créditos al mes para escritorios`,
      '1 crédito por hora o fracción',
    ],
  };
});

export const GARANTIAS = [
  {
    titulo: 'Sin dobles reservas',
    texto: 'Si dos personas eligen el mismo horario, solo una reserva se confirma.',
  },
  {
    titulo: 'Precio claro',
    texto: 'Ves la tarifa, los extras y tu descuento antes de confirmar.',
  },
  {
    titulo: 'Cuenta transparente',
    texto: 'Consulta tus cargos, pagos, saldo y facturas mensuales con IVA.',
  },
];

export const PREGUNTAS = [
  {
    pregunta: '¿Cómo obtengo una cuenta?',
    respuesta: 'Regístrate con tu nombre completo y confirma tu correo con un código. No pedimos identificación oficial.',
  },
  {
    pregunta: '¿Puedo reservar a cualquier hora?',
    respuesta: 'Sí. El sistema de reservas está disponible las 24 horas, por fracciones de hora.',
  },
  {
    pregunta: '¿Qué pasa si cancelo?',
    respuesta:
      'Puedes cancelar desde tu panel. El horario se libera, la reserva deja de cobrarse y tus créditos regresan.',
  },
  {
    pregunta: '¿Cómo se paga?',
    respuesta:
      'Por transferencia, terminal, efectivo o cheque. Finanzas registra el pago en tu cuenta; no hay cobro en línea.',
  },
  {
    pregunta: '¿Emiten factura?',
    respuesta:
      'Generamos una factura mensual con IVA del 16%. Esta primera versión todavía no timbra CFDI.',
  },
];
