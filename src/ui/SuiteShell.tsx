import type { ReactNode } from 'react';
import { BookOpen, Building2, Calculator, Lock, Scale, Trash2 } from 'lucide-react';
import { Boton, cx } from './components/ui';

const MODULOS = [
  { id: 'A', nombre: 'Mis cálculos', detalle: 'Prestaciones y liquidación', icono: Calculator, activo: false },
  { id: 'B', nombre: 'Mis derechos', detalle: 'Derechos laborales y protección', icono: Scale, activo: true },
  { id: 'C', nombre: 'Mi empresa', detalle: 'Nómina y cumplimiento', icono: Building2, activo: false },
  { id: 'D', nombre: 'Recursos', detalle: 'Guías y plantillas', icono: BookOpen, activo: false },
] as const;

export function SuiteShell({ onLimpiar, children }: { onLimpiar: () => void; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="bg-brand-900 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/10" aria-hidden="true">
              <Scale className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <p className="text-base font-bold tracking-tight">
                Suite Laboral RD <span className="ml-1 rounded bg-white/15 px-1.5 py-0.5 align-middle text-[11px] font-semibold">v0.1</span>
              </p>
              <p className="text-xs text-brand-100">Tus derechos como trabajador, en claro</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              100% en tu navegador · Sin registro
            </span>
            <Boton
              variante="oscuro"
              onClick={onLimpiar}
              className="min-h-9 px-3 py-1.5 text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Limpiar datos de la sesión
            </Boton>
          </div>
        </div>

        <nav aria-label="Módulos de la suite" className="border-t border-white/10">
          <ul className="mx-auto flex max-w-5xl flex-wrap gap-1 px-4 py-2">
            {MODULOS.map((m) => {
              const Icono = m.icono;
              return (
                <li key={m.id} className="min-w-0">
                  <span
                    aria-current={m.activo ? 'page' : undefined}
                    aria-disabled={!m.activo}
                    title={m.activo ? undefined : 'Próximamente'}
                    className={cx(
                      'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium sm:text-sm',
                      m.activo ? 'bg-white text-brand-900' : 'cursor-not-allowed text-brand-100/70',
                    )}
                  >
                    <Icono className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {m.id}. {m.nombre}
                    </span>
                    {!m.activo && (
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide">Próximamente</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 sm:py-8">{children}</main>

      <footer className="mx-auto max-w-5xl px-4 pb-10 text-center text-xs text-slate-500">
        Suite Laboral RD v0.1 · Herramienta orientativa, no sustituye asesoría legal · Tus datos nunca salen de este dispositivo.
      </footer>
    </div>
  );
}
