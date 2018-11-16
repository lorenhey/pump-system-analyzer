/**
 * app.js - Lógica de interfaz, gestión de tema y visualización para pump-system-analyzer
 */

const PRESETS = {
  cooling_water: {
    name: "Agua de proceso (25 °C)",
    pumpName: "Centrífuga de proceso DN100-250 (curva sintética, 1450 RPM)",
    speedRpm: 1450,
    impellerNominalMm: 250,
    speedRatio: 1.0,
    diamRatio: 1.0,
    points: [
      { q: 0, h: 42.0, eff: 0, power: 8.5, npsh: 1.8 },
      { q: 50, h: 40.5, eff: 52, power: 10.8, npsh: 2.1 },
      { q: 100, h: 37.8, eff: 74, power: 13.9, npsh: 2.6 },
      { q: 150, h: 33.5, eff: 82, power: 16.8, npsh: 3.4 },
      { q: 200, h: 27.2, eff: 79, power: 19.1, npsh: 4.8 },
      { q: 240, h: 20.0, eff: 68, power: 20.2, npsh: 6.5 }
    ],
    fluidTempC: 25,
    suction: {
      lengthM: 6.0,
      diameterMm: 150,
      roughnessMm: 0.045,
      sumK: 1.5,
      pSurfaceBarAbs: 1.013,
      liquidLevelM: 2.5,
      pumpCenterlineM: 0.0
    },
    discharge: {
      lengthM: 85.0,
      diameterMm: 125,
      roughnessMm: 0.045,
      sumK: 4.8,
      pDischargeBarAbs: 1.013,
      dischargeLevelM: 14.5
    },
    staging: "single",
    energy: {
      hoursPerYear: 8000,
      tariffUsdPerKwh: 0.12,
      motorEffPct: 94
    }
  },

  hot_water_cavitation: {
    name: "Aspiración negativa (65 °C)",
    pumpName: "Centrífuga horizontal 2900 RPM (curva sintética)",
    speedRpm: 2900,
    impellerNominalMm: 180,
    speedRatio: 1.0,
    diamRatio: 1.0,
    points: [
      { q: 0, h: 55.0, eff: 0, power: 5.2, npsh: 2.2 },
      { q: 25, h: 52.0, eff: 58, power: 7.0, npsh: 2.5 },
      { q: 50, h: 47.0, eff: 76, power: 9.1, npsh: 3.1 },
      { q: 75, h: 39.5, eff: 79, power: 10.8, npsh: 4.2 },
      { q: 100, h: 28.0, eff: 65, power: 12.0, npsh: 6.8 }
    ],
    fluidTempC: 65,
    suction: {
      lengthM: 12.0,
      diameterMm: 80,
      roughnessMm: 0.045,
      sumK: 3.5,
      pSurfaceBarAbs: 1.013,
      liquidLevelM: -2.2,
      pumpCenterlineM: 0.0
    },
    discharge: {
      lengthM: 45.0,
      diameterMm: 65,
      roughnessMm: 0.045,
      sumK: 3.2,
      pDischargeBarAbs: 1.013,
      dischargeLevelM: 18.0
    },
    staging: "single",
    energy: {
      hoursPerYear: 6000,
      tariffUsdPerKwh: 0.14,
      motorEffPct: 92
    }
  },

  high_pressure_boiler: {
    name: "Caldera alta presión (85 °C)",
    pumpName: "Multietapa vertical alta presión (curva sintética, 2950 RPM)",
    speedRpm: 2950,
    impellerNominalMm: 160,
    speedRatio: 1.0,
    diamRatio: 1.0,
    points: [
      { q: 0, h: 140.0, eff: 0, power: 9.5, npsh: 1.5 },
      { q: 15, h: 135.0, eff: 55, power: 12.5, npsh: 1.9 },
      { q: 30, h: 124.0, eff: 72, power: 16.2, npsh: 2.5 },
      { q: 45, h: 108.0, eff: 77, power: 19.8, npsh: 3.4 },
      { q: 60, h: 85.0, eff: 68, power: 22.1, npsh: 5.1 }
    ],
    fluidTempC: 85,
    suction: {
      lengthM: 4.0,
      diameterMm: 100,
      roughnessMm: 0.015,
      sumK: 1.2,
      pSurfaceBarAbs: 1.5,
      liquidLevelM: 4.0,
      pumpCenterlineM: 0.0
    },
    discharge: {
      lengthM: 60.0,
      diameterMm: 65,
      roughnessMm: 0.015,
      sumK: 6.5,
      pDischargeBarAbs: 8.5,
      dischargeLevelM: 8.0
    },
    staging: "single",
    energy: {
      hoursPerYear: 8400,
      tariffUsdPerKwh: 0.11,
      motorEffPct: 95
    }
  }
};

const PRESET_TITLES = {
  cooling_water: {
    es: "Agua de proceso (25 °C)",
    en: "Process water (25 °C)"
  },
  hot_water_cavitation: {
    es: "Aspiración negativa (65 °C)",
    en: "Suction lift (65 °C)"
  },
  high_pressure_boiler: {
    es: "Caldera alta presión (85 °C)",
    en: "High-pressure boiler (85 °C)"
  }
};

let currentLang = 'es';
let currentConfig = JSON.parse(JSON.stringify(PRESETS.cooling_water));
let lastAnalysis = null;

document.addEventListener('DOMContentLoaded', () => {
  initThemeControl();
  initLangControl();
  initTabs();
  initPresetSelector();
  populateInputsFromConfig();
  attachEventListeners();
  recalculateAll();
});

/* ---------------- Idioma: ES / EN (Español por defecto) ---------------- */
function isEn() {
  return currentLang === 'en';
}

