import { REGLAS_LABORALES_RD as R } from '../domain/labor-rules-rd';
import { etiquetaFrecuencia, etiquetaJornada } from '../domain/catalogos';
import { formatRD } from './decimal';
import { evidenciasPara } from './evidencias';
import type { Diagnostico, Hallazgo } from './tipos';

export const AVISO_LEGAL =
  'AVISO LEGAL: Este informe es una estimación orientativa generada localmente con parámetros configurados (Código de Trabajo Ley 16-92, Ley 87-01, Código Tributario). No constituye asesoría legal, no sustituye el cálculo oficial de la TSS, la DGII ni la decisión del Ministerio de Trabajo o de un tribunal. Los resultados dependen de la exactitud de los datos ingresados. Ante dudas o conflictos, consulta gratis al Ministerio de Trabajo o a un abogado laboralista.';

const ICONO: Record<Hallazgo['nivel'], string> = {
  rojo: '🔴',
  ambar: '🟡',
  verde: '🟢',
  info: 'ℹ️',
};

export const TEXTO_SEMAFORO: Record<Diagnostico['semaforo'], string> = {
  rojo: 'Posibles incumplimientos detectados',
  ambar: 'Puntos por revisar',
  verde: 'Sin incumplimientos detectados',
};

export function fechaEmision(fecha = new Date()): string {
  const dd = String(fecha.getDate()).padStart(2, '0');
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${fecha.getFullYear()}`;
}

export function etiquetaPeriodo(periodo: string): string {
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const [a, m] = periodo.split('-');
  const idx = Number(m) - 1;
  return meses[idx] ? `${meses[idx]} de ${a}` : periodo;
}

/** Resumen ejecutivo en texto plano, listo para WhatsApp o correo. */
export function generarResumenEjecutivo(dx: Diagnostico, fecha = new Date()): string {
  const { resumen, entrada } = dx;
  const l: string[] = [];
  l.push('*Suite Laboral RD · Revisión de mi pago*');
  l.push(`Período: ${etiquetaPeriodo(entrada.periodo)} (${etiquetaFrecuencia(entrada.frecuencia)}, jornada ${etiquetaJornada(entrada.jornada).toLowerCase()})`);
  l.push(`Emitido: ${fechaEmision(fecha)}`);
  l.push('');
  l.push(`${ICONO[dx.semaforo]} ${TEXTO_SEMAFORO[dx.semaforo]}`);
  l.push('');
  l.push(`Bruto que debí devengar: ${formatRD(dx.ingresos.brutoLegal)}`);
  l.push(`Bruto reportado: ${formatRD(dx.brutoReportado)}`);
  l.push(`Neto esperado según la ley (estimado): ${formatRD(resumen.netoEsperado)}`);
  l.push(`Neto recibido: ${formatRD(resumen.netoRecibido)}`);
  l.push(`*Diferencia neta estimada a mi favor: ${formatRD(resumen.diferenciaNeta.isNegative() ? 0 : resumen.diferenciaNeta)}*`);
  l.push('');
  l.push('Hallazgos:');
  for (const h of dx.hallazgos) {
    const monto = h.monto ? ` — ${formatRD(h.monto)}` : '';
    l.push(`${ICONO[h.nivel]} ${h.titulo}${monto}`);
  }
  l.push('');
  l.push('Estimación orientativa, no es asesoría legal. Generado en mi navegador con Suite Laboral RD v0.1.');
  return l.join('\n');
}

/** Carta / nota de aclaración dirigida a Recursos Humanos / Nómina. Plantilla determinista. */
export function generarCarta(dx: Diagnostico, fecha = new Date()): string {
  const { entrada, resumen } = dx;
  const items = dx.hallazgos.filter((h) => h.nivel === 'rojo' || h.nivel === 'ambar');
  const l: string[] = [];

  l.push(`Fecha: ${fechaEmision(fecha)}`);
  l.push('');
  l.push('Para: Departamento de Recursos Humanos / Nómina');
  l.push(`Asunto: Solicitud de revisión del desglose de pago · período ${etiquetaPeriodo(entrada.periodo)}`);
  l.push('');
  l.push('Estimados señores:');
  l.push('');
  l.push(
    `Reciban un cordial saludo. Por medio de la presente, de manera respetuosa, solicito la revisión del desglose de mi pago correspondiente al período de ${etiquetaPeriodo(entrada.periodo)}, pues al compararlo con los parámetros del Código de Trabajo (Ley 16-92), la Ley 87-01 y la escala vigente del ISR, encuentro diferencias que me gustaría aclarar.`,
  );
  l.push('');
  l.push('Resumen de mi revisión (estimación):');
  l.push(`• Bruto que correspondería devengar: ${formatRD(dx.ingresos.brutoLegal)}`);
  l.push(`• Bruto reportado en mi volante: ${formatRD(dx.brutoReportado)}`);
  l.push(`• Neto esperado según la ley: ${formatRD(resumen.netoEsperado)}`);
  l.push(`• Neto recibido: ${formatRD(resumen.netoRecibido)}`);
  l.push(`• Diferencia neta estimada: ${formatRD(resumen.diferenciaNeta)}`);
  l.push('');
  if (items.length > 0) {
    l.push('Puntos que solicito aclarar:');
    items.forEach((h, i) => {
      const monto = h.monto ? ` (${formatRD(h.monto)})` : '';
      l.push(`${i + 1}. ${h.titulo}${monto}. ${h.resumen}`);
      l.push(`   Base: ${h.baseLegal.join('; ')}.`);
    });
    l.push('');
  }
  l.push(
    'Agradeceré me remitan por escrito el detalle del cálculo de mi pago de este período y, de confirmarse las diferencias, la regularización correspondiente en el próximo pago. Quedo atento/a a cualquier documento adicional que deseen que aporte.',
  );
  l.push('');
  l.push('Atentamente,');
  l.push('');
  l.push('[Nombre completo]');
  l.push('[Cargo / Departamento]');
  l.push('[Cédula]');
  l.push('');
  l.push('(Cifras estimadas con una herramienta orientativa; sujetas a verificación por la empresa.)');
  return l.join('\n');
}

/** Lista de verificación de evidencias en texto (para PDF/copia). */
export function textoEvidencias(dx: Diagnostico): string[] {
  return evidenciasPara(dx.evidencias).map((e) => `${e.titulo}: ${e.detalle}`);
}

export const NOTA_PARAMETROS = `Parámetros v${R.version}: TSS vigente desde ${R.tss.vigenteDesde} (mín. cotizable ${formatRD(R.tss.salarioMinimoCotizable)}), ISR escala ${R.anoReferencia}. Fuentes secundarias: verificar en tss.gob.do y dgii.gov.do.`;
