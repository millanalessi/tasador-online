import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Agente, Comparable, FACTOR_SEMI, Property, ZonaTipo } from '../types';
import { PerfilPrecios, supHomogeneizada, zonaParaTick, zonaParaUsdM2 } from './calculations';
import { fmtFecha, fmtNum, fmtUSD } from './format';

const COLOR = {
  petroleo: [31, 60, 83] as [number, number, number],
  terracota: [195, 113, 65] as [number, number, number],
  arena: [240, 235, 227] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  venta: [46, 125, 82] as [number, number, number],
  prueba: [186, 117, 23] as [number, number, number],
  noventa: [153, 60, 29] as [number, number, number],
  ventaSoft: [223, 240, 232] as [number, number, number],
  pruebaSoft: [255, 242, 197] as [number, number, number],
  noventaSoft: [248, 215, 204] as [number, number, number],
  text: [40, 40, 40] as [number, number, number],
  muted: [110, 110, 110] as [number, number, number],
};

const PAGE = { w: 210, h: 297 }; // A4 mm
const MARGIN = 14;

type Ctx = {
  inmueble: Property;
  comparables: Comparable[];
  perfil: PerfilPrecios;
  precioSugeridoIdx: number;
  usdM2Sug: number;
  precioSug: number;
  cierre: number;
  zonaSug: ZonaTipo;
  brecha: number;
  agente: Agente;
};

function setFill(doc: jsPDF, c: [number, number, number]) {
  doc.setFillColor(c[0], c[1], c[2]);
}
function setText(doc: jsPDF, c: [number, number, number]) {
  doc.setTextColor(c[0], c[1], c[2]);
}
function setDraw(doc: jsPDF, c: [number, number, number]) {
  doc.setDrawColor(c[0], c[1], c[2]);
}

function drawHeader(doc: jsPDF, titulo: string) {
  setFill(doc, COLOR.petroleo);
  doc.rect(0, 0, PAGE.w, 28, 'F');
  setText(doc, COLOR.terracota);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('MILLÁN & ALESSI', MARGIN, 12);
  setText(doc, COLOR.white);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text('INMOBILIARIA S.R.L.', MARGIN, 17);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(titulo, PAGE.w - MARGIN, 17, { align: 'right' });
}

