import { Banner, InputCampo } from '../components/ui';
import type { PropsPaso } from './tipos';

export function Paso3({ form, errores, setCampo }: PropsPaso) {
  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600">
        Copia lo que el empleador descontó en tu volante. Si un renglón no aparece, déjalo en blanco (se toma como RD$0.00).
      </p>

      <section aria-labelledby="p3-ley" className="space-y-4">
        <h3 id="p3-ley" className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Descuentos de ley
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputCampo
            etiqueta="AFP (pensiones)"
            value={form.afp}
            onChange={(v) => setCampo('afp', v)}
            tipo="dinero"
            prefijo="RD$"
            placeholder="0.00"
            error={errores.afp}
            ayuda="La ley fija 2.87 % del salario cotizable a cargo del trabajador."
          />
          <InputCampo
            etiqueta="SFS (seguro de salud)"
            value={form.sfs}
            onChange={(v) => setCampo('sfs', v)}
            tipo="dinero"
            prefijo="RD$"
            placeholder="0.00"
            error={errores.sfs}
            ayuda="La ley fija 3.04 % del salario cotizable a cargo del trabajador."
          />
          <InputCampo
            etiqueta="ISR (impuesto sobre la renta)"
            value={form.isr}
            onChange={(v) => setCampo('isr', v)}
            tipo="dinero"
            prefijo="RD$"
            placeholder="0.00"
            error={errores.isr}
            ayuda="Solo se retiene si tu ingreso anual supera el tramo exento."
          />
          <InputCampo
            etiqueta="SRL (riesgos laborales)"
            value={form.srl}
            onChange={(v) => setCampo('srl', v)}
            tipo="dinero"
            prefijo="RD$"
            placeholder="0.00"
            error={errores.srl}
            ayuda="Lo paga 100 % el empleador. Si aparece descontado, es una deducción ilegal."
          />
        </div>
      </section>

      <section aria-labelledby="p3-otros" className="space-y-4">
        <h3 id="p3-otros" className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Otros descuentos
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputCampo
            etiqueta="Préstamos o adelantos autorizados por escrito"
            value={form.prestamosAutorizados}
            onChange={(v) => setCampo('prestamosAutorizados', v)}
            tipo="dinero"
            prefijo="RD$"
            placeholder="0.00"
            error={errores.prestamosAutorizados}
            ayuda="Solo los que firmaste tú. Se consideran descuentos válidos."
          />
          <InputCampo
            etiqueta="Faltantes, daños u otros descuentos sin justificación"
            value={form.descuentosSinSoporte}
            onChange={(v) => setCampo('descuentosSinSoporte', v)}
            tipo="dinero"
            prefijo="RD$"
            placeholder="0.00"
            error={errores.descuentosSinSoporte}
            ayuda="Roturas, caja chica, uniformes, penalidades o cualquier descuento que no autorizaste."
          />
        </div>
      </section>

      <Banner nivel="info" titulo="¿Tu volante tiene otro descuento?">
        Si ves un concepto distinto (cooperativa, seguro complementario, plan de pensiones voluntario), súmalo a "Préstamos o adelantos autorizados" solo si lo autorizaste por escrito; de lo contrario, ponlo en "sin justificación".
      </Banner>
    </div>
  );
}
