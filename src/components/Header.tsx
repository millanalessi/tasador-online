import { Home } from 'lucide-react';

export function Header() {
  return (
    <header className="bg-petroleo text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-terracota/15 ring-1 ring-terracota/30">
            <Home className="h-6 w-6 text-terracota" />
          </div>
          <div className="leading-tight">
            <div className="text-lg font-extrabold tracking-tight text-terracota sm:text-xl">
              MILLÁN &amp; ALESSI
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/80">
              Inmobiliaria S.R.L.
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-base font-bold sm:text-lg">Tasador online</div>
          <div className="hidden text-xs text-white/70 sm:block">
            Estudio de mercado y estrategia de precio
          </div>
        </div>
      </div>
    </header>
  );
}
