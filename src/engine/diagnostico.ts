import { REGLAS_LABORALES_RD as R } from '../domain/labor-rules-rd';
import { SECTORES } from '../domain/catalogos';
import { CERO, Decimal, d, formatPct, formatRD, max0, r2, type Dec } from './decimal';
import { calcularDeduccionesLegales } from './deducciones';
import { evidenciasPara } from './evidencias';
import { calcularIngresosLegales } from './ingresos';
import { normalizarSalario } from './normalizacion';
import type {
  Aviso,
  ClaveEvidencia,
  Diagnostico,
  EntradaDiagnostico,
  FilaComparativo,
  Hallazgo,
} from './tipos';

const BL = R.basesLegales;

/**
 * Motor de diagnóstico: 100 % determinista, sin IA, sin red, sin efectos secundarios.
 * Toda cifra se calcula con Decimal.js y se redondea (ROUND_HALF_UP) a 2 decimales
 * en cada línea, de modo que los totales cuadran peso por peso.
 */
export function diagnosticar(entrada: EntradaDiagnostico): Diagnostico {
  const tol = d(R.toleranciaRedondeo);

  const norm = normalizarSalario(entrada.jornada, entrada.frecuencia, entrada.salarioBase);
  const ingresos = calcularIngresosLegales(
    norm,
    {
      extraRegulares: entrada.horasExtraRegulares,
      extraExceso68: entrada.horasExtraExceso68,
      feriadoDescanso: entrada.horasFeriadoDescanso,
      nocturnas: entrada.horasNocturnas,
    },
    entrada.comisionesPactadas,
  );

  const brutoReportado = r2(entrada.brutoReportado);
  const netoRecibido = r2(entrada.netoRecibido);
  const comisionesPagadas = r2(entrada.comisionesPagadas);

  const legal = calcularDeduccionesLegales(ingresos.brutoLegal, norm.periodosPorMes);
  const legalRep = calcularDeduccionesLegales(brutoReportado, norm.periodosPorMes);

  const ap = {
    afp: r2(entrada.afp),
    sfs: r2(entrada.sfs),
    isr: r2(entrada.isr),
    srl: r2(entrada.srl),
    prestamosAutorizados: r2(entrada.prestamosAutorizados),
    descuentosSinSoporte: r2(entrada.descuentosSinSoporte),
  };
  const aplicadasTotal = ap.afp
    .plus(ap.sfs)
    .plus(ap.isr)
    .plus(ap.srl)
    .plus(ap.prestamosAutorizados)
    .plus(ap.descuentosSinSoporte);

  /* --- Cifras clave (sección 4.4 de la especificación) --- */
  const brechaBruta = ingresos.brutoLegal.minus(brutoReportado);
  const legalMasAutorizados = legal.totalLegal.plus(ap.prestamosAutorizados);
  const excesoDeducciones = aplicadasTotal.minus(legalMasAutorizados);
  const netoEsperado = ingresos.brutoLegal.minus(legalMasAutorizados);
  const diferenciaNeta = netoEsperado.minus(netoRecibido);

  const hallazgos: Hallazgo[] = [];

  /* ======================= Brecha bruta devengada ======================= */
  if (brechaBruta.gt(tol)) {
    const comisionGap = Decimal.min(max0(ingresos.comisiones.minus(comisionesPagadas)), brechaBruta);
    const resto = brechaBruta.minus(comisionGap);
    const montoRecargos = ingresos.totalRecargos.gt(0) ? Decimal.min(resto, ingresos.totalRecargos) : CERO;
    const montoSalario = resto.minus(montoRecargos);

    const lineaBruto = [
      `Bruto que debiste devengar = ${formatRD(ingresos.brutoLegal)} (salario ${formatRD(ingresos.salarioBase)} + recargos/horas ${formatRD(ingresos.totalRecargos)} + comisiones ${formatRD(ingresos.comisiones)})`,
      `Bruto reportado en tu volante = ${formatRD(brutoReportado)}`,
      `Brecha bruta devengada = ${formatRD(ingresos.brutoLegal)} − ${formatRD(brutoReportado)} = ${formatRD(brechaBruta)}`,
    ];

    if (comisionGap.gt(0)) {
      hallazgos.push({
        id: 'brecha-comisiones',
        nivel: 'rojo',
        titulo: 'Comisiones pactadas no pagadas completas',
        resumen: `Se pactaron ${formatRD(ingresos.comisiones)} en comisiones y se pagaron ${formatRD(comisionesPagadas)}.`,
        monto: r2(comisionGap),
        calculo: [
          `Comisiones pactadas − comisiones pagadas = ${formatRD(ingresos.comisiones)} − ${formatRD(comisionesPagadas)} = ${formatRD(comisionGap)}`,
          ...lineaBruto,
        ],
        baseLegal: ['Contrato de trabajo / política de comisiones', BL.proteccionSalario],
        evidencias: ['comisiones', 'contrato', 'volantes', 'estadoCuenta'],
      });
    }

    if (montoRecargos.gt(0)) {
      const detalle = ingresos.lineas
        .filter((l) => l.clave !== 'salarioBase' && l.clave !== 'comisiones' && l.monto.gt(0))
        .map((l) => `${l.etiqueta}: ${l.formula}`);
      const ev: ClaveEvidencia[] = ['ponche', 'volantes', 'contrato', 'estadoCuenta'];
      if (ingresos.feriadoDescanso.gt(0)) ev.push('calendario');
      hallazgos.push({
        id: 'brecha-extras',
        nivel: 'rojo',
        titulo: 'Horas extras o recargos pagados de menos',
        resumen: `Tu bruto reportado no alcanza para cubrir los recargos que la ley ordena (hasta ${formatRD(ingresos.totalRecargos)} devengados). Posible pago de horas extras como horas normales.`,
        monto: r2(montoRecargos),
        calculo: [
          ...detalle,
          `Total de recargos/horas devengados = ${formatRD(ingresos.totalRecargos)}`,
          ...lineaBruto,
          `Atribución estimada: después de comisiones (${formatRD(comisionGap)}), el faltante restante ${formatRD(resto)} se asigna primero a recargos hasta ${formatRD(ingresos.totalRecargos)} → ${formatRD(montoRecargos)}`,
        ],
        baseLegal: [
          BL.recargos,
          ...(ingresos.nocturnas.gt(0) ? [BL.nocturno] : []),
          norm.jornadaBase === 'intermitente' ? BL.jornadaIntermitente : BL.jornada,
        ],
        evidencias: ev,
      });
    }

    if (montoSalario.gt(0)) {
      hallazgos.push({
        id: 'brecha-salario',
        nivel: 'rojo',
        titulo: 'Salario reportado inferior al pactado',
        resumen: `El bruto reportado es menor que el salario pactado por ${formatRD(montoSalario)} sin que haya horas extras o comisiones que lo expliquen.`,
        monto: r2(montoSalario),
        calculo: [
          `Salario pactado del período = ${formatRD(ingresos.salarioBase)}`,
          ...lineaBruto,
          `Faltante no explicado por comisiones ni recargos = ${formatRD(montoSalario)}`,
        ],
        baseLegal: [BL.proteccionSalario, `${norm.articuloJornada} · Contrato de trabajo`],
        evidencias: ['contrato', 'volantes', 'estadoCuenta', 'comunicaciones'],
      });
    }
  }

  /* ============================ AFP y SFS ============================ */
  const excesoAfp = ap.afp.minus(legalRep.tss.afp);
  if (excesoAfp.gt(tol)) {
    hallazgos.push({
      id: 'afp-excesiva',
      nivel: 'rojo',
      titulo: 'AFP descontada por encima de lo legal',
      resumen: `Te descontaron ${formatRD(ap.afp)} de AFP; la ley indica ${formatRD(legalRep.tss.afp)} sobre el bruto que reportó tu empleador.`,
      monto: r2(excesoAfp),
      calculo: [
        `AFP legal: ${legalRep.tss.formulaAfp}`,
        `AFP descontada = ${formatRD(ap.afp)}`,
        `Exceso = ${formatRD(ap.afp)} − ${formatRD(legalRep.tss.afp)} = ${formatRD(excesoAfp)}`,
      ],
      baseLegal: [`${BL.seguridadSocial} (AFP ${formatPct(R.tss.afp.tasaTrabajador)} a cargo del trabajador)`],
      evidencias: ['volantes', 'historialTSS', 'comunicaciones'],
    });
  }
  const excesoSfs = ap.sfs.minus(legalRep.tss.sfs);
  if (excesoSfs.gt(tol)) {
    hallazgos.push({
      id: 'sfs-excesivo',
      nivel: 'rojo',
      titulo: 'SFS descontado por encima de lo legal',
      resumen: `Te descontaron ${formatRD(ap.sfs)} de SFS; la ley indica ${formatRD(legalRep.tss.sfs)} sobre el bruto que reportó tu empleador.`,
      monto: r2(excesoSfs),
      calculo: [
        `SFS legal: ${legalRep.tss.formulaSfs}`,
        `SFS descontado = ${formatRD(ap.sfs)}`,
        `Exceso = ${formatRD(ap.sfs)} − ${formatRD(legalRep.tss.sfs)} = ${formatRD(excesoSfs)}`,
      ],
      baseLegal: [`${BL.seguridadSocial} (SFS ${formatPct(R.tss.sfs.tasaTrabajador)} a cargo del trabajador)`],
      evidencias: ['volantes', 'historialTSS', 'comunicaciones'],
    });
  }

  /* ================================ SRL ================================ */
  if (ap.srl.gt(0)) {
    hallazgos.push({
      id: 'srl-ilegal',
      nivel: 'rojo',
      etiqueta: 'Alerta Crítica de Deducción Ilegal',
      titulo: 'Descuento de Riesgos Laborales (SRL) al trabajador',
      resumen: `El SRL es 100 % a cargo del empleador. Te descontaron ${formatRD(ap.srl)}.`,
      monto: r2(ap.srl),
      calculo: [
        `Tasa SRL del trabajador = ${formatPct(R.tss.srl.tasaTrabajador)} → descuento legal = ${formatRD(0)}`,
        `Descontado en tu volante = ${formatRD(ap.srl)}`,
      ],
      baseLegal: [`${BL.seguridadSocial} (el SRL lo paga íntegramente el empleador)`],
      evidencias: ['volantes', 'historialTSS', 'comunicaciones'],
    });
  }

  /* ================================ ISR ================================ */
  const exA = ap.isr.minus(legalRep.isr.isr);
  if (ap.isr.gt(tol) && legalRep.isr.exento) {
    hallazgos.push({
      id: 'isr-indebida',
      nivel: 'rojo',
      etiqueta: 'Alerta de Retención Indebida de ISR',
      titulo: 'ISR retenido estando dentro del tramo exento',
      resumen: `Tu ingreso anualizado queda dentro del tramo exento y te retuvieron ${formatRD(ap.isr)} de ISR.`,
      monto: r2(ap.isr),
      calculo: [
        `Bruto reportado ${formatRD(brutoReportado)} − AFP ${formatRD(legalRep.tss.afp)} − SFS ${formatRD(legalRep.tss.sfs)} = base ${formatRD(legalRep.isr.baseImponiblePeriodo)}`,
        legalRep.isr.formula,
        `ISR retenido en tu volante = ${formatRD(ap.isr)}`,
      ],
      baseLegal: [BL.isr, 'Escala DGII vigente (tramo exento anual)'],
      evidencias: ['volantes', 'comunicaciones', 'contrato'],
    });
  } else if (exA.gt(tol)) {
    hallazgos.push({
      id: 'isr-excesivo',
      nivel: 'ambar',
      titulo: 'ISR retenido superior al estimado',
      resumen: `Te retuvieron ${formatRD(ap.isr)} y la escala estima ${formatRD(legalRep.isr.isr)}. Puede haber otros ingresos o ajustes del empleador; pide el cálculo.`,
      monto: r2(exA),
      calculo: [
        `Base imponible = ${formatRD(brutoReportado)} − ${formatRD(legalRep.tss.afp)} − ${formatRD(legalRep.tss.sfs)} = ${formatRD(legalRep.isr.baseImponiblePeriodo)}`,
        legalRep.isr.formula,
        `Exceso = ${formatRD(ap.isr)} − ${formatRD(legalRep.isr.isr)} = ${formatRD(exA)}`,
      ],
      baseLegal: [BL.isr],
      evidencias: ['volantes', 'comunicaciones'],
    });
  } else if (legal.isr.isr.minus(ap.isr).gt(tol)) {
    hallazgos.push({
      id: 'isr-menor',
      nivel: 'info',
      titulo: 'ISR retenido menor al estimado',
      resumen: `La escala estima ${formatRD(legal.isr.isr)} de ISR sobre tu bruto legal y se retuvo ${formatRD(ap.isr)}. No es un descuento indebido; se considera en el neto esperado.`,
      monto: null,
      calculo: [legal.isr.formula],
      baseLegal: [BL.isr],
      evidencias: ['volantes'],
    });
  }

  /* ===================== Descuentos sin soporte legal ===================== */
  if (ap.descuentosSinSoporte.gt(0)) {
    hallazgos.push({
      id: 'descuentos-sin-soporte',
      nivel: 'rojo',
      etiqueta: 'Deducción Posiblemente Ilegal',
      titulo: 'Descuentos sin justificación legal',
      resumen: `Te descontaron ${formatRD(ap.descuentosSinSoporte)} por faltantes, daños, uniformes u otros conceptos sin soporte.`,
      monto: r2(ap.descuentosSinSoporte),
      calculo: [
        `Descuentos sin autorización ni base legal = ${formatRD(ap.descuentosSinSoporte)}`,
        'Ningún descuento unilateral (roturas, caja chica, uniformes, penalidades) está permitido salvo los casos que la ley autoriza.',
      ],
      baseLegal: [BL.proteccionSalario],
      evidencias: ['volantes', 'autorizacionEscrita', 'comunicaciones', 'estadoCuenta'],
    });
  }

  if (ap.prestamosAutorizados.gt(0)) {
    hallazgos.push({
      id: 'prestamos-autorizados',
      nivel: 'info',
      titulo: 'Préstamos o adelantos descontados',
      resumen: `Se consideran válidos los ${formatRD(ap.prestamosAutorizados)} solo si existe tu autorización escrita. Verifica que tengas copia.`,
      monto: null,
      calculo: [`Préstamos/adelantos declarados como autorizados = ${formatRD(ap.prestamosAutorizados)}`],
      baseLegal: [BL.proteccionSalario],
      evidencias: ['autorizacionEscrita', 'volantes'],
    });
  }

  /* ================== Consistencia volante vs. depósito ================== */
  const netoImplicito = brutoReportado.minus(aplicadasTotal);
  const descuadre = netoImplicito.minus(netoRecibido);
  if (descuadre.abs().gt(tol)) {
    hallazgos.push({
      id: 'neto-no-cuadra',
      nivel: 'ambar',
      titulo: 'El neto recibido no coincide con tu volante',
      resumen: descuadre.gt(0)
        ? `Según el volante deberías haber recibido ${formatRD(netoImplicito)} y recibiste ${formatRD(netoRecibido)}: faltan ${formatRD(descuadre)} que no aparecen en los descuentos.`
        : `Recibiste ${formatRD(descuadre.abs())} más de lo que indica el volante. Revisa si incluye otros pagos.`,
      monto: descuadre.gt(0) ? r2(descuadre) : null,
      calculo: [
        `Neto según volante = bruto ${formatRD(brutoReportado)} − descuentos ${formatRD(aplicadasTotal)} = ${formatRD(netoImplicito)}`,
        `Neto realmente recibido = ${formatRD(netoRecibido)}`,
        `Diferencia = ${formatRD(descuadre)}`,
      ],
      baseLegal: [BL.proteccionSalario],
      evidencias: ['estadoCuenta', 'volantes', 'comunicaciones'],
    });
  }

  const hayRojo = hallazgos.some((h) => h.nivel === 'rojo');
  const hayAmbar = hallazgos.some((h) => h.nivel === 'ambar');

  if (!hayRojo && !hayAmbar && diferenciaNeta.gt(tol)) {
    hallazgos.push({
      id: 'diferencia-sin-causa',
      nivel: 'ambar',
      titulo: 'Diferencia neta sin causa identificada',
      resumen: `El neto esperado según la ley supera lo recibido en ${formatRD(diferenciaNeta)}, pero no se identificó un concepto concreto.`,
      monto: r2(diferenciaNeta),
      calculo: [`Neto esperado ${formatRD(netoEsperado)} − neto recibido ${formatRD(netoRecibido)} = ${formatRD(diferenciaNeta)}`],
      baseLegal: [BL.proteccionSalario],
      evidencias: ['volantes', 'estadoCuenta', 'contrato'],
    });
  }

  if (!hallazgos.some((h) => h.nivel === 'rojo' || h.nivel === 'ambar')) {
    hallazgos.unshift({
      id: 'pago-conforme',
      nivel: 'verde',
      titulo: 'Pago conforme con la ley (estimado)',
      resumen: 'No se detectaron incumplimientos con los datos ingresados. Las diferencias, si las hay, están dentro de la tolerancia de redondeo.',
      monto: null,
      calculo: [
        `Bruto legal ${formatRD(ingresos.brutoLegal)} vs. reportado ${formatRD(brutoReportado)}`,
        `Neto esperado ${formatRD(netoEsperado)} vs. recibido ${formatRD(netoRecibido)}`,
        `Tolerancia de redondeo considerada: ${formatRD(tol)}`,
      ],
      baseLegal: [BL.recargos, BL.seguridadSocial, BL.isr],
      evidencias: ['volantes'],
    });
  }

  const semaforo: Diagnostico['semaforo'] = hallazgos.some((h) => h.nivel === 'rojo')
    ? 'rojo'
    : hallazgos.some((h) => h.nivel === 'ambar')
      ? 'ambar'
      : 'verde';

  const totalSenalado = hallazgos
    .filter((h) => (h.nivel === 'rojo' || h.nivel === 'ambar') && h.monto)
    .reduce((acc, h) => acc.plus(h.monto as Dec), CERO);

  const ids = new Set(hallazgos.map((h) => h.id));

  /* ===================== Comparativo lado a lado ===================== */
  const comparativo: FilaComparativo[] = [
    {
      clave: 'bruto',
      etiqueta: 'Salario bruto devengado',
      tipo: 'ingreso',
      tuVolante: brutoReportado,
      ley: ingresos.brutoLegal,
      alerta: brechaBruta.gt(tol),
    },
    ...ingresos.lineas
      .filter((l) => l.clave === 'salarioBase' || l.monto.gt(0))
      .map<FilaComparativo>((l) => ({
        clave: l.clave,
        etiqueta: l.etiqueta,
        tipo: 'detalle',
        tuVolante: null,
        ley: l.monto,
        alerta: false,
      })),
    {
      clave: 'afp',
      etiqueta: `AFP (${formatPct(R.tss.afp.tasaTrabajador)})`,
      tipo: 'deduccion',
      tuVolante: ap.afp,
      ley: legal.tss.afp,
      alerta: ids.has('afp-excesiva'),
    },
    {
      clave: 'sfs',
      etiqueta: `SFS (${formatPct(R.tss.sfs.tasaTrabajador)})`,
      tipo: 'deduccion',
      tuVolante: ap.sfs,
      ley: legal.tss.sfs,
      alerta: ids.has('sfs-excesivo'),
    },
    {
      clave: 'isr',
      etiqueta: 'ISR',
      tipo: 'deduccion',
      tuVolante: ap.isr,
      ley: legal.isr.isr,
      alerta: ids.has('isr-indebida') || ids.has('isr-excesivo'),
    },
    {
      clave: 'srl',
      etiqueta: 'SRL (a cargo del empleador)',
      tipo: 'deduccion',
      tuVolante: ap.srl,
      ley: CERO,
      alerta: ids.has('srl-ilegal'),
    },
    {
      clave: 'prestamos',
      etiqueta: 'Préstamos autorizados',
      tipo: 'deduccion',
      tuVolante: ap.prestamosAutorizados,
      ley: ap.prestamosAutorizados,
      alerta: false,
    },
    {
      clave: 'sinSoporte',
      etiqueta: 'Descuentos sin justificación',
      tipo: 'deduccion',
      tuVolante: ap.descuentosSinSoporte,
      ley: CERO,
      alerta: ids.has('descuentos-sin-soporte'),
    },
    {
      clave: 'totalDeducciones',
      etiqueta: 'Total de descuentos',
      tipo: 'deduccion',
      tuVolante: aplicadasTotal,
      ley: legalMasAutorizados,
      alerta: excesoDeducciones.gt(tol),
    },
    {
      clave: 'neto',
      etiqueta: 'Neto a recibir',
      tipo: 'neto',
      tuVolante: netoRecibido,
      ley: netoEsperado,
      alerta: diferenciaNeta.gt(tol),
    },
  ];

  const evidencias = evidenciasPara(
    hallazgos.filter((h) => h.nivel !== 'verde').flatMap((h) => h.evidencias),
  );
  const claves = evidencias.map((e) => e.clave);

  return {
    reglasVersion: R.version,
    entrada,
    normalizacion: norm,
    ingresos,
    deduccionesLegales: legal,
    deduccionesLegalesSobreReportado: legalRep,
    aplicadas: { ...ap, total: aplicadasTotal },
    brutoReportado,
    resumen: {
      brechaBruta,
      excesoDeducciones,
      netoEsperado,
      netoRecibido,
      diferenciaNeta,
      totalSenalado,
    },
    semaforo,
    hallazgos,
    avisos: generarAvisos(entrada, legal.tss.afpTopeAplicado || legal.tss.sfsTopeAplicado),
    comparativo,
    evidencias: claves,
    requiereCarta: diferenciaNeta.gt(tol) || hallazgos.some((h) => h.nivel === 'rojo' && h.monto !== null),
  };
}

