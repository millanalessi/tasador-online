import * as XLSX from 'xlsx';
import { Comparable, FACTOR_SEMI, Property } from '../types';
import { supHomogeneizada, usdPorM2, type PerfilPrecios, zonaParaTick } from './calculations';

const SHEET1_HEADERS = [
  'ID',
  'Dirección',
  'Días Publicado',
  'Promedio Publicado',
  'PRECIO',
  'Inmobiliaria',
  'Superficie Total',
  'Superficie Cubierta',
  'Tipo Sup.Semi',
  'Factor',
  'Superficie Homogenizada',
  'Antigüedad',
  'Dormitorio',
  'Baños',
  'Toilette',
  'Cochera',
  'Estado Calidad',
  'Ubicación Planta',
  'Piso',
  'Expensas',
  'Valor m2',
  'Desde',
  'Hasta',
  'OBS',
  'Observaciones',
  'Link',
];

function comparableRow(c: Comparable | (Property & { id?: number | string; precio?: number; inmobiliaria?: string; diasPublicado?: number; link?: string }), opts: { tasar?: boolean } = {}) {
  const supHom = supHomogeneizada(c as Property);
  const u =
    'precio' in c && typeof c.precio === 'number' && c.precio > 0
      ? usdPorM2(c as Comparable)
      : 0;
  return [
    opts.tasar ? 'TASAR' : (c as Comparable).id ?? '',
    c.direccion,
    (c as Comparable).diasPublicado ?? '',
    '', // Promedio publicado (no aplicable a un solo comparable)
    'precio' in c ? c.precio ?? '' : '',
    (c as Comparable).inmobiliaria ?? '',
    c.supTotal,
    c.supCubierta,
    c.tipoSemi,
    FACTOR_SEMI[c.tipoSemi],
    Number(supHom.toFixed(2)),
    c.antiguedad ?? '',
    c.dormitorios ?? '',
    c.banos ?? '',
    c.toilette ?? '',
    c.cochera ? (c.valorCochera ?? 'Sí') : '',
    c.estado,
    c.ubicacion ?? '',
    c.piso ?? '',
    c.expensasARS ?? '',
    u > 0 ? Number(u.toFixed(2)) : '',
    '',
    '',
    '',
    c.observaciones ?? '',
    (c as Comparable).link ?? '',
  ];
}

export function exportarExcel(
  inmueble: Property,
  comparables: Comparable[],
  perfil: PerfilPrecios,
  precioSugeridoIdx: number,
): void {
  const wb = XLSX.utils.book_new();

  // Hoja 1: Comparables
  const aoa1: (string | number)[][] = [];
  aoa1.push(comparableRow(inmueble, { tasar: true }));
  aoa1.push(SHEET1_HEADERS);
  for (const c of comparables) aoa1.push(comparableRow(c));
  const ws1 = XLSX.utils.aoa_to_sheet(aoa1);
  ws1['!cols'] = SHEET1_HEADERS.map((h) => ({ wch: Math.max(h.length + 2, 12) }));
  XLSX.utils.book_append_sheet(wb, ws1, 'Comparables');

  // Hoja 2: Perfil de Precios
  const aoa2: (string | number)[][] = [];
  aoa2.push(['Perfil de Precios — Millán & Alessi']);
  aoa2.push([]);
  aoa2.push(['Mediana del mercado (USD/m²)', Number(perfil.med.toFixed(2))]);
  aoa2.push(['Mínimo USD/m²', Number(perfil.min.toFixed(2))]);
  aoa2.push(['Máximo USD/m²', Number(perfil.max.toFixed(2))]);
  aoa2.push(['Desvío estándar', Number(perfil.std.toFixed(2))]);
  aoa2.push(['Cantidad de comparables', perfil.comparablesValidos.length]);
  aoa2.push([]);
  aoa2.push(['Distribución por intervalos de USD 200/m²']);
  aoa2.push(['Intervalo', 'Cantidad']);
  for (const b of perfil.intervalos) aoa2.push([`${b.min}–${b.max} USD/m²`, b.count]);
  aoa2.push([]);
  aoa2.push([`Escala de precios — ${perfil.escala.length} ticks`]);
  aoa2.push(['Tick', 'USD/m²', 'Precio total USD', '% desvío', 'Zona', 'Sugerido']);
  perfil.escala.forEach((u, i) => {
    aoa2.push([
      `Tick ${i + 1}`,
      u,
      Number(perfil.precioPorTick[i].toFixed(0)),
      Number((perfil.desvioPorTick[i] * 100).toFixed(2)),
      zonaParaTick(i, perfil.cortesEfectivos),
      i === precioSugeridoIdx ? '★' : '',
    ]);
  });
  const ws2 = XLSX.utils.aoa_to_sheet(aoa2);
  ws2['!cols'] = [{ wch: 32 }, { wch: 14 }, { wch: 18 }, { wch: 12 }, { wch: 12 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'Perfil de Precios');

  const fecha = new Date().toISOString().slice(0, 10);
  const safe = (inmueble.direccion || 'inmueble').replace(/[^a-z0-9_\-]/gi, '_').slice(0, 40);
  XLSX.writeFile(wb, `tasacion_${safe}_${fecha}.xlsx`);
}
