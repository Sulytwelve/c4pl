import { TS4PLEngine } from './engine';
import { CurveChart } from './chart';
import { Calibrator, CurveParams, SampleResult } from './types';

// State
let calibrators: Calibrator[] = [];
let samples: SampleResult[] = [];
let params: CurveParams | null = null;
const engine = new TS4PLEngine();
let chart: CurveChart | null = null;

// Official Test Data
const OFFICIAL_CALIBRATORS: Calibrator[] = [
  { id: 'cal-0', name: 'CAL 0', concentration: 0, od1: 0.069, od2: 0.069, od620_1: 0, od620_2: 0 },
  { id: 'cal-1', name: 'CAL 1', concentration: 64, od1: 0.154, od2: 0.154, od620_1: 0, od620_2: 0 },
  { id: 'cal-2', name: 'CAL 2', concentration: 125, od1: 0.268, od2: 0.268, od620_1: 0, od620_2: 0 },
  { id: 'cal-3', name: 'CAL 3', concentration: 251, od1: 0.548, od2: 0.548, od620_1: 0, od620_2: 0 },
  { id: 'cal-4', name: 'CAL 4', concentration: 539, od1: 1.236, od2: 1.236, od620_1: 0, od620_2: 0 },
  { id: 'cal-5', name: 'CAL 5', concentration: 1002, od1: 2.236, od2: 2.236, od620_1: 0, od620_2: 0 },
];

const OFFICIAL_CONTROLS = [
  { name: 'Control 1 (质控1)', od: 0.190, target: 83.6 },
  { name: 'Control 2 (质控2)', od: 1.316, target: 573.0 },
];

function init(): void {
  const canvas = document.getElementById('curve-chart') as HTMLCanvasElement;
  if (canvas) {
    chart = new CurveChart(canvas);
  }

  // Load initial calibrators
  loadTestData();

  // Attach Event Listeners
  document.getElementById('btn-add-calibrator')?.addEventListener('click', addCalibrator);
  document.getElementById('btn-clear-calibrators')?.addEventListener('click', clearCalibrators);
  document.getElementById('btn-fit-curve')?.addEventListener('click', updateAll);
  document.getElementById('btn-add-sample')?.addEventListener('click', addSample);
  document.getElementById('btn-add-controls')?.addEventListener('click', addControls);
  document.getElementById('btn-clear-samples')?.addEventListener('click', clearSamples);
  document.getElementById('btn-export-results')?.addEventListener('click', exportResults);
  document.getElementById('btn-load-test')?.addEventListener('click', loadTestData);

  // Mobile Appbar buttons
  const modal = document.getElementById('converter-modal');
  document.getElementById('btn-mobile-test')?.addEventListener('click', loadTestData);
  document.getElementById('btn-mobile-converter')?.addEventListener('click', () => modal?.classList.remove('hidden'));

  // Mobile Bottom Nav Tab Switching
  const navTabs = document.querySelectorAll('.nav-tab');
  const calCard = document.querySelector('.calibrator-card');
  const chartCard = document.querySelector('.chart-card');
  const samplesCard = document.querySelector('.samples-card');

  const switchTab = (tabName: string) => {
    navTabs.forEach((tab) => {
      if (tab.getAttribute('data-tab') === tabName) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });

    calCard?.classList.toggle('mobile-hidden', tabName !== 'calibrators');
    chartCard?.classList.toggle('mobile-hidden', tabName !== 'chart');
    samplesCard?.classList.toggle('mobile-hidden', tabName !== 'samples');

    if (tabName === 'chart') {
      setTimeout(() => {
        chart?.resize();
        updateSamplesAndChart();
      }, 30);
    }
  };

  navTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-tab');
      if (target) switchTab(target);
    });
  });
  switchTab('calibrators'); // Default tab on mobile

  // Debounced window resize handler (zero CPU lag)
  let resizeTimeout: any = null;
  window.addEventListener('resize', () => {
    if (resizeTimeout) clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      chart?.resize();
    }, 100);
  });

  // Modal handlers
  document.getElementById('btn-show-converter')?.addEventListener('click', () => modal?.classList.remove('hidden'));
  document.getElementById('btn-close-modal')?.addEventListener('click', () => modal?.classList.add('hidden'));
  document.getElementById('btn-dismiss-modal')?.addEventListener('click', () => modal?.classList.add('hidden'));
  
  const inputSerum = document.getElementById('input-serum') as HTMLInputElement;
  const outputPlasma = document.getElementById('output-plasma') as HTMLInputElement;
  const updateConverter = () => {
    const val = parseFloat(inputSerum.value);
    if (!isNaN(val)) {
      outputPlasma.value = engine.convertSerumToPlasma(val).toFixed(2) + ' ng/mL';
    } else {
      outputPlasma.value = '';
    }
  };
  inputSerum?.addEventListener('input', updateConverter);
  document.getElementById('btn-apply-converter')?.addEventListener('click', updateConverter);
}