/** Avisos y advertencias obligatorias (sección 6 de la especificación). */
export type PerfilParaAvisos = Pick<
  EntradaDiagnostico,
  'embarazoOFuero' | 'conflictoActivo' | 'sector' | 'periodo' | 'jornada' | 'frecuencia'
>;

export function generarAvisos(entrada: PerfilParaAvisos, topeAplicado = false): Aviso[] {
  const avisos: Aviso[] = [];
  const sector = SECTORES.find((s) => s.valor === entrada.sector);

  if (entrada.embarazoOFuero || entrada.conflictoActivo) {
    avisos.push({
      nivel: 'prioritario',
      titulo: 'Busca asistencia gratuita antes de firmar cualquier descargo',
      texto:
        'Indicaste embarazo/maternidad, fuero sindical o un conflicto activo con tu empleador. Antes de firmar un descargo, finiquito o cualquier documento, acude gratis al Ministerio de Trabajo (MT, antes SET), a su Dirección de Asistencia Judicial o a una oficina local de trabajo. Esta herramienta es solo orientativa.',
    });
  }

  if (sector && !sector.regimenOrdinario) {
    avisos.push({
      nivel: 'advertencia',
      titulo: 'Régimen especial: reglas del régimen ordinario privado',
      texto: `Seleccionaste "${sector.etiqueta}". Los cálculos aplican las reglas del régimen ordinario privado del Código de Trabajo; tu sector puede tener jornadas, recargos o descuentos distintos (por ley o convenio). Valida el resultado con el Ministerio de Trabajo o un abogado laboralista.`,
    });
  }

  const anio = Number(entrada.periodo.slice(0, 4));
  if (Number.isFinite(anio) && anio !== R.anoReferencia) {
    avisos.push({
      nivel: 'advertencia',
      titulo: `Parámetros configurados para ${R.anoReferencia}`,
      texto: `El período analizado es ${entrada.periodo}, pero los topes TSS y la escala del ISR de esta versión corresponden a ${R.anoReferencia}. Para otros años los resultados de AFP, SFS e ISR pueden variar.`,
    });
  }

  if (entrada.jornada === 'nocturna_mixta') {
    avisos.push({
      nivel: 'info',
      titulo: 'Jornada nocturna / mixta',
      texto: 'Se usan los divisores de la jornada ordinaria (23.83 días y 8 horas). El recargo nocturno de 15 % se calcula con las horas nocturnas que indicaste.',
    });
  }

  if (entrada.jornada === 'intermitente' && entrada.frecuencia !== 'mensual' && entrada.frecuencia !== 'diaria') {
    avisos.push({
      nivel: 'info',
      titulo: 'Divisor intermitente derivado',
      texto: 'Para jornada intermitente se usa 26 días/mes; en pagos quincenales (13 días) y semanales (6 días) el divisor se deriva de esa base.',
    });
  }

  if (topeAplicado) {
    avisos.push({
      nivel: 'info',
      titulo: 'Tope de cotización aplicado',
      texto: 'Tu salario supera un tope de cotización TSS; AFP/SFS legales se calcularon sobre el tope.',
    });
  }

  if (!R.tss.verificado || !R.isr.verificado) {
    avisos.push({
      nivel: 'info',
      titulo: 'Parámetros por verificar',
      texto: `Topes TSS y escala ISR ${R.anoReferencia} (versión ${R.version}) tomados de fuentes secundarias; confirma en tss.gob.do y dgii.gov.do.`,
    });
  }

  return avisos;
}
