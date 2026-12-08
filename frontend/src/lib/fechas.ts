// Las fechas se guardan en UTC y solo se convierten a la zona de la sede para mostrarlas.
export const ZONA_SEDE = 'America/Mexico_City';

export const OPC_HORA: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: ZONA_SEDE,
};

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const partes = (fecha: Date) => {
  const valores: Record<string, number> = {};
  new Intl.DateTimeFormat('en-US', {
    timeZone: ZONA_SEDE,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  })
    .formatToParts(fecha)
    .forEach((parte) => {
      if (parte.type !== 'literal') valores[parte.type] = Number(parte.value);
    });
  return valores;
};

const dosDigitos = (valor: number) => String(valor).padStart(2, '0');

export const fechaSede = (valor: string | Date) => {
  const p = partes(new Date(valor));
  return `${p.year}-${dosDigitos(p.month)}-${dosDigitos(p.day)}`;
};

export const hoyEnSede = () => fechaSede(new Date());

export const periodoActual = () => hoyEnSede().slice(0, 7);

export const horaSede = (valor: string) => new Date(valor).toLocaleTimeString('es-MX', OPC_HORA);

export const horaDecimalSede = (valor: string) => {
  const p = partes(new Date(valor));
  return p.hour + p.minute / 60;
};

export const sumarDias = (fecha: string, dias: number) => {
  const base = new Date(`${fecha}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + dias);
  return base.toISOString().slice(0, 10);
};

export const fechaLarga = (fecha: string) =>
  new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-MX', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export const etiquetaPeriodo = (periodo: string) => {
  const [anio, mes] = periodo.split('-').map(Number);
  return MESES[mes - 1] ? `${MESES[mes - 1]} ${anio}` : periodo;
};

/** Convierte fecha y hora de la sede a un instante ISO en UTC. */
export const aIsoSede = (fecha: string, hora: string) => {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const [h, m] = hora.split(':').map(Number);
  const deseado = Date.UTC(anio, mes - 1, dia, h, m);
  let instante = deseado;
  // Dos pasadas para resolver correctamente si la zona cambiara de horario.
  for (let i = 0; i < 2; i += 1) {
    const p = partes(new Date(instante));
    const visto = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    instante += deseado - visto;
  }
  return new Date(instante).toISOString();
};