function loadTestData(): void {
  calibrators = JSON.parse(JSON.stringify(OFFICIAL_CALIBRATORS));
  samples = [];
  addControls();
}

function addCalibrator(): void {
  const nextIdx = calibrators.length;
  calibrators.push({
    id: `cal-${Date.now()}`,
    name: `CAL ${nextIdx}`,
    concentration: 0,
    od1: 0,
    od2: 0,
    od620_1: 0,
    od620_2: 0,
  });
  renderCalibratorTable();
  updateAll();
}

function removeCalibrator(id: string): void {
  calibrators = calibrators.filter((c) => c.id !== id);
  renderCalibratorTable();
  updateAll();
}

function clearCalibrators(): void {
  calibrators = [];
  renderCalibratorTable();
  updateAll();
}

function addSample(): void {
  const nextIdx = samples.length + 1;
  const id = `s-${Date.now()}`;
  samples.push({
    id,
    name: `Sample ${nextIdx}`,
    od1: 0,
    od2: 0,
    od620_1: 0,
    od620_2: 0,
    meanOD: 0,
    dilution: 1,
    concentration: 0,
    status: 'ok',
    message: '正常',
  });
  updateSamplesAndChart();
}

function addControls(): void {
  OFFICIAL_CONTROLS.forEach((ctrl, idx) => {
    const id = `ctrl-${Date.now()}-${idx}`;
    samples.push({
      id,
      name: ctrl.name,
      od1: ctrl.od,
      od2: ctrl.od,
      od620_1: 0,
      od620_2: 0,
      meanOD: ctrl.od,
      dilution: 1,
      concentration: 0,
      status: 'ok',
      message: '正常',
    });
  });
  updateAll();
}

function clearSamples(): void {
  samples = [];
  updateSamplesAndChart();
}

function removeSample(id: string): void {
  samples = samples.filter((s) => s.id !== id);
  updateSamplesAndChart();
}

function updateAll(): void {
  try {
    params = engine.fit(calibrators);
    renderModelStats();
  } catch (err) {
    console.error('Curve fitting failed:', err);
    params = null;
  }
  updateSamplesAndChart();
}

function renderModelStats(): void {
  const r2El = document.getElementById('val-r2');
  const badgeR2 = document.getElementById('badge-r2');
  const aEl = document.getElementById('val-A');
  const bEl = document.getElementById('val-B');
  const cEl = document.getElementById('val-C');
  const dEl = document.getElementById('val-D');

  if (!params) {
    if (r2El) r2El.textContent = '--';
    if (badgeR2) {
      if (calibrators.length < 4) {
        badgeR2.textContent = `点数不足 (需≥4点，当前${calibrators.length}点)`;
      } else {
        badgeR2.textContent = '拟合失败';
      }
      badgeR2.className = 'stat-badge warn';
    }
    if (aEl) aEl.textContent = '--';
    if (bEl) bEl.textContent = '--';
    if (cEl) cEl.textContent = '--';
    if (dEl) dEl.textContent = '--';
    return;
  }

  if (r2El) r2El.textContent = params.r2.toFixed(5);
  if (badgeR2) {
    if (params.r2 >= 0.99) {
      badgeR2.textContent = '极佳 (≥0.99)';
      badgeR2.className = 'stat-badge good';
    } else if (params.r2 >= 0.95) {
      badgeR2.textContent = '良好';
      badgeR2.className = 'stat-badge good';
    } else {
      badgeR2.textContent = '精密度偏低';
      badgeR2.className = 'stat-badge warn';
    }
  }

  if (aEl) aEl.textContent = params.A.toFixed(4);
  if (bEl) bEl.textContent = params.B.toFixed(4);
  if (cEl) cEl.textContent = params.C.toFixed(2);
  if (dEl) dEl.textContent = params.D.toFixed(4);
}

