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

const round100 = (v: number) => Math.round(v / 100) * 100;

/**
 * Escala simétrica de 6 puntos centrada entre los ticks 3 y 4.
 * Ver README → "Decisiones tomadas" para por qué se eligió esta variante
 * sobre la fórmula literal del spec.
 */
export function escalaPrecios(med: number): number[] {
  if (med <= 0) return [0, 0, 0, 0, 0, 0];
  const offsets = [-500, -300, -100, 100, 300, 500];
  return offsets.map((o) => round100(med + o));
}

/**
 * Cortes automáticos: ticks 0-1 venta, 2-3 prueba, 4-5 no venta.
 * Devuelve los índices de los ticks donde EMPIEZA cada zona superior.
 */
export const CORTES_AUTO = { ventaPrueba: 2, pruebaNoventa: 4 } as const;

export function zonaParaTick(
  tickIdx: number,
  cortes: { ventaPrueba: number; pruebaNoventa: number } = CORTES_AUTO,
): ZonaTipo {
  if (tickIdx < cortes.ventaPrueba) return 'venta';
  if (tickIdx < cortes.pruebaNoventa) return 'prueba';
  return 'no venta';
}

/**
 * Clasifica un USD/m² concreto (no un tick) según los cortes de zona.
 * Regla: zona de venta cuando u < escala[ventaPrueba] (debajo del corte),
 * prueba cuando u < escala[pruebaNoventa], no venta en otro caso.
 */
export function zonaParaUsdM2(
  u: number,
  escala: number[],
  cortes: { ventaPrueba: number; pruebaNoventa: number } = CORTES_AUTO,
): ZonaTipo {
  const ventaCorte = escala[cortes.ventaPrueba] ?? Infinity;
  const noventaCorte = escala[cortes.pruebaNoventa] ?? Infinity;
  if (u < ventaCorte) return 'venta';
  if (u < noventaCorte) return 'prueba';
  return 'no venta';
}

export function precioCierre(precio: number, brecha: number): number {
  return precio * (1 - brecha);
}

export type DistribucionBucket = { rangoMin: number; rangoMax: number; count: number; label: string };

/**
 * 4 buckets de 200 USD/m² anclados a floor(min/200)*200.
 * El último bucket absorbe cualquier valor ≥ start+600.
 */
export function distribucionRangos(values: number[]): DistribucionBucket[] {
  const vals = values.filter((v) => Number.isFinite(v) && v > 0);
  if (vals.length === 0) {
    return [0, 1, 2, 3].map(() => ({
      rangoMin: 0,
      rangoMax: 0,
      count: 0,
      label: '—',
    }));
  }
  const min = Math.min(...vals);
  const start = Math.floor(min / 200) * 200;
  const buckets: DistribucionBucket[] = [];
  for (let i = 0; i < 4; i++) {
    const rangoMin = start + i * 200;
    const rangoMax = rangoMin + 200;
    const isLast = i === 3;
    const count = vals.filter((v) =>
      isLast ? v > start + 600 : v > rangoMin - (i === 0 ? 1 : 0) && v <= rangoMax,
    ).length;
    buckets.push({
      rangoMin,
      rangoMax,
      count,
      label: isLast ? `≥ ${rangoMin + 1}` : i === 0 ? `≤ ${rangoMax}` : `${rangoMin + 1}–${rangoMax}`,
    });
  }
  return buckets;
}

export type PerfilPrecios = {
  comparablesValidos: Comparable[];
  usdM2PorComparable: { id: number; usdM2: number; supHom: number }[];
  med: number;
  min: number;
  max: number;
  std: number;
  escala: number[]; // 6 USD/m² ticks
  precioPorTick: number[]; // total USD por tick (en función del inmueble a tasar)
  desvioPorTick: number[]; // % desvío respecto al precio en mediana
  distribucion: DistribucionBucket[];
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

  const escala = escalaPrecios(med);
  const supHomInmueble = supHomogeneizada(inmueble);
  const precioPorTick = escala.map((u) => u * supHomInmueble);
  const precioMedianaInmueble = med * supHomInmueble;
  const desvioPorTick = precioPorTick.map((p) =>
    precioMedianaInmueble > 0 ? (p - precioMedianaInmueble) / precioMedianaInmueble : 0,
  );
  const distribucion = distribucionRangos(usdM2Values);
  const cortesEfectivos = cortesManual ?? CORTES_AUTO;

  return {
    comparablesValidos: validos,
    usdM2PorComparable: usdM2List,
    med,
    min,
    max,
    std,
    escala,
    precioPorTick,
    desvioPorTick,
    distribucion,
    cortesEfectivos,
    precioMedianaInmueble,
  };
}

/**
 * Tick por defecto = índice 3 (tick 4, m+100), que cae en la zona de prueba
 * y reproduce el caso de prueba "Precio sugerido = USD/m² 2.100".
 */
export const TICK_SUGERIDO_DEFAULT = 3;
