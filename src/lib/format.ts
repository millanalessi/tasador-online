const usdFmt = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });
const usdDecFmt = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
const m2Fmt = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pctFmt = new Intl.NumberFormat('es-AR', { style: 'percent', maximumFractionDigits: 1 });
const arsFmt = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });

export const fmtUSD = (n: number) => 'USD ' + usdFmt.format(Math.round(n || 0));
export const fmtUSDDec = (n: number) => 'USD ' + usdDecFmt.format(n || 0);
export const fmtM2 = (n: number) => m2Fmt.format(n || 0) + ' m²';
export const fmtPct = (n: number) => pctFmt.format(n || 0);
export const fmtARS = (n: number) => '$' + arsFmt.format(n || 0);
export const fmtNum = (n: number, dec = 0) =>
  new Intl.NumberFormat('es-AR', { maximumFractionDigits: dec }).format(n || 0);

export const fmtFecha = (d: Date = new Date()) =>
  d.toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' });