function updateSamplesAndChart(): void {
  const maxCalConc = Math.max(...calibrators.map((c) => c.concentration));

  if (params) {
    samples = samples.map((s) => {
      return engine.evaluateSample(
        s.id,
        s.name,
        s.od1,
        s.od2,
        s.od620_1 || 0,
        s.od620_2 || 0,
        s.dilution || 1,
        params!,
        maxCalConc
      );
    });
  }

  renderCalibratorTable();
  renderSampleTable();
  chart?.render(calibrators, params, samples);
}

function renderCalibratorTable(): void {
  const tbody = document.getElementById('calibrator-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  calibrators.forEach((cal, index) => {
    const od1 = cal.od1 - (cal.od620_1 || 0);
    const od2 = cal.od2 - (cal.od620_2 || 0);
    const meanOD = (od1 + od2) / 2;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td data-label="校准品">
        <input type="text" class="table-input" value="${cal.name}" data-idx="${index}" data-field="name" />
      </td>
      <td data-label="标称浓度 (ng/mL)">
        <input type="number" class="table-input" value="${cal.concentration}" step="any" data-idx="${index}" data-field="concentration" />
      </td>
      <td data-label="OD 450nm (复孔)">
        <div class="input-pair">
          <input type="number" class="table-input" value="${cal.od1}" step="any" placeholder="孔1" data-idx="${index}" data-field="od1" />
          <span>/</span>
          <input type="number" class="table-input" value="${cal.od2}" step="any" placeholder="孔2" data-idx="${index}" data-field="od2" />
        </div>
      </td>
      <td data-label="OD 620nm (复孔)">
        <div class="input-pair">
          <input type="number" class="table-input" value="${cal.od620_1 || 0}" step="any" placeholder="620-1" data-idx="${index}" data-field="od620_1" />
          <span>/</span>
          <input type="number" class="table-input" value="${cal.od620_2 || 0}" step="any" placeholder="620-2" data-idx="${index}" data-field="od620_2" />
        </div>
      </td>
      <td data-label="平均修正 OD"><strong style="font-family: 'Roboto Mono', monospace; color: var(--accent);">${meanOD.toFixed(3)}</strong></td>
      <td data-label="操作" class="td-actions">
        <button class="btn btn-sm btn-danger btn-del-cal" data-id="${cal.id}" title="删除此标准品">&times; 删除</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Attach table input listeners
  tbody.querySelectorAll('.table-input').forEach((input) => {
    input.addEventListener('change', (e) => {
      const target = e.target as HTMLInputElement;
      const idx = parseInt(target.getAttribute('data-idx') || '0', 10);
      const field = target.getAttribute('data-field') as keyof Calibrator;
      
      if (field === 'name') {
        calibrators[idx][field] = target.value;
      } else {
        const val = parseFloat(target.value) || 0;
        (calibrators[idx] as any)[field] = val;
      }
      updateAll();
    });
  });

  tbody.querySelectorAll('.btn-del-cal').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).getAttribute('data-id') || '';
      removeCalibrator(id);
    });
  });
}

