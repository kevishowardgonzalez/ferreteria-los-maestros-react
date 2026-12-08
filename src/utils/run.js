export function normalizarRun(original) {
  const entrada = original.trim().toUpperCase();
  if (!/^(?:[1-9][0-9]{0,7}|[1-9][0-9]?\.[0-9]{3}\.[0-9]{3}|[1-9][0-9]{0,2}\.[0-9]{3})-?[0-9K]$/.test(entrada)) return null;
  const limpio = entrada.replace(/[.-]/g, "");
  const cuerpo = limpio.slice(0, -1);
  let suma = 0;
  for (let i = cuerpo.length - 1, factor = 2; i >= 0; i--, factor = factor === 7 ? 2 : factor + 1) {
    suma += Number(cuerpo[i]) * factor;
  }
  const resto = 11 - suma % 11;
  const dv = resto === 11 ? "0" : resto === 10 ? "K" : String(resto);
  return dv === limpio.at(-1) ? cuerpo + "-" + dv : null;
}
