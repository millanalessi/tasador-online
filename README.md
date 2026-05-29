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

El test (`src/lib/__test__/calculations.test.ts`, también replicado en `validate.ps1` para poder correrlo sin Node) valida que con el caso de prueba documentado:

| Métrica | Esperado | Calculado |
| --- | --- | --- |
| Sup.Hom inmueble | 35.57 m² | 35.58 m² |
| Mediana del mercado | ~USD 2.036/m² | USD 2.038/m² |
| Escala (6 ticks USD/m²) | 1500 / 1700 / 1900 / 2100 / 2300 / 2500 | idem ✓ |
| Distribución (4 buckets) | 4 / 3 / 0 / 1 | idem ✓ |
| Precio sugerido (USD/m² 2.100 × 35.57) | ~USD 74.700 | USD 74.718 |
| Precio cierre (brecha 9%) | ~USD 67.977 | USD 67.993 |

Todas las desviaciones están dentro del **±1%** que pide el spec. Los 25 checks pasan.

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

### 1. Variante simétrica de la escala (en lugar de la fórmula literal del spec)

El spec dice que la escala se calcula con `[m−600, m−400, m−200, m, m+200, m+400]` y se redondea al múltiplo de 100 más cercano. Con m≈2.038 esa fórmula produce `[1400, 1600, 1800, 2000, 2200, 2400]`, que **no coincide** con la escala esperada del caso de prueba (`[1500, 1700, 1900, 2100, 2300, 2500]`).

La única interpretación con redondeo normal que reproduce el caso de prueba es la **variante simétrica** `[m−500, m−300, m−100, m+100, m+300, m+500]`: la mediana queda exactamente entre los ticks 3 y 4. Esta variante también es consistente con que el "precio sugerido = punto medio zona prueba" sea el tick 4 (`m+100` = 2.100 en el caso) y no el tick 3 (`m−100` = 1.900) — lo cual es el comportamiento que valida el spec ("USD/m² 2.100 × 35.57 m² ≈ USD 74.700").

**Implementación:** `src/lib/calculations.ts` → `escalaPrecios()`. Si querés revertir a la fórmula literal, cambiá `offsets = [-500, -300, -100, 100, 300, 500]` por `[-600, -400, -200, 0, 200, 400]`.

### 2. Precio sugerido por defecto = tick 4 (idx 3), no tick 3

El spec dice "punto medio zona prueba" como default. Con la variante simétrica, la zona de prueba abarca ticks 3 y 4 (idx 2 y 3). Ambos serían un "punto medio" razonable, pero el caso de prueba especifica que el sugerido es USD/m² 2.100 = tick 4 = idx 3. Implementé `TICK_SUGERIDO_DEFAULT = 3`.

### 3. Clasificación de zona por comparable

Para clasificar el USD/m² de un comparable individual (usado en el análisis cualitativo del PDF completo), uso `u < escala[ventaPrueba]` para venta y `u < escala[pruebaNoventa]` para prueba. El criterio "debajo del corte" reproduce el ejemplo del spec ("Comparable USD/m² 1.800 → zona de venta", con corte en escala[2]=1.900). Implementado como `zonaParaUsdM2()`.

### 4. Distribución por rangos de 200 USD/m²

Anchada en `floor(min/200)*200`. El primer bucket es "≤ start+200" (absorbe outliers bajos) y el último es "≥ start+601" (absorbe outliers altos). Esto reproduce los 4/3/0/1 del caso de prueba.

### 5. Variantes de UI sobre el spec

- Caso ejemplo precargable con un botón (acelera demos y testing).
- Botón "Volver a sugerencia automática" cuando el usuario movió manualmente los cortes de zona.
- Los handles de zona se pueden arrastrar con mouse o touch (pointer events). Click en cualquier tick lo fija como precio sugerido.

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
│   ├── calculations.ts             núcleo: supHom, USD/m², mediana, escala, zonas, distribución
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
