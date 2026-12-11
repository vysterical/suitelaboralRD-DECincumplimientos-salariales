import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Copy,
  FileDown,
  FileText,
  Info,
  Mail,
  OctagonAlert,
  TriangleAlert,
} from 'lucide-react';
import { formatRD } from '../../engine/decimal';
import { evidenciasPara } from '../../engine/evidencias';
import {
  AVISO_LEGAL,
  NOTA_PARAMETROS,
  TEXTO_SEMAFORO,
  generarCarta,
  generarResumenEjecutivo,
} from '../../engine/textos';
import type { Diagnostico, FilaComparativo, Hallazgo, Nivel } from '../../engine/tipos';
import { Banner, Boton, Tarjeta, cx } from '../components/ui';
import { copiarTexto } from '../export/clipboard';

const ESTILO_NIVEL: Record<Nivel, { borde: string; fondo: string; texto: string; punto: string; etiqueta: string }> = {
  rojo: { borde: 'border-rose-300', fondo: 'bg-rose-50', texto: 'text-rose-800', punto: 'bg-rose-600', etiqueta: 'Incumplimiento' },
  ambar: { borde: 'border-amber-300', fondo: 'bg-amber-50', texto: 'text-amber-800', punto: 'bg-amber-500', etiqueta: 'Revisar' },
  verde: { borde: 'border-emerald-300', fondo: 'bg-emerald-50', texto: 'text-emerald-800', punto: 'bg-emerald-600', etiqueta: 'Conforme' },
  info: { borde: 'border-sky-200', fondo: 'bg-sky-50', texto: 'text-sky-800', punto: 'bg-sky-500', etiqueta: 'Información' },
};

function IconoNivel({ nivel, className }: { nivel: Nivel; className?: string }) {
  const p = { className, 'aria-hidden': true } as const;
  if (nivel === 'rojo') return <OctagonAlert {...p} />;
  if (nivel === 'ambar') return <TriangleAlert {...p} />;
  if (nivel === 'verde') return <CheckCircle2 {...p} />;
  return <Info {...p} />;
}

/* ------------------------------------------------------------ Semáforo */

function Semaforo({ dx }: { dx: Diagnostico }) {
  const s = ESTILO_NIVEL[dx.semaforo];
  const r = dx.resumen;
  const aFavor = r.diferenciaNeta.gt(0) ? r.diferenciaNeta : null;
  return (
    <Tarjeta className={cx('border-2', s.borde, s.fondo)}>
      <div className="flex items-start gap-3">
        <span className={cx('mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-white', s.punto)}>
          <IconoNivel nivel={dx.semaforo} className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Diagnóstico</p>
          <h2 className={cx('text-xl font-bold leading-tight sm:text-2xl', s.texto)}>{TEXTO_SEMAFORO[dx.semaforo]}</h2>
          <p className="mt-1 text-sm text-slate-700">
            {aFavor
              ? `Estimamos que faltan ${formatRD(aFavor)} netos a tu favor este período.`
              : 'No se estima dinero neto a tu favor con los datos ingresados.'}
          </p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Cifra etiqueta="Brecha bruta devengada" valor={formatRD(r.brechaBruta)} />
        <Cifra etiqueta="Exceso de deducciones" valor={formatRD(r.excesoDeducciones)} />
        <Cifra etiqueta="Diferencia neta total estimada" valor={formatRD(r.diferenciaNeta)} destacado />
      </dl>
    </Tarjeta>
  );
}

function Cifra({ etiqueta, valor, destacado }: { etiqueta: string; valor: string; destacado?: boolean }) {
  return (
    <div className={cx('min-w-0 rounded-xl border bg-white px-3 py-2', destacado ? 'border-slate-400' : 'border-slate-200')}>
      <dt className="text-xs text-slate-500">{etiqueta}</dt>
      <dd className={cx('break-words font-bold tabular-nums text-slate-900', destacado ? 'text-xl' : 'text-lg')}>{valor}</dd>
    </div>
  );
}

/* -------------------------------------------------------- Comparativo */

