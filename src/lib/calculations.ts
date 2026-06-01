import { Comparable, FACTOR_SEMI, Property, TipoSemi, ZonaTipo } from '../types';

export function factorSemi(tipo: TipoSemi): number {
  return FACTOR_SEMI[tipo];
}

export function supHomogeneizada(p: {
  supTotal: number;
  supCubierta: number;
  tipoSemi: TipoSemi;
}): number {
  const semi = Math.max(0, (p.supTotal ?? 0) - (p.supCubierta ?? 0));
  return semi * factorSemi(p.tipoSemi) + (p.supCubierta ?? 0);
}

export function usdPorM2(c: Comparable): number {
  const supHom = supHomogeneizada(c);
  if (supHom <= 0) return 0;
  const cocheraVal = c.cochera ? c.valorCochera ?? 0 : 0;
  return (c.precio - cocheraVal) / supHom;
}

export function mediana(values: number[]): number {
  const vals = values.filter((v) => Number.isFinite(v) && v > 0).slice().sort((a, b) => a - b);
  const n = vals.length;
  if (n === 0) return 0;
  if (n % 2 === 1) return vals[(n - 1) / 2];
  return (vals[n / 2 - 1] + vals[n / 2]) / 2;
}

export function desviacionEstandar(values: number[]): number {
  const vals = values.filter((v) => Number.isFinite(v) && v > 0);
  const n = vals.length;
  if (n < 2) return 0;
  const mean = vals.reduce((a, b) => a + b, 0) / n;
  const variance = vals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1);
  return Math.sqrt(variance);
}

const INTERVALO_USD_M2 = 200;
const VENTA_PRE_PAD = 2; // intervalos vacíos (artificiales) a la izquierda del menor con comparables

export type Intervalo = {
  min: number; // límite inferior inclusive
  max: number; // límite superior exclusivo
  mid: number; // valor medio (USD/m² del tick)
  count: number; // cantidad de comparables que caen en este intervalo
};

/**
 * Agrupa USD/m² en intervalos de USD 200/m² anclados a múltiplos de 200.
 * Genera 2 intervalos vacíos a la izquierda del menor con comparables (pre-pad
 * para que la zona de venta siempre tenga 2 ticks) y continúa hasta el mayor
 * intervalo con comparables. Devuelve el índice del primer intervalo con
 * count > 0 (= 2 cuando hay datos válidos, gracias al pre-pad).
 */
export function intervalosDe200(values: number[]): {
  intervalos: Intervalo[];
  idxLowestConComps: number;
} {
  const vals = values.filter((v) => Number.isFinite(v) && v > 0);
  if (vals.length === 0) return { intervalos: [], idxLowestConComps: -1 };

  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const lowestStart = Math.floor(min / INTERVALO_USD_M2) * INTERVALO_USD_M2;
  const highestStart = Math.floor(max / INTERVALO_USD_M2) * INTERVALO_USD_M2;
  const escalaStart = lowestStart - VENTA_PRE_PAD * INTERVALO_USD_M2;

  const intervalos: Intervalo[] = [];
  for (let s = escalaStart; s <= highestStart; s += INTERVALO_USD_M2) {
    const count = vals.filter((v) => v >= s && v < s + INTERVALO_USD_M2).length;
    intervalos.push({
      min: s,
      max: s + INTERVALO_USD_M2,
      mid: s + INTERVALO_USD_M2 / 2,
      count,
    });
  }
  const idxLowestConComps = intervalos.findIndex((i) => i.count > 0);
  return { intervalos, idxLowestConComps };
}

/**
 * Cortes automáticos con la estrategia "anclada al menor intervalo con datos":
 * - Zona de venta = los 2 primeros ticks (pre-pad artificial, siempre vacíos)
 * - Zona de prueba = 1 solo tick (= el menor intervalo con comparables)
 * - Zona de no venta = todo el resto a la derecha
 *
 * Como el pre-pad es siempre 2, el primer tick con datos cae en idx 2 y la
 * prueba ocupa idx 2..3 (excluyendo 3). El usuario puede mover los handles para
 * agrandar o achicar cualquier zona manualmente.
 */
export const CORTES_AUTO = { ventaPrueba: 2, pruebaNoventa: 3 } as const;

/** Tick sugerido por default = primer tick de la zona de prueba (idx 2). */
export const TICK_SUGERIDO_DEFAULT = 2;