function drawFooter(doc: jsPDF, agente: Agente, page: number, total: number) {
  const y = PAGE.h - 14;
  setText(doc, COLOR.terracota);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.text('Porque detrás de cada propiedad hay una historia.', MARGIN, y);
  setText(doc, COLOR.muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  const partes = [agente.nombre, agente.email, agente.telefono].filter(Boolean).join(' · ');
  if (partes) doc.text(partes, MARGIN, y + 4);
  doc.text(`Página ${page} de ${total}`, PAGE.w - MARGIN, y + 4, { align: 'right' });
}

function drawPortada(doc: jsPDF, ctx: Ctx) {
  drawHeader(doc, 'Informe de tasación');

  let y = 40;
  setText(doc, COLOR.petroleo);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Informe de tasación', MARGIN, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  setText(doc, COLOR.muted);
  doc.text(fmtFecha(), MARGIN, y);

  // Datos del inmueble
  y += 10;
  setFill(doc, COLOR.arena);
  doc.roundedRect(MARGIN, y, PAGE.w - 2 * MARGIN, 50, 2, 2, 'F');
  setText(doc, COLOR.petroleo);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Propiedad analizada', MARGIN + 5, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const supHom = supHomogeneizada(ctx.inmueble);
  const items = [
    ['Dirección', ctx.inmueble.direccion],
    ['Barrio', ctx.inmueble.barrio],
    ['Sup. total', `${fmtNum(ctx.inmueble.supTotal, 2)} m²`],
    ['Sup. cubierta', `${fmtNum(ctx.inmueble.supCubierta, 2)} m²`],
    ['Sup. homogeneizada', `${fmtNum(supHom, 2)} m²`],
    ['Dormitorios', `${ctx.inmueble.dormitorios ?? '-'}`],
    ['Baños', `${ctx.inmueble.banos ?? '-'}`],
    ['Estado / calidad', `${ctx.inmueble.estado}/10`],
  ];
  items.forEach((it, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = MARGIN + 5 + col * 90;
    const ry = y + 14 + row * 8;
    setText(doc, COLOR.muted);
    doc.text(it[0] + ':', x, ry);
    setText(doc, COLOR.petroleo);
    doc.setFont('helvetica', 'bold');
    doc.text(it[1], x + 35, ry);
    doc.setFont('helvetica', 'normal');
  });

  // Resultado destacado
  y += 60;
  setFill(doc, COLOR.petroleo);
  doc.roundedRect(MARGIN, y, PAGE.w - 2 * MARGIN, 60, 3, 3, 'F');
  setText(doc, COLOR.terracota);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('PRECIO DE PUBLICACIÓN SUGERIDO', MARGIN + 6, y + 9);
  setText(doc, COLOR.white);
  doc.setFontSize(36);
  doc.text(fmtUSD(ctx.precioSug), MARGIN + 6, y + 26);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${fmtNum(ctx.usdM2Sug, 0)} USD/m² · zona de ${ctx.zonaSug}`,
    MARGIN + 6,
    y + 34,
  );

  // Cierre
  setText(doc, COLOR.terracota);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('PRECIO DE CIERRE ESTIMADO', MARGIN + 6, y + 46);
  setText(doc, COLOR.white);
  doc.setFontSize(18);
  doc.text(fmtUSD(ctx.cierre), MARGIN + 6, y + 55);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Brecha del ${Math.round(ctx.brecha * 100)}%`,
    MARGIN + 70,
    y + 55,
  );

  // Resumen del mercado
  y += 70;
  setText(doc, COLOR.petroleo);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Resumen del mercado', MARGIN, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  setText(doc, COLOR.text);
  const resumenLines = [
    `Se analizaron ${ctx.perfil.comparablesValidos.length} propiedades comparables publicadas en la zona.`,
    `La mediana del mercado se ubica en ${fmtNum(ctx.perfil.med, 0)} USD/m².`,
    `Rango observado: ${fmtNum(ctx.perfil.min, 0)} – ${fmtNum(ctx.perfil.max, 0)} USD/m².`,
    `El precio sugerido se posiciona en la zona de ${ctx.zonaSug}, una estrategia ${ctx.zonaSug === 'venta' ? 'orientada a venta rápida' : ctx.zonaSug === 'prueba' ? 'de prueba de mercado (balance entre tiempo y precio)' : 'ambiciosa que requiere paciencia'}.`,
  ];
  let ry = y + 6;
  for (const line of resumenLines) {
    const lines = doc.splitTextToSize(line, PAGE.w - 2 * MARGIN);
    doc.text(lines, MARGIN, ry);
    ry += lines.length * 4.5 + 1;
  }
}

function drawMetodologia(doc: jsPDF) {
  doc.addPage();
  drawHeader(doc, 'Metodología');
  let y = 38;
  setText(doc, COLOR.petroleo);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Metodología de tasación', MARGIN, y);
  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  setText(doc, COLOR.text);

  const sections: [string, string][] = [
    [
      'Superficie homogeneizada',
      'Convertimos las superficies semi/descubiertas a equivalente cubierto aplicando factores de mercado. La fórmula es: Sup.Hom = (Sup.Total − Sup.Cubierta) × Factor + Sup.Cubierta, donde el Factor depende del tipo (No aplica = 0, Balcón = 0.33, Patio semi = 0.50, Patio desc. = 0.20).',
    ],
    [
      'USD/m² por comparable',
      'Para cada propiedad comparable: USD/m² = (Precio publicado − valor de cochera) / Sup. homogeneizada. Esto normaliza el precio para comparar contra propiedades de distintas dimensiones.',
    ],
    [
      'Mediana del mercado',
      'Usamos la mediana (no el promedio) del set de comparables porque es robusta frente a outliers: una propiedad publicada a un precio atípico no distorsiona el resultado.',
    ],
    [
      'Escala y zonificación',
      'Generamos una escala de 6 puntos centrada en la mediana, con paso de 200 USD/m². Los 6 puntos se clasifican en tres zonas: venta (precios bajos, alta probabilidad de cerrar rápido), prueba (precios medios, balance ideal), y no venta (precios altos, propiedad permanece publicada).',
    ],
    [
      'Precio de cierre estimado',
      'Aplicamos una brecha de negociación sobre el precio de publicación. Por defecto utilizamos 9%, valor consolidado por la práctica del estudio. La brecha es configurable por operación.',
    ],
  ];

  for (const [titulo, texto] of sections) {
    setText(doc, COLOR.terracota);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(titulo, MARGIN, y);
    y += 6;
    setText(doc, COLOR.text);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(texto, PAGE.w - 2 * MARGIN);
    doc.text(lines, MARGIN, y);
    y += lines.length * 5 + 4;
  }
}

