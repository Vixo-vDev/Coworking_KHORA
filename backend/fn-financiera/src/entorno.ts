export const requireTabla = () => {
  const nombre = process.env.TABLA_FINANCIERA;
  if (!nombre) throw new Error('Falta la variable de entorno TABLA_FINANCIERA.');
  return nombre;
};
