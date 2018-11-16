/**
 * charts.js - Trazador vectorial SVG sin dependencias externas para curvas de bombeo
 * Dibuja curvas H-Q / sistema / rendimiento y NPSHa vs NPSHr con grilla técnica
 * y lectura interactiva por cursor.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, text = null) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  if (text !== null) el.textContent = text;
  return el;
}

function niceStep(range, targetTicks = 6) {
  if (!Number.isFinite(range) || range <= 0) return 1;
  const rough = range / Math.max(2, targetTicks);
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / mag;
  let step;
  if (norm <= 1.2) step = 1;
  else if (norm <= 2.2) step = 2;
  else if (norm <= 5.2) step = 5;
  else step = 10;
  return step * mag;
}

function buildTicks(minVal, maxVal, targetTicks = 6) {
  const step = niceStep(maxVal - minVal, targetTicks);
  const start = Math.floor(minVal / step) * step;
  const end = Math.ceil(maxVal / step) * step;
  const ticks = [];
  for (let v = start; v <= end + step * 1e-6; v += step) {
    const clean = Math.abs(v) < 1e-9 ? 0 : Number(v.toFixed(6));
    ticks.push(clean);
  }
  return { min: start, max: end, step, ticks };
}

function formatTick(val) {
  if (Math.abs(val) >= 100 || Number.isInteger(val)) return String(Math.round(val));
  if (Math.abs(val) >= 10) return Number(val.toFixed(1)).toString();
  return Number(val.toFixed(2)).toString();
}

function buildPolylinePath(points, mapX, mapY) {
  const valid = points.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (valid.length === 0) return '';
  return valid
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(2)},${mapY(p.y).toFixed(2)}`)
    .join(' ');
}

/**
 * Gráfico 1: Curva característica de bomba H(Q), sistema H_sys(Q) y rendimiento η(Q)
 */
