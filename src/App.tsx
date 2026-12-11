import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, FlaskConical, Gavel, RotateCcw } from 'lucide-react';
import { diagnosticar } from './engine/diagnostico';
import {
  FORMULARIO_VACIO,
  validarPaso,
  validarTodo,
  type ErroresFormulario,
  type FormularioState,
} from './validation/schemas';
import { Banner, Boton, Tarjeta } from './ui/components/ui';
import { CASOS_EJEMPLO } from './ui/presets';
import { Resultados } from './ui/resultados/Resultados';
import { Stepper } from './ui/Stepper';
import { Paso1 } from './ui/steps/Paso1';
import { Paso2 } from './ui/steps/Paso2';
import { Paso3 } from './ui/steps/Paso3';
import { SuiteShell } from './ui/SuiteShell';

type NumeroPaso = 1 | 2 | 3 | 4;

function periodoActual(): string {
  const f = new Date();
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}`;
}

const estadoInicial = (): FormularioState => ({ ...FORMULARIO_VACIO, periodo: periodoActual() });

const TITULOS: Record<NumeroPaso, { titulo: string; subtitulo: string }> = {
  1: { titulo: 'Paso 1 · Perfil laboral y jornada', subtitulo: 'Cuéntanos cómo trabajas y cómo te pagan.' },
  2: { titulo: 'Paso 2 · Ingresos devengados y recibidos', subtitulo: 'Lo que ganaste y lo que realmente llegó a tu bolsillo.' },
  3: { titulo: 'Paso 3 · Descuentos y deducciones aplicadas', subtitulo: 'Lo que el empleador descontó en tu volante.' },
  4: { titulo: 'Paso 4 · Diagnóstico financiero y verificación de derechos', subtitulo: 'Auditoría peso por peso con base legal.' },
};

export default function App() {
  // Todo el estado vive solo en memoria: no se usa localStorage, sessionStorage ni parámetros de URL.
  const [form, setForm] = useState<FormularioState>(estadoInicial);
  const [paso, setPaso] = useState<NumeroPaso>(1);
  const [maximo, setMaximo] = useState<NumeroPaso>(1);
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [casoCargado, setCasoCargado] = useState<string | null>(null);
  const [limpiado, setLimpiado] = useState(false);
  const inicioRef = useRef<HTMLDivElement>(null);
  const primeraVez = useRef(true);

  useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    inicioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [paso]);

  const setCampo: React.ComponentProps<typeof Paso1>['setCampo'] = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErrores((e) => {
      if (!e[campo]) return e;
      const { [campo]: _quitado, ...resto } = e;
      return resto;
    });
    setLimpiado(false);
  };

  const diagnostico = useMemo(() => {
    if (paso !== 4) return null;
    const r = validarTodo(form);
    return r.ok ? diagnosticar(r.entrada) : null;
  }, [paso, form]);

  function avanzarHasta(destino: NumeroPaso) {
    // Valida cada paso intermedio; si alguno falla, se detiene allí y muestra los errores.
    for (const p of [1, 2, 3] as const) {
      if (p >= destino) break;
      const r = validarPaso(p, form);
      if (!r.ok) {
        setErrores(r.errores);
        setPaso(p);
        return;
      }
    }
    if (destino === 4) {
      const todo = validarTodo(form);
      if (!todo.ok) {
        setErrores(todo.errores);
        setPaso(todo.primerPasoInvalido);
        return;
      }
    }
    setErrores({});
    setPaso(destino);
    setMaximo((m) => (destino > m ? destino : m));
  }

  function irA(destino: NumeroPaso) {
    if (destino <= paso) {
      setErrores({});
      setPaso(destino);
    } else {
      avanzarHasta(destino);
    }
  }

  function cargarCaso(id: string) {
    const caso = CASOS_EJEMPLO.find((c) => c.id === id);
    if (!caso) return;
    setForm({ ...caso.datos });
    setErrores({});
    setCasoCargado(caso.titulo);
    setLimpiado(false);
    setMaximo(4);
    setPaso(4);
  }

  function limpiar() {
    setForm(estadoInicial());
    setErrores({});
    setPaso(1);
    setMaximo(1);
    setCasoCargado(null);
    setLimpiado(true);
  }

  const props = { form, errores, setCampo };
  const t = TITULOS[paso];

  return (
    <SuiteShell onLimpiar={limpiar}>
      <div ref={inicioRef} className="scroll-mt-4" />

      <div className="mb-5">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-700">
          <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
          B. Mis derechos · Derechos laborales y protección
        </p>
        <h1 className="mt-1 text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
          Detector de Incumplimientos Salariales y Verificador Básico de Derechos
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Compara tu volante de pago contra el Código de Trabajo, la Ley 87-01 (TSS) y la escala del ISR (DGII). Los cálculos son exactos y deterministas; tus datos no salen de este dispositivo.
        </p>
      </div>

      {limpiado && (
        <div className="mb-4" role="status">
          <Banner nivel="info" titulo="Datos de la sesión eliminados">
            El formulario volvió a su estado inicial. Recargar la página también borra todo: no guardamos nada.
          </Banner>
        </div>
      )}

      <Stepper actual={paso} maximo={maximo} onIr={irA} />

      <Tarjeta>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{t.titulo}</h2>
            <p className="text-sm text-slate-600">{t.subtitulo}</p>
          </div>
          <EjemplosMenu onElegir={cargarCaso} />
        </div>

        {casoCargado && (
          <div className="mb-4">
            <Banner nivel="info" titulo="Caso de ejemplo cargado">
              {casoCargado}. Son datos ficticios para entender la herramienta; puedes editarlos en cualquier paso.
            </Banner>
          </div>
        )}

        {Object.keys(errores).length > 0 && paso !== 4 && (
          <div className="mb-4">
            <Banner nivel="prioritario" titulo="Revisa los campos marcados">
              Corrige los errores indicados para continuar.
            </Banner>
          </div>
        )}

        {paso === 1 && <Paso1 {...props} />}
        {paso === 2 && <Paso2 {...props} />}
        {paso === 3 && <Paso3 {...props} />}
        {paso === 4 && diagnostico && <Resultados key={JSON.stringify(form)} dx={diagnostico} />}

        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-between">
          <div>
            {paso > 1 && (
              <Boton variante="secundario" onClick={() => irA((paso - 1) as NumeroPaso)} className="w-full sm:w-auto">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Anterior
              </Boton>
            )}
          </div>
          {paso < 3 && (
            <Boton onClick={() => avanzarHasta((paso + 1) as NumeroPaso)} className="w-full sm:w-auto">
              Siguiente
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Boton>
          )}
          {paso === 3 && (
            <Boton onClick={() => avanzarHasta(4)} className="w-full sm:w-auto">
              Ver diagnóstico
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Boton>
          )}
          {paso === 4 && (
            <Boton variante="fantasma" onClick={() => irA(1)} className="w-full sm:w-auto">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Editar datos
            </Boton>
          )}
        </div>
      </Tarjeta>
    </SuiteShell>
  );
}

function EjemplosMenu({ onElegir }: { onElegir: (id: string) => void }) {
  return (
    <details className="group relative w-full sm:w-auto">
      <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
        Cargar un caso de ejemplo
      </summary>
      <div className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-2 shadow-lg sm:absolute sm:right-0 sm:z-10 sm:w-[22rem]">
        <ul className="space-y-1">
          {CASOS_EJEMPLO.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={(e) => {
                  onElegir(c.id);
                  (e.currentTarget.closest('details') as HTMLDetailsElement | null)?.removeAttribute('open');
                }}
                className="w-full rounded-lg p-2 text-left hover:bg-brand-50"
              >
                <span className="block text-sm font-semibold text-slate-900">{c.titulo}</span>
                <span className="block text-xs text-slate-600">{c.descripcion}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
