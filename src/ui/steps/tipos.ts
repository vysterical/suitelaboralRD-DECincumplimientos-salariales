import type { ErroresFormulario, FormularioState } from '../../validation/schemas';

export interface PropsPaso {
  form: FormularioState;
  errores: ErroresFormulario;
  setCampo: <K extends keyof FormularioState>(campo: K, valor: FormularioState[K]) => void;
}
