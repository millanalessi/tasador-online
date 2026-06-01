import { useCallback, useRef, useState, useEffect, type PointerEvent as ReactPointerEvent } from 'react';
import { useApp } from '../store';
import { TICK_SUGERIDO_DEFAULT, zonaParaTick, type PerfilPrecios } from '../lib/calculations';
import { fmtNum, fmtPct, fmtUSD } from '../lib/format';
import { GripVertical } from 'lucide-react';

export function PriceScale({ perfil }: { perfil: PerfilPrecios }) {
  const cortesManual = useApp((s) => s.cortesZonaManual);
  const setCortesManual = useApp((s) => s.setCortesManual);
  const precioSugeridoIdx = useApp((s) => s.precioSugeridoIdx);
  const setPrecioSugeridoIdx = useApp((s) => s.setPrecioSugeridoIdx);

  const cortes = perfil.cortesEfectivos;
  const N = perfil.escala.length;
  const sugeridoEfectivo = precioSugeridoIdx ?? TICK_SUGERIDO_DEFAULT;

  const barRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState<null | 'venta' | 'no venta'>(null);

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      if (!dragging || !barRef.current || N === 0) return;
      const rect = barRef.current.getBoundingClientRect();
      const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const boundary = Math.round(rel * N); // 0..N
      let venta = cortes.ventaPrueba;
      let nv = cortes.pruebaNoventa;
      if (dragging === 'venta') venta = Math.max(1, Math.min(N - 1, boundary));
      else nv = Math.max(1, Math.min(N, boundary));
      if (venta > nv) {
        if (dragging === 'venta') venta = nv;
        else nv = venta;
      }
      setCortesManual({ ventaPrueba: venta, pruebaNoventa: nv });
    },
    [dragging, cortes, setCortesManual, N],
  );

  useEffect(() => {
    if (!dragging) return;
    const up = () => setDragging(null);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [dragging, onPointerMove]);

  const zonaColor = (idx: number) => {
    const z = zonaParaTick(idx, cortes);
    if (z === 'venta') return 'bg-ventaSoft';
    if (z === 'prueba') return 'bg-pruebaSoft';
    return 'bg-noventaSoft';
  };
  const zonaSolid = (idx: number) => {
    const z = zonaParaTick(idx, cortes);
    if (z === 'venta') return 'bg-venta';
    if (z === 'prueba') return 'bg-prueba';
    return 'bg-noventa';
  };

  if (N === 0) return null;

  // Grid template dinámico para que cada tick ocupe 1/N del ancho.
  const gridCols = { gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))` };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-petroleo">Escala de precios</h3>
          <p className="text-xs text-petroleo/60">
            Arrastrá los handles para mover los cortes. Tocá un tick para fijarlo como precio sugerido.
          </p>
        </div>
        {cortesManual && (
          <button
            onClick={() => setCortesManual(null)}
            className="text-xs font-semibold text-terracota underline-offset-2 hover:underline"
          >
            Volver a sugerencia automática
          </button>
        )}
      </div>

      <div className="relative pt-6" ref={barRef}>
        {/* Tick segments / zones */}
        <div className="grid overflow-hidden rounded-lg ring-1 ring-petroleo/10" style={gridCols}>
          {perfil.escala.map((u, i) => {
            const isSug = i === sugeridoEfectivo;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setPrecioSugeridoIdx(i)}
                className={`relative h-12 ${zonaColor(i)} transition hover:brightness-95 ${isSug ? 'ring-2 ring-inset ring-terracota' : ''}`}
                aria-label={`Tick ${i + 1}: USD/m² ${u}`}
              >
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-bold text-petroleo/80">
                  {fmtNum(u, 0)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Drag handles */}
        <DragHandle
          leftPct={(cortes.ventaPrueba / N) * 100}
          color="venta"
          onPointerDown={(e) => {
            e.preventDefault();
            setDragging('venta');
          }}
        />
        <DragHandle
          leftPct={(cortes.pruebaNoventa / N) * 100}
          color="noventa"
          onPointerDown={(e) => {
            e.preventDefault();
            setDragging('no venta');
          }}
        />
      </div>

      {/* Tick details — grilla dinámica de N columnas. En mobile scrollea horizontal si N>4. */}
      <div className="overflow-x-auto">
        <div
          className="grid gap-2 text-center"
          style={{ ...gridCols, minWidth: `${N * 90}px` }}
        >
          {perfil.escala.map((u, i) => (
            <TickDetail
              key={i}
              idx={i}
              u={u}
              perfil={perfil}
              cortes={cortes}
              sugIdx={sugeridoEfectivo}
              zonaSolid={zonaSolid}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function TickDetail({
  idx,
  u,
  perfil,
  cortes,
  sugIdx,
  zonaSolid,
}: {
  idx: number;
  u: number;
  perfil: PerfilPrecios;
  cortes: { ventaPrueba: number; pruebaNoventa: number };
  sugIdx: number;
  zonaSolid: (i: number) => string;
}) {
  const isSug = idx === sugIdx;
  const desv = perfil.desvioPorTick[idx];
  const count = perfil.intervalos[idx]?.count ?? 0;
  return (
    <div
      className={`rounded-md border px-2 py-2 text-xs ${
        isSug ? 'border-terracota bg-terracota/5' : 'border-petroleo/10 bg-white'
      }`}
    >
      <div className="text-[10px] font-bold uppercase tracking-wider text-petroleo/50">Tick {idx + 1}</div>
      <div className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white ${zonaSolid(idx)}`}>
        {zonaParaTick(idx, cortes)}
      </div>
      <div className="mt-1 text-sm font-bold text-petroleo">
        {fmtNum(u, 0)} <span className="text-[10px] font-normal text-petroleo/60">USD/m²</span>
      </div>
      <div className="text-xs text-petroleo/80">{fmtUSD(perfil.precioPorTick[idx])}</div>
      <div
        className={`text-[10px] font-semibold ${desv < 0 ? 'text-venta' : desv > 0 ? 'text-noventa' : 'text-petroleo/60'}`}
      >
        {desv > 0 ? '+' : ''}
        {fmtPct(desv)}
      </div>
      <div className="mt-1 text-[10px] text-petroleo/50">
        {count} {count === 1 ? 'comp.' : 'comps.'}
      </div>
    </div>
  );
}

function DragHandle({
  leftPct,
  color,
  onPointerDown,
}: {
  leftPct: number;
  color: 'venta' | 'noventa';
  onPointerDown: (e: ReactPointerEvent) => void;
}) {
  const colorClass = color === 'venta' ? 'bg-venta' : 'bg-noventa';
  return (
    <div
      onPointerDown={onPointerDown}
      className="absolute top-3 z-10 flex h-[60px] w-6 -translate-x-1/2 cursor-ew-resize items-center justify-center touch-none"
      style={{ left: `${leftPct}%` }}
    >
      <div className={`flex h-14 w-3 items-center justify-center rounded-sm ${colorClass} text-white shadow-md ring-2 ring-white`}>
        <GripVertical className="h-3 w-3" />
      </div>
    </div>
  );
}
