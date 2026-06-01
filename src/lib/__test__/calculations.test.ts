/* eslint-disable no-console */
import { Comparable, Property } from '../../types';
import {
  computePerfil,
  intervalosDe200,
  precioCierre,
  supHomogeneizada,
  TICK_SUGERIDO_DEFAULT,
  usdPorM2,
  zonaParaTick,
  zonaParaUsdM2,
} from '../calculations';

let pass = 0;
let fail = 0;

function approx(label: string, got: number, want: number, tol = 0.01) {
  const ok = Math.abs(got - want) / Math.max(Math.abs(want), 1) <= tol;
  if (ok) {
    pass++;
    console.log(`  ✓ ${label}: ${got.toFixed(4)} (esperado ${want})`);
  } else {
    fail++;
    console.log(`  ✗ ${label}: ${got.toFixed(4)} (esperado ${want})`);
  }
}

function eq<T>(label: string, got: T, want: T) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) {
    pass++;
    console.log(`  ✓ ${label}: ${JSON.stringify(got)}`);
  } else {
    fail++;
    console.log(`  ✗ ${label}: ${JSON.stringify(got)} (esperado ${JSON.stringify(want)})`);
  }
}

console.log('\n=== Caso de prueba: Ramón Falcón 1650 (modelo intervalos) ===\n');

const inmueble: Property = {
  direccion: 'Cnel. Ramón L. Falcón 1650',
  barrio: 'Floresta',
  supTotal: 39.57,
  supCubierta: 33.6,
  tipoSemi: 'Balcón',
  estado: 9,
  cochera: false,
};

const supHomInmueble = supHomogeneizada(inmueble);
approx('Sup.Hom inmueble', supHomInmueble, 35.57, 0.001);

const comparables: Comparable[] = [
  { id: 1, direccion: 'Av. Rivadavia 6100', barrio: '', precio: 69000, supTotal: 39, supCubierta: 38, tipoSemi: 'Balcón', cochera: false, estado: 7 },
  { id: 2, direccion: 'Malvinas Argentinas 42', barrio: '', precio: 69000, supTotal: 37, supCubierta: 37, tipoSemi: 'No aplica', cochera: false, estado: 7 },
  { id: 3, direccion: 'Pasaje Timbó 1800', barrio: '', precio: 80000, supTotal: 43, supCubierta: 39, tipoSemi: 'Balcón', cochera: false, estado: 7 },
  { id: 4, direccion: 'Cnel. R. Falcón 1600', barrio: '', precio: 70000, supTotal: 36, supCubierta: 35, tipoSemi: 'Patio desc.', cochera: false, estado: 7 },
  { id: 5, direccion: 'J.B. Alberdi 1500', barrio: '', precio: 83500, supTotal: 40, supCubierta: 40, tipoSemi: 'No aplica', cochera: false, estado: 7 },
  { id: 6, direccion: 'Av. Carabobo 100', barrio: '', precio: 85000, supTotal: 40, supCubierta: 40, tipoSemi: 'No aplica', cochera: false, estado: 7 },
  { id: 7, direccion: 'Malvinas Arg. (otra)', barrio: '', precio: 79000, supTotal: 38, supCubierta: 36, tipoSemi: 'Balcón', cochera: false, estado: 7 },
  { id: 8, direccion: 'Av. Rivadavia 6300', barrio: '', precio: 90000, supTotal: 36, supCubierta: 36, tipoSemi: 'No aplica', cochera: false, estado: 7 },
];

console.log('\nSup.Hom y USD/m² por comparable:');
const expectedUsdM2 = [1800, 1865, 1984, 1989, 2088, 2125, 2155, 2500];
const expectedSupHom = [38.33, 37.0, 40.32, 35.2, 40.0, 40.0, 36.66, 36.0];
comparables.forEach((c, i) => {
  approx(`  #${c.id} SupHom`, supHomogeneizada(c), expectedSupHom[i], 0.003);
  approx(`  #${c.id} USD/m²`, usdPorM2(c), expectedUsdM2[i], 0.003);
});

const perfil = computePerfil(inmueble, comparables, null);

console.log('\nMétricas del set:');
approx('Mediana del mercado', perfil.med, 2036, 0.005);
approx('Mín USD/m²', perfil.min, 1800, 0.005);
approx('Máx USD/m²', perfil.max, 2500, 0.005);

console.log('\nIntervalos de USD 200/m²:');
const intervalos = intervalosDe200(perfil.usdM2PorComparable.map((x) => x.usdM2));
eq('Cantidad de intervalos', intervalos.intervalos.length, 6);
eq('Midpoints (escala)', perfil.escala, [1500, 1700, 1900, 2100, 2300, 2500]);
eq('Counts por intervalo', perfil.intervalos.map((i) => i.count), [0, 0, 4, 3, 0, 1]);
eq('Idx del menor intervalo con datos', intervalos.idxLowestConComps, 2);

console.log('\nZonas (automático con nueva estrategia):');
eq('Cortes auto', perfil.cortesAuto, { ventaPrueba: 2, pruebaNoventa: 3 });
eq('Tick 0 (1500)', zonaParaTick(0, perfil.cortesAuto), 'venta');
eq('Tick 1 (1700)', zonaParaTick(1, perfil.cortesAuto), 'venta');
eq('Tick 2 (1900)', zonaParaTick(2, perfil.cortesAuto), 'prueba');
eq('Tick 3 (2100)', zonaParaTick(3, perfil.cortesAuto), 'no venta');
eq('Tick 4 (2300)', zonaParaTick(4, perfil.cortesAuto), 'no venta');
eq('Tick 5 (2500)', zonaParaTick(5, perfil.cortesAuto), 'no venta');

console.log('\nClasificación de comparables individuales por zona:');
const zonasComp = comparables.map((c) => zonaParaUsdM2(usdPorM2(c), perfil.escala, perfil.cortesAuto));
eq('#1 (1800)', zonasComp[0], 'prueba');
eq('#2 (1865)', zonasComp[1], 'prueba');
eq('#3 (1984)', zonasComp[2], 'prueba');
eq('#4 (1989)', zonasComp[3], 'prueba');
eq('#5 (2088)', zonasComp[4], 'no venta');
eq('#6 (2125)', zonasComp[5], 'no venta');
eq('#7 (2155)', zonasComp[6], 'no venta');
eq('#8 (2500)', zonasComp[7], 'no venta');

console.log('\nPrecio sugerido por defecto (tick = menor intervalo con datos, idx 2):');
const usdM2Sug = perfil.escala[TICK_SUGERIDO_DEFAULT];
const precioSug = perfil.precioPorTick[TICK_SUGERIDO_DEFAULT];
approx('USD/m² sugerido', usdM2Sug, 1900, 0.001);
approx('Precio publicación sugerido', precioSug, 67583, 0.005);
approx('Precio cierre (9% brecha)', precioCierre(precioSug, 0.09), 61500, 0.005);

console.log('\nClampeo de cortes manuales fuera de rango:');
const perfilManual = computePerfil(inmueble, comparables, { ventaPrueba: 99, pruebaNoventa: 99 });
eq('ventaPrueba clampeado a N-1', perfilManual.cortesEfectivos.ventaPrueba, 5);
eq('pruebaNoventa clampeado a N', perfilManual.cortesEfectivos.pruebaNoventa, 6);

console.log(`\n=== Resultado: ${pass} pasaron, ${fail} fallaron ===\n`);
if (fail > 0) process.exit(1);
