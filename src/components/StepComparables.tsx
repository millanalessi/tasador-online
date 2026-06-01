import type { ReactNode } from 'react';
import { Plus, Trash2, ExternalLink } from 'lucide-react';
import { useApp } from '../store';
import { TIPOS_SEMI, UBICACIONES, Comparable } from '../types';
import { supHomogeneizada, usdPorM2 } from '../lib/calculations';
import { fmtM2, fmtNum } from '../lib/format';

export function StepComparables() {
  const comparables = useApp((s) => s.comparables);
  const agregar = useApp((s) => s.agregarComparable);
  const eliminar = useApp((s) => s.eliminarComparable);
  const actualizar = useApp((s) => s.actualizarComparable);

  return (
    <section className="card">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-terracota">
            <span className="rounded-full bg-terracota px-2 py-0.5 text-white">2</span>
            Comparables del mercado
          </div>
          <h2 className="mt-1 section-title">Set de comparación</h2>
          <p className="section-subtitle">
            Hasta 30 propiedades publicadas hoy en la zona. {comparables.length} cargada
            {comparables.length === 1 ? '' : 's'}.
          </p>
        </div>
        <button
          onClick={agregar}
          disabled={comparables.length >= 30}
          className="btn-primary text-sm"
        >
          <Plus className="h-4 w-4" />
          Agregar comparable
        </button>
      </div>

      <div className="-mx-5 overflow-x-auto px-5 pb-2">
        <table className="min-w-[1800px] border-separate border-spacing-y-1 text-xs">
          <thead>
            <tr className="text-petroleo/70">
              <Th>#</Th>
              <Th>Dirección</Th>
              <Th>Días publ.</Th>
              <Th>Precio USD</Th>
              <Th>Inmobiliaria</Th>
              <Th>Sup.T</Th>
              <Th>Sup.C</Th>
              <Th>Tipo semi</Th>
              <Th className="bg-terracota/10">Sup.Hom</Th>
              <Th>Antig.</Th>
              <Th>Dorm</Th>
              <Th>Baños</Th>
              <Th>Toilette</Th>
              <Th>Cochera</Th>
              <Th>Est.</Th>
              <Th>Ubic.</Th>
              <Th>Piso</Th>
              <Th>Expensas ARS</Th>
              <Th className="bg-terracota/10">USD/m²</Th>
              <Th>Obs.</Th>
              <Th>Link</Th>
              <Th></Th>
            </tr>
          </thead>
          <tbody>
            {comparables.length === 0 && (
              <tr>
                <td colSpan={22} className="py-10 text-center text-petroleo/50">
                  Todavía no hay comparables. Tocá <span className="font-semibold text-terracota">"Agregar comparable"</span> para empezar.
                </td>
              </tr>
            )}
            {comparables.map((c) => (
              <Row key={c.id} c={c} onChange={(p) => actualizar(c.id, p)} onDelete={() => eliminar(c.id)} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Th({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <th className={`whitespace-nowrap rounded-md bg-arena px-2 py-2 text-left font-semibold uppercase tracking-wide ${className}`}>
      {children}
    </th>
  );
}

function Row({
  c,
  onChange,
  onDelete,
}: {
  c: Comparable;
  onChange: (p: Partial<Comparable>) => void;
  onDelete: () => void;
}) {
  const supHom = supHomogeneizada(c);
  const u = usdPorM2(c);
  return (
    <tr className="bg-white shadow-[0_1px_0_rgba(31,60,83,0.05)]">
      <Td className="text-center font-semibold text-petroleo/60">{c.id}</Td>
      <Td>
        <input className="field-input-sm w-44" value={c.direccion} onChange={(e) => onChange({ direccion: e.target.value })} placeholder="Dirección" />
      </Td>
      <Td>
        <input type="number" className="field-input-sm w-16" value={c.diasPublicado ?? ''} onChange={(e) => onChange({ diasPublicado: parseFloat(e.target.value) || undefined })} />
      </Td>
      <Td>
        <input type="number" className="field-input-sm w-24" value={c.precio || ''} onChange={(e) => onChange({ precio: parseFloat(e.target.value) || 0 })} />
      </Td>
      <Td>
        <input className="field-input-sm w-32" value={c.inmobiliaria ?? ''} onChange={(e) => onChange({ inmobiliaria: e.target.value })} />
      </Td>
      <Td>
        <input type="number" step="0.01" className="field-input-sm w-16" value={c.supTotal || ''} onChange={(e) => onChange({ supTotal: parseFloat(e.target.value) || 0 })} />
      </Td>
      <Td>
        <input type="number" step="0.01" className="field-input-sm w-16" value={c.supCubierta || ''} onChange={(e) => onChange({ supCubierta: parseFloat(e.target.value) || 0 })} />
      </Td>
      <Td>
        <select className="field-input-sm w-24" value={c.tipoSemi} onChange={(e) => onChange({ tipoSemi: e.target.value as never })}>
          {TIPOS_SEMI.map((t) => <option key={t}>{t}</option>)}
        </select>
      </Td>
      <Td className="bg-terracota/5 font-semibold text-terracota">{fmtM2(supHom)}</Td>
      <Td>
        <input type="number" className="field-input-sm w-14" value={c.antiguedad ?? ''} onChange={(e) => onChange({ antiguedad: parseFloat(e.target.value) || undefined })} />
      </Td>
      <Td>
        <input type="number" className="field-input-sm w-12" value={c.dormitorios ?? ''} onChange={(e) => onChange({ dormitorios: parseFloat(e.target.value) || undefined })} />
      </Td>
      <Td>
        <input type="number" className="field-input-sm w-12" value={c.banos ?? ''} onChange={(e) => onChange({ banos: parseFloat(e.target.value) || undefined })} />
      </Td>
      <Td>
        <input type="number" className="field-input-sm w-12" value={c.toilette ?? ''} onChange={(e) => onChange({ toilette: parseFloat(e.target.value) || undefined })} />
      </Td>
      <Td>
        <div className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={c.cochera}
            onChange={(e) => onChange({ cochera: e.target.checked, valorCochera: e.target.checked ? c.valorCochera ?? 0 : 0 })}
            className="h-4 w-4 rounded border-petroleo/30 text-terracota focus:ring-terracota"
          />
          {c.cochera && (
            <input
              type="number"
              className="field-input-sm w-20"
              placeholder="USD"
              value={c.valorCochera ?? ''}
              onChange={(e) => onChange({ valorCochera: parseFloat(e.target.value) || 0 })}
              title="Valor de la cochera en USD — se descuenta del precio antes de calcular el USD/m²"
            />
          )}
        </div>
      </Td>
      <Td>
        <select
          className="field-input-sm w-14"
          value={c.estado || ''}
          onChange={(e) => onChange({ estado: parseInt(e.target.value, 10) || 0 })}
        >
          <option value="">—</option>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </Td>
      <Td>
        <select className="field-input-sm w-16" value={c.ubicacion ?? ''} onChange={(e) => onChange({ ubicacion: (e.target.value || undefined) as never })}>
          <option value="">—</option>
          {UBICACIONES.map((u) => <option key={u}>{u}</option>)}
        </select>
      </Td>
      <Td>
        <input className="field-input-sm w-14" value={c.piso ?? ''} onChange={(e) => onChange({ piso: e.target.value })} />
      </Td>
      <Td>
        <input type="number" className="field-input-sm w-20" value={c.expensasARS ?? ''} onChange={(e) => onChange({ expensasARS: parseFloat(e.target.value) || undefined })} />
      </Td>
      <Td className="bg-terracota/5 whitespace-nowrap font-semibold text-terracota">
        {u > 0 ? `${fmtNum(u, 0)}` : '—'}
      </Td>
      <Td>
        <input className="field-input-sm w-32" value={c.observaciones ?? ''} onChange={(e) => onChange({ observaciones: e.target.value })} />
      </Td>
      <Td>
        {c.link ? (
          <a href={c.link} target="_blank" rel="noreferrer" className="text-terracota hover:underline">
            <ExternalLink className="inline h-3 w-3" />
          </a>
        ) : (
          <input className="field-input-sm w-32" value={c.link ?? ''} onChange={(e) => onChange({ link: e.target.value })} placeholder="https://…" />
        )}
      </Td>
      <Td>
        <button onClick={onDelete} className="rounded p-1 text-noventa hover:bg-noventaSoft" aria-label="Eliminar">
          <Trash2 className="h-4 w-4" />
        </button>
      </Td>
    </tr>
  );
}

function Td({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return <td className={`whitespace-nowrap rounded-md px-2 py-1 align-middle ${className}`}>{children}</td>;
}
