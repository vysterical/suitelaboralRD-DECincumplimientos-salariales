import { REGLAS_LABORALES_RD as R } from '../../domain/labor-rules-rd';
import { etiquetaFrecuencia, etiquetaJornada, etiquetaSector } from '../../domain/catalogos';
import { formatRD } from '../../engine/decimal';
import { evidenciasPara } from '../../engine/evidencias';
import {
  AVISO_LEGAL,
  NOTA_PARAMETROS,
  TEXTO_SEMAFORO,
  etiquetaPeriodo,
  fechaEmision,
} from '../../engine/textos';
import type { Diagnostico } from '../../engine/tipos';

/** jsPDF usa fuentes estándar (WinAnsi): se sustituyen símbolos fuera de ese juego. */
function pdfSafe(s: string): string {
  return s
    .replace(/[−–]/g, '-')
    .replace(/→/g, '->')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≈/g, '~')
    .replace(/[^ -ÿ•€\n]/g, '');
}

const COLOR_NIVEL = {
  rojo: [190, 18, 60],
  ambar: [180, 83, 9],
  verde: [4, 120, 87],
  info: [3, 105, 161],
} as const;

/** Genera y descarga el informe PDF (todo local; jsPDF se carga bajo demanda). */
export async function descargarPDF(dx: Diagnostico, fecha = new Date()): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 15;
  const ancho = W - 2 * M;
  let y = 0;

  const paginaNueva = () => {
    doc.addPage();
    y = M;
  };
  const asegurar = (alto: number) => {
    if (y + alto > H - 18) paginaNueva();
  };
  const texto = (
    s: string,
    opts: { size?: number; bold?: boolean; color?: readonly number[]; indent?: number; gap?: number } = {},
  ) => {
    const { size = 10, bold = false, color = [30, 41, 59], indent = 0, gap = 1.5 } = opts;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lineas = doc.splitTextToSize(pdfSafe(s), ancho - indent) as string[];
    const alto = size * 0.3528 * 1.3;
    for (const l of lineas) {
      asegurar(alto);
      y += alto;
      doc.text(l, M + indent, y);
    }
    y += gap;
  };
  const titulo = (s: string) => {
    asegurar(14);
    y += 3;
    doc.setDrawColor(15, 118, 110);
    doc.setLineWidth(0.5);
    doc.line(M, y, W - M, y);
    y += 1;
    texto(s, { size: 12.5, bold: true, color: [19, 78, 74], gap: 2 });
  };

  /* ---- Encabezado ---- */
  doc.setFillColor(19, 78, 74);
  doc.rect(0, 0, W, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('Suite Laboral RD', M, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('v0.1 · Mis derechos · Detector de incumplimientos salariales', M, 18);
  doc.text(pdfSafe(`Fecha de emisión: ${fechaEmision(fecha)}`), W - M, 12, { align: 'right' });
  doc.text('Generado en tu navegador · Sin registro', W - M, 18, { align: 'right' });
  y = 33;

  const e = dx.entrada;
  texto(
    `Período: ${etiquetaPeriodo(e.periodo)} · Pago ${etiquetaFrecuencia(e.frecuencia).toLowerCase()} · Jornada ${etiquetaJornada(e.jornada).toLowerCase()} · ${etiquetaSector(e.sector)}`,
    { size: 9, color: [71, 85, 105], gap: 3 },
  );

  /* ---- Semáforo y resumen ---- */
  const c = COLOR_NIVEL[dx.semaforo];
  asegurar(24);
  doc.setFillColor(c[0], c[1], c[2]);
  doc.circle(M + 4, y + 5, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(c[0], c[1], c[2]);
  doc.text(pdfSafe(TEXTO_SEMAFORO[dx.semaforo]), M + 12, y + 4);
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  const dif = dx.resumen.diferenciaNeta;
  doc.text(
    pdfSafe(`Diferencia neta estimada a favor del trabajador: ${formatRD(dif.isNegative() ? 0 : dif)}`),
    M + 12,
    y + 10,
  );
  y += 17;
  texto(
    `Brecha bruta devengada: ${formatRD(dx.resumen.brechaBruta)}   ·   Exceso de deducciones: ${formatRD(dx.resumen.excesoDeducciones)}`,
    { size: 9.5, color: [71, 85, 105] },
  );

  /* ---- Avisos ---- */
  const avisos = dx.avisos.filter((a) => a.nivel !== 'info');
  if (avisos.length) {
    titulo('Avisos importantes');
    for (const a of avisos) {
      texto(a.titulo, { bold: true, size: 10, color: a.nivel === 'prioritario' ? [190, 18, 60] : [180, 83, 9], gap: 0.5 });
      texto(a.texto, { size: 9, indent: 3, gap: 2.5 });
    }
  }

  /* ---- Tabla comparativa ---- */
  titulo('Tu volante vs. lo que dice la ley (estimado)');
  const cols = [M, M + ancho * 0.52, M + ancho * 0.76];
  const dibujarCabecera = () => {
    asegurar(9);
    doc.setFillColor(241, 245, 249);
    doc.rect(M, y, ancho, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text('Concepto', cols[0] + 2, y + 4.8);
    doc.text('Tu volante', cols[2] - 3, y + 4.8, { align: 'right' });
    doc.text('Según la ley', W - M - 2, y + 4.8, { align: 'right' });
    y += 7;
  };
  dibujarCabecera();
  for (const f of dx.comparativo) {
    const negrita = f.tipo === 'ingreso' || f.tipo === 'neto' || f.clave === 'totalDeducciones';
    const detalle = f.tipo === 'detalle';
    const lineas = doc.splitTextToSize(pdfSafe(f.etiqueta), cols[1] - cols[0] + ancho * 0.2) as string[];
    const alto = Math.max(6, lineas.length * 4 + 2);
    if (y + alto > H - 18) {
      paginaNueva();
      dibujarCabecera();
    }
    if (f.alerta) {
      doc.setFillColor(255, 228, 230);
      doc.rect(M, y, ancho, alto, 'F');
    }
    doc.setFont('helvetica', negrita ? 'bold' : 'normal');
    doc.setFontSize(detalle ? 8.5 : 9.5);
    doc.setTextColor(detalle ? 100 : 30, detalle ? 116 : 41, detalle ? 139 : 59);
    doc.text(lineas, cols[0] + (detalle ? 5 : 2), y + 4.2);
    doc.setTextColor(30, 41, 59);
    doc.text(f.tuVolante ? pdfSafe(formatRD(f.tuVolante)) : '-', cols[2] - 3, y + 4.2, { align: 'right' });
    if (f.alerta) doc.setTextColor(190, 18, 60);
    doc.text(pdfSafe(formatRD(f.ley)), W - M - 2, y + 4.2, { align: 'right' });
    doc.setDrawColor(226, 232, 240);
    doc.line(M, y + alto, W - M, y + alto);
    y += alto;
  }
  y += 2;
  texto('Las filas resaltadas indican falta de dinero o un descuento de más.', { size: 8.5, color: [100, 116, 139] });

  /* ---- Hallazgos ---- */
  titulo('Hallazgos');
  for (const h of dx.hallazgos) {
    const col = COLOR_NIVEL[h.nivel];
    asegurar(16);
    texto(`${h.titulo}${h.monto ? ` · ${formatRD(h.monto)}` : ''}`, { bold: true, size: 10.5, color: col, gap: 0.5 });
    if (h.etiqueta) texto(h.etiqueta, { size: 8.5, bold: true, color: col, gap: 0.5 });
    texto(h.resumen, { size: 9.5, gap: 1 });
    texto('Cómo se calculó:', { size: 9, bold: true, color: [71, 85, 105], gap: 0.5 });
    for (const l of h.calculo) texto(`• ${l}`, { size: 8.5, indent: 3, gap: 0.5 });
    texto(`Base legal: ${h.baseLegal.join('; ')}`, { size: 8.5, color: [71, 85, 105], gap: 3 });
  }

  /* ---- Evidencias ---- */
  titulo('Checklist de evidencias recomendadas');
  for (const ev of evidenciasPara(dx.evidencias)) {
    texto(`[  ] ${ev.titulo}`, { bold: true, size: 9.5, gap: 0.3 });
    texto(ev.detalle, { size: 8.5, indent: 7, color: [71, 85, 105], gap: 1.5 });
  }

  /* ---- Aviso legal ---- */
  titulo('Aviso legal');
  doc.setFillColor(254, 243, 199);
  const lineasAviso = doc.splitTextToSize(pdfSafe(AVISO_LEGAL), ancho - 6) as string[];
  const altoAviso = lineasAviso.length * 4.2 + 6;
  asegurar(altoAviso);
  doc.rect(M, y, ancho, altoAviso, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(120, 53, 15);
  doc.text(lineasAviso, M + 3, y + 5);
  y += altoAviso + 3;
  texto(NOTA_PARAMETROS, { size: 8, color: [100, 116, 139] });
  texto(`Versión de reglas ${R.version} · Informe generado localmente; ningún dato fue enviado a servidores.`, { size: 8, color: [100, 116, 139] });

  /* ---- Pie de página ---- */
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Suite Laboral RD v0.1 · Estimación orientativa, no es asesoría legal', M, H - 8);
    doc.text(`Página ${i} de ${total}`, W - M, H - 8, { align: 'right' });
  }

  doc.save(`informe-suite-laboral-rd-${e.periodo}.pdf`);
}
