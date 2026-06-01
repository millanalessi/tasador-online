import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { useApp } from '../store';
import { TIPOS_SEMI, UBICACIONES } from '../types';
import { supHomogeneizada } from '../lib/calculations';
import { fmtM2 } from '../lib/format';

export function StepProperty() {
  const inmueble = useApp((s) => s.inmueble);
  const setInmueble = useApp((s) => s.setInmueble);
  const cargarEjemplo = useApp((s) => s.cargarCasoEjemplo);

  const supHom = supHomogeneizada(inmueble);

  return (
    <section className="card">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-terracota">
            <span className="rounded-full bg-terracota px-2 py-0.5 text-white">1</span>
            Datos del inmueble a tasar
          </div>
          <h2 className="mt-1 section-title">Propiedad</h2>
          <p className="section-subtitle">Completá los datos de la propiedad que vamos a tasar.</p>
        </div>
        <button onClick={cargarEjemplo} className="btn-secondary text-xs">
          <Sparkles className="h-3.5 w-3.5" />
          Cargar caso ejemplo (Ramón Falcón)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Dirección *" wide>
          <input
            className="field-input"
            value={inmueble.direccion}
            onChange={(e) => setInmueble({ direccion: e.target.value })}
            placeholder="Ej: Av. Rivadavia 6100"
          />
        </Field>
        <Field label="Barrio *">
          <input
            className="field-input"
            value={inmueble.barrio}
            onChange={(e) => setInmueble({ barrio: e.target.value })}
            placeholder="Floresta"
          />
        </Field>

        <Field label="Sup. total m² *">
          <input
            type="number"
            step="0.01"
            className="field-input"
            value={inmueble.supTotal || ''}
            onChange={(e) => setInmueble({ supTotal: parseFloat(e.target.value) || 0 })}
          />
        </Field>
        <Field label="Sup. cubierta m² *">
          <input
            type="number"
            step="0.01"
            className="field-input"
            value={inmueble.supCubierta || ''}
            onChange={(e) => setInmueble({ supCubierta: parseFloat(e.target.value) || 0 })}
          />
        </Field>
        <Field label="Tipo sup. semi/desc. *">
          <select
            className="field-input"
            value={inmueble.tipoSemi}
            onChange={(e) => setInmueble({ tipoSemi: e.target.value as never })}
          >
            {TIPOS_SEMI.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Sup. homogeneizada">
          <div className="flex h-[38px] items-center rounded-md border border-terracota/40 bg-terracota/5 px-3 text-sm font-semibold text-terracota">
            {fmtM2(supHom)}
          </div>
        </Field>

        <Field label="Antigüedad (años)">
          <input
            type="number"
            className="field-input"
            value={inmueble.antiguedad ?? ''}
            onChange={(e) => setInmueble({ antiguedad: parseFloat(e.target.value) || undefined })}
          />
        </Field>
        <Field label="Dormitorios">
          <input
            type="number"
            className="field-input"
            value={inmueble.dormitorios ?? ''}
            onChange={(e) => setInmueble({ dormitorios: parseFloat(e.target.value) || undefined })}
          />
        </Field>
        <Field label="Baños">
          <input
            type="number"
            className="field-input"
            value={inmueble.banos ?? ''}
            onChange={(e) => setInmueble({ banos: parseFloat(e.target.value) || undefined })}
          />
        </Field>
        <Field label="Toilette">
          <input
            type="number"
            className="field-input"
            value={inmueble.toilette ?? ''}
            onChange={(e) => setInmueble({ toilette: parseFloat(e.target.value) || undefined })}
          />
        </Field>

        <Field label="Estado / calidad (1–10) *">
          <select
            className="field-input"
            value={inmueble.estado || ''}
            onChange={(e) => setInmueble({ estado: parseInt(e.target.value, 10) || 0 })}
          >
            <option value="">—</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Ubicación en planta">
          <select
            className="field-input"
            value={inmueble.ubicacion ?? ''}
            onChange={(e) => setInmueble({ ubicacion: (e.target.value || undefined) as never })}
          >
            <option value="">—</option>
            {UBICACIONES.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Piso">
          <input
            className="field-input"
            value={inmueble.piso ?? ''}
            onChange={(e) => setInmueble({ piso: e.target.value })}
            placeholder='Ej: "3" o "PB"'
          />
        </Field>
        <Field label="Expensas ARS">
          <input
            type="number"
            className="field-input"
            value={inmueble.expensasARS ?? ''}
            onChange={(e) => setInmueble({ expensasARS: parseFloat(e.target.value) || undefined })}
          />
        </Field>

        <div className="flex items-center gap-2 self-end pb-2">
          <input
            id="cochera"
            type="checkbox"
            checked={inmueble.cochera}
            onChange={(e) => setInmueble({ cochera: e.target.checked })}
            className="h-4 w-4 rounded border-petroleo/30 text-terracota focus:ring-terracota"
          />
          <label htmlFor="cochera" className="text-sm font-medium text-petroleo">
            Tiene cochera
          </label>
        </div>
        {inmueble.cochera && (
          <Field label="Valor cochera USD">
            <input
              type="number"
              className="field-input"
              value={inmueble.valorCochera ?? 0}
              onChange={(e) => setInmueble({ valorCochera: parseFloat(e.target.value) || 0 })}
            />
          </Field>
        )}

        <Field label="Observaciones" wide full>
          <textarea
            rows={2}
            className="field-input resize-y"
            value={inmueble.observaciones ?? ''}
            onChange={(e) => setInmueble({ observaciones: e.target.value })}
          />
        </Field>
      </div>
    </section>
  );
}

function Field({
  label,
  children,
  wide,
  full,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
  full?: boolean;
}) {
  return (
    <div className={`${full ? 'sm:col-span-2 lg:col-span-4' : wide ? 'sm:col-span-2 lg:col-span-2' : ''}`}>
      <label className="field-label mb-1 block">{label}</label>
      {children}
    </div>
  );
}
