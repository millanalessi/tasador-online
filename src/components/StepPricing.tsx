import { useMemo, type ReactNode } from 'react';
import { useApp } from '../store';
import { computePerfil, precioCierre, TICK_SUGERIDO_DEFAULT, zonaParaTick } from '../lib/calculations';
import { fmtNum, fmtPct, fmtUSD } from '../lib/format';
import { TrendingUp, BarChart3, Sigma, ListChecks } from 'lucide-react';
import { PriceScale } from './PriceScale';

export function StepPricing() {
  const inmueble = useApp((s) => s.inmueble);
  const comparables = useApp((s) => s.comparables);
  const brecha = useApp((s) => s.brecha);
  const setBrecha = useApp((s) => s.setBrecha);
  const cortesManual = useApp((s) => s.cortesZonaManual);
  const precioSugeridoIdx = useApp((s) => s.precioSugeridoIdx);

  const perfil = useMemo(() => computePerfil(inmueble, comparables, cortesManual), [inmueble, comparables, cortesManual]);

  const tickSug = precioSugeridoIdx ?? TICK_SUGERIDO_DEFAULT;
  const usdM2Sug = perfil.escala[tickSug] ?? 0;
  const precioSug = perfil.precioPorTick[tickSug] ?? 0;
  const cierre = precioCierre(precioSug, brecha);
  const zonaSug = zonaParaTick(tickSug, perfil.cortesEfectivos);

  if (perfil.comparablesValidos.length === 0) {
    return (
      <section className="card">
        <div className="mb-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-terracota">
            <span className="rounded-full bg-terracota px-2 py-0.5 text-white">3</span>
            Perfil de precios y estrategia
          </div>
          <h2 className="mt-1 section-title">Análisis del mercado</h2>
        </div>
        <div className="rounded-lg border border-dashed border-petroleo/20 bg-arena/40 py-12 text-center text-petroleo/60">
          Cargá comparables en el Paso 2 para ver el perfil de precios.
        </div>
      </section>
    );
  }

  return (
    <section className="card space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-terracota">
          <span className="rounded-full bg-terracota px-2 py-0.5 text-white">3</span>
          Perfil de precios y estrategia
        </div>
        <h2 className="mt-1 section-title">Análisis del mercado</h2>
        <p className="section-subtitle">
          Basado en {perfil.comparablesValidos.length} propiedad
          {perfil.comparablesValidos.length === 1 ? '' : 'es'} comparable
          {perfil.comparablesValidos.length === 1 ? '' : 's'}.
        </p>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Mediana del mercado" value={`${fmtNum(perfil.med, 0)} USD/m²`} icon={<TrendingUp className="h-4 w-4" />} />
        <Metric
          label="Mín / Máx"
          value={`${fmtNum(perfil.min, 0)} / ${fmtNum(perfil.max, 0)}`}
          subtitle="USD/m²"
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <Metric label="Comparables activos" value={`${perfil.comparablesValidos.length}`} icon={<ListChecks className="h-4 w-4" />} />
        <Metric label="Desvío estándar" value={`${fmtNum(perfil.std, 0)} USD/m²`} icon={<Sigma className="h-4 w-4" />} />
      </div>

      {/* Distribución por intervalo de USD 200/m² */}
      <div>
        <h3 className="mb-2 text-base font-bold text-petroleo">Distribución por intervalo (USD 200/m²)</h3>
        <div className="space-y-1.5">
          {perfil.intervalos.map((b, i) => {
            const maxCount = Math.max(...perfil.intervalos.map((x) => x.count), 1);
            const widthPct = (b.count / maxCount) * 100;
            return (
              <div key={i} className="flex items-center gap-3">
                <div className="w-32 shrink-0 text-xs font-medium text-petroleo/70">
                  {fmtNum(b.min, 0)}–{fmtNum(b.max, 0)} USD/m²
                </div>
                <div className="relative h-5 flex-1 rounded bg-arena">
                  <div
                    className="h-full rounded bg-terracota/70 transition-all"
                    style={{ width: `${widthPct}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-end pr-2 text-xs font-bold text-petroleo">
                    {b.count}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <PriceScale perfil={perfil} />

      {/* Card precio sugerido */}
      <div className="rounded-xl bg-petroleo p-5 text-white">
        <div className="text-xs font-bold uppercase tracking-wider text-terracota">
          Precio de publicación sugerido
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-3">
          <div>
            <div className="text-4xl font-extrabold sm:text-5xl">{fmtUSD(precioSug)}</div>
            <div className="text-sm text-white/70">
              {fmtNum(usdM2Sug, 0)} USD/m² · zona de <span className="font-semibold text-terracota">{zonaSug}</span>
            </div>
          </div>
          <div className="flex items-end gap-3">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-white/60">Brecha</label>
              <div className="mt-1 flex items-center gap-1">
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={50}
                  value={Math.round(brecha * 1000) / 10}
                  onChange={(e) => setBrecha(parseFloat(e.target.value) / 100 || 0)}
                  className="w-20 rounded-md border border-white/20 bg-white/10 px-2 py-1 text-sm font-semibold text-white focus:border-terracota focus:outline-none"
                />
                <span className="text-white/70">%</span>
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">Precio cierre estimado</div>
              <div className="text-2xl font-bold text-terracota">{fmtUSD(cierre)}</div>
              <div className="text-[10px] text-white/50">{fmtPct(brecha)} por debajo de publicación</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Metric({
  label,
  value,
  subtitle,
  icon,
}: {
  label: string;
  value: string;
  subtitle?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-petroleo/10 bg-arena/50 p-3">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-petroleo/60">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-lg font-extrabold text-petroleo">{value}</div>
      {subtitle && <div className="text-[10px] text-petroleo/50">{subtitle}</div>}
    </div>
  );
}
