import { create } from 'zustand';
import { AppState, Comparable, Property } from './types';

const propiedadVacia: Property = {
  direccion: '',
  barrio: '',
  supTotal: 0,
  supCubierta: 0,
  tipoSemi: 'No aplica',
  cochera: false,
  estado: 7,
};

const comparableVacio = (id: number): Comparable => ({
  ...propiedadVacia,
  id,
  precio: 0,
});

type Actions = {
  setInmueble: (patch: Partial<Property>) => void;
  agregarComparable: () => void;
  eliminarComparable: (id: number) => void;
  actualizarComparable: (id: number, patch: Partial<Comparable>) => void;
  setBrecha: (b: number) => void;
  setPrecioSugeridoIdx: (idx: number | null) => void;
  setCortesManual: (c: { ventaPrueba: number; pruebaNoventa: number } | null) => void;
  setAgente: (patch: Partial<AppState['agente']>) => void;
  reset: () => void;
  cargarCasoEjemplo: () => void;
};

const initial: AppState = {
  inmueble: { ...propiedadVacia },
  comparables: [],
  brecha: 0.09,
  precioSugeridoIdx: null,
  cortesZonaManual: null,
  agente: { nombre: '', email: '', telefono: '' },
};

export const useApp = create<AppState & Actions>((set) => ({
  ...initial,
  setInmueble: (patch) => set((s) => ({ inmueble: { ...s.inmueble, ...patch } })),
  agregarComparable: () =>
    set((s) => {
      if (s.comparables.length >= 30) return {};
      const nextId = s.comparables.reduce((m, c) => Math.max(m, c.id), 0) + 1;
      return { comparables: [...s.comparables, comparableVacio(nextId)] };
    }),
  eliminarComparable: (id) => set((s) => ({ comparables: s.comparables.filter((c) => c.id !== id) })),
  actualizarComparable: (id, patch) =>
    set((s) => ({
      comparables: s.comparables.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    })),
  setBrecha: (b) => set({ brecha: Math.max(0, Math.min(1, b)) }),
  setPrecioSugeridoIdx: (idx) => set({ precioSugeridoIdx: idx }),
  setCortesManual: (c) => set({ cortesZonaManual: c }),
  setAgente: (patch) => set((s) => ({ agente: { ...s.agente, ...patch } })),
  reset: () => set({ ...initial, comparables: [], cortesZonaManual: null, precioSugeridoIdx: null }),
  cargarCasoEjemplo: () =>
    set({
      inmueble: {
        direccion: 'Cnel. Ramón L. Falcón 1650',
        barrio: 'Floresta',
        supTotal: 39.57,
        supCubierta: 33.6,
        tipoSemi: 'Balcón',
        antiguedad: 35,
        dormitorios: 2,
        banos: 1,
        toilette: 0,
        cochera: false,
        estado: 9,
        ubicacion: 'Fte',
        piso: '3',
        expensasARS: 95000,
        observaciones: 'Reciclado a nuevo, balcón a frente, mucha luz.',
      },
      comparables: [
        { id: 1, direccion: 'Av. Rivadavia 6100', barrio: 'Floresta', diasPublicado: 18, precio: 69000, inmobiliaria: 'Tizado', supTotal: 39, supCubierta: 38, tipoSemi: 'Balcón', cochera: false, estado: 6, antiguedad: 50 },
        { id: 2, direccion: 'Malvinas Argentinas 42', barrio: 'Floresta', diasPublicado: 25, precio: 69000, inmobiliaria: 'Toribio Achával', supTotal: 37, supCubierta: 37, tipoSemi: 'No aplica', cochera: false, estado: 7, antiguedad: 45 },
        { id: 3, direccion: 'Pasaje Timbó 1800', barrio: 'Floresta', diasPublicado: 11, precio: 80000, inmobiliaria: 'Bullrich', supTotal: 43, supCubierta: 39, tipoSemi: 'Balcón', cochera: false, estado: 7, antiguedad: 30 },
        { id: 4, direccion: 'Cnel. R. Falcón 1600', barrio: 'Floresta', diasPublicado: 42, precio: 70000, inmobiliaria: 'Re/Max', supTotal: 36, supCubierta: 35, tipoSemi: 'Patio desc.', cochera: false, estado: 6, antiguedad: 55 },
        { id: 5, direccion: 'J.B. Alberdi 1500', barrio: 'Flores', diasPublicado: 7, precio: 83500, inmobiliaria: 'Castex', supTotal: 40, supCubierta: 40, tipoSemi: 'No aplica', cochera: false, estado: 8, antiguedad: 25 },
        { id: 6, direccion: 'Av. Carabobo 100', barrio: 'Flores', diasPublicado: 33, precio: 85000, inmobiliaria: 'Argencons', supTotal: 40, supCubierta: 40, tipoSemi: 'No aplica', cochera: false, estado: 8, antiguedad: 20 },
        { id: 7, direccion: 'Malvinas Argentinas (otra)', barrio: 'Floresta', diasPublicado: 21, precio: 79000, inmobiliaria: 'Cucicba', supTotal: 38, supCubierta: 36, tipoSemi: 'Balcón', cochera: false, estado: 8, antiguedad: 30 },
        { id: 8, direccion: 'Av. Rivadavia 6300', barrio: 'Floresta', diasPublicado: 14, precio: 90000, inmobiliaria: 'Soldati', supTotal: 36, supCubierta: 36, tipoSemi: 'No aplica', cochera: false, estado: 9, antiguedad: 12 },
      ],
    }),
}));
