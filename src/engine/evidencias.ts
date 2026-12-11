import type { ClaveEvidencia } from './tipos';

export interface Evidencia {
  clave: ClaveEvidencia;
  titulo: string;
  detalle: string;
}

export const CATALOGO_EVIDENCIAS: Record<ClaveEvidencia, Evidencia> = {
  volantes: {
    clave: 'volantes',
    titulo: 'Volantes de pago',
    detalle: 'Guarda el volante del período analizado y los 3 a 6 anteriores (foto o PDF), con todos los renglones visibles.',
  },
  ponche: {
    clave: 'ponche',
    titulo: 'Registros de ponche y horarios',
    detalle: 'Capturas del reloj/app de asistencia, horarios asignados, mensajes que pidan trabajar horas extras o feriados.',
  },
  contrato: {
    clave: 'contrato',
    titulo: 'Contrato de trabajo y oferta',
    detalle: 'Contrato firmado, carta de oferta o cualquier documento que fije salario, jornada y comisiones.',
  },
  estadoCuenta: {
    clave: 'estadoCuenta',
    titulo: 'Estados de cuenta bancarios',
    detalle: 'Estado de cuenta donde se vea el depósito neto real recibido en cada período.',
  },
  historialTSS: {
    clave: 'historialTSS',
    titulo: 'Historial de cotizaciones TSS',
    detalle: 'Descarga el historial de aportes (AFP/SFS) en la Oficina Virtual de la TSS para comparar con lo descontado.',
  },
  autorizacionEscrita: {
    clave: 'autorizacionEscrita',
    titulo: 'Autorizaciones escritas de descuentos',
    detalle: 'Documento firmado que autorice préstamos o adelantos; si no existe, pide por escrito el sustento del descuento.',
  },
  comunicaciones: {
    clave: 'comunicaciones',
    titulo: 'Comunicaciones con la empresa',
    detalle: 'Correos y mensajes donde pidas aclaración o donde la empresa explique el descuento. Conserva fecha y remitente.',
  },
  comisiones: {
    clave: 'comisiones',
    titulo: 'Reporte de ventas / comisiones',
    detalle: 'Política o esquema de comisiones y reportes de ventas del período, para comparar lo pactado con lo pagado.',
  },
  calendario: {
    clave: 'calendario',
    titulo: 'Calendario de feriados y descansos',
    detalle: 'Anota qué días trabajados fueron feriado o descanso semanal y la evidencia de que se laboraron.',
  },
};

export function evidenciasPara(claves: ClaveEvidencia[]): Evidencia[] {
  const vistas = new Set<ClaveEvidencia>();
  const resultado: Evidencia[] = [];
  for (const c of claves) {
    if (!vistas.has(c)) {
      vistas.add(c);
      resultado.push(CATALOGO_EVIDENCIAS[c]);
    }
  }
  return resultado;
}
