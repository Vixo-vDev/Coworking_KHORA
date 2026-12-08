const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'das', 'do', 'dos', 'van', 'von']);

// Se compara por palabra completa para no rechazar apellidos reales por coincidencias parciales.
const NO_PERMITIDAS = new Set([
  'admin', 'administrador', 'root', 'staff', 'soporte', 'recepcion', 'finanzas', 'khora',
  'usuario', 'anonimo', 'anonima', 'null', 'undefined', 'sr', 'sra', 'srta', 'lic', 'ing', 'dr', 'dra',
  'pendejo', 'pendeja', 'puto', 'puta', 'cabron', 'cabrona', 'chinga', 'chingada', 'chingon', 'verga',
  'culero', 'culera', 'culo', 'mierda', 'idiota', 'estupido', 'estupida', 'imbecil', 'pinche', 'mamon',
  'fuck', 'shit', 'bitch', 'asshole', 'nazi', 'hitler',
]);

const FORMA = /^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u;
const CAMEL = /^\p{Lu}\p{Ll}+\p{Lu}\p{Ll}+$/u;
const MAX_CAMPO = 40;

const limpiar = (valor: unknown) =>
  typeof valor === 'string' ? valor.normalize('NFC').trim().replace(/\s+/g, ' ') : '';

const sinAcentos = (valor: string) =>
  valor.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es-MX');

const palabras = (valor: string) => sinAcentos(valor).split(/[ '’-]+/).filter(Boolean);

const validarCampo = (valor: string, campo: string): string | null => {
  if (!valor) return `Escribe tus ${campo}`;
  if (valor.length > MAX_CAMPO) return `Tus ${campo} deben tener máximo ${MAX_CAMPO} caracteres`;
  if (!FORMA.test(valor)) return `Tus ${campo} solo pueden llevar letras, espacios, apóstrofes y guiones`;
  if (/(\p{L})\1\1/iu.test(sinAcentos(valor))) return `Revisa tus ${campo}: tienen letras repetidas`;

  const partes = palabras(valor);
  if (!partes.some((parte) => parte.length >= 2 && !PARTICULAS.has(parte))) {
    return `Escribe tus ${campo} completos`;
  }
  if (partes.some((parte) => NO_PERMITIDAS.has(parte))) {
    return `Usa tus ${campo} reales, sin apodos, títulos ni palabras ofensivas`;
  }
  return null;
};

export const validarNombreCompleto = (nombres: unknown, apellidos: unknown) => {
  const dados = limpiar(nombres);
  const familia = limpiar(apellidos);
  return validarCampo(dados, 'nombres') ?? validarCampo(familia, 'apellidos');
};

const capitalizar = (parte: string) =>
  parte.charAt(0).toLocaleUpperCase('es-MX') + parte.slice(1).toLocaleLowerCase('es-MX');

const formatearPalabra = (palabra: string, indice: number, conservarParticula: boolean) => {
  if (CAMEL.test(palabra)) return palabra;
  const minuscula = palabra.toLocaleLowerCase('es-MX');
  if (PARTICULAS.has(minuscula) && (indice > 0 || conservarParticula)) return minuscula;
  return palabra
    .split(/(['’-])/)
    .map((parte) => (/^['’-]$/.test(parte) ? parte : capitalizar(parte)))
    .join('');
};

const formatearCampo = (valor: string, conservarParticula: boolean) =>
  limpiar(valor)
    .split(' ')
    .map((palabra, indice) => formatearPalabra(palabra, indice, conservarParticula))
    .join(' ');

export const formatearNombre = (nombres: string, apellidos: string) => {
  const dados = formatearCampo(nombres, false);
  // En apellidos se conserva "de la Cruz" aunque la partícula vaya al inicio.
  const familia = formatearCampo(apellidos, true);
  return { nombres: dados, apellidos: familia, completo: `${dados} ${familia}` };
};
