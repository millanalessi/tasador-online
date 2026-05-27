export type TipoSemi = 'No aplica' | 'Balcón' | 'Patio semi' | 'Patio desc.';

export const TIPOS_SEMI: TipoSemi[] = ['No aplica', 'Balcón', 'Patio semi', 'Patio desc.'];

export const FACTOR_SEMI: Record<TipoSemi, number> = {
  'No aplica': 0,
  'Balcón': 0.33,
  'Patio semi': 0.5,
  'Patio desc.': 0.2,
};

export type Ubicacion = 'Fte' | 'C/Fte' | 'Lateral' | 'Int';

export const UBICACIONES: Ubicacion[] = ['Fte', 'C/Fte', 'Lateral', 'Int'];

export type Property = {
  direccion: string;
  barrio: string;
  supTotal: number;
  supCubierta: number;
  tipoSemi: TipoSemi;
  antiguedad?: number;
  dormitorios?: number;
  banos?: number;
  toilette?: number;
  cochera: boolean;
  valorCochera?: number;
  estado: number; // 1-10
  ubicacion?: Ubicacion;
  piso?: string;
  expensasARS?: number;
  observaciones?: string;
};

export type Comparable = Property & {
  id: number;
  diasPublicado?: number;
  precio: number;
  inmobiliaria?: string;
  link?: string;
};

export type Agente = {
  nombre: string;
  email: string;
  telefono: string;
};

export type ZonaTipo = 'venta' | 'prueba' | 'no venta';

export type AppState = {
  inmueble: Property;
  comparables: Comparable[];
  brecha: number; // 0.09 default
  precioSugeridoIdx: number | null; // índice 0..5 sobre escala; null = auto (tick 4 / idx 3)
  cortesZonaManual: { ventaPrueba: number; pruebaNoventa: number } | null;
  agente: Agente;
};