export function zonaParaTick(
  tickIdx: number,
  cortes: { ventaPrueba: number; pruebaNoventa: number } = CORTES_AUTO,
): ZonaTipo {
  if (tickIdx < cortes.ventaPrueba) return 'venta';
  if (tickIdx < cortes.pruebaNoventa) return 'prueba';
  return 'no venta';
}

/**
 * Clasifica un USD/m² concreto (no un tick) según los intervalos de 200 USD/m²
 * y los cortes de zona. Devuelve la zona del intervalo (tick) que contiene a u.
 */
export function zonaParaUsdM2(
  u: number,
  escala: number[],
  cortes: { ventaPrueba: number; pruebaNoventa: number } = CORTES_AUTO,
): ZonaTipo {
  if (escala.length === 0) return 'prueba';
  // El intervalo [mid - 100, mid + 100) contiene a u si está dentro.
  for (let i = 0; i < escala.length; i++) {
    if (u >= escala[i] - INTERVALO_USD_M2 / 2 && u < escala[i] + INTERVALO_USD_M2 / 2) {
      return zonaParaTick(i, cortes);
    }
  }
  // u fuera del rango de la escala: si está por debajo del primer tick = venta,
  // si está por arriba del último = no venta.
  if (u < escala[0] - INTERVALO_USD_M2 / 2) return 'venta';
  return 'no venta';
}

export function precioCierre(precio: number, brecha: number): number {
  return precio * (1 - brecha);
}

export type PerfilPrecios = {
  comparablesValidos: Comparable[];
  usdM2PorComparable: { id: number; usdM2: number; supHom: number }[];
  med: number;
  min: number;
  max: number;
  std: number;
  intervalos: Intervalo[];
  escala: number[]; // midpoints de los intervalos (variable length)
  precioPorTick: number[];
  desvioPorTick: number[];
  cortesAuto: { ventaPrueba: number; pruebaNoventa: number };
  cortesEfectivos: { ventaPrueba: number; pruebaNoventa: number };
  precioMedianaInmueble: number;
};

export function computePerfil(
  inmueble: Property,
  comparables: Comparable[],
  cortesManual: { ventaPrueba: number; pruebaNoventa: number } | null,
): PerfilPrecios {
  const validos = comparables.filter((c) => c.precio > 0 && c.supTotal > 0 && c.supCubierta >= 0);
  const usdM2List = validos.map((c) => ({
    id: c.id,
    usdM2: usdPorM2(c),
    supHom: supHomogeneizada(c),
  }));
  const usdM2Values = usdM2List.map((x) => x.usdM2).filter((v) => v > 0);

  const med = mediana(usdM2Values);
  const min = usdM2Values.length ? Math.min(...usdM2Values) : 0;
  const max = usdM2Values.length ? Math.max(...usdM2Values) : 0;
  const std = desviacionEstandar(usdM2Values);

  const { intervalos } = intervalosDe200(usdM2Values);
  const escala = intervalos.map((i) => i.mid);
  const supHomInmueble = supHomogeneizada(inmueble);
  const precioPorTick = escala.map((u) => u * supHomInmueble);
  const precioMedianaInmueble = med * supHomInmueble;
  const desvioPorTick = precioPorTick.map((p) =>
    precioMedianaInmueble > 0 ? (p - precioMedianaInmueble) / precioMedianaInmueble : 0,
  );

  // Cortes auto fijos por construcción (pre-pad de 2 + 1 tick de prueba).
  const cortesAuto = escala.length > 0 ? { ...CORTES_AUTO } : { ventaPrueba: 0, pruebaNoventa: 0 };

  // Cortes efectivos: si hay manual, clampear contra la escala vigente.
  const cortesEfectivos = (() => {
    if (!cortesManual) return cortesAuto;
    const N = escala.length;
    if (N === 0) return cortesAuto;
    const vp = Math.min(Math.max(1, cortesManual.ventaPrueba), N - 1);
    const pn = Math.min(Math.max(vp, cortesManual.pruebaNoventa), N);
    return { ventaPrueba: vp, pruebaNoventa: pn };
  })();

  return {
    comparablesValidos: validos,
    usdM2PorComparable: usdM2List,
    med,
    min,
    max,
    std,
    intervalos,
    escala,
    precioPorTick,
    desvioPorTick,
    cortesAuto,
    cortesEfectivos,
    precioMedianaInmueble,
  };
}