function drawComparables(doc: jsPDF, ctx: Ctx) {
  doc.addPage();
  drawHeader(doc, 'Comparables');
  setText(doc, COLOR.petroleo);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Comparables del mercado', MARGIN, 38);
  doc.setFontSize(9);
  setText(doc, COLOR.muted);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${ctx.comparables.length} propiedades analizadas`,
    MARGIN,
    44,
  );

  const rows = ctx.comparables.map((c) => {
    const sh = supHomogeneizada(c);
    const u = sh > 0 ? (c.precio - (c.cochera ? c.valorCochera ?? 0 : 0)) / sh : 0;
    return [
      `#${c.id}`,
      c.direccion,
      c.precio ? fmtUSD(c.precio).replace('USD ', '') : '-',
      fmtNum(c.supTotal, 1),
      fmtNum(c.supCubierta, 1),
      c.tipoSemi,
      `×${FACTOR_SEMI[c.tipoSemi]}`,
      fmtNum(sh, 2),
      u > 0 ? fmtNum(u, 0) : '-',
      `${c.estado}/10`,
    ];
  });

  autoTable(doc, {
    startY: 50,
    head: [['#', 'Dirección', 'Precio USD', 'Sup.T', 'Sup.C', 'Tipo semi', 'Factor', 'Sup.Hom', 'USD/m²', 'Est.']],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: COLOR.petroleo, textColor: COLOR.white, fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: COLOR.text },
    alternateRowStyles: { fillColor: COLOR.arena },
    columnStyles: {
      0: { halign: 'center' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      6: { halign: 'center' },
      7: { halign: 'right', fontStyle: 'bold', textColor: COLOR.terracota },
      8: { halign: 'right', fontStyle: 'bold', textColor: COLOR.terracota },
      9: { halign: 'center' },
    },
    margin: { left: MARGIN, right: MARGIN },
  });
}

function drawAnalisis(doc: jsPDF, ctx: Ctx) {
  doc.addPage();
  drawHeader(doc, 'Análisis cualitativo');
  let y = 38;
  setText(doc, COLOR.petroleo);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Análisis comparable por comparable', MARGIN, y);
  y += 8;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  setText(doc, COLOR.text);

  const shInm = supHomogeneizada(ctx.inmueble);

  for (const c of ctx.comparables) {
    if (y > PAGE.h - 40) {
      doc.addPage();
      drawHeader(doc, 'Análisis cualitativo');
      y = 38;
    }
    const sh = supHomogeneizada(c);
    const u = sh > 0 ? (c.precio - (c.cochera ? c.valorCochera ?? 0 : 0)) / sh : 0;
    const zona = zonaParaUsdM2(u, ctx.perfil.escala, ctx.perfil.cortesEfectivos);

    const supDiff = sh - shInm;
    const supTxt =
      Math.abs(supDiff) < 1
        ? 'similar en superficie'
        : supDiff > 0
        ? `${fmtNum(supDiff, 1)} m² mayor`
        : `${fmtNum(Math.abs(supDiff), 1)} m² menor`;
    const estTxt =
      c.estado === ctx.inmueble.estado
        ? `mismo estado (${c.estado}/10)`
        : c.estado > ctx.inmueble.estado
        ? `estado superior (${c.estado}/10 vs ${ctx.inmueble.estado}/10)`
        : `estado inferior (${c.estado}/10 vs ${ctx.inmueble.estado}/10)`;

    const texto = `#${c.id} · ${c.direccion}. ${supTxt} (${fmtNum(sh, 2)} m² hom.) y ${estTxt}. Precio: ${fmtUSD(c.precio)}, USD/m² ${fmtNum(u, 0)} → zona de ${zona}.`;
    const lines = doc.splitTextToSize(texto, PAGE.w - 2 * MARGIN);
    setText(doc, COLOR.terracota);
    doc.setFont('helvetica', 'bold');
    doc.text(`#${c.id}`, MARGIN, y);
    setText(doc, COLOR.text);
    doc.setFont('helvetica', 'normal');
    doc.text(lines.map((l: string, i: number) => (i === 0 ? l.replace(`#${c.id} · `, '') : l)), MARGIN + 8, y);
    y += Math.max(lines.length, 1) * 5 + 3;
  }
}

