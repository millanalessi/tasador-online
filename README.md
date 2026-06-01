# Tasador Online — Millán & Alessi

**🌐 Producción:** [tasador-online-navy.vercel.app](https://tasador-online-navy.vercel.app)

Web app para tasación de propiedades en CABA. Reemplaza el Excel manual del estudio: el operador carga el inmueble a tasar y un set de comparables, y la app calcula la mediana del mercado, la escala de precios en 6 puntos, la zonificación venta/prueba/no-venta y el precio sugerido con su precio de cierre estimado. Exporta PDF (ejecutivo y completo), Excel (dos hojas) y mensaje WhatsApp para enviar al propietario.

Cada push a `main` despliega automáticamente a producción vía la integración Vercel + GitHub.

---

## Stack y por qué

- **Vite + React 18 + TypeScript** — SPA pura, sin SSR. Build instantáneo, deploy trivial. Next.js sería overkill para una app sin rutas dinámicas ni backend.
- **Tailwind CSS** — paleta M&A configurada como colores nombrados (`petroleo`, `terracota`, `arena`, `venta`, `prueba`, `noventa`).
- **Zustand** — store en memoria liviano, sin boilerplate.
- **jsPDF + jspdf-autotable** — generación de PDFs en cliente (sin servidor).
- **SheetJS (xlsx)** — Excel de 2 hojas con formato consistente con el Excel original.
- **lucide-react** — iconos.

Sin backend, sin base de datos, sin auth: las tasaciones viven en memoria durante la sesión.

---

## Cómo correr

Requiere Node 18+.

```bash
npm install
npm run dev      # arranca dev server (http://localhost:5173)
npm run build    # build de producción a dist/
npm run preview  # sirve el build local para probar
npm test         # corre el caso de prueba de Ramón Falcón 1650 contra la lib de cálculos
```

> **Atajo**: en la app, tocá **"Cargar caso ejemplo (Ramón Falcón)"** arriba a la derecha del Paso 1 para poblar todo con datos reales validados y ver los outputs al instante.

---

## Validación — caso Ramón Falcón 1650

El test (`src/lib/__test__/calculations.test.ts`) valida que con el caso de prueba documentado:

| Métrica | Esperado | Calculado |
| --- | --- | --- |
| Sup.Hom inmueble | 35.57 m² | 35.58 m² |
| Mediana del mercado | ~USD 2.036/m² | USD 2.038/m² |
| Escala (midpoints, 6 intervalos) | 1500 / 1700 / 1900 / 2100 / 2300 / 2500 | idem ✓ |
| Distribución (counts por intervalo) | 0 / 0 / 4 / 3 / 0 / 1 | idem ✓ |
| Cortes auto | venta=idx 0-1, prueba=idx 2, no venta=idx 3-5 | idem ✓ |
| Precio sugerido (USD/m² 1.900 × 35.57) | ~USD 67.583 | USD 67.583 |
| Precio cierre (brecha 9%) | ~USD 61.500 | USD 61.501 |

Los **44 checks pasan**. Todas las desviaciones dentro del ±1%.

---

## Deploy a Vercel

```bash
npm install -g vercel
vercel               # primer deploy (preview)
vercel --prod        # deploy a producción
```

O importá el repo desde [vercel.com/new](https://vercel.com/new) — el `vercel.json` ya está configurado para detectar Vite automáticamente.

Alternativa Netlify: agregar un `netlify.toml` con `[build] command="npm run build"` y `publish="dist"`. No lo incluí porque el spec pidió uno solo.

---

## Decisiones tomadas

### 1. Estrategia de zonificación: "anclada en el intervalo más bajo con datos"

Reemplazó la lógica original del spec (escala centrada en mediana con zonas simétricas 2/2/2). El modelo actual:

1. Se calculan **intervalos de USD 200/m²** anclados a múltiplos de 200 (ej.: `[1800, 2000)`, `[2000, 2200)`, …).
2. La **escala** es la secuencia de **midpoints** de los intervalos relevantes.
3. **Zona de prueba** = el intervalo **más bajo que tiene comparables** (1 solo tick por default — es el precio sugerido).
4. **Zona de venta** = los **2 intervalos a la izquierda** del de prueba (siempre 2 ticks, aunque estén vacíos — sirven como pre-pad para underselling).
5. **Zona de no venta** = todos los intervalos a la derecha (incluye los vacíos que estén entre el de prueba y el más alto con comparables).

Estratégicamente: te posiciona compitiendo con los comparables más baratos del set, no en la mitad del mercado. Pensado para vender rápido.

**Cortes manuales:** las 2 handles arrastrables siguen funcionando para mover los cortes a gusto. Click en cualquier tick lo fija como precio sugerido.

**Implementación:** `src/lib/calculations.ts` → `intervalosDe200()` + `computePerfil()`. Los cortes auto son siempre `{ventaPrueba: 2, pruebaNoventa: 3}` por construcción (pre-pad de 2 + 1 tick de prueba).

### 2. Clasificación de zona por comparable

Para clasificar el USD/m² de un comparable individual (usado en el análisis cualitativo del PDF completo), se busca el intervalo de 200 USD/m² que contiene a `u` y se devuelve la zona de ese tick. Implementado en `zonaParaUsdM2()`.

### 3. Clampeo defensivo de cortes manuales

Si los cortes manuales quedan fuera del rango de la escala vigente (porque cambió el set de comparables), se clampean automáticamente al rango válido — no se descartan. Esto evita que el usuario pierda su ajuste manual cuando agrega o elimina comparables.

### 4. Variantes de UI sobre el spec

- Caso ejemplo precargable con un botón (acelera demos y testing).
- Botón "Volver a sugerencia automática" cuando el usuario movió manualmente los cortes de zona.
- Los handles de zona se pueden arrastrar con mouse o touch (pointer events).
- Click en cualquier tick lo fija como precio sugerido.
- Cada tick muestra cuántos comparables caen en su intervalo (subtítulo "N comps.").
- La tabla de comparables permite ingresar el **valor de cochera en USD** por comparable; ese valor se descuenta del precio antes de calcular el USD/m² (`(precio − valorCochera) / supHom`).

---

## Estructura

```
src/
├── App.tsx                         flujo de 4 pasos en single-scroll
├── main.tsx                        entrypoint
├── index.css                       Tailwind + brand styles
├── types.ts                        Property, Comparable, TipoSemi, FACTOR_SEMI
├── store.ts                        Zustand store + acción "cargarCasoEjemplo"
├── lib/
│   ├── calculations.ts             núcleo: supHom, USD/m², mediana, intervalos, escala, zonas
│   ├── format.ts                   formatters (USD, m², %, etc.)
│   ├── pdf.ts                      PDF ejecutivo (1-2 pág) y completo (5-8 pág)
│   ├── excel.ts                    Excel de 2 hojas
│   ├── whatsapp.ts                 template WhatsApp en texto plano
│   └── __test__/calculations.test.ts  validación Ramón Falcón
└── components/
    ├── Header.tsx                  branding M&A
    ├── StepProperty.tsx            Paso 1
    ├── StepComparables.tsx         Paso 2 (tabla inline editable)
    ├── StepPricing.tsx             Paso 3 (metric cards, distribución, escala, sugerido)
    ├── StepOutputs.tsx             Paso 4 (3 botones + modales PDF/WhatsApp)
    └── PriceScale.tsx              escala interactiva con drag handles
```

---

## Branding

Paleta consistente con la identidad M&A:

| Token | Hex | Uso |
| --- | --- | --- |
| `petroleo` | `#1F3C53` | header, fondo card destacada, texto |
| `terracota` | `#C37141` | acento, precio sugerido, "MILLÁN & ALESSI" |
| `arena` | `#F0EBE3` | fondo de página, fondos cálidos |
| `venta` | `#2E7D52` | zona de venta |
| `prueba` | `#BA7517` | zona de prueba |
| `noventa` | `#993C1D` | zona de no venta |

Tipografía Inter (importada de Google Fonts en `index.html`). Sentence case en toda la UI excepto la etiqueta de marca "MILLÁN & ALESSI" / "INMOBILIARIA S.R.L." y los labels de form (uppercase tracking-wide).

Slogan en pie de página y en todos los outputs: *"Porque detrás de cada propiedad hay una historia."*
