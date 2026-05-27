import { Property, Comparable, ZonaTipo } from '../types';
import { supHomogeneizada } from './calculations';
import { fmtNum } from './format';

const usd = (n: number) =>
  new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(Math.round(n || 0));

export function buildWhatsApp({
  inmueble,
  comparables,
  med,
  usdM2Sug,
  precioSug,
  cierre,
  brecha,
  zona,
  propietarioNombre,
}: {
  inmueble: Property;
  comparables: Comparable[];
  med: number;
  usdM2Sug: number;
  precioSug: number;
  cierre: number;
  brecha: number;
  zona: ZonaTipo;
  propietarioNombre?: string;
}): string {
  const supHom = supHomogeneizada(inmueble);
  const saludo = propietarioNombre?.trim()
    ? `Hola ${propietarioNombre.trim()},`
    : 'Hola, buenas,';

  return [
    `*Estudio de tasación — ${inmueble.direccion}*`,
    ``,
    `Millán & Alessi Inmobiliaria`,
    ``,
    `${saludo} te paso un resumen del estudio de mercado de tu propiedad:`,
    ``,
    `📍 ${inmueble.direccion}, ${inmueble.barrio}`,
    ``,
    `📐 ${fmtNum(inmueble.supTotal, 2)} m² totales · ${fmtNum(supHom, 2)} m² homogeneizados`,
    ``,
    `🛏 ${inmueble.dormitorios ?? '-'} dormitorios · ${inmueble.banos ?? '-'} baños · estado ${inmueble.estado}/10`,
    ``,
    `Analizamos ${comparables.length} propiedades comparables publicadas hoy en la zona. La mediana del mercado está en USD ${usd(med)} por m².`,
    ``,
    `💰 *Precio de publicación sugerido: USD ${usd(precioSug)}*`,
    ``,
    `   (${usd(usdM2Sug)} USD/m² · zona de ${zona})`,
    ``,
    `🤝 Precio de cierre estimado: USD ${usd(cierre)} (brecha del ${Math.round(brecha * 100)}%)`,
    ``,
    `Te mando el informe completo en PDF por mail. Cualquier duda, hablamos.`,
    ``,
    `_Porque detrás de cada propiedad hay una historia._`,
  ].join('\n');
}