function applyLanguage(lang, persist) {
  currentLang = lang === 'en' ? 'en' : 'es';
  document.documentElement.lang = currentLang;

  const dict = (typeof PSA_I18N !== 'undefined' && PSA_I18N[currentLang]) ? PSA_I18N[currentLang] : null;
  if (dict) {
    if (dict.doc_title) document.title = dict.doc_title;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (dict[k] !== undefined) el.textContent = dict[k];
    });
    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      const k = el.getAttribute('data-i18n-html');
      if (dict[k] !== undefined) el.innerHTML = dict[k];
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
      const k = el.getAttribute('data-i18n-aria');
      if (dict[k] !== undefined) el.setAttribute('aria-label', dict[k]);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const k = el.getAttribute('data-i18n-title');
      if (dict[k] !== undefined) el.setAttribute('title', dict[k]);
    });
  }

  document.querySelectorAll('[data-lang-choice]').forEach(btn => {
    btn.setAttribute('aria-pressed', btn.getAttribute('data-lang-choice') === currentLang ? 'true' : 'false');
  });

  const sel = document.getElementById('preset-selector');
  if (sel && sel.options.length > 0) {
    Array.from(sel.options).forEach(opt => {
      if (PRESET_TITLES[opt.value]) {
        opt.textContent = PRESET_TITLES[opt.value][currentLang] || opt.textContent;
      }
    });
  }

  if (persist) {
    try {
      localStorage.setItem('psa-lang', currentLang);
    } catch (e) {}
  }

  renderPointsTable();
  recalculateAll();
}

function initLangControl() {
  let saved = 'es';
  try {
    const stored = localStorage.getItem('psa-lang');
    if (stored === 'en' || stored === 'es') saved = stored;
  } catch (e) {}
  currentLang = saved;

  document.querySelectorAll('[data-lang-choice]').forEach(btn => {
    btn.addEventListener('click', () => {
      applyLanguage(btn.getAttribute('data-lang-choice'), true);
    });
  });

  if (currentLang !== 'es') {
    applyLanguage(currentLang, false);
  }
}

/* ---------------- Tema: Sistema / Oscuro / Claro ---------------- */
function initThemeControl() {
  const buttons = document.querySelectorAll('[data-theme-choice]');
  const mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function resolveTheme(pref) {
    if (pref === 'dark' || pref === 'light') return pref;
    return mediaQuery && mediaQuery.matches ? 'dark' : 'light';
  }

  function applyTheme(pref, persist) {
    const valid = (pref === 'system' || pref === 'dark' || pref === 'light') ? pref : 'system';
    const resolved = resolveTheme(valid);
    document.documentElement.dataset.themePref = valid;
    document.documentElement.dataset.theme = resolved;

    buttons.forEach(btn => {
      const isCurrent = btn.getAttribute('data-theme-choice') === valid;
      btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
    });

    if (persist) {
      try {
        localStorage.setItem('psa-theme', valid);
      } catch (e) {}
    }
  }

  const initialPref = document.documentElement.dataset.themePref || 'system';
  applyTheme(initialPref, false);

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      applyTheme(btn.getAttribute('data-theme-choice'), true);
    });
  });

  if (mediaQuery) {
    const onMediaChange = () => {
      if ((document.documentElement.dataset.themePref || 'system') === 'system') {
        applyTheme('system', false);
      }
    };
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', onMediaChange);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(onMediaChange);
    }
  }
}

/* ---------------- Navegación entre secciones ---------------- */
function initTabs() {
  const buttons = document.querySelectorAll('.rail-nav-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');

      const targetId = btn.getAttribute('data-tab');
      document.querySelectorAll('.tab-content').forEach(sec => {
        sec.classList.add('hidden');
      });
      const activeSection = document.getElementById(`tab-${targetId}`);
      if (activeSection) activeSection.classList.remove('hidden');
    });
  });
}

/* ---------------- Selector de presets ---------------- */
function initPresetSelector() {
  const sel = document.getElementById('preset-selector');
  if (!sel) return;
  sel.innerHTML = Object.keys(PRESETS)
    .map(key => `<option value="${key}">${(PRESET_TITLES[key] && PRESET_TITLES[key][currentLang]) || PRESETS[key].name}</option>`)
    .join('');

  sel.addEventListener('change', (e) => {
    const key = e.target.value;
    if (PRESETS[key]) {
      currentConfig = JSON.parse(JSON.stringify(PRESETS[key]));
      populateInputsFromConfig();
      recalculateAll();
    }
  });
}

