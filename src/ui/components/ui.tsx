import { useId, type ReactNode } from 'react';
import { AlertTriangle, CircleAlert, Info, ShieldAlert } from 'lucide-react';

export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(' ');
}

interface CampoProps {
  etiqueta: string;
  ayuda?: ReactNode;
  error?: string;
  requerido?: boolean;
  children: (p: { id: string; describedBy?: string; invalido: boolean }) => ReactNode;
}

/** Contenedor accesible: etiqueta, ayuda y error enlazados con el control. */
export function Campo({ etiqueta, ayuda, error, requerido, children }: CampoProps) {
  const id = useId();
  const ayudaId = ayuda ? `${id}-ayuda` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [ayudaId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-800">
        {etiqueta}
        {requerido && <span className="ml-0.5 text-rose-600" aria-hidden="true">*</span>}
      </label>
      {children({ id, describedBy, invalido: Boolean(error) })}
      {ayuda && (
        <p id={ayudaId} className="mt-1 text-xs text-slate-500">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1 flex items-start gap-1 text-xs font-medium text-rose-700">
          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

const baseInput =
  'w-full rounded-lg border bg-white px-3 py-2.5 text-base text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30 sm:text-sm';

interface InputProps {
  etiqueta: string;
  value: string;
  onChange: (v: string) => void;
  ayuda?: ReactNode;
  error?: string;
  requerido?: boolean;
  placeholder?: string;
  prefijo?: string;
  sufijo?: string;
  tipo?: 'dinero' | 'horas' | 'texto' | 'mes';
}

export function InputCampo({
  etiqueta,
  value,
  onChange,
  ayuda,
  error,
  requerido,
  placeholder,
  prefijo,
  sufijo,
  tipo = 'texto',
}: InputProps) {
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda} error={error} requerido={requerido}>
      {({ id, describedBy, invalido }) => (
        <div className="relative">
          {prefijo && (
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-500">
              {prefijo}
            </span>
          )}
          <input
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            type={tipo === 'mes' ? 'month' : 'text'}
            inputMode={tipo === 'dinero' || tipo === 'horas' ? 'decimal' : undefined}
            autoComplete="off"
            placeholder={placeholder}
            aria-invalid={invalido}
            aria-describedby={describedBy}
            className={cx(
              baseInput,
              invalido ? 'border-rose-400' : 'border-slate-300',
              prefijo && 'pl-12',
              sufijo && 'pr-12',
            )}
          />
          {sufijo && (
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-500">
              {sufijo}
            </span>
          )}
        </div>
      )}
    </Campo>
  );
}

interface SelectProps<T extends string> {
  etiqueta: string;
  value: string;
  onChange: (v: T) => void;
  opciones: { valor: T; etiqueta: string }[];
  ayuda?: ReactNode;
  error?: string;
}

export function SelectCampo<T extends string>({ etiqueta, value, onChange, opciones, ayuda, error }: SelectProps<T>) {
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda} error={error}>
      {({ id, describedBy, invalido }) => (
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          aria-invalid={invalido}
          aria-describedby={describedBy}
          className={cx(baseInput, invalido ? 'border-rose-400' : 'border-slate-300')}
        >
          {opciones.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.etiqueta}
            </option>
          ))}
        </select>
      )}
    </Campo>
  );
}

export function CheckCampo({
  etiqueta,
  ayuda,
  checked,
  onChange,
}: {
  etiqueta: string;
  ayuda?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-700 focus:ring-brand-600"
      />
      <label htmlFor={id} className="min-w-0 text-sm text-slate-800">
        <span className="font-medium">{etiqueta}</span>
        {ayuda && <span className="block text-xs text-slate-500">{ayuda}</span>}
      </label>
    </div>
  );
}

type NivelBanner = 'prioritario' | 'advertencia' | 'info';

const ESTILO_BANNER: Record<NivelBanner, { caja: string; icono: ReactNode }> = {
  prioritario: {
    caja: 'border-rose-300 bg-rose-50 text-rose-900',
    icono: <ShieldAlert className="h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />,
  },
  advertencia: {
    caja: 'border-amber-300 bg-amber-50 text-amber-900',
    icono: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />,
  },
  info: {
    caja: 'border-sky-200 bg-sky-50 text-sky-900',
    icono: <Info className="h-5 w-5 shrink-0 text-sky-600" aria-hidden="true" />,
  },
};

export function Banner({ nivel, titulo, children }: { nivel: NivelBanner; titulo: string; children: ReactNode }) {
  const e = ESTILO_BANNER[nivel];
  return (
    <div role={nivel === 'prioritario' ? 'alert' : 'note'} className={cx('flex gap-3 rounded-xl border p-3 text-sm', e.caja)}>
      {e.icono}
      <div className="min-w-0">
        <p className="font-semibold">{titulo}</p>
        <div className="mt-0.5 break-words">{children}</div>
      </div>
    </div>
  );
}

export function Tarjeta({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx('rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6', className)}>{children}</section>;
}

export function Boton({
  children,
  variante = 'primario',
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'primario' | 'secundario' | 'fantasma' | 'peligro' | 'oscuro' }) {
  const estilos = {
    primario: 'bg-brand-700 text-white hover:bg-brand-800 disabled:bg-slate-300',
    secundario: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50',
    fantasma: 'text-brand-800 hover:bg-brand-50',
    peligro: 'border border-rose-300 bg-white text-rose-700 hover:bg-rose-50',
    oscuro: 'border border-white/30 text-white hover:bg-white/10',
  }[variante];
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed',
        estilos,
        className,
      )}
    >
      {children}
    </button>
  );
}