function FilaComp({ fila }: { fila: FilaComparativo }) {
  const negrita = fila.tipo === 'ingreso' || fila.tipo === 'neto' || fila.clave === 'totalDeducciones';
  const detalle = fila.tipo === 'detalle';
  return (
    <div
      role="row"
      className={cx(
        'grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] items-baseline gap-x-2 border-b border-slate-100 px-2 py-2 text-xs sm:text-sm',
        fila.alerta && 'bg-rose-50',
        fila.tipo === 'neto' && 'border-t-2 border-t-slate-300',
      )}
    >
      <span role="cell" className={cx('min-w-0 break-words', negrita && 'font-semibold', detalle && 'pl-3 text-slate-500')}>
        {fila.etiqueta}
        {fila.alerta && <span className="sr-only"> (alerta)</span>}
      </span>
      <span role="cell" className={cx('text-right tabular-nums', negrita && 'font-semibold')}>
        {fila.tuVolante ? formatRD(fila.tuVolante) : <span className="text-slate-400">—</span>}
      </span>
      <span
        role="cell"
        className={cx('text-right tabular-nums', negrita && 'font-semibold', fila.alerta && 'font-bold text-rose-700')}
      >
        {formatRD(fila.ley)}
      </span>
    </div>
  );
}

function Comparador({ dx }: { dx: Diagnostico }) {
  return (
    <Tarjeta>
      <h2 className="text-lg font-bold text-slate-900">¿Cuánto debí cobrar limpio?</h2>
      <p className="mb-3 text-sm text-slate-600">
        Tu volante frente a lo que dice la ley (estimado). En rojo, las líneas donde falta dinero o sobra un descuento.
      </p>
      <div role="table" aria-label="Comparativo del volante y la ley" className="overflow-hidden rounded-xl border border-slate-200">
        <div
          role="row"
          className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-2 bg-slate-100 px-2 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-600 sm:text-xs"
        >
          <span role="columnheader">Concepto</span>
          <span role="columnheader" className="text-right">Tu volante / Lo que te pagaron</span>
          <span role="columnheader" className="text-right">Lo que dice la ley</span>
        </div>
        {dx.comparativo.map((f) => (
          <FilaComp key={f.clave} fila={f} />
        ))}
      </div>
    </Tarjeta>
  );
}

/* ----------------------------------------------------------- Hallazgos */