function populateInputsFromConfig() {
  const vfdPct = Math.round(currentConfig.speedRatio * 100);
  const trimPct = Math.round(currentConfig.diamRatio * 100);

  document.getElementById('pump-name').value = currentConfig.pumpName;
  document.getElementById('speed-rpm').value = currentConfig.speedRpm;
  document.getElementById('vfd-speed-slider').value = vfdPct;
  document.getElementById('vfd-speed-val').textContent = `${vfdPct} %`;
  document.getElementById('effective-rpm-val').textContent = `${Math.round(currentConfig.speedRpm * currentConfig.speedRatio)} RPM`;
  document.getElementById('impeller-trim-slider').value = trimPct;
  document.getElementById('impeller-trim-val').textContent = `${trimPct} %`;

  document.getElementById('fluid-temp').value = currentConfig.fluidTempC;
  document.getElementById('temp-display').textContent = `${currentConfig.fluidTempC} °C`;

  document.getElementById('suct-len').value = currentConfig.suction.lengthM;
  document.getElementById('suct-diam').value = currentConfig.suction.diameterMm;
  document.getElementById('suct-rough').value = currentConfig.suction.roughnessMm;
  document.getElementById('suct-k').value = currentConfig.suction.sumK;
  document.getElementById('suct-p-abs').value = currentConfig.suction.pSurfaceBarAbs;
  document.getElementById('suct-z').value = currentConfig.suction.liquidLevelM;

  document.getElementById('disch-len').value = currentConfig.discharge.lengthM;
  document.getElementById('disch-diam').value = currentConfig.discharge.diameterMm;
  document.getElementById('disch-rough').value = currentConfig.discharge.roughnessMm;
  document.getElementById('disch-k').value = currentConfig.discharge.sumK;
  document.getElementById('disch-p-abs').value = currentConfig.discharge.pDischargeBarAbs;
  document.getElementById('disch-z').value = currentConfig.discharge.dischargeLevelM;

  document.getElementById('staging-mode').value = currentConfig.staging || "single";
  document.getElementById('energy-hours').value = currentConfig.energy.hoursPerYear;
  document.getElementById('energy-tariff').value = currentConfig.energy.tariffUsdPerKwh;
  document.getElementById('motor-eff').value = currentConfig.energy.motorEffPct;

  renderPointsTable();
}

function renderPointsTable() {
  const tbody = document.getElementById('points-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  currentConfig.points.forEach((pt, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="num"><input type="number" step="1" min="0" value="${pt.q}" class="table-pt-input" data-idx="${idx}" data-field="q" aria-label="Caudal fila ${idx + 1}"></td>
      <td class="num"><input type="number" step="0.1" min="0" value="${pt.h}" class="table-pt-input" data-idx="${idx}" data-field="h" aria-label="Altura fila ${idx + 1}"></td>
      <td class="num"><input type="number" step="0.5" min="0" max="100" value="${pt.eff}" class="table-pt-input" data-idx="${idx}" data-field="eff" aria-label="Rendimiento fila ${idx + 1}"></td>
      <td class="num"><input type="number" step="0.1" min="0" value="${pt.power}" class="table-pt-input" data-idx="${idx}" data-field="power" aria-label="Potencia fila ${idx + 1}"></td>
      <td class="num"><input type="number" step="0.1" min="0" value="${pt.npsh}" class="table-pt-input" data-idx="${idx}" data-field="npsh" aria-label="NPSHr fila ${idx + 1}"></td>
      <td><button type="button" class="btn-link-danger delete-pt-btn" data-idx="${idx}">${isEn() ? 'Delete' : 'Eliminar'}</button></td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('.table-pt-input').forEach(inp => {
    inp.addEventListener('change', (e) => {
      const idx = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;
      const val = Number(e.target.value);
      if (Number.isFinite(val)) {
        currentConfig.points[idx][field] = val;
        recalculateAll();
      }
    });
  });

  tbody.querySelectorAll('.delete-pt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      if (currentConfig.points.length > 2) {
        currentConfig.points.splice(idx, 1);
        renderPointsTable();
        recalculateAll();
      } else {
        setSolverNotice(isEn() ? 'At least 2 points are required to define the pump curve.' : 'Se requieren al menos 2 puntos para definir la curva de la bomba.');
      }
    });
  });
}

function attachEventListeners() {
  document.getElementById('add-point-btn')?.addEventListener('click', () => {
    const last = currentConfig.points[currentConfig.points.length - 1];
    currentConfig.points.push({
      q: last ? Number((last.q + 30).toFixed(1)) : 50,
      h: last ? Number(Math.max(0, last.h - 5).toFixed(1)) : 30,
      eff: 70,
      power: last ? Number((last.power + 2).toFixed(1)) : 10,
      npsh: last ? Number((last.npsh + 1).toFixed(1)) : 3
    });
    renderPointsTable();
    recalculateAll();
  });

  document.getElementById('sort-points-btn')?.addEventListener('click', () => {
    currentConfig.points.sort((a, b) => a.q - b.q);
    renderPointsTable();
    recalculateAll();
  });

  document.getElementById('vfd-speed-slider')?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    currentConfig.speedRatio = val / 100;
    document.getElementById('vfd-speed-val').textContent = `${val} %`;
    document.getElementById('effective-rpm-val').textContent = `${Math.round(currentConfig.speedRpm * currentConfig.speedRatio)} RPM`;
    recalculateAll();
  });

  document.getElementById('impeller-trim-slider')?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    currentConfig.diamRatio = val / 100;
    document.getElementById('impeller-trim-val').textContent = `${val} %`;
    recalculateAll();
  });

  document.getElementById('fluid-temp')?.addEventListener('input', (e) => {
    document.getElementById('temp-display').textContent = `${e.target.value} °C`;
  });

  const boundInputs = [
    'pump-name', 'speed-rpm', 'fluid-temp',
    'suct-len', 'suct-diam', 'suct-rough', 'suct-k', 'suct-p-abs', 'suct-z',
    'disch-len', 'disch-diam', 'disch-rough', 'disch-k', 'disch-p-abs', 'disch-z',
    'staging-mode', 'energy-hours', 'energy-tariff', 'motor-eff'
  ];

  boundInputs.forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
      syncConfigFromInputs();
      recalculateAll();
    });
  });

  document.getElementById('export-json-btn')?.addEventListener('click', exportJsonProject);
  document.getElementById('export-csv-btn')?.addEventListener('click', exportCsvData);
  document.getElementById('print-report-btn')?.addEventListener('click', () => window.print());
}

function readNum(id, fallback = 0) {
  const v = Number(document.getElementById(id)?.value);
  return Number.isFinite(v) ? v : fallback;
}