function renderMainCurveSvg(svg, readoutEl, state) {
  if (!svg) return;
  svg.innerHTML = '';

  const W = 760;
  const H = 380;
  const pad = { top: 20, right: 62, bottom: 48, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  const isEn = state.lang === 'en';
  const {
    qMax,
    qCatalogMax,
    pumpCurve,
    pumpCurveExtrap,
    rawNodes,
    sysCurve,
    effCurve,
    opPoint,
    bep
  } = state;

  const xAxis = buildTicks(0, Math.max(10, qMax), 7);
  const maxHData = Math.max(
    10,
    ...pumpCurve.map(p => p.y),
    ...sysCurve.filter(p => p.x <= qCatalogMax * 1.05).map(p => p.y),
    opPoint ? opPoint.h : 0
  );
  const yHead = buildTicks(0, maxHData * 1.12, 6);
  const yEff = { min: 0, max: 100, ticks: [0, 20, 40, 60, 80, 100] };

  const mapX = (q) => pad.left + ((q - xAxis.min) / (xAxis.max - xAxis.min)) * plotW;
  const mapY = (h) => pad.top + plotH - ((h - yHead.min) / (yHead.max - yHead.min)) * plotH;
  const mapYEff = (e) => pad.top + plotH - ((e - yEff.min) / (yEff.max - yEff.min)) * plotH;

  // Clip path del área de trazado
  const clipId = 'clip-main-plot';
  const defs = svgEl('defs');
  const clip = svgEl('clipPath', { id: clipId });
  clip.appendChild(svgEl('rect', { x: pad.left, y: pad.top, width: plotW, height: plotH }));
  defs.appendChild(clip);
  svg.appendChild(defs);

  // Fondo del gráfico
  svg.appendChild(svgEl('rect', {
    x: pad.left,
    y: pad.top,
    width: plotW,
    height: plotH,
    fill: 'var(--bg)',
    stroke: 'var(--grid-axis)',
    'stroke-width': 1
  }));

  // Banda POR (70% - 120% BEP) muy sutil en escala de grises
  if (bep && bep.q_bep > 0) {
    const porMin = Math.max(xAxis.min, bep.q_bep * 0.7);
    const porMax = Math.min(xAxis.max, bep.q_bep * 1.2);
    if (porMax > porMin) {
      const x1 = mapX(porMin);
      const x2 = mapX(porMax);
      svg.appendChild(svgEl('rect', {
        x: x1,
        y: pad.top,
        width: x2 - x1,
        height: plotH,
        fill: 'var(--por-fill)'
      }));
      svg.appendChild(svgEl('text', {
        x: (x1 + x2) / 2,
        y: pad.top + 13,
        'text-anchor': 'middle',
        fill: 'var(--text-muted)',
        'font-size': 10.5,
        'font-family': 'var(--font-mono)'
      }, 'POR (70-120% BEP)'));
    }
  }

  // Grilla vertical (X)
  for (const t of xAxis.ticks) {
    const x = mapX(t);
    svg.appendChild(svgEl('line', {
      x1: x, y1: pad.top, x2: x, y2: pad.top + plotH,
      stroke: 'var(--grid)', 'stroke-width': 1
    }));
    svg.appendChild(svgEl('line', {
      x1: x, y1: pad.top + plotH, x2: x, y2: pad.top + plotH + 5,
      stroke: 'var(--grid-axis)', 'stroke-width': 1
    }));
    svg.appendChild(svgEl('text', {
      x, y: pad.top + plotH + 19,
      'text-anchor': 'middle',
      fill: 'var(--text)',
      'font-size': 11.5,
      'font-family': 'var(--font-mono)'
    }, formatTick(t)));
  }

  // Grilla horizontal (Y izquierda: Altura)
  for (const t of yHead.ticks) {
    const y = mapY(t);
    svg.appendChild(svgEl('line', {
      x1: pad.left, y1: y, x2: pad.left + plotW, y2: y,
      stroke: 'var(--grid)', 'stroke-width': 1
    }));
    svg.appendChild(svgEl('line', {
      x1: pad.left - 5, y1: y, x2: pad.left, y2: y,
      stroke: 'var(--grid-axis)', 'stroke-width': 1
    }));
    svg.appendChild(svgEl('text', {
      x: pad.left - 9, y: y + 4,
      'text-anchor': 'end',
      fill: 'var(--text)',
      'font-size': 11.5,
      'font-family': 'var(--font-mono)'
    }, formatTick(t)));
  }

  // Ticks eje derecho (Rendimiento %)
  for (const t of yEff.ticks) {
    const y = mapYEff(t);
    svg.appendChild(svgEl('line', {
      x1: pad.left + plotW, y1: y, x2: pad.left + plotW + 5, y2: y,
      stroke: 'var(--curve-eff)', 'stroke-width': 1
    }));
    svg.appendChild(svgEl('text', {
      x: pad.left + plotW + 9, y: y + 4,
      'text-anchor': 'start',
      fill: 'var(--curve-eff)',
      'font-size': 11.5,
      'font-family': 'var(--font-mono)'
    }, `${t}`));
  }

  // Etiquetas de ejes
  svg.appendChild(svgEl('text', {
    x: pad.left + plotW / 2,
    y: H - 8,
    'text-anchor': 'middle',
    fill: 'var(--text)',
    'font-size': 12.5,
    'font-weight': 700
  }, isEn ? 'Flow rate Q (m³/h)' : 'Caudal Q (m³/h)'));

  svg.appendChild(svgEl('text', {
    x: 16,
    y: pad.top + plotH / 2,
    'text-anchor': 'middle',
    fill: 'var(--text)',
    'font-size': 12.5,
    'font-weight': 700,
    transform: `rotate(-90 16 ${pad.top + plotH / 2})`
  }, isEn ? 'Total head H (m)' : 'Altura manométrica H (m)'));

  svg.appendChild(svgEl('text', {
    x: W - 14,
    y: pad.top + plotH / 2,
    'text-anchor': 'middle',
    fill: 'var(--curve-eff)',
    'font-size': 12.5,
    'font-weight': 700,
    transform: `rotate(90 ${W - 14} ${pad.top + plotH / 2})`
  }, isEn ? 'Efficiency η (%)' : 'Rendimiento η (%)'));

  // Grupo recortado al área de trazado
  const plotGroup = svgEl('g', { 'clip-path': `url(#${clipId})` });

  // Curva de rendimiento η(Q)
  const effPath = buildPolylinePath(effCurve, mapX, mapYEff);
  if (effPath) {
    plotGroup.appendChild(svgEl('path', {
      d: effPath,
      fill: 'none',
      stroke: 'var(--curve-eff)',
      'stroke-width': 1.6,
      'stroke-dasharray': '2 3'
    }));
  }

  // Curva del sistema H_sys(Q)
  const sysPath = buildPolylinePath(sysCurve, mapX, mapY);
  if (sysPath) {
    plotGroup.appendChild(svgEl('path', {
      d: sysPath,
      fill: 'none',
      stroke: 'var(--curve-sys)',
      'stroke-width': 2.1,
      'stroke-dasharray': '7 4'
    }));
  }

  // Curva de bomba H(Q) — tramo extrapolado (si existe) en punteado fino
  if (pumpCurveExtrap && pumpCurveExtrap.length > 1) {
    plotGroup.appendChild(svgEl('path', {
      d: buildPolylinePath(pumpCurveExtrap, mapX, mapY),
      fill: 'none',
      stroke: 'var(--curve-pump)',
      'stroke-width': 1.5,
      'stroke-dasharray': '3 4',
      opacity: 0.7
    }));
  }

  // Curva de bomba H(Q) — tramo interpolado dentro de catálogo
  const pumpPath = buildPolylinePath(pumpCurve, mapX, mapY);
  if (pumpPath) {
    plotGroup.appendChild(svgEl('path', {
      d: pumpPath,
      fill: 'none',
      stroke: 'var(--curve-pump)',
      'stroke-width': 2.4
    }));
  }

  // Nodos originales de catálogo (escalados por afinidad/arreglo)
  for (const pt of rawNodes) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    plotGroup.appendChild(svgEl('circle', {
      cx: mapX(pt.x),
      cy: mapY(pt.y),
      r: 3.4,
      fill: 'var(--bg)',
      stroke: 'var(--curve-pump)',
      'stroke-width': 1.7
    }));
  }

  // Punto de operación (Q_op, H_op)
  if (opPoint && Number.isFinite(opPoint.q) && Number.isFinite(opPoint.h)) {
    const ox = mapX(opPoint.q);
    const oy = mapY(opPoint.h);

    plotGroup.appendChild(svgEl('line', {
      x1: ox, y1: oy, x2: ox, y2: pad.top + plotH,
      stroke: 'var(--curve-op)', 'stroke-width': 1.1, 'stroke-dasharray': '3 3'
    }));
    plotGroup.appendChild(svgEl('line', {
      x1: pad.left, y1: oy, x2: ox, y2: oy,
      stroke: 'var(--curve-op)', 'stroke-width': 1.1, 'stroke-dasharray': '3 3'
    }));
    plotGroup.appendChild(svgEl('circle', {
      cx: ox, cy: oy, r: 4.8,
      fill: 'var(--curve-op)',
      stroke: 'var(--bg)',
      'stroke-width': 1.5
    }));

    const labelText = `OP (${opPoint.q.toFixed(1)} m³/h; ${opPoint.h.toFixed(1)} m)`;
    const nearRight = ox > pad.left + plotW * 0.56;
    const lx = nearRight ? ox - 10 : ox + 10;
    const ly = oy < pad.top + 32 ? oy + 20 : oy - 12;
    const estW = labelText.length * 6.9 + 8;
    const bx = nearRight ? lx - estW + 4 : lx - 4;
    const by = ly - 12;

    plotGroup.appendChild(svgEl('rect', {
      x: bx,
      y: by,
      width: estW,
      height: 16,
      fill: 'var(--bg)',
      'fill-opacity': 0.92,
      stroke: 'var(--curve-op)',
      'stroke-width': 0.8
    }));

    plotGroup.appendChild(svgEl('text', {
      x: lx,
      y: ly,
      'text-anchor': nearRight ? 'end' : 'start',
      fill: 'var(--curve-op)',
      'font-size': 11,
      'font-weight': 700,
      'font-family': 'var(--font-mono)'
    }, labelText));
  }

  svg.appendChild(plotGroup);

  // Marco exterior nítido encima de las curvas
  svg.appendChild(svgEl('rect', {
    x: pad.left, y: pad.top, width: plotW, height: plotH,
    fill: 'none', stroke: 'var(--grid-axis)', 'stroke-width': 1
  }));

  // Cursor interactivo
  const hoverLine = svgEl('line', {
    x1: pad.left, y1: pad.top, x2: pad.left, y2: pad.top + plotH,
    stroke: 'var(--text-muted)', 'stroke-width': 1, 'stroke-dasharray': '2 2',
    visibility: 'hidden'
  });
  svg.appendChild(hoverLine);

  const defaultReadout = opPoint
    ? (isEn
      ? `Operating point: Q = ${opPoint.q.toFixed(1)} m³/h · H = ${opPoint.h.toFixed(1)} m · η = ${opPoint.eff.toFixed(1)} % (hover over chart to inspect other flow rates)`
      : `Punto operativo: Q = ${opPoint.q.toFixed(1)} m³/h · H = ${opPoint.h.toFixed(1)} m · η = ${opPoint.eff.toFixed(1)} % (mueva el cursor sobre el gráfico para inspeccionar otros caudales)`)
    : (isEn ? 'No operating intersection within the evaluated range.' : 'Sin intersección operativa dentro del rango evaluado.');

  if (readoutEl) readoutEl.textContent = defaultReadout;

  const overlay = svgEl('rect', {
    x: pad.left, y: pad.top, width: plotW, height: plotH,
    fill: 'transparent'
  });

  overlay.addEventListener('mousemove', (ev) => {
    const rect = svg.getBoundingClientRect();
    const scaleX = W / rect.width;
    const mx = (ev.clientX - rect.left) * scaleX;
    const clampedX = Math.max(pad.left, Math.min(pad.left + plotW, mx));
    const qVal = xAxis.min + ((clampedX - pad.left) / plotW) * (xAxis.max - xAxis.min);

    hoverLine.setAttribute('x1', clampedX.toFixed(1));
    hoverLine.setAttribute('x2', clampedX.toFixed(1));
    hoverLine.setAttribute('visibility', 'visible');

    if (readoutEl && typeof state.evalAtQ === 'function') {
      const vals = state.evalAtQ(qVal);
      const extrapNote = qVal > qCatalogMax ? (isEn ? ' [extrapolated]' : ' [extrapolado]') : '';
      readoutEl.textContent = isEn
        ? `Q = ${qVal.toFixed(1)} m³/h · H_pump = ${vals.hPump.toFixed(2)} m · H_sys = ${vals.hSys.toFixed(2)} m · η = ${vals.eff.toFixed(1)} %${extrapNote}`
        : `Q = ${qVal.toFixed(1)} m³/h · H_bomba = ${vals.hPump.toFixed(2)} m · H_sistema = ${vals.hSys.toFixed(2)} m · η = ${vals.eff.toFixed(1)} %${extrapNote}`;
    }
  });

  overlay.addEventListener('mouseleave', () => {
    hoverLine.setAttribute('visibility', 'hidden');
    if (readoutEl) readoutEl.textContent = defaultReadout;
  });

  svg.appendChild(overlay);
}

