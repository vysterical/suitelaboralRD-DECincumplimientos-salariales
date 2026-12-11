import { FRECUENCIAS, JORNADAS, SECTORES } from '../../domain/catalogos';
import type { FrecuenciaPago, Sector, TipoJornada } from '../../domain/labor-rules-rd';
import { generarAvisos } from '../../engine/diagnostico';
import { Banner, CheckCampo, InputCampo, SelectCampo, cx } from '../components/ui';
import type { PropsPaso } from './tipos';

export function Paso1({ form, errores, setCampo }: PropsPaso) {
  const frecuencia = FRECUENCIAS.find((f) => f.valor === form.frecuencia) ?? FRECUENCIAS[0];

  const avisos = generarAvisos({
    embarazoOFuero: form.embarazoOFuero,
    conflictoActivo: form.conflictoActivo,
    sector: form.sector as Sector,
    periodo: form.periodo,
    jornada: form.jornada as TipoJornada,
    frecuencia: form.frecuencia as FrecuenciaPago,
  }).filter((a) => a.nivel === 'prioritario' || a.nivel === 'advertencia');

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-800">Tipo de jornada</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {JORNADAS.map((j) => {
            const activo = form.jornada === j.valor;
            return (
              <label
                key={j.valor}
                className={cx(
                  'flex cursor-pointer flex-col rounded-xl border p-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-600',
                  activo ? 'border-brand-600 bg-brand-50' : 'border-slate-300 bg-white hover:bg-slate-50',
                )}
              >
                <span className="flex items-center gap-2 font-semibold text-slate-900">
                  <input
                    type="radio"
                    name="jornada"
                    value={j.valor}
                    checked={activo}
                    onChange={() => setCampo('jornada', j.valor)}
                    className="h-4 w-4 text-brand-700 focus:ring-brand-600"
                  />
                  {j.etiqueta}
                </span>
                <span className="mt-1 text-xs text-slate-500">{j.ayuda}</span>
              </label>
            );
          })}
        </div>
        {errores.jornada && <p className="mt-1 text-xs font-medium text-rose-700">{errores.jornada}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectCampo
          etiqueta="Frecuencia de pago"
          value={form.frecuencia}
          onChange={(v) => setCampo('frecuencia', v)}
          opciones={FRECUENCIAS.map((f) => ({ valor: f.valor, etiqueta: f.etiqueta }))}
          error={errores.frecuencia}
        />
        <SelectCampo
          etiqueta="Sector"
          value={form.sector}
          onChange={(v) => setCampo('sector', v)}
          opciones={SECTORES.map((s) => ({ valor: s.valor, etiqueta: s.etiqueta }))}
          error={errores.sector}
        />
        <InputCampo
          etiqueta={`Salario base pactado por ${frecuencia.periodo}`}
          value={form.salarioBase}
          onChange={(v) => setCampo('salarioBase', v)}
          tipo="dinero"
          prefijo="RD$"
          placeholder="35,000.00"
          requerido
          error={errores.salarioBase}
          ayuda={`Lo acordado en tu contrato para cada pago ${frecuencia.valor === 'diaria' ? 'diario' : frecuencia.valor}, antes de descuentos.`}
        />
        <InputCampo
          etiqueta="Período analizado (mes y año)"
          value={form.periodo}
          onChange={(v) => setCampo('periodo', v)}
          tipo="mes"
          requerido
          error={errores.periodo}
          ayuda="El mes del pago que quieres revisar. Si el navegador no muestra calendario, escribe AAAA-MM (ej. 2026-11)."
        />
      </div>

      <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <legend className="px-1 text-sm font-medium text-slate-800">Situaciones especiales (opcional)</legend>
        <CheckCampo
          etiqueta="Embarazo, maternidad o fuero sindical"
          ayuda="Tienes protección reforzada; conviene asesoría antes de firmar cualquier documento."
          checked={form.embarazoOFuero}
          onChange={(v) => setCampo('embarazoOFuero', v)}
        />
        <CheckCampo
          etiqueta="Conflicto activo con mi empleador"
          ayuda="Por ejemplo despido, desahucio, renuncia forzada o demanda en curso."
          checked={form.conflictoActivo}
          onChange={(v) => setCampo('conflictoActivo', v)}
        />
      </fieldset>

      {avisos.map((a) => (
        <Banner key={a.titulo} nivel={a.nivel === 'prioritario' ? 'prioritario' : 'advertencia'} titulo={a.titulo}>
          {a.texto}
        </Banner>
      ))}
    </div>
  );
}