function syncConfigFromInputs() {
  currentConfig.pumpName = document.getElementById('pump-name').value || "Bomba sin nombre";
  currentConfig.speedRpm = Math.max(100, readNum('speed-rpm', 1450));
  document.getElementById('effective-rpm-val').textContent = `${Math.round(currentConfig.speedRpm * currentConfig.speedRatio)} RPM`;

  currentConfig.fluidTempC = readNum('fluid-temp', 25);
  currentConfig.suction.lengthM = Math.max(0, readNum('suct-len', 0));
  currentConfig.suction.diameterMm = Math.max(1, readNum('suct-diam', 100));
  currentConfig.suction.roughnessMm = Math.max(0.0001, readNum('suct-rough', 0.045));
  currentConfig.suction.sumK = Math.max(0, readNum('suct-k', 0));
  currentConfig.suction.pSurfaceBarAbs = Math.max(0.05, readNum('suct-p-abs', 1.013));
  currentConfig.suction.liquidLevelM = readNum('suct-z', 0);

  currentConfig.discharge.lengthM = Math.max(0, readNum('disch-len', 0));
  currentConfig.discharge.diameterMm = Math.max(1, readNum('disch-diam', 100));
  currentConfig.discharge.roughnessMm = Math.max(0.0001, readNum('disch-rough', 0.045));
  currentConfig.discharge.sumK = Math.max(0, readNum('disch-k', 0));
  currentConfig.discharge.pDischargeBarAbs = Math.max(0.05, readNum('disch-p-abs', 1.013));
  currentConfig.discharge.dischargeLevelM = readNum('disch-z', 0);

  currentConfig.staging = document.getElementById('staging-mode').value || "single";
  currentConfig.energy.hoursPerYear = Math.max(0, readNum('energy-hours', 0));
  currentConfig.energy.tariffUsdPerKwh = Math.max(0, readNum('energy-tariff', 0));
  currentConfig.energy.motorEffPct = Math.max(10, Math.min(100, readNum('motor-eff', 94)));
}

