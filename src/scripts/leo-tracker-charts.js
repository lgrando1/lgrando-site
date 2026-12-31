import * as echarts from 'echarts/core';
import { BarChart, LineChart } from 'echarts/charts';
import {
  AxisPointerComponent,
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  TooltipComponent,
} from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

echarts.use([
  LineChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  MarkAreaComponent,
  MarkLineComponent,
  AxisPointerComponent,
  SVGRenderer,
]);

const PALETTE = {
  paper: '#F4EFE6',
  card: '#EAE2D3',
  ink: '#23201C',
  muted: '#5C544B',
  line: '#CFC5B4',
  pen: '#2B4C65',
  terracotta: '#9E3F24',
};

const FONT_MONO = "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

const fmt1 = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const fmt2 = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const fmt0 = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0,
});

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatShortDate(iso) {
  if (!iso || iso.length < 10) return '';
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

function formatFullDate(iso) {
  if (!iso || iso.length < 10) return '';
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

function makeWeekLabel(week) {
  return `${week.week_label}\n${formatShortDate(week.week_start)}`;
}

function formatSigned(val, formatter, unit = '') {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  if (val === 0) return `0${unit ? ` ${unit}` : ''}`;
  const sign = val > 0 ? '+' : '−';
  return `${sign}${formatter.format(Math.abs(val))}${unit ? ` ${unit}` : ''}`;
}

function baseTooltipConfig(formatter) {
  return {
    trigger: 'axis',
    confine: true,
    backgroundColor: PALETTE.paper,
    borderColor: PALETTE.line,
    borderWidth: 1,
    padding: [8, 10],
    extraCssText: 'border-radius: 0; box-shadow: none;',
    textStyle: {
      color: PALETTE.ink,
      fontFamily: FONT_MONO,
      fontSize: 11,
      lineHeight: 17,
    },
    axisPointer: {
      type: 'line',
      lineStyle: {
        color: PALETTE.muted,
        width: 1,
        type: 'dashed',
      },
    },
    formatter,
  };
}

function baseLegendConfig(data) {
  return {
    type: 'scroll',
    top: 4,
    left: 4,
    right: 4,
    itemWidth: 14,
    itemHeight: 8,
    itemGap: 14,
    icon: 'rect',
    pageIconColor: PALETTE.ink,
    pageIconInactiveColor: PALETTE.line,
    pageTextStyle: {
      color: PALETTE.muted,
      fontFamily: FONT_MONO,
      fontSize: 10,
    },
    textStyle: {
      color: PALETTE.ink,
      fontFamily: FONT_MONO,
      fontSize: 10,
    },
    data,
  };
}

function baseXAxis(labels, showLabels = true) {
  return {
    type: 'category',
    data: labels,
    boundaryGap: true,
    axisLine: { lineStyle: { color: PALETTE.line, width: 1 } },
    axisTick: { show: showLabels, lineStyle: { color: PALETTE.line } },
    axisLabel: {
      show: showLabels,
      hideOverlap: true,
      interval: 'auto',
      alignMinLabel: 'left',
      alignMaxLabel: 'right',
      color: PALETTE.muted,
      fontFamily: FONT_MONO,
      fontSize: 10,
      lineHeight: 13,
      margin: 10,
    },
    splitLine: { show: false },
  };
}

function baseYAxis(name, opts = {}) {
  return {
    type: 'value',
    name,
    nameLocation: 'end',
    nameGap: 10,
    nameTextStyle: {
      color: PALETTE.muted,
      fontFamily: FONT_MONO,
      fontSize: 10,
      align: opts.position === 'right' ? 'right' : 'left',
      padding: opts.position === 'right' ? [0, 0, 0, 0] : [0, 0, 0, 0],
    },
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      color: PALETTE.muted,
      fontFamily: FONT_MONO,
      fontSize: 10,
    },
    splitLine: {
      show: opts.showGrid !== false,
      lineStyle: {
        color: PALETTE.line,
        width: 1,
        type: 'solid',
        opacity: 0.65,
      },
    },
    ...opts,
  };
}

function baseDataZoom(xAxisIndex = [0]) {
  return [
    {
      type: 'slider',
      xAxisIndex,
      height: 24,
      bottom: 8,
      left: 36,
      right: 36,
      borderColor: PALETTE.line,
      backgroundColor: PALETTE.card,
      fillerColor: 'rgba(43, 76, 101, 0.16)',
      dataBackground: {
        lineStyle: { color: PALETTE.muted, width: 1, opacity: 0.45 },
        areaStyle: { color: PALETTE.line, opacity: 0.25 },
      },
      selectedDataBackground: {
        lineStyle: { color: PALETTE.pen, width: 1 },
        areaStyle: { color: PALETTE.pen, opacity: 0.15 },
      },
      handleSize: '100%',
      handleStyle: {
        color: PALETTE.paper,
        borderColor: PALETTE.pen,
        borderWidth: 1,
      },
      moveHandleSize: 4,
      moveHandleStyle: {
        color: PALETTE.pen,
      },
      brushSelect: false,
      textStyle: {
        color: PALETTE.muted,
        fontFamily: FONT_MONO,
        fontSize: 9,
      },
    },
    {
      type: 'inside',
      xAxisIndex,
      zoomOnMouseWheel: false,
      moveOnMouseWheel: false,
      moveOnMouseMove: false,
      preventDefaultMouseMove: false,
    },
  ];
}

function partialMarkLine(weeks) {
  const last = weeks[weeks.length - 1];
  if (!last || !last.is_partial) return undefined;
  return {
    silent: true,
    symbol: ['none', 'none'],
    lineStyle: {
      color: PALETTE.terracotta,
      width: 1,
      type: 'dashed',
    },
    label: {
      show: true,
      position: 'insideEndTop',
      formatter: 'parcial',
      color: PALETTE.terracotta,
      fontFamily: FONT_MONO,
      fontSize: 9,
      backgroundColor: PALETTE.paper,
      padding: [1, 3],
    },
    data: [{ xAxis: weeks.length - 1 }],
  };
}

function buildBodyOption(weeks) {
  const labels = weeks.map(makeWeekLabel);
  const weightData = weeks.map((w) => {
    const val = w.anthropometry.weight_kg;
    if (val === null || val === undefined) return null;
    if (w.is_partial) {
      return {
        value: val,
        symbol: 'emptyCircle',
        symbolSize: 8,
        itemStyle: { color: PALETTE.paper, borderColor: PALETTE.ink, borderWidth: 2 },
      };
    }
    return val;
  });

  const waistData = weeks.map((w) => {
    const val = w.anthropometry.waist_cm;
    if (val === null || val === undefined) return null;
    return {
      value: val,
      symbol: w.anthropometry.waist_measured ? 'rect' : 'emptyCircle',
      symbolSize: w.anthropometry.waist_measured ? 6 : 4,
    };
  });

  return {
    animation: false,
    backgroundColor: 'transparent',
    legend: baseLegendConfig(['Peso Médio (kg)', 'Cintura (cm)']),
    tooltip: baseTooltipConfig((params) => {
      const idx = params?.[0]?.dataIndex;
      const w = weeks[idx];
      if (!w) return '';
      const a = w.anthropometry;
      const lines = [
        `<strong>${escapeHtml(w.week_label)}</strong> · ${formatFullDate(w.week_start)} a ${formatShortDate(w.week_end)}${
          w.is_partial ? ` <span style="color:${PALETTE.terracotta}">[parcial: ${w.days_elapsed}/7d]</span>` : ''
        }`,
        `Peso médio: <strong>${a.weight_kg !== null ? `${fmt2.format(a.weight_kg)} kg` : '—'}</strong>${
          a.weight_samples > 0 ? ` (${a.weight_samples} pesagens)` : ''
        }`,
        `DP semanal: ${a.weight_std_kg !== null ? `± ${fmt2.format(a.weight_std_kg)} kg` : '—'}`,
        `Delta semanal: ${formatSigned(a.weight_delta_kg, fmt2, 'kg')}`,
        `Cintura: <strong>${a.waist_cm !== null ? `${fmt1.format(a.waist_cm)} cm` : '—'}</strong>${
          a.waist_cm !== null ? (a.waist_measured ? ' (medido)' : ' (interpolado)') : ' (sem medição na semana)'
        }`,
      ];
      return lines.join('<br/>');
    }),
    grid: {
      containLabel: true,
      left: 8,
      right: 8,
      top: 56,
      bottom: 62,
    },
    xAxis: baseXAxis(labels, true),
    yAxis: [
      baseYAxis('kg', {
        position: 'left',
        scale: true,
        min: (v) => Math.floor(v.min - 2),
        max: (v) => Math.ceil(v.max + 2),
      }),
      baseYAxis('cm', {
        position: 'right',
        scale: true,
        showGrid: false,
        min: (v) => Math.floor(v.min - 2),
        max: (v) => Math.ceil(v.max + 2),
      }),
    ],
    dataZoom: baseDataZoom([0]),
    series: [
      {
        name: 'Peso Médio (kg)',
        type: 'line',
        yAxisIndex: 0,
        data: weightData,
        connectNulls: true,
        smooth: false,
        symbol: 'circle',
        symbolSize: 4,
        itemStyle: { color: PALETTE.ink },
        lineStyle: { color: PALETTE.ink, width: 2.2 },
        markLine: partialMarkLine(weeks),
      },
      {
        name: 'Cintura (cm)',
        type: 'line',
        yAxisIndex: 1,
        data: waistData,
        connectNulls: false,
        smooth: false,
        itemStyle: { color: PALETTE.terracotta },
        lineStyle: { color: PALETTE.terracotta, width: 1.8, type: 'dashed' },
      },
    ],
  };
}

function buildDietOption(weeks) {
  const labels = weeks.map(makeWeekLabel);
  const proteinData = weeks.map((w) => w.nutrition.protein_g_day);
  const carbsData = weeks.map((w) => w.nutrition.carbs_g_day);
  const kcalData = weeks.map((w) => w.nutrition.kcal_day);

  return {
    animation: false,
    backgroundColor: 'transparent',
    legend: baseLegendConfig(['Proteína (g/d)', 'Carboidratos (g/d)', 'Energia (kcal/d)']),
    tooltip: baseTooltipConfig((params) => {
      const idx = params?.[0]?.dataIndex;
      const w = weeks[idx];
      if (!w) return '';
      const n = w.nutrition;
      const denomText = w.is_partial
        ? `${n.days_logged} de ${w.days_elapsed} dias decorridos`
        : `${n.days_logged}/7 dias registrados`;
      const lines = [
        `<strong>${escapeHtml(w.week_label)}</strong> · ${formatFullDate(w.week_start)}${
          w.is_partial ? ` <span style="color:${PALETTE.terracotta}">[parcial]</span>` : ''
        }`,
        `Energia: <strong>${n.kcal_day !== null ? `${fmt0.format(n.kcal_day)} kcal/d` : '—'}</strong>`,
        `Proteína: <strong>${n.protein_g_day !== null ? `${fmt1.format(n.protein_g_day)} g/d` : '—'}</strong>${
          n.protein_g_per_kg !== null ? ` (${fmt2.format(n.protein_g_per_kg)} g/kg)` : ''
        }`,
        `Carboidratos: ${n.carbs_g_day !== null ? `${fmt1.format(n.carbs_g_day)} g/d` : '—'}`,
        `Gordura: ${n.fat_g_day !== null ? `${fmt1.format(n.fat_g_day)} g/d` : '—'}`,
        `Base média: ${denomText}`,
      ];
      return lines.join('<br/>');
    }),
    grid: {
      containLabel: true,
      left: 8,
      right: 8,
      top: 56,
      bottom: 62,
    },
    xAxis: baseXAxis(labels, true),
    yAxis: [
      baseYAxis('g/d', { position: 'left', min: 0 }),
      baseYAxis('kcal', { position: 'right', min: 0, showGrid: false }),
    ],
    dataZoom: baseDataZoom([0]),
    series: [
      {
        name: 'Proteína (g/d)',
        type: 'bar',
        stack: 'macros',
        yAxisIndex: 0,
        barMaxWidth: 16,
        itemStyle: { color: PALETTE.pen, borderRadius: 0 },
        data: proteinData,
      },
      {
        name: 'Carboidratos (g/d)',
        type: 'bar',
        stack: 'macros',
        yAxisIndex: 0,
        barMaxWidth: 16,
        itemStyle: { color: PALETTE.muted, opacity: 0.52, borderRadius: 0 },
        data: carbsData,
      },
      {
        name: 'Energia (kcal/d)',
        type: 'line',
        yAxisIndex: 1,
        smooth: false,
        symbol: 'circle',
        symbolSize: 4,
        itemStyle: { color: PALETTE.terracotta },
        lineStyle: { color: PALETTE.terracotta, width: 2 },
        markLine: partialMarkLine(weeks),
        data: kcalData,
      },
    ],
  };
}

function buildPmcOption(cyclingWeeks) {
  const labels = cyclingWeeks.map(makeWeekLabel);
  const tssData = cyclingWeeks.map((w) => w.cycling.tss);
  const ctlData = cyclingWeeks.map((w) => w.cycling.ctl);
  const atlData = cyclingWeeks.map((w) => w.cycling.atl);
  const tsbData = cyclingWeeks.map((w) => {
    const val = w.cycling.tsb;
    if (val === null || val === undefined) return null;
    return {
      value: val,
      itemStyle: {
        color: val >= 0 ? PALETTE.pen : PALETTE.terracotta,
        borderRadius: 0,
      },
    };
  });

  return {
    animation: false,
    backgroundColor: 'transparent',
    axisPointer: {
      link: [{ xAxisIndex: 'all' }],
    },
    legend: baseLegendConfig([
      'TSS Semanal',
      'Fitness (CTL)',
      'Fadiga Aguda (ATL)',
      'Prontidão (TSB)',
    ]),
    tooltip: baseTooltipConfig((params) => {
      const idx = params?.[0]?.dataIndex;
      const w = cyclingWeeks[idx];
      if (!w) return '';
      const c = w.cycling;
      const lines = [
        `<strong>${escapeHtml(w.week_label)}</strong> · ${formatFullDate(w.week_start)}${
          w.is_partial ? ` <span style="color:${PALETTE.terracotta}">[parcial: ${w.days_elapsed}/7d]</span>` : ''
        }`,
        `TSS semanal: <strong>${c.tss !== null ? fmt0.format(c.tss) : '—'}</strong> (${c.rides_count} ${c.rides_count === 1 ? 'pedal' : 'pedais'})`,
        `Fitness (CTL): <strong>${c.ctl !== null ? fmt1.format(c.ctl) : '—'}</strong>`,
        `Fadiga (ATL): <strong>${c.atl !== null ? fmt1.format(c.atl) : '—'}</strong>`,
        `Prontidão (TSB): <strong>${formatSigned(c.tsb, fmt1)}</strong>`,
      ];
      return lines.join('<br/>');
    }),
    grid: [
      {
        containLabel: true,
        left: 8,
        right: 8,
        top: 56,
        height: '46%',
      },
      {
        containLabel: true,
        left: 8,
        right: 8,
        top: '65%',
        bottom: 62,
      },
    ],
    xAxis: [
      { ...baseXAxis(labels, false), gridIndex: 0 },
      { ...baseXAxis(labels, true), gridIndex: 1 },
    ],
    yAxis: [
      baseYAxis('TSS', { gridIndex: 0, position: 'left', min: 0 }),
      baseYAxis('CTL/ATL', { gridIndex: 0, position: 'right', min: 0, showGrid: false }),
      baseYAxis('TSB · Zona ideal (−10 a +5)', {
        gridIndex: 1,
        position: 'left',
        splitNumber: 3,
        minInterval: 10,
      }),
    ],
    dataZoom: baseDataZoom([0, 1]),
    series: [
      {
        name: 'TSS Semanal',
        type: 'bar',
        xAxisIndex: 0,
        yAxisIndex: 0,
        barMaxWidth: 16,
        itemStyle: {
          color: PALETTE.line,
          borderColor: PALETTE.muted,
          borderWidth: 1,
          borderRadius: 0,
        },
        data: tssData,
      },
      {
        name: 'Fitness (CTL)',
        type: 'line',
        xAxisIndex: 0,
        yAxisIndex: 1,
        smooth: false,
        symbol: 'none',
        itemStyle: { color: PALETTE.pen },
        lineStyle: { color: PALETTE.pen, width: 2.4 },
        markLine: partialMarkLine(cyclingWeeks),
        data: ctlData,
      },
      {
        name: 'Fadiga Aguda (ATL)',
        type: 'line',
        xAxisIndex: 0,
        yAxisIndex: 1,
        smooth: false,
        symbol: 'none',
        itemStyle: { color: PALETTE.terracotta },
        lineStyle: { color: PALETTE.terracotta, width: 1.8, type: 'dashed' },
        data: atlData,
      },
      {
        name: 'Prontidão (TSB)',
        type: 'bar',
        xAxisIndex: 1,
        yAxisIndex: 2,
        barMaxWidth: 14,
        itemStyle: { color: PALETTE.pen, borderRadius: 0 },
        data: tsbData,
        markLine: {
          silent: true,
          symbol: ['none', 'none'],
          lineStyle: { color: PALETTE.ink, width: 1, type: 'solid' },
          label: { show: false },
          data: [{ yAxis: 0 }],
        },
        markArea: {
          silent: true,
          itemStyle: { color: 'rgba(43, 76, 101, 0.12)' },
          label: { show: false },
          data: [[{ yAxis: -10 }, { yAxis: 5 }]],
        },
      },
    ],
  };
}

function buildVolumeOption(cyclingWeeks) {
  const labels = cyclingWeeks.map(makeWeekLabel);
  const distData = cyclingWeeks.map((w) => w.cycling.distance_km);
  const durData = cyclingWeeks.map((w) => w.cycling.duration_h);
  const cadData = cyclingWeeks.map((w) => w.cycling.cadence_rpm);

  return {
    animation: false,
    backgroundColor: 'transparent',
    axisPointer: {
      link: [{ xAxisIndex: 'all' }],
    },
    legend: baseLegendConfig(['Distância (km)', 'Horas no Selim (h)', 'Cadência Média (rpm)']),
    tooltip: baseTooltipConfig((params) => {
      const idx = params?.[0]?.dataIndex;
      const w = cyclingWeeks[idx];
      if (!w) return '';
      const c = w.cycling;
      const lines = [
        `<strong>${escapeHtml(w.week_label)}</strong> · ${formatFullDate(w.week_start)}${
          w.is_partial ? ` <span style="color:${PALETTE.terracotta}">[parcial: ${w.days_elapsed}/7d]</span>` : ''
        }`,
        `Distância: <strong>${c.distance_km !== null ? `${fmt1.format(c.distance_km)} km` : '—'}</strong>`,
        `Tempo no selim: <strong>${c.duration_h !== null ? `${fmt1.format(c.duration_h)} h` : '—'}</strong> (${c.rides_count} ${c.rides_count === 1 ? 'pedal' : 'pedais'})`,
        `Cadência média: <strong>${c.cadence_rpm !== null ? `${fmt0.format(c.cadence_rpm)} rpm` : 'sem sensor'}</strong>`,
      ];
      return lines.join('<br/>');
    }),
    grid: [
      {
        containLabel: true,
        left: 8,
        right: 8,
        top: 56,
        height: '46%',
      },
      {
        containLabel: true,
        left: 8,
        right: 8,
        top: '65%',
        bottom: 62,
      },
    ],
    xAxis: [
      { ...baseXAxis(labels, false), gridIndex: 0 },
      { ...baseXAxis(labels, true), gridIndex: 1 },
    ],
    yAxis: [
      baseYAxis('km', { gridIndex: 0, position: 'left', min: 0 }),
      baseYAxis('h', { gridIndex: 0, position: 'right', min: 0, showGrid: false }),
      baseYAxis('rpm', {
        gridIndex: 1,
        position: 'left',
        scale: true,
        min: (v) => Math.floor(v.min - 3),
        max: (v) => Math.ceil(v.max + 3),
      }),
    ],
    dataZoom: baseDataZoom([0, 1]),
    series: [
      {
        name: 'Horas no Selim (h)',
        type: 'bar',
        xAxisIndex: 0,
        yAxisIndex: 1,
        barMaxWidth: 16,
        itemStyle: { color: PALETTE.pen, opacity: 0.28, borderRadius: 0 },
        data: durData,
      },
      {
        name: 'Distância (km)',
        type: 'line',
        xAxisIndex: 0,
        yAxisIndex: 0,
        smooth: false,
        symbol: 'circle',
        symbolSize: 4,
        itemStyle: { color: PALETTE.ink },
        lineStyle: { color: PALETTE.ink, width: 2 },
        markLine: partialMarkLine(cyclingWeeks),
        data: distData,
      },
      {
        name: 'Cadência Média (rpm)',
        type: 'line',
        xAxisIndex: 1,
        yAxisIndex: 2,
        connectNulls: false,
        smooth: false,
        symbol: 'circle',
        symbolSize: 4,
        itemStyle: { color: PALETTE.terracotta },
        lineStyle: { color: PALETTE.terracotta, width: 2 },
        data: cadData,
      },
    ],
  };
}

let mountedRoot = null;
let chartEntries = [];
let resizeObserver = null;
let resizeRafId = 0;
let abortController = null;

export function destroyLeoTracker() {
  if (resizeRafId) {
    cancelAnimationFrame(resizeRafId);
    resizeRafId = 0;
  }
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (abortController) {
    abortController.abort();
    abortController = null;
  }
  for (const entry of chartEntries) {
    try {
      entry.chart.dispose();
    } catch {
      // Ignore dispose errors on detached nodes
    }
  }
  chartEntries = [];
  mountedRoot = null;
}

function setActiveRangeButton(root, rangeKey) {
  const buttons = root.querySelectorAll('[data-leo-range]');
  for (const btn of buttons) {
    const active = btn.getAttribute('data-leo-range') === rangeKey;
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.classList.toggle('border-tinta', active);
    btn.classList.toggle('bg-tinta', active);
    btn.classList.toggle('text-papel', active);
    btn.classList.toggle('border-linha', !active);
    btn.classList.toggle('bg-papel-ficha', !active);
    btn.classList.toggle('text-tinta', !active);
  }
}

function applyRange(rangeKey, totalWeeks, firstCyclingIdx, cyclingCount) {
  const lastFull = Math.max(0, totalWeeks - 1);
  const lastCyc = Math.max(0, cyclingCount - 1);

  let fullStart = 0;
  let cycStart = 0;

  if (rangeKey === 'cycling' && firstCyclingIdx >= 0) {
    fullStart = firstCyclingIdx;
    cycStart = 0;
  } else if (rangeKey === '24w') {
    fullStart = Math.max(0, totalWeeks - 24);
    cycStart = Math.max(0, cyclingCount - 24);
  } else if (rangeKey === '12w') {
    fullStart = Math.max(0, totalWeeks - 12);
    cycStart = Math.max(0, cyclingCount - 12);
  }

  for (const entry of chartEntries) {
    const startValue = entry.scope === 'cycling' ? cycStart : fullStart;
    const endValue = entry.scope === 'cycling' ? lastCyc : lastFull;
    entry.chart.dispatchAction({
      type: 'dataZoom',
      dataZoomIndex: 0,
      startValue,
      endValue,
    });
  }
}

function setupTableControls(root, signal, totalWeeks) {
  const tbody = root.querySelector('#leo-table-body');
  const statusEl = root.querySelector('#leo-table-status');
  const searchInput = root.querySelector('#leo-table-search');
  const sortBtn = root.querySelector('#leo-table-sort');
  const filterBtns = Array.from(root.querySelectorAll('[data-table-filter]'));

  if (!tbody) return;

  const rows = Array.from(tbody.querySelectorAll('tr[data-week-num]'));
  let activeFilter = 'all';
  let sortDesc = true;
  let query = '';

  const min12WeekNum = Math.max(1, totalWeeks - 11);

  function syncFilterButtons() {
    for (const btn of filterBtns) {
      const active = btn.getAttribute('data-table-filter') === activeFilter;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.toggle('border-tinta', active);
      btn.classList.toggle('bg-tinta', active);
      btn.classList.toggle('text-papel', active);
      btn.classList.toggle('border-linha', !active);
      btn.classList.toggle('bg-papel-ficha', !active);
      btn.classList.toggle('text-tinta', !active);
    }
  }

  function applyTableState() {
    const q = query.trim().toLowerCase();
    const sorted = [...rows].sort((a, b) => {
      const na = Number(a.getAttribute('data-week-num') || '0');
      const nb = Number(b.getAttribute('data-week-num') || '0');
      return sortDesc ? nb - na : na - nb;
    });

    const frag = document.createDocumentFragment();
    let visible = 0;

    for (const row of sorted) {
      const weekNum = Number(row.getAttribute('data-week-num') || '0');
      const isCycling = row.getAttribute('data-cycling-active') === 'true';
      const haystack = (row.getAttribute('data-search') || '').toLowerCase();

      let matches = true;
      if (activeFilter === 'cycling' && !isCycling) matches = false;
      if (activeFilter === '12w' && weekNum < min12WeekNum) matches = false;
      if (q && !haystack.includes(q)) matches = false;

      row.hidden = !matches;
      if (matches) visible += 1;
      frag.appendChild(row);
    }

    tbody.appendChild(frag);
    if (statusEl) {
      statusEl.textContent = `Exibindo ${visible} de ${rows.length} semanas`;
    }
  }

  for (const btn of filterBtns) {
    btn.addEventListener(
      'click',
      () => {
        activeFilter = btn.getAttribute('data-table-filter') || 'all';
        syncFilterButtons();
        applyTableState();
      },
      { signal },
    );
  }

  if (searchInput) {
    searchInput.addEventListener(
      'input',
      () => {
        query = searchInput.value || '';
        applyTableState();
      },
      { signal },
    );
  }

  if (sortBtn) {
    sortBtn.addEventListener(
      'click',
      () => {
        sortDesc = !sortDesc;
        sortBtn.textContent = sortDesc
          ? 'Ordem: Mais recente ↓'
          : 'Ordem: Cronológica ↑';
        applyTableState();
      },
      { signal },
    );
  }
}

export function initLeoTracker() {
  const root = document.getElementById('leo-tracker-app');
  if (!root) {
    destroyLeoTracker();
    return;
  }

  if (
    root === mountedRoot &&
    chartEntries.length > 0 &&
    chartEntries.every((e) => e.el.isConnected && !e.chart.isDisposed())
  ) {
    return;
  }

  destroyLeoTracker();

  const dataEl = document.getElementById('leo-tracker-data');
  if (!dataEl) return;

  let snapshot;
  try {
    snapshot = JSON.parse(dataEl.textContent || '{}');
  } catch {
    return;
  }

  const weeks = Array.isArray(snapshot.weeks) ? snapshot.weeks : [];
  if (weeks.length === 0) return;

  const cyclingWeeks = weeks.filter((w) => w.cycling && w.cycling.active);
  const firstCyclingIdx = weeks.findIndex((w) => w.cycling && w.cycling.active);

  mountedRoot = root;
  abortController = new AbortController();
  const { signal } = abortController;

  const specs = [
    {
      id: 'leo-chart-body',
      scope: 'full',
      enabled: weeks.length > 0,
      build: () => buildBodyOption(weeks),
    },
    {
      id: 'leo-chart-diet',
      scope: 'full',
      enabled: weeks.length > 0,
      build: () => buildDietOption(weeks),
    },
    {
      id: 'leo-chart-pmc',
      scope: 'cycling',
      enabled: cyclingWeeks.length > 0,
      build: () => buildPmcOption(cyclingWeeks),
    },
    {
      id: 'leo-chart-volume',
      scope: 'cycling',
      enabled: cyclingWeeks.length > 0,
      build: () => buildVolumeOption(cyclingWeeks),
    },
  ];

  for (const spec of specs) {
    const el = root.querySelector(`#${spec.id}`);
    if (!el) continue;

    // Limpa eventual SVG restaurado do cache de histórico do HTMX
    el.innerHTML = '';

    if (!spec.enabled) {
      const msg = document.createElement('p');
      msg.className =
        'flex h-full items-center justify-center px-4 text-center font-mono text-xs text-tinta-suave';
      msg.textContent =
        'Aguardando o primeiro registro de ciclismo (a partir de 01/05/2026) para renderizar este gráfico.';
      el.appendChild(msg);
      continue;
    }

    const chart = echarts.init(el, undefined, { renderer: 'svg' });
    chart.setOption(spec.build());
    chartEntries.push({ el, chart, scope: spec.scope });
  }

  resizeObserver = new ResizeObserver(() => {
    if (resizeRafId) return;
    resizeRafId = requestAnimationFrame(() => {
      resizeRafId = 0;
      for (const entry of chartEntries) {
        if (entry.el.isConnected && !entry.chart.isDisposed()) {
          entry.chart.resize();
        }
      }
    });
  });

  for (const entry of chartEntries) {
    resizeObserver.observe(entry.el);
  }

  // Barra global de período + reset de zoom
  const rangeBtns = root.querySelectorAll('[data-leo-range]');
  for (const btn of rangeBtns) {
    btn.addEventListener(
      'click',
      () => {
        const key = btn.getAttribute('data-leo-range') || 'all';
        setActiveRangeButton(root, key);
        applyRange(key, weeks.length, firstCyclingIdx, cyclingWeeks.length);
      },
      { signal },
    );
  }

  const resetBtn = root.querySelector('#leo-zoom-reset');
  if (resetBtn) {
    resetBtn.addEventListener(
      'click',
      () => {
        setActiveRangeButton(root, 'all');
        applyRange('all', weeks.length, firstCyclingIdx, cyclingWeeks.length);
      },
      { signal },
    );
  }

  setupTableControls(root, signal, weeks.length);
}

export function bindLeoTrackerLifecycle() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  window.__initLeoTracker = initLeoTracker;
  window.__destroyLeoTracker = destroyLeoTracker;

  if (!window.__leoTrackerHtmxBound) {
    window.__leoTrackerHtmxBound = true;
    document.addEventListener('htmx:beforeSwap', destroyLeoTracker);
    document.addEventListener('htmx:beforeHistorySave', destroyLeoTracker);
    document.addEventListener('htmx:afterSwap', initLeoTracker);
    document.addEventListener('htmx:historyRestore', initLeoTracker);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLeoTracker, { once: true });
  } else {
    initLeoTracker();
  }
}