function drawEscalaVisual(doc: jsPDF, ctx: Ctx) {
  doc.addPage();
  drawHeader(doc, 'Escala de precios');
  let y = 38;
  setText(doc, COLOR.petroleo);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Escala de precios', MARGIN, y);
  y += 4;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  setText(doc, COLOR.muted);
  doc.text(
    'Intervalos de USD 200/m² agrupados en 3 zonas estratégicas. La zona de prueba marca el intervalo más bajo con comparables activos.',
    MARGIN,
    y + 4,
  );
  y += 12;

  const N = ctx.perfil.escala.length;
  if (N === 0) return;
  const usableW = PAGE.w - 2 * MARGIN;
  const cellW = usableW / N;
  const barH = 14;
  for (let i = 0; i < N; i++) {
    const z = zonaParaTick(i, ctx.perfil.cortesEfectivos);
    const fillC =
      z === 'venta' ? COLOR.ventaSoft : z === 'prueba' ? COLOR.pruebaSoft : COLOR.noventaSoft;
    setFill(doc, fillC);
    doc.rect(MARGIN + i * cellW, y, cellW, barH, 'F');

    // Border for suggested
    if (i === ctx.precioSugeridoIdx) {
      setDraw(doc, COLOR.terracota);
      doc.setLineWidth(0.7);
      doc.rect(MARGIN + i * cellW + 0.5, y + 0.5, cellW - 1, barH - 1, 'S');
      doc.setLineWidth(0.2);
    }
    setText(doc, COLOR.petroleo);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(N > 8 ? 9 : 11);
    doc.text(`${fmtNum(ctx.perfil.escala[i], 0)}`, MARGIN + i * cellW + cellW / 2, y + 9, { align: 'center' });
  }

  // Tick details
  y += barH + 4;
  for (let i = 0; i < N; i++) {
    const x = MARGIN + i * cellW + cellW / 2;
    setText(doc, COLOR.muted);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text(`TICK ${i + 1}`, x, y, { align: 'center' });
    setText(doc, COLOR.petroleo);
    doc.setFontSize(7);
    doc.text(fmtUSD(ctx.perfil.precioPorTick[i]), x, y + 4, { align: 'center' });
    setText(doc, COLOR.muted);
    doc.setFont('helvetica', 'normal');
    const d = ctx.perfil.desvioPorTick[i];
    doc.text(`${d > 0 ? '+' : ''}${(d * 100).toFixed(1)}%`, x, y + 8, { align: 'center' });
    const count = ctx.perfil.intervalos[i]?.count ?? 0;
    doc.text(`${count} ${count === 1 ? 'comp.' : 'comps.'}`, x, y + 12, { align: 'center' });
  }
  y += 18;

  // Legend
  setText(doc, COLOR.petroleo);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Leyenda', MARGIN, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const legenda: [string, [number, number, number], string][] = [
    ['Zona de venta', COLOR.venta, 'Precios bajos, alta probabilidad de cerrar rápido.'],
    ['Zona de prueba', COLOR.prueba, 'Precios medios, balance entre tiempo y precio.'],
    ['Zona de no venta', COLOR.noventa, 'Precios altos, propiedad puede quedar publicada.'],
  ];
  for (const [t, c, d] of legenda) {
    setFill(doc, c);
    doc.rect(MARGIN, y - 3, 4, 4, 'F');
    setText(doc, COLOR.petroleo);
    doc.setFont('helvetica', 'bold');
    doc.text(t, MARGIN + 6, y);
    doc.setFont('helvetica', 'normal');
    setText(doc, COLOR.text);
    doc.text(d, MARGIN + 35, y);
    y += 6;
  }
}