function TarjetaHallazgo({ h }: { h: Hallazgo }) {
  const s = ESTILO_NIVEL[h.nivel];
  return (
    <article className={cx('rounded-2xl border p-4', s.borde, s.fondo)}>
      <div className="flex items-start gap-3">
        <IconoNivel nivel={h.nivel} className={cx('mt-0.5 h-5 w-5 shrink-0', s.texto)} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className={cx('text-base font-bold', s.texto)}>{h.titulo}</h3>
            <span className={cx('rounded-full border px-2 py-0.5 text-[11px] font-semibold', s.borde, s.texto)}>{s.etiqueta}</span>
          </div>
          {h.etiqueta && <p className="mt-0.5 text-xs font-bold uppercase tracking-wide text-rose-700">{h.etiqueta}</p>}
          <p className="mt-1 text-sm text-slate-700">{h.resumen}</p>
          {h.monto && <p className="mt-2 text-lg font-bold tabular-nums text-slate-900">{formatRD(h.monto)}</p>}

          <details className="group mt-3 rounded-xl border border-slate-200 bg-white">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
              ¿Cómo se calculó esto?
              <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-3 border-t border-slate-100 px-3 py-3 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Fórmula con tus números</p>
                <ul className="mt-1 space-y-1.5">
                  {h.calculo.map((c, i) => (
                    <li key={i} className="break-words rounded bg-slate-50 px-2 py-1 font-mono text-xs leading-relaxed text-slate-800">
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Base legal</p>
                <ul className="mt-1 list-inside list-disc text-slate-700">
                  {h.baseLegal.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            </div>
          </details>
        </div>
      </div>
    </article>
  );
}

/* ----------------------------------------------------------- Evidencias */

function Evidencias({ dx }: { dx: Diagnostico }) {
  // Estado efímero en memoria (no se persiste).
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const lista = evidenciasPara(dx.evidencias);
  if (lista.length === 0) return null;
  return (
    <Tarjeta>
      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
        <ClipboardCheck className="h-5 w-5 text-brand-700" aria-hidden="true" />
        Evidencias que conviene guardar
      </h2>
      <p className="mb-3 text-sm text-slate-600">Según los hallazgos detectados, reúne estos documentos antes de reclamar.</p>
      <ul className="space-y-2">
        {lista.map((e) => {
          const id = `ev-${e.clave}`;
          return (
            <li key={e.clave} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
              <input
                id={id}
                type="checkbox"
                checked={marcadas.has(e.clave)}
                onChange={(ev) =>
                  setMarcadas((prev) => {
                    const n = new Set(prev);
                    if (ev.target.checked) n.add(e.clave);
                    else n.delete(e.clave);
                    return n;
                  })
                }
                className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-700 focus:ring-brand-600"
              />
              <label htmlFor={id} className="min-w-0 text-sm">
                <span className={cx('font-semibold', marcadas.has(e.clave) ? 'text-slate-400 line-through' : 'text-slate-900')}>{e.titulo}</span>
                <span className="block text-slate-600">{e.detalle}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </Tarjeta>
  );
}

/* --------------------------------------------------------------- Carta */

function Carta({ dx, copiar }: { dx: Diagnostico; copiar: (texto: string, msg: string) => void }) {
  const texto = generarCarta(dx);
  return (
    <Tarjeta>
      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
        <Mail className="h-5 w-5 text-brand-700" aria-hidden="true" />
        Carta de aclaración para Recursos Humanos / Nómina
      </h2>
      <p className="mb-3 text-sm text-slate-600">
        Borrador respetuoso con tus cifras exactas y los artículos citados. Completa tu nombre y cédula antes de enviarlo.
      </p>
      <textarea
        readOnly
        aria-label="Borrador de carta de aclaración"
        value={texto}
        rows={14}
        className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 sm:text-sm"
      />
      <div className="mt-3">
        <Boton onClick={() => copiar(texto, 'Carta copiada al portapapeles')}>
          <Copy className="h-4 w-4" aria-hidden="true" />
          Copiar carta
        </Boton>
      </div>
    </Tarjeta>
  );
}

/* ----------------------------------------------------------- Principal */

export function Resultados({ dx }: { dx: Diagnostico }) {
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [generando, setGenerando] = useState(false);

  const avisar = (m: string) => {
    setMensaje(m);
    window.setTimeout(() => setMensaje((actual) => (actual === m ? null : actual)), 3500);
  };
  const copiar = async (texto: string, ok: string) => {
    avisar((await copiarTexto(texto)) ? ok : 'No se pudo copiar. Selecciona el texto y cópialo manualmente.');
  };
  const pdf = async () => {
    setGenerando(true);
    try {
      const { descargarPDF } = await import('../export/pdf');
      await descargarPDF(dx);
      avisar('Informe PDF generado en tu dispositivo');
    } catch {
      avisar('No se pudo generar el PDF. Intenta de nuevo.');
    } finally {
      setGenerando(false);
    }
  };

  const avisos = dx.avisos;
  const prioritarios = avisos.filter((a) => a.nivel !== 'info');
  const informativos = avisos.filter((a) => a.nivel === 'info');

  return (
    <div className="space-y-5">
      {prioritarios.map((a) => (
        <Banner key={a.titulo} nivel={a.nivel === 'prioritario' ? 'prioritario' : 'advertencia'} titulo={a.titulo}>
          {a.texto}
        </Banner>
      ))}

      <Semaforo dx={dx} />
      <Comparador dx={dx} />

      <section aria-labelledby="hallazgos" className="space-y-3">
        <h2 id="hallazgos" className="text-lg font-bold text-slate-900">
          Hallazgos
        </h2>
        {dx.hallazgos.map((h) => (
          <TarjetaHallazgo key={h.id} h={h} />
        ))}
      </section>

      <Evidencias dx={dx} />
      {dx.requiereCarta && <Carta dx={dx} copiar={copiar} />}

      <Tarjeta>
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <FileText className="h-5 w-5 text-brand-700" aria-hidden="true" />
          Exportar
        </h2>
        <p className="mb-3 text-sm text-slate-600">Todo se genera en tu dispositivo; nada se sube a ningún servidor.</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Boton onClick={() => copiar(generarResumenEjecutivo(dx), 'Resumen copiado, listo para WhatsApp o correo')}>
            <Copy className="h-4 w-4" aria-hidden="true" />
            Copiar resumen ejecutivo
          </Boton>
          <Boton variante="secundario" onClick={pdf} disabled={generando}>
            <FileDown className="h-4 w-4" aria-hidden="true" />
            {generando ? 'Generando PDF…' : 'Descargar informe PDF'}
          </Boton>
        </div>
        <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm font-medium text-brand-800">
          {mensaje}
        </p>
      </Tarjeta>

      {informativos.length > 0 && (
        <div className="space-y-2">
          {informativos.map((a) => (
            <Banner key={a.titulo} nivel="info" titulo={a.titulo}>
              {a.texto}
            </Banner>
          ))}
        </div>
      )}

      <div role="note" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-bold">Aviso legal</p>
        <p className="mt-1">{AVISO_LEGAL.replace(/^AVISO LEGAL:\s*/, '')}</p>
        <p className="mt-2 text-xs text-amber-800/80">{NOTA_PARAMETROS}</p>
      </div>
    </div>
  );
}