function renderSampleTable(): void {
  const tbody = document.getElementById('sample-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (samples.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 24px; color: var(--text-dim);">暂无测定样本。点击上方“添加测试样本”或“添加 Control 1 & 2”进行浓度反算。</td></tr>`;
    return;
  }

  samples.forEach((sample, index) => {
    let tagClass = 'ok';
    let tagIcon = '🟢';
    if (sample.status === 'below_limit') {
      tagClass = 'below';
      tagIcon = '🟡';
    } else if (sample.status === 'above_limit') {
      tagClass = 'above';
      tagIcon = '🔴';
    }

    const concStr = isFinite(sample.concentration) ? sample.concentration.toFixed(2) : '溢出 (Infinity)';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td data-label="样本编号">
        <input type="text" class="table-input" value="${sample.name}" data-idx="${index}" data-field="name" />
      </td>
      <td data-label="OD 450nm (复孔)">
        <div class="input-pair">
          <input type="number" class="table-input" value="${sample.od1}" step="any" placeholder="孔1" data-idx="${index}" data-field="od1" />
          <span>/</span>
          <input type="number" class="table-input" value="${sample.od2}" step="any" placeholder="孔2" data-idx="${index}" data-field="od2" />
        </div>
      </td>
      <td data-label="OD 620nm (复孔)">
        <div class="input-pair">
          <input type="number" class="table-input" value="${sample.od620_1 || 0}" step="any" placeholder="620-1" data-idx="${index}" data-field="od620_1" />
          <span>/</span>
          <input type="number" class="table-input" value="${sample.od620_2 || 0}" step="any" placeholder="620-2" data-idx="${index}" data-field="od620_2" />
        </div>
      </td>
      <td data-label="平均修正 OD"><strong style="font-family: 'Roboto Mono', monospace; color: var(--accent);">${sample.meanOD.toFixed(3)}</strong></td>
      <td data-label="稀释倍数">
        <input type="number" class="table-input input-dilution" value="${sample.dilution}" min="1" step="any" data-idx="${index}" data-field="dilution" />
      </td>
      <td data-label="计算浓度 (ng/mL)">
        <span style="font-size: 15px; font-weight: 700; color: ${sample.status === 'above_limit' ? 'var(--danger)' : 'var(--text-main)'}; font-family: 'Roboto Mono', monospace">
          ${concStr}
        </span>
      </td>
      <td data-label="安全监测状态">
        <span class="status-tag ${tagClass}">${tagIcon} ${sample.message}</span>
      </td>
      <td data-label="快捷操作" class="td-actions">
        <div class="action-btn-group">
          <button class="btn btn-sm btn-outline btn-to-plasma" data-conc="${sample.concentration}" title="转换为血浆参考浓度">💉 换血浆</button>
          <button class="btn btn-sm btn-danger btn-del-sample" data-id="${sample.id}" title="删除样本">&times; 删除</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Attach input listeners
  tbody.querySelectorAll('.table-input').forEach((input) => {
    input.addEventListener('change', (e) => {
      const target = e.target as HTMLInputElement;
      const idx = parseInt(target.getAttribute('data-idx') || '0', 10);
      const field = target.getAttribute('data-field') as keyof SampleResult;

      if (field === 'name') {
        samples[idx].name = target.value;
      } else {
        const val = parseFloat(target.value) || 0;
        (samples[idx] as any)[field] = val;
      }
      updateSamplesAndChart();
    });
  });

  tbody.querySelectorAll('.btn-del-sample').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).getAttribute('data-id') || '';
      removeSample(id);
    });
  });

  tbody.querySelectorAll('.btn-to-plasma').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const conc = parseFloat((e.currentTarget as HTMLElement).getAttribute('data-conc') || '0');
      if (isFinite(conc)) {
        const plasma = engine.convertSerumToPlasma(conc);
        alert(`血清浓度: ${conc.toFixed(2)} ng/mL\n换算 EDTA 血浆参考浓度: ${plasma.toFixed(2)} ng/mL\n\n(公式: [Plasma] = 1.028 × [Serum] + 5.171)`);
      } else {
        alert('当前样本浓度溢出或无效，无法进行血清血浆换算！');
      }
    });
  });
}

function exportResults(): void {
  if (samples.length === 0) {
    alert('没有可导出的样本数据！');
    return;
  }

  let text = '=== 4PL ELISA 浓度测定报告 (CGA-ELISA-NG) ===\n';
  text += `生成时间: ${new Date().toLocaleString()}\n`;
  if (params) {
    text += `拟合参数: R²=${params.r2.toFixed(5)} | A=${params.A.toFixed(4)} | B=${params.B.toFixed(4)} | C=${params.C.toFixed(2)} | D=${params.D.toFixed(4)}\n`;
  }
  text += '--------------------------------------------------------------------------------\n';
  text += '样本编号\tOD450\tOD620\t平均OD\t稀释倍数\t计算浓度(ng/mL)\t状态提示\n';
  text += '--------------------------------------------------------------------------------\n';

  samples.forEach((s) => {
    text += `${s.name}\t${s.od1}/${s.od2}\t${s.od620_1||0}/${s.od620_2||0}\t${s.meanOD.toFixed(3)}\t${s.dilution}\t${isFinite(s.concentration)?s.concentration.toFixed(2):'Infinity'}\t${s.message}\n`;
  });

  navigator.clipboard.writeText(text).then(() => {
    alert('计算报告已成功复制到剪贴板！您可以粘贴到 Excel 或文本编辑器中保存。');
  }).catch(() => {
    alert('请手动复制以下文本：\n\n' + text);
  });
}

window.addEventListener('DOMContentLoaded', init);