function setSolverNotice(message) {
  const el = document.getElementById('solver-notice');
  if (!el) return;
  if (!message) {
    el.textContent = '';
    el.classList.add('hidden');
  } else {
    el.innerHTML = message;
    el.classList.remove('hidden');
  }
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function recalculateAll() {
  const fluid = FluidProperties.waterProperties(currentConfig.fluidTempC);
  setText('fluid-density-val', `${fluid.density.toFixed(1)} kg/m³`);
  setText('fluid-vapor-val', `${(fluid.vaporPressure / 1000).toFixed(2)} kPa`);
  setText('fluid-visc-val', `${(fluid.viscosity * 1000).toFixed(2)} mPa·s`);

  const stagingLabels = isEn() ? { single: '1 pump', parallel: '2 in parallel', series: '2 in series' } : { single: '1 bomba', parallel: '2 en paralelo', series: '2 en serie' };
  const effRpm = Math.round(currentConfig.speedRpm * currentConfig.speedRatio);
  setText(
    'active-pump-summary',
    `${currentConfig.pumpName} · ${effRpm} RPM · ${stagingLabels[currentConfig.staging] || stagingLabels.single}`
  );

  const ptsQ = currentConfig.points.map(p => p.q);
  const ptsH = currentConfig.points.map(p => p.h);
  const ptsEff = currentConfig.points.map(p => p.eff);
  const ptsPwr = currentConfig.points.map(p => p.power);
  const ptsNpsh = currentConfig.points.map(p => p.npsh);

  const scaled = HydraulicsEngine.applyAffinity(
    ptsQ, ptsH, ptsEff, ptsPwr, ptsNpsh,
    currentConfig.speedRatio, currentConfig.diamRatio
  );

  let effectiveQ = scaled.q;
  let effectiveH = scaled.h;
  if (currentConfig.staging === "parallel") {
    effectiveQ = scaled.q.map(q => q * 2);
  } else if (currentConfig.staging === "series") {
    effectiveH = scaled.h.map(h => h * 2);
  }

  let pumpInterp, effInterp, npshInterp;
  try {
    pumpInterp = new PchipInterpolator(effectiveQ, effectiveH);
    effInterp = new PchipInterpolator(effectiveQ, scaled.eff);
    npshInterp = new PchipInterpolator(effectiveQ, scaled.npshr);
  } catch (err) {
    setSolverNotice(isEn() ? `<strong>CATALOG CURVE ERROR:</strong> ${err.message} Check the «Catalog curve» tab for duplicate flow values.` : `<strong>ERROR EN CURVA DE CATÁLOGO:</strong> ${err.message} Verifique en la sección «Curva de catálogo» que no existan caudales repetidos.`);
    clearOutputsOnError(err.message);
    return;
  }

  const qCatalogMin = Math.min(...effectiveQ);
  const qCatalogMax = Math.max(...effectiveQ);
  const bep = HydraulicsEngine.findBEP(effInterp, qCatalogMin, qCatalogMax);

  const deltaPBar = currentConfig.discharge.pDischargeBarAbs - currentConfig.suction.pSurfaceBarAbs;
  const deltaPPa = deltaPBar * 100000;
  const hStaticP = deltaPPa / (fluid.density * HydraulicsEngine.G);
  const deltaZ = currentConfig.discharge.dischargeLevelM - currentConfig.suction.liquidLevelM;
  const totalStaticHead = hStaticP + deltaZ;

  const suctParams = {
    lengthM: currentConfig.suction.lengthM,
    diameterM: currentConfig.suction.diameterMm / 1000,
    roughnessM: currentConfig.suction.roughnessMm / 1000,
    sumK: currentConfig.suction.sumK
  };
  const dischParams = {
    lengthM: currentConfig.discharge.lengthM,
    diameterM: currentConfig.discharge.diameterMm / 1000,
    roughnessM: currentConfig.discharge.roughnessMm / 1000,
    sumK: currentConfig.discharge.sumK
  };

  const systemEvalFn = (q) => HydraulicsEngine.systemHead(q, totalStaticHead, suctParams, dischParams, fluid, 0);

  const qMaxSearch = qCatalogMax * 1.2;
  const solverRes = HydraulicsEngine.solveOperatingPoint(pumpInterp, systemEvalFn, 0, qMaxSearch);

  const opMetrics = updateResultsDOM(
    solverRes, pumpInterp, effInterp, npshInterp, fluid,
    suctParams, dischParams, totalStaticHead, bep, qCatalogMax
  );

  updateCharts(
    effectiveQ, effectiveH, scaled.npshr,
    pumpInterp, effInterp, npshInterp,
    systemEvalFn, opMetrics, fluid, suctParams, bep
  );
}

function clearOutputsOnError(reason) {
  const dashIds = [
    'op-q', 'op-h', 'op-eff', 'op-power', 'op-electrical', 'op-hydraulic',
    'res-delta-npsh', 'res-delta-npsh-tab', 'res-npsha', 'res-npshr', 'res-npsh-ratio',
    'res-spec-energy', 'op-annual-cost', 'op-annual-kwh', 'v-suct', 'v-disch',
    'res-h-static', 'res-h-friction', 'npsh-term-pabs', 'npsh-term-pv',
    'npsh-term-z', 'npsh-term-hf-pipe', 'npsh-term-hf-minor', 'npsh-term-total'
  ];
  dashIds.forEach(id => setText(id, '--'));
  setText('res-bep-region', isEn() ? 'BEP ratio: --' : 'Relación BEP: --');
  setText('op-h-split', isEn() ? 'Static / friction: --' : 'Estática / fricción: --');
  setText('res-bep-point', isEn() ? 'Curve BEP: --' : 'BEP curva: --');
  setText('op-electrical-sub', isEn() ? 'Electrical: --' : 'Eléctrica: --');
  setText('op-npsh-pair', 'NPSHa / NPSHr: --');
  setText('op-npsh-ratio-sub', isEn() ? 'Ratio: --' : 'Relación: --');
  setText('op-hydraulic-sub', isEn() ? 'Hydraulic power: --' : 'Potencia hidráulica: --');
  setText('npsh-audit-status', isEn() ? 'NO OPERATION' : 'SIN OPERACIÓN');

  const badge = document.getElementById('npsh-status-badge');
  if (badge) {
    badge.className = 'status-tag status-danger';
    badge.textContent = isEn() ? 'NO FLOW' : 'SIN FLUJO';
  }
  const diagEl = document.getElementById('diag-msg');
  if (diagEl) {
    diagEl.innerHTML = `<li><strong>[${isEn() ? 'NO FLOW' : 'SIN FLUJO'}]</strong> ${reason}</li>`;
  }
  lastAnalysis = { solved: false, reason };
}

function updateResultsDOM(
  solverRes, pumpInterp, effInterp, npshInterp, fluid,
  suctParams, dischParams, staticHead, bep, qCatalogMax
) {
  if (bep) {
    setText('res-bep-point', `BEP: ${bep.q_bep.toFixed(1)} m³/h (${bep.eff_bep.toFixed(1)} %)`);
  } else {
    setText('res-bep-point', isEn() ? 'Curve BEP: N/A' : 'BEP curva: N/D');
  }

  if (!solverRes.solved) {
    const noIntReason = isEn() ? (solverRes.q === 0 ? 'Pump shutoff head at zero flow is lower than the system static head. No flow.' : 'No operating intersection found within the admissible flow range.') : solverRes.reason;
    setSolverNotice(`<strong>${isEn() ? 'NO INTERSECTION:' : 'SIN INTERSECCIÓN:'}</strong> ${noIntReason}`);
    clearOutputsOnError(noIntReason);
    setText('res-h-static', `${staticHead.toFixed(2)} m`);
    return null;
  }

  const q = solverRes.q_op;
  const h = solverRes.h_op;
  const eff = Math.max(0, effInterp.evaluate(q));
  const npshr = Math.max(0, npshInterp.evaluate(q));
  const extrapolated = q > qCatalogMax;

  if (extrapolated) {
    const pctOver = ((q - qCatalogMax) / qCatalogMax) * 100;
    setSolverNotice(
      isEn() ? `<strong>EXTRAPOLATION WARNING:</strong> Calculated flow (${q.toFixed(1)} m³/h) exceeds the maximum catalog curve flow (${qCatalogMax.toFixed(1)} m³/h) by ${pctOver.toFixed(1)}%. Verify manufacturer data before using this operating point.` : `<strong>ADVERTENCIA DE EXTRAPOLACIÓN:</strong> El caudal calculado (${q.toFixed(1)} m³/h) supera en ${pctOver.toFixed(1)} % el máximo caudal de la curva de catálogo (${qCatalogMax.toFixed(1)} m³/h). Verifique los datos reales del fabricante antes de utilizar este punto.`
    );
  } else {
    setSolverNotice('');
  }

  const q_m3s = q / 3600;
  const vSuct = q_m3s / ((Math.PI * Math.pow(suctParams.diameterM, 2)) / 4);
  const vDisch = q_m3s / ((Math.PI * Math.pow(dischParams.diameterM, 2)) / 4);

  const suctLoss = HydraulicsEngine.pipeFrictionLoss(q, suctParams.lengthM, suctParams.diameterM, suctParams.roughnessM, fluid);
  const suctMinor = HydraulicsEngine.minorLosses(q, suctParams.diameterM, suctParams.sumK);
  const hfSuctionPipe = suctLoss.hf || 0;
  const hfSuction = hfSuctionPipe + suctMinor;

  const npshBreak = HydraulicsEngine.calculateNPSHaBreakdown(
    currentConfig.suction.pSurfaceBarAbs,
    currentConfig.suction.liquidLevelM,
    hfSuction,
    fluid
  );
  const npsha = npshBreak.npsha;
  const deltaNpsh = npsha - npshr;
  const npshRatio = npshr > 0 ? npsha / npshr : Infinity;
  const hFrictionTotal = Math.max(0, h - staticHead);

  const power = HydraulicsEngine.calculatePower(q, h, eff, fluid, currentConfig.energy.motorEffPct / 100);
  const lcc = HydraulicsEngine.calculateLCC(power.p_electrical_kw, currentConfig.energy.hoursPerYear, currentConfig.energy.tariffUsdPerKwh);

  // Clasificación BEP / POR (70–120% BEP según ANSI/HI 9.6.3)
  let bepPct = null;
  let regionLabel = 'N/D';
  if (bep && bep.q_bep > 0) {
    bepPct = (q / bep.q_bep) * 100;
    if (bepPct >= 70 && bepPct <= 120) regionLabel = 'POR';
    else if (bepPct >= 50 && bepPct <= 130) regionLabel = 'AOR';
    else regionLabel = isEn() ? 'Out of range' : 'Fuera de rango';
  }

  // Resumen superior
  setText('op-q', `${q.toFixed(1)} m³/h`);
  setText('op-h', `${h.toFixed(1)} m`);
  setText('op-eff', `${eff.toFixed(1)} %`);
  setText('op-power', `${power.p_shaft_kw.toFixed(2)} kW`);
  setText('op-hydraulic', `${power.p_hydraulic_kw.toFixed(2)} kW`);
  setText('op-electrical', `${power.p_electrical_kw.toFixed(2)} kW`);

  setText('res-bep-region', bepPct !== null ? `${bepPct.toFixed(0)} % BEP (${regionLabel})` : (isEn() ? 'BEP ratio: N/A' : 'Relación BEP: N/D'));
  setText('op-h-split', isEn() ? `Static ${staticHead.toFixed(1)} m · Friction ${hFrictionTotal.toFixed(1)} m` : `Estática ${staticHead.toFixed(1)} m · Fricción ${hFrictionTotal.toFixed(1)} m`);
  setText('op-electrical-sub', isEn() ? `Electrical: ${power.p_electrical_kw.toFixed(2)} kW` : `Eléctrica: ${power.p_electrical_kw.toFixed(2)} kW`);
  setText('op-hydraulic-sub', isEn() ? `Hydraulic: ${power.p_hydraulic_kw.toFixed(2)} kW` : `Hidráulica: ${power.p_hydraulic_kw.toFixed(2)} kW`);

  setText('res-npsha', `${npsha.toFixed(2)} m`);
  setText('res-npshr', `${npshr.toFixed(2)} m`);
  setText('res-delta-npsh', `${deltaNpsh >= 0 ? '+' : ''}${deltaNpsh.toFixed(2)} m`);
  setText('res-delta-npsh-tab', `${deltaNpsh >= 0 ? '+' : ''}${deltaNpsh.toFixed(2)} m`);
  setText('res-npsh-ratio', Number.isFinite(npshRatio) ? `${npshRatio.toFixed(2)}` : '∞');
  setText('op-npsh-pair', `NPSHa ${npsha.toFixed(2)} m / NPSHr ${npshr.toFixed(2)} m`);
  setText('op-npsh-ratio-sub', Number.isFinite(npshRatio) ? (isEn() ? `Ratio NPSHa/NPSHr: ${npshRatio.toFixed(2)}` : `Relación NPSHa/NPSHr: ${npshRatio.toFixed(2)}`) : (isEn() ? 'Ratio: ∞' : 'Relación: ∞'));

  // Desglose término a término de NPSHa
  setText('npsh-term-pabs', `+${npshBreak.head_abs_m.toFixed(2)} m`);
  setText('npsh-term-pv', `−${npshBreak.head_vapor_m.toFixed(2)} m`);
  setText('npsh-term-z', `${npshBreak.head_elevation_m >= 0 ? '+' : '−'}${Math.abs(npshBreak.head_elevation_m).toFixed(2)} m`);
  setText('npsh-term-hf-pipe', `−${hfSuctionPipe.toFixed(2)} m`);
  setText('npsh-term-hf-minor', `−${suctMinor.toFixed(2)} m`);
  setText('npsh-term-total', `${npsha.toFixed(2)} m`);

  // Estado NPSH sobrio
  const badge = document.getElementById('npsh-status-badge');
  let npshStatusText = isEn() ? 'SAFE' : 'SEGURO';
  let statusClass = 'status-tag status-ok';
  if (deltaNpsh >= 1.0 && npshRatio >= 1.2) {
    npshStatusText = isEn() ? 'SAFE' : 'SEGURO';
    statusClass = 'status-tag status-ok';
  } else if (deltaNpsh >= 0.3 && npshRatio >= 1.05) {
    npshStatusText = 'MARGINAL';
    statusClass = 'status-tag status-warn';
  } else {
    npshStatusText = isEn() ? 'DANGER: CAVITATION' : 'PELIGRO: CAVITACIÓN';
    statusClass = 'status-tag status-danger';
  }
  if (badge) {
    badge.className = statusClass;
    badge.textContent = npshStatusText;
  }
  setText('npsh-audit-status', npshStatusText);

  // Costos y velocidades
  setText('op-annual-kwh', isEn() ? `${Math.round(lcc.annual_kwh).toLocaleString('en-US')} kWh/yr` : `${Math.round(lcc.annual_kwh).toLocaleString('es-AR')} kWh/año`);
  setText('op-annual-cost', isEn() ? `USD ${Math.round(lcc.annual_cost_usd).toLocaleString('en-US')}/yr` : `USD ${Math.round(lcc.annual_cost_usd).toLocaleString('es-AR')}/año`);
  setText('res-spec-energy', q > 0 ? `${(power.p_electrical_kw / q).toFixed(3)} kWh/m³` : '--');
  setText('v-suct', `${vSuct.toFixed(2)} m/s`);
  setText('v-disch', `${vDisch.toFixed(2)} m/s`);
  setText('res-h-static', `${staticHead.toFixed(2)} m`);
  setText('res-h-friction', `${hFrictionTotal.toFixed(2)} m`);

  // Diagnóstico técnico (texto limpio sin emojis)
  const diagItems = [];
  if (vSuct > 2.0) {
    diagItems.push(isEn() ? `<li><strong>[WARNING]</strong> High suction velocity (${vSuct.toFixed(2)} m/s &gt; 2.0 m/s recommended practice). Consider increasing suction pipe diameter to reduce head loss and cavitation risk.</li>` : `<li><strong>[AVISO]</strong> Velocidad elevada en aspiración (${vSuct.toFixed(2)} m/s &gt; 2.0 m/s de práctica recomendada). Evalúe aumentar el diámetro de succión para reducir pérdidas y riesgo de cavitación.</li>`);
  }
  if (vDisch > 3.5) {
    diagItems.push(isEn() ? `<li><strong>[WARNING]</strong> High discharge velocity (${vDisch.toFixed(2)} m/s &gt; 3.5 m/s). Increases friction losses and hydraulic transient severity.</li>` : `<li><strong>[AVISO]</strong> Velocidad elevada en impulsión (${vDisch.toFixed(2)} m/s &gt; 3.5 m/s). Incrementa pérdidas por fricción y severidad de transitorios hidráulicos.</li>`);
  }
  if (deltaNpsh < 0.3 || npshRatio < 1.05) {
    diagItems.push(isEn() ? `<li><strong>[CRITICAL]</strong> Insufficient NPSH margin (ΔNPSH = ${deltaNpsh.toFixed(2)} m, ratio ${npshRatio.toFixed(2)}). Direct cavitation risk: raise suction head, lower temperature, or reduce suction losses.</li>` : `<li><strong>[CRÍTICO]</strong> Margen NPSH insuficiente (ΔNPSH = ${deltaNpsh.toFixed(2)} m, relación ${npshRatio.toFixed(2)}). Riesgo directo de cavitación: eleve carga en aspiración, baje temperatura o reduzca pérdidas en succión.</li>`);
  } else if (deltaNpsh < 1.0 || npshRatio < 1.2) {
    diagItems.push(isEn() ? `<li><strong>[WARNING]</strong> Marginal NPSH margin (ΔNPSH = ${deltaNpsh.toFixed(2)} m, ratio ${npshRatio.toFixed(2)}). Recommended margin ≥ 1.0 m and ratio ≥ 1.20 per general criteria.</li>` : `<li><strong>[AVISO]</strong> Margen NPSH marginal (ΔNPSH = ${deltaNpsh.toFixed(2)} m, relación ${npshRatio.toFixed(2)}). Se recomienda margen ≥ 1.0 m y relación ≥ 1.20 según criterio general.</li>`);
  }
  if (bepPct !== null && (bepPct < 70 || bepPct > 120)) {
    diagItems.push(isEn() ? `<li><strong>[WARNING]</strong> Operating outside the preferred operating region POR 70–120% BEP (current: ${bepPct.toFixed(0)}% BEP, η = ${eff.toFixed(1)}%). Consider VFD speed adjustment or impeller trimming.</li>` : `<li><strong>[AVISO]</strong> Operación fuera de la región preferida POR 70–120 % del BEP (actual: ${bepPct.toFixed(0)} % BEP, η = ${eff.toFixed(1)} %). Evalúe ajuste de velocidad (VFD) o recorte de impulsor.</li>`);
  } else if (eff < 60) {
    diagItems.push(isEn() ? `<li><strong>[INFO]</strong> Low hydraulic efficiency (${eff.toFixed(1)}%). Verify pump match to the system curve.</li>` : `<li><strong>[INFO]</strong> Rendimiento hidráulico reducido (${eff.toFixed(1)} %). Verifique adecuación de la bomba a la curva del sistema.</li>`);
  }
  if (currentConfig.diamRatio < 0.85) {
    diagItems.push(isEn() ? `<li><strong>[INFO]</strong> Large impeller trim (${Math.round(currentConfig.diamRatio * 100)}%). Diameter affinity laws lose accuracy below 85–90%.</li>` : `<li><strong>[INFO]</strong> Recorte de impulsor pronunciado (${Math.round(currentConfig.diamRatio * 100)} %). Las leyes de afinidad por diámetro pierden precisión por debajo de 85–90 %.</li>`);
  }
  if (diagItems.length === 0) {
    diagItems.push(isEn() ? '<li><strong>[OK]</strong> Operating point meets typical pipe velocities, reference NPSH margin, and preferred operating region.</li>' : '<li><strong>[OK]</strong> El punto operativo cumple velocidades habituales de cañería, margen NPSH de referencia y región preferida de rendimiento.</li>');
  }

  const diagEl = document.getElementById('diag-msg');
  if (diagEl) diagEl.innerHTML = diagItems.join('');

  lastAnalysis = {
    solved: true,
    extrapolated,
    operating_point: {
      q_m3h: Number(q.toFixed(3)),
      h_m: Number(h.toFixed(3)),
      h_static_m: Number(staticHead.toFixed(3)),
      h_friction_m: Number(hFrictionTotal.toFixed(3)),
      efficiency_pct: Number(eff.toFixed(2)),
      bep_q_m3h: bep ? Number(bep.q_bep.toFixed(2)) : null,
      bep_pct: bepPct !== null ? Number(bepPct.toFixed(1)) : null,
      region: regionLabel,
      p_hydraulic_kw: power.p_hydraulic_kw,
      p_shaft_kw: power.p_shaft_kw,
      p_electrical_kw: power.p_electrical_kw,
      npsha_m: Number(npsha.toFixed(3)),
      npshr_m: Number(npshr.toFixed(3)),
      delta_npsh_m: Number(deltaNpsh.toFixed(3)),
      npsh_ratio: Number.isFinite(npshRatio) ? Number(npshRatio.toFixed(3)) : null,
      npsh_status: npshStatusText,
      v_suction_ms: Number(vSuct.toFixed(3)),
      v_discharge_ms: Number(vDisch.toFixed(3)),
      annual_kwh: lcc.annual_kwh,
      annual_cost_usd: lcc.annual_cost_usd
    }
  };

  return { q, h, eff, npsha, npshr };
}

function updateCharts(
  effectiveQ, effectiveH, scaledNpshr,
  pumpInterp, effInterp, npshInterp,
  systemEvalFn, opMetrics, fluid, suctParams, bep
) {
  const qCatalogMax = Math.max(...effectiveQ);
  const qPlotMax = Math.max(qCatalogMax * 1.12, opMetrics ? opMetrics.q * 1.08 : qCatalogMax * 1.12);
  const samples = 90;
  const step = qPlotMax / samples;

  const pumpCurve = [];
  const pumpCurveExtrap = [];
  const sysCurve = [];
  const effCurve = [];
  const npshaCurve = [];
  const npshrCurve = [];

  const evalNpshaAtQ = (q) => {
    const suctLoss = HydraulicsEngine.pipeFrictionLoss(q, suctParams.lengthM, suctParams.diameterM, suctParams.roughnessM, fluid);
    const suctMinor = HydraulicsEngine.minorLosses(q, suctParams.diameterM, suctParams.sumK);
    return HydraulicsEngine.calculateNPSHa(
      currentConfig.suction.pSurfaceBarAbs,
      currentConfig.suction.liquidLevelM,
      (suctLoss.hf || 0) + suctMinor,
      fluid
    );
  };

  for (let i = 0; i <= samples; i++) {
    const q = i * step;
    const hP = Math.max(0, pumpInterp.evaluate(q));
    const hS = Math.max(0, systemEvalFn(q));
    const eff = Math.max(0, Math.min(100, effInterp.evaluate(q)));
    const nr = Math.max(0, npshInterp.evaluate(q));
    const na = evalNpshaAtQ(q);

    if (q <= qCatalogMax + 1e-6) {
      pumpCurve.push({ x: q, y: hP });
    }
    if (q >= qCatalogMax - step) {
      pumpCurveExtrap.push({ x: q, y: hP });
    }
    sysCurve.push({ x: q, y: hS });
    effCurve.push({ x: q, y: eff });
    npshaCurve.push({ x: q, y: na });
    npshrCurve.push({ x: q, y: nr });
  }

  const rawNodes = effectiveQ.map((q, idx) => ({ x: q, y: effectiveH[idx] }));
  const rawNpshrNodes = effectiveQ.map((q, idx) => ({ x: q, y: scaledNpshr[idx] }));

  renderMainCurveSvg(
    document.getElementById('main-curve-svg'),
    document.getElementById('main-chart-readout'),
    {
      lang: currentLang,
      qMax: qPlotMax,
      qCatalogMax,
      pumpCurve,
      pumpCurveExtrap,
      rawNodes,
      sysCurve,
      effCurve,
      opPoint: opMetrics,
      bep,
      evalAtQ: (q) => ({
        hPump: Math.max(0, pumpInterp.evaluate(q)),
        hSys: Math.max(0, systemEvalFn(q)),
        eff: Math.max(0, Math.min(100, effInterp.evaluate(q)))
      })
    }
  );

  renderNpshCurveSvg(
    document.getElementById('npsh-curve-svg'),
    document.getElementById('npsh-chart-readout'),
    {
      lang: currentLang,
      qMax: qPlotMax,
      npshaCurve,
      npshrCurve,
      rawNpshrNodes,
      opPoint: opMetrics,
      evalAtQ: (q) => ({
        npsha: evalNpshaAtQ(q),
        npshr: Math.max(0, npshInterp.evaluate(q))
      })
    }
  );
}

function exportJsonProject() {
  const payload = {
    schema: "pump-system-analyzer-manifest-v1",
    generated_at: new Date().toISOString(),
    inputs: currentConfig,
    results: lastAnalysis
  };
  const jsonStr = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pump_analysis_${currentConfig.pumpName.replace(/[^a-zA-Z0-9_-]+/g, '_')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportCsvData() {
  let csv = "Caudal_m3h,Altura_Bomba_m,Rendimiento_pct,Potencia_kW,NPSHr_m\n";
  currentConfig.points.forEach(p => {
    csv += `${p.q},${p.h},${p.eff},${p.power},${p.npsh}\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = "curva_bomba.csv";
  a.click();
  URL.revokeObjectURL(url);
}
