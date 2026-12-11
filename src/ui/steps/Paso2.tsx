import { InputCampo } from '../components/ui';
import type { PropsPaso } from './tipos';

export function Paso2({ form, errores, setCampo }: PropsPaso) {
  return (
    <div className="space-y-6">
      <section aria-labelledby="p2-pago" className="space-y-4">
        <h3 id="p2-pago" className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Lo que reporta tu volante
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputCampo
            etiqueta="Salario bruto reportado en el volante"
            value={form.brutoReportado}
            onChange={(v) => setCampo('brutoReportado', v)}
            tipo="dinero"
            prefijo="RD$"
            requerido
            placeholder="35,000.00"
            error={errores.brutoReportado}
            ayuda="Total devengado antes de descuentos, incluyendo horas extras y comisiones que sí te pagaron."
          />
          <InputCampo
            etiqueta="Monto neto realmente recibido"
            value={form.netoRecibido}
            onChange={(v) => setCampo('netoRecibido', v)}
            tipo="dinero"
            prefijo="RD$"
            requerido
            placeholder="31,000.00"
            error={errores.netoRecibido}
            ayuda="Lo que te depositaron o te entregaron, según tu estado de cuenta."
          />
        </div>
      </section>

      <section aria-labelledby="p2-horas" className="space-y-4">
        <h3 id="p2-horas" className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Horas trabajadas en el período
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputCampo
            etiqueta="Horas extras diurnas / regulares"
            value={form.horasExtraRegulares}
            onChange={(v) => setCampo('horasExtraRegulares', v)}
            tipo="horas"
            sufijo="h"
            placeholder="0"
            error={errores.horasExtraRegulares}
            ayuda="Sobre tu jornada, hasta 68 h semanales totales: recargo de 35 %."
          />
          <InputCampo
            etiqueta="Horas extras sobre 68 h semanales"
            value={form.horasExtraExceso68}
            onChange={(v) => setCampo('horasExtraExceso68', v)}
            tipo="horas"
            sufijo="h"
            placeholder="0"
            error={errores.horasExtraExceso68}
            ayuda="El exceso sobre 68 h semanales totales: recargo de 100 %."
          />
          <InputCampo
            etiqueta="Horas en feriado o descanso semanal"
            value={form.horasFeriadoDescanso}
            onChange={(v) => setCampo('horasFeriadoDescanso', v)}
            tipo="horas"
            sufijo="h"
            placeholder="0"
            error={errores.horasFeriadoDescanso}
            ayuda="Trabajo en día feriado o de descanso: recargo de 100 %."
          />
          <InputCampo
            etiqueta="Horas nocturnas (9:00 PM a 7:00 AM)"
            value={form.horasNocturnas}
            onChange={(v) => setCampo('horasNocturnas', v)}
            tipo="horas"
            sufijo="h"
            placeholder="0"
            error={errores.horasNocturnas}
            ayuda="Horas de tu jornada ordinaria dentro del horario nocturno: recargo de 15 %."
          />
        </div>
      </section>

      <section aria-labelledby="p2-com" className="space-y-4">
        <h3 id="p2-com" className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Comisiones ordinarias
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputCampo
            etiqueta="Comisiones pactadas"
            value={form.comisionesPactadas}
            onChange={(v) => setCampo('comisionesPactadas', v)}
            tipo="dinero"
            prefijo="RD$"
            placeholder="0.00"
            error={errores.comisionesPactadas}
            ayuda="Lo que te correspondía según tu esquema de comisiones."
          />
          <InputCampo
            etiqueta="Comisiones pagadas"
            value={form.comisionesPagadas}
            onChange={(v) => setCampo('comisionesPagadas', v)}
            tipo="dinero"
            prefijo="RD$"
            placeholder="0.00"
            error={errores.comisionesPagadas}
            ayuda="Lo que realmente te pagaron por ese concepto."
          />
        </div>
      </section>
    </div>
  );
}
