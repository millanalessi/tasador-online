import { useMemo, useState, type ReactNode } from 'react';
import { FileText, FileSpreadsheet, MessageCircle, Copy, X, Check } from 'lucide-react';
import { useApp } from '../store';
import { computePerfil, precioCierre, TICK_SUGERIDO_DEFAULT, zonaParaTick } from '../lib/calculations';
import { buildWhatsApp } from '../lib/whatsapp';

// PDF y Excel se importan dinámicamente para no inflar el bundle inicial.
const loadPdf = () => import('../lib/pdf');
const loadExcel = () => import('../lib/excel');

export function StepOutputs() {
  const inmueble = useApp((s) => s.inmueble);
  const comparables = useApp((s) => s.comparables);
  const brecha = useApp((s) => s.brecha);
  const cortesManual = useApp((s) => s.cortesZonaManual);
  const precioSugeridoIdx = useApp((s) => s.precioSugeridoIdx);
  const agente = useApp((s) => s.agente);
  const setAgente = useApp((s) => s.setAgente);

  const [pdfOpen, setPdfOpen] = useState(false);
  const [waOpen, setWaOpen] = useState(false);
  const [propietarioNombre, setPropietarioNombre] = useState('');

  const perfil = useMemo(() => computePerfil(inmueble, comparables, cortesManual), [inmueble, comparables, cortesManual]);
  const disabled = perfil.comparablesValidos.length === 0;

  const tickSug = precioSugeridoIdx ?? TICK_SUGERIDO_DEFAULT;
  const usdM2Sug = perfil.escala[tickSug] ?? 0;
  const precioSug = perfil.precioPorTick[tickSug] ?? 0;
  const cierre = precioCierre(precioSug, brecha);
  const zonaSug = zonaParaTick(tickSug, perfil.cortesEfectivos);

  const ctx = {
    inmueble,
    comparables,
    perfil,
    precioSugeridoIdx: tickSug,
    usdM2Sug,
    precioSug,
    cierre,
    zonaSug,
    brecha,
    agente,
  };

  return (
    <section className="card">
      <div className="mb-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-terracota">
          <span className="rounded-full bg-terracota px-2 py-0.5 text-white">4</span>
          Generación de outputs
        </div>
        <h2 className="mt-1 section-title">Exportar el informe</h2>
        <p className="section-subtitle">Generá el PDF, descargá el Excel o copiá el mensaje para WhatsApp.</p>
      </div>

      {/* Datos del agente */}
      <div className="mb-5 rounded-lg border border-petroleo/10 bg-arena/40 p-4">
        <div className="mb-2 text-xs font-bold uppercase tracking-wider text-petroleo/70">
          Datos del agente (aparecen en PDF y mensajes)
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            className="field-input"
            placeholder="Nombre"
            value={agente.nombre}
            onChange={(e) => setAgente({ nombre: e.target.value })}
          />
          <input
            className="field-input"
            placeholder="Email"
            value={agente.email}
            onChange={(e) => setAgente({ email: e.target.value })}
          />
          <input
            className="field-input"
            placeholder="Teléfono"
            value={agente.telefono}
            onChange={(e) => setAgente({ telefono: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <BigButton
          color="petroleo"
          icon={<FileText className="h-6 w-6" />}
          title="PDF informe"
          subtitle="Ejecutivo o completo"
          onClick={() => setPdfOpen(true)}
          disabled={disabled}
        />
        <BigButton
          color="venta"
          icon={<FileSpreadsheet className="h-6 w-6" />}
          title="Excel"
          subtitle="Comparables + perfil"
          onClick={async () => {
            const { exportarExcel } = await loadExcel();
            exportarExcel(inmueble, comparables, perfil, tickSug);
          }}
          disabled={disabled}
        />
        <BigButton
          color="terracota"
          icon={<MessageCircle className="h-6 w-6" />}
          title="WhatsApp"
          subtitle="Mensaje para el cliente"
          onClick={() => setWaOpen(true)}
          disabled={disabled}
        />
      </div>

      {pdfOpen && (
        <PDFModal
          onClose={() => setPdfOpen(false)}
          onEjecutivo={async () => {
            const { exportarPDFEjecutivo } = await loadPdf();
            exportarPDFEjecutivo(ctx);
            setPdfOpen(false);
          }}
          onCompleto={async () => {
            const { exportarPDFCompleto } = await loadPdf();
            exportarPDFCompleto(ctx);
            setPdfOpen(false);
          }}
        />
      )}
      {waOpen && (
        <WhatsAppModal
          onClose={() => setWaOpen(false)}
          texto={buildWhatsApp({
            inmueble,
            comparables: perfil.comparablesValidos,
            med: perfil.med,
            usdM2Sug,
            precioSug,
            cierre,
            brecha,
            zona: zonaSug,
            propietarioNombre,
          })}
          propietarioNombre={propietarioNombre}
          setPropietarioNombre={setPropietarioNombre}
        />
      )}
    </section>
  );
}

function BigButton({
  color,
  icon,
  title,
  subtitle,
  onClick,
  disabled,
}: {
  color: 'petroleo' | 'venta' | 'terracota';
  icon: ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const bg =
    color === 'petroleo'
      ? 'bg-petroleo hover:bg-petroleo/90'
      : color === 'venta'
      ? 'bg-venta hover:bg-venta/90'
      : 'bg-terracota hover:bg-terracota/90';
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-4 rounded-xl ${bg} p-5 text-left text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-40`}
    >
      <div className="rounded-lg bg-white/15 p-2.5">{icon}</div>
      <div>
        <div className="text-base font-bold">{title}</div>
        <div className="text-xs text-white/80">{subtitle}</div>
      </div>
    </button>
  );
}

function PDFModal({
  onClose,
  onEjecutivo,
  onCompleto,
}: {
  onClose: () => void;
  onEjecutivo: () => void;
  onCompleto: () => void;
}) {
  return (
    <Modal onClose={onClose} title="Generar PDF">
      <div className="grid gap-3 sm:grid-cols-2">
        <button onClick={onEjecutivo} className="rounded-lg border-2 border-petroleo/10 bg-white p-5 text-left hover:border-terracota hover:bg-arena">
          <div className="font-bold text-petroleo">Versión ejecutiva</div>
          <div className="mt-1 text-xs text-petroleo/60">1–2 páginas. Resultado y resumen de mercado. Ideal para enviar al propietario.</div>
        </button>
        <button onClick={onCompleto} className="rounded-lg border-2 border-petroleo/10 bg-white p-5 text-left hover:border-terracota hover:bg-arena">
          <div className="font-bold text-petroleo">Versión completa</div>
          <div className="mt-1 text-xs text-petroleo/60">5–8 páginas. Metodología, comparables, análisis cualitativo, escala visual y recomendaciones.</div>
        </button>
      </div>
    </Modal>
  );
}

function WhatsAppModal({
  onClose,
  texto,
  propietarioNombre,
  setPropietarioNombre,
}: {
  onClose: () => void;
  texto: string;
  propietarioNombre: string;
  setPropietarioNombre: (s: string) => void;
}) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    }
  };

  return (
    <Modal onClose={onClose} title="Mensaje para WhatsApp">
      <div className="space-y-3">
        <div>
          <label className="field-label mb-1 block">Nombre del propietario (opcional)</label>
          <input
            className="field-input"
            placeholder='Ej: "Marina" → "Hola Marina,"'
            value={propietarioNombre}
            onChange={(e) => setPropietarioNombre(e.target.value)}
          />
        </div>
        <div>
          <label className="field-label mb-1 block">Texto a enviar</label>
          <textarea
            rows={16}
            className="field-input font-mono text-xs"
            value={texto}
            readOnly
          />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn-secondary">Cerrar</button>
          <button onClick={copiar} className="btn-primary">
            {copiado ? <><Check className="h-4 w-4" /> Copiado</> : <><Copy className="h-4 w-4" /> Copiar al portapapeles</>}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Modal({ onClose, title, children }: { onClose: () => void; title: string; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-petroleo/40 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-petroleo">{title}</h3>
          <button onClick={onClose} className="rounded p-1 text-petroleo/60 hover:bg-petroleo/5">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
