# Suite Laboral RD · v0.1

Módulo **B. Mis derechos** · *Detector de Incumplimientos Salariales y Verificador Básico de Derechos*.
Funciona 100 % en el navegador: sin registro, sin APIs externas, sin guardar datos (ni `localStorage`, `sessionStorage` ni parámetros de URL).

## Comandos

```bash
npm install
npm run dev      # desarrollo en http://localhost:5173
npm run build    # typecheck + build de producción (dist/)
npm run preview  # sirve dist/ en http://localhost:4173
npm test         # pruebas unitarias (Vitest)
```

## Arquitectura (4 capas desacopladas)

| Capa | Ruta | Contenido |
| --- | --- | --- |
| Dominio | `src/domain/labor-rules-rd.ts` | Única fuente de constantes legales: divisores, recargos, tasas y topes TSS, escala ISR, tolerancia, metadatos de versión/fuente. |
| Motor | `src/engine/` | Cálculo puro con `Decimal.js` (`ROUND_HALF_UP`, 2 decimales). Sin React. Genera hallazgos, comparativo, carta y resumen. |
| Validación | `src/validation/` | Esquemas Zod con mensajes en español; bloqueos estrictos. |
| UI | `src/ui/`, `src/App.tsx` | Shell de la suite, formulario de 4 pasos, resultados y exportación (PDF con `jsPDF`, cargado bajo demanda). |

## Actualización anual

Edita **solo** `src/domain/labor-rules-rd.ts`: salario mínimo cotizable y topes TSS, escala ISR (DGII), `version`, `anoReferencia` y las banderas `verificado`. Después corre `npm test`.

## Aviso

Herramienta orientativa. No sustituye asesoría legal ni el cálculo oficial de la TSS, la DGII o el Ministerio de Trabajo.
