import { Check } from 'lucide-react';
import { cx } from './components/ui';

const PASOS = [
  { n: 1, corto: 'Perfil', largo: 'Perfil laboral y jornada' },
  { n: 2, corto: 'Ingresos', largo: 'Ingresos devengados y recibidos' },
  { n: 3, corto: 'Descuentos', largo: 'Descuentos y deducciones' },
  { n: 4, corto: 'Diagnóstico', largo: 'Diagnóstico y verificación' },
] as const;

export function Stepper({
  actual,
  maximo,
  onIr,
}: {
  actual: 1 | 2 | 3 | 4;
  /** Paso más lejano habilitado para volver a editar. */
  maximo: 1 | 2 | 3 | 4;
  onIr: (n: 1 | 2 | 3 | 4) => void;
}) {
  const porcentaje = ((actual - 1) / (PASOS.length - 1)) * 100;
  return (
    <nav aria-label="Progreso del análisis" className="mb-5">
      <div
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={4}
        aria-valuenow={actual}
        aria-valuetext={`Paso ${actual} de 4: ${PASOS[actual - 1].largo}`}
        className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-200"
      >
        <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${Math.max(porcentaje, 6)}%` }} />
      </div>
      <ol className="grid grid-cols-4 gap-1 sm:gap-2">
        {PASOS.map((p) => {
          const hecho = p.n < actual;
          const activo = p.n === actual;
          const habilitado = p.n <= maximo || p.n === actual;
          return (
            <li key={p.n} className="min-w-0">
              <button
                type="button"
                onClick={() => onIr(p.n)}
                disabled={!habilitado}
                aria-current={activo ? 'step' : undefined}
                className={cx(
                  'flex w-full flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-center sm:flex-row sm:justify-center sm:gap-2 sm:px-2',
                  habilitado ? 'hover:bg-slate-100' : 'cursor-not-allowed opacity-50',
                )}
              >
                <span
                  className={cx(
                    'grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold',
                    activo ? 'bg-brand-700 text-white' : hecho ? 'bg-brand-100 text-brand-800' : 'bg-slate-200 text-slate-600',
                  )}
                >
                  {hecho ? <Check className="h-4 w-4" aria-hidden="true" /> : p.n}
                </span>
                <span className={cx('text-[11px] font-medium leading-tight sm:text-sm', activo ? 'text-brand-900' : 'text-slate-600')}>
                  <span className="sm:hidden">{p.corto}</span>
                  <span className="hidden sm:inline">{p.largo}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