/**
 * Gráfico 2: NPSHa(Q) vs NPSHr(Q)
 */
function renderNpshCurveSvg(svg, readoutEl, state) {
  if (!svg) return;
  svg.innerHTML = '';

  const W = 760;
  const H = 250;
  const pad = { top: 18, right: 24, bottom: 46, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  const isEn = state.lang === 'en';
  const { qMax, npshaCurve, npshrCurve, rawNpshrNodes, opPoint } = state;

  const xAxis = buildTicks(0, Math.max(10, qMax), 7);
  const maxNpsh = Math.max(
    4,
    ...npshaCurve.map(p => p.y),
    ...npshrCurve.map(p => p.y)
  );
  const yAxis = buildTicks(0, maxNpsh * 1.15, 5);

  const mapX = (q) => pad.left + ((q - xAxis.min) / (xAxis.max - xAxis.min)) * plotW;
  const mapY = (v) => pad.top + plotH - ((v - yAxis.min) / (yAxis.max - yAxis.min)) * plotH;

  const clipId = 'clip-npsh-plot';
  const defs = svgEl('defs');
  const clip = svgEl('clipPath', { id: clipId });
  clip.appendChild(svgEl('rect', { x: pad.left, y: pad.top, width: plotW, height: plotH }));
  defs.appendChild(clip);
  svg.appendChild(defs);

  svg.appendChild(svgEl('rect', {
    x: pad.left, y: pad.top, width: plotW, height: plotH,
    fill: 'var(--bg)', stroke: 'var(--grid-axis)', 'stroke-width': 1
  }));

  for (const t of xAxis.ticks) {
    const x = mapX(t);
    svg.appendChild(svgEl('line', {
      x1: x, y1: pad.top, x2: x, y2: pad.top + plotH,
      stroke: 'var(--grid)', 'stroke-width': 1
    }));
    svg.appendChild(svgEl('line', {
      x1: x, y1: pad.top + plotH, x2: x, y2: pad.top + plotH + 5,
      stroke: 'var(--grid-axis)', 'stroke-width': 1
    }));
    svg.appendChild(svgEl('text', {
      x, y: pad.top + plotH + 19,
      'text-anchor': 'middle',
      fill: 'var(--text)',
      'font-size': 11.5,
      'font-family': 'var(--font-mono)'
    }, formatTick(t)));
  }

  for (const t of yAxis.ticks) {
    const y = mapY(t);
    svg.appendChild(svgEl('line', {
      x1: pad.left, y1: y, x2: pad.left + plotW, y2: y,
      stroke: 'var(--grid)', 'stroke-width': 1
    }));
    svg.appendChild(svgEl('line', {
      x1: pad.left - 5, y1: y, x2: pad.left, y2: y,
      stroke: 'var(--grid-axis)', 'stroke-width': 1
    }));
    svg.appendChild(svgEl('text', {
      x: pad.left - 9, y: y + 4,
      'text-anchor': 'end',
      fill: 'var(--text)',
      'font-size': 11.5,
      'font-family': 'var(--font-mono)'
    }, formatTick(t)));
  }

  svg.appendChild(svgEl('text', {
    x: pad.left + plotW / 2, y: H - 8,
    'text-anchor': 'middle', fill: 'var(--text)', 'font-size': 12.5, 'font-weight': 700
  }, isEn ? 'Flow rate Q (m³/h)' : 'Caudal Q (m³/h)'));

  svg.appendChild(svgEl('text', {
    x: 16, y: pad.top + plotH / 2,
    'text-anchor': 'middle', fill: 'var(--text)', 'font-size': 12.5, 'font-weight': 700,
    transform: `rotate(-90 16 ${pad.top + plotH / 2})`
  }, 'NPSH (m)'));

  const plotGroup = svgEl('g', { 'clip-path': `url(#${clipId})` });

  // NPSHa (instalación)
  plotGroup.appendChild(svgEl('path', {
    d: buildPolylinePath(npshaCurve, mapX, mapY),
    fill: 'none',
    stroke: 'var(--curve-npsha)',
    'stroke-width': 2.2
  }));

  // NPSHr (bomba)
  plotGroup.appendChild(svgEl('path', {
    d: buildPolylinePath(npshrCurve, mapX, mapY),
    fill: 'none',
    stroke: 'var(--curve-npshr)',
    'stroke-width': 2.2,
    'stroke-dasharray': '6 3'
  }));

  for (const pt of rawNpshrNodes) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    plotGroup.appendChild(svgEl('circle', {
      cx: mapX(pt.x),
      cy: mapY(pt.y),
      r: 3.1,
      fill: 'var(--bg)',
      stroke: 'var(--curve-npshr)',
      'stroke-width': 1.5
    }));
  }

  // Referencia vertical en Q_op
  if (opPoint && Number.isFinite(opPoint.q)) {
    const ox = mapX(opPoint.q);
    const ya = mapY(opPoint.npsha);
    const yr = mapY(opPoint.npshr);

    plotGroup.appendChild(svgEl('line', {
      x1: ox, y1: pad.top, x2: ox, y2: pad.top + plotH,
      stroke: 'var(--grid-axis)', 'stroke-width': 1, 'stroke-dasharray': '3 3'
    }));
    plotGroup.appendChild(svgEl('circle', {
      cx: ox, cy: ya, r: 4, fill: 'var(--curve-npsha)', stroke: 'var(--bg)', 'stroke-width': 1.2
    }));
    plotGroup.appendChild(svgEl('circle', {
      cx: ox, cy: yr, r: 4, fill: 'var(--curve-npshr)', stroke: 'var(--bg)', 'stroke-width': 1.2
    }));

    const delta = opPoint.npsha - opPoint.npshr;
    const sign = delta >= 0 ? '+' : '';
    const npshLabel = `ΔNPSH = ${sign}${delta.toFixed(2)} m`;
    const nearRight = ox > pad.left + plotW * 0.62;
    const lx = nearRight ? ox - 9 : ox + 9;
    const midY = Math.max(pad.top + 18, Math.min(pad.top + plotH - 12, (ya + yr) / 2 + 4));
    const estW = npshLabel.length * 6.8 + 8;

    plotGroup.appendChild(svgEl('rect', {
      x: nearRight ? lx - estW + 4 : lx - 4,
      y: midY - 12,
      width: estW,
      height: 16,
      fill: 'var(--bg)',
      'fill-opacity': 0.92,
      stroke: 'var(--border)',
      'stroke-width': 0.8
    }));

    plotGroup.appendChild(svgEl('text', {
      x: lx,
      y: midY,
      'text-anchor': nearRight ? 'end' : 'start',
      fill: delta < 0.3 ? 'var(--status-danger)' : 'var(--text)',
      'font-size': 11,
      'font-weight': 700,
      'font-family': 'var(--font-mono)'
    }, npshLabel));
  }

  svg.appendChild(plotGroup);

  svg.appendChild(svgEl('rect', {
    x: pad.left, y: pad.top, width: plotW, height: plotH,
    fill: 'none', stroke: 'var(--grid-axis)', 'stroke-width': 1
  }));

  const hoverLine = svgEl('line', {
    x1: pad.left, y1: pad.top, x2: pad.left, y2: pad.top + plotH,
    stroke: 'var(--text-muted)', 'stroke-width': 1, 'stroke-dasharray': '2 2',
    visibility: 'hidden'
  });
  svg.appendChild(hoverLine);

  const defaultReadout = opPoint
    ? (isEn
      ? `At Q_op = ${opPoint.q.toFixed(1)} m³/h: NPSHa = ${opPoint.npsha.toFixed(2)} m · NPSHr = ${opPoint.npshr.toFixed(2)} m · Margin = ${(opPoint.npsha - opPoint.npshr).toFixed(2)} m`
      : `En Q_op = ${opPoint.q.toFixed(1)} m³/h: NPSHa = ${opPoint.npsha.toFixed(2)} m · NPSHr = ${opPoint.npshr.toFixed(2)} m · Margen = ${(opPoint.npsha - opPoint.npshr).toFixed(2)} m`)
    : (isEn ? 'No operating point defined.' : 'Sin punto de operación definido.');

  if (readoutEl) readoutEl.textContent = defaultReadout;

  const overlay = svgEl('rect', {
    x: pad.left, y: pad.top, width: plotW, height: plotH,
    fill: 'transparent'
  });

  overlay.addEventListener('mousemove', (ev) => {
    const rect = svg.getBoundingClientRect();
    const scaleX = W / rect.width;
    const mx = (ev.clientX - rect.left) * scaleX;
    const clampedX = Math.max(pad.left, Math.min(pad.left + plotW, mx));
    const qVal = xAxis.min + ((clampedX - pad.left) / plotW) * (xAxis.max - xAxis.min);

    hoverLine.setAttribute('x1', clampedX.toFixed(1));
    hoverLine.setAttribute('x2', clampedX.toFixed(1));
    hoverLine.setAttribute('visibility', 'visible');

    if (readoutEl && typeof state.evalAtQ === 'function') {
      const vals = state.evalAtQ(qVal);
      const margin = vals.npsha - vals.npshr;
      readoutEl.textContent =
        `Q = ${qVal.toFixed(1)} m³/h · NPSHa = ${vals.npsha.toFixed(2)} m · NPSHr = ${vals.npshr.toFixed(2)} m · ΔNPSH = ${margin.toFixed(2)} m`;
    }
  });

  overlay.addEventListener('mouseleave', () => {
    hoverLine.setAttribute('visibility', 'hidden');
    if (readoutEl) readoutEl.textContent = defaultReadout;
  });

  svg.appendChild(overlay);
}