function drawRecomendaciones(doc: jsPDF, ctx: Ctx) {
  doc.addPage();
  drawHeader(doc, 'Recomendaciones');
  let y = 38;
  setText(doc, COLOR.petroleo);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Recomendaciones de marketing y negociación', MARGIN, y);
  y += 10;

  const recs: string[] = [];
  if (ctx.inmueble.estado >= 8) {
    recs.push('Estado destacado (8+): comunicar "reciclado, listo para mudarse" como diferencial principal en el aviso.');
  } else if (ctx.inmueble.estado <= 5) {
    recs.push('Estado a mejorar: considerar refresh de pintura y limpieza profunda antes de fotografiar; impacta el USD/m² de publicación.');
  }
  if (ctx.inmueble.ubicacion === 'Fte') {
    recs.push('Ubicación al frente: destacar luminosidad, vista y ventilación cruzada en el copy y en las fotos.');
  } else if (ctx.inmueble.ubicacion === 'Int') {
    recs.push('Ubicación interna: priorizar fotos amplias con luz natural y mencionar la tranquilidad / ausencia de ruido de calle.');
  }
  if (ctx.inmueble.cochera) recs.push('Cochera: argumento de valor — destacar en aviso por encima del precio total.');
  if ((ctx.inmueble.expensasARS ?? 0) > 0 && (ctx.inmueble.expensasARS ?? 0) < 80000) {
    recs.push('Expensas competitivas: incluir el monto en el aviso, mejora el ratio cuota/expensas.');
  }
  if (ctx.zonaSug === 'venta') {
    recs.push('Estrategia agresiva: precio en zona de venta, esperá cierre en menos de 60 días si el set comparable está activo.');
  } else if (ctx.zonaSug === 'prueba') {
    recs.push('Estrategia balanceada: dar 45–60 días al precio publicado, evaluar bajada táctica si no hay visitas calificadas.');
  } else {
    recs.push('Estrategia ambiciosa: requiere paciencia y filtrar consultas no calificadas. Tener un plan B de baja de precio a los 60 días.');
  }
  recs.push(`Brecha de negociación trabajada: ${Math.round(ctx.brecha * 100)}%. Cierre objetivo: ${fmtUSD(ctx.cierre)}.`);

  setText(doc, COLOR.text);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  for (const r of recs) {
    setText(doc, COLOR.terracota);
    doc.text('•', MARGIN, y);
    setText(doc, COLOR.text);
    const lines = doc.splitTextToSize(r, PAGE.w - 2 * MARGIN - 6);
    doc.text(lines, MARGIN + 5, y);
    y += lines.length * 5 + 2;
  }

  y += 6;
  setText(doc, COLOR.petroleo);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Conclusión', MARGIN, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  setText(doc, COLOR.text);
  const conclusion = `Para ${ctx.inmueble.direccion}, ${ctx.inmueble.barrio}, recomendamos publicar a ${fmtUSD(ctx.precioSug)} (${fmtNum(ctx.usdM2Sug, 0)} USD/m²), con cierre objetivo de ${fmtUSD(ctx.cierre)}. Este precio se ubica en la zona de ${ctx.zonaSug} del set analizado.`;
  const cl = doc.splitTextToSize(conclusion, PAGE.w - 2 * MARGIN);
  doc.text(cl, MARGIN, y);
}

function applyFooters(doc: jsPDF, agente: Agente) {
  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    drawFooter(doc, agente, p, total);
  }
}

export function exportarPDFEjecutivo(ctx: Ctx): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  drawPortada(doc, ctx);
  applyFooters(doc, ctx.agente);
  const fecha = new Date().toISOString().slice(0, 10);
  const safe = (ctx.inmueble.direccion || 'inmueble').replace(/[^a-z0-9_\-]/gi, '_').slice(0, 40);
  doc.save(`tasacion_${safe}_${fecha}_ejecutivo.pdf`);
}

export function exportarPDFCompleto(ctx: Ctx): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  drawPortada(doc, ctx);
  drawMetodologia(doc);
  drawComparables(doc, ctx);
  drawAnalisis(doc, ctx);
  drawEscalaVisual(doc, ctx);
  drawRecomendaciones(doc, ctx);
  applyFooters(doc, ctx.agente);
  const fecha = new Date().toISOString().slice(0, 10);
  const safe = (ctx.inmueble.direccion || 'inmueble').replace(/[^a-z0-9_\-]/gi, '_').slice(0, 40);
  doc.save(`tasacion_${safe}_${fecha}_completo.pdf`);
}
