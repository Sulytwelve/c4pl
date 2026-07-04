import Chart from 'chart.js/auto';
import { Calibrator, CurveParams, SampleResult } from './types';

export class CurveChart {
  private chart: Chart | null = null;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  public resize(): void {
    this.chart?.resize();
  }

  public render(
    calibrators: Calibrator[],
    params: CurveParams | null,
    samples: SampleResult[] = []
  ): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;

    // Destroy existing chart if present
    if (this.chart) {
      this.chart.destroy();
    }

    // Prepare calibrator data points
    const calData = calibrators.map((c) => {
      const od1 = c.od1 - (c.od620_1 || 0);
      const od2 = c.od2 - (c.od620_2 || 0);
      const meanOD = (od1 + od2) / 2;
      return {
        x: c.concentration,
        y: meanOD,
        name: c.name,
      };
    });

    // Prepare fitted curve points
    const curveData: { x: number; y: number }[] = [];
    if (params && calData.length > 0) {
      const { A, B, C, D } = params;
      const maxConc = Math.max(...calData.map((d) => d.x));
      const step = maxConc / 150;
      for (let x = 0; x <= maxConc * 1.1; x += step) {
        let y = A;
        if (x > 0) {
          y = D + (A - D) / (1.0 + Math.pow(x / C, B));
        }
        curveData.push({ x, y });
      }
    }

    // Prepare sample data points (only plotted if concentration is valid and finite)
    const sampleData = samples
      .filter((s) => isFinite(s.concentration) && s.status !== 'above_limit')
      .map((s) => ({
        x: s.concentration,
        y: s.meanOD,
        name: `${s.name} (${s.status === 'below_limit' ? '<LOD' : s.concentration.toFixed(1)} ng/mL)`,
      }));

    const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const textColor = isDark ? '#f0f0f0' : '#1e293b';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';

    this.chart = new Chart(ctx, {
      type: 'scatter',
      data: {
        datasets: [
          {
            label: '标准品 (Calibrators)',
            data: calData,
            backgroundColor: '#3b82f6',
            borderColor: '#2563eb',
            pointRadius: 6,
            pointHoverRadius: 8,
            order: 1,
          },
          {
            label: '4PL 拟合曲线 (Fitted Curve)',
            data: curveData,
            type: 'line',
            borderColor: '#10b981',
            borderWidth: 3,
            pointRadius: 0,
            fill: false,
            tension: 0.1,
            order: 2,
          },
          {
            label: '测定样本 (Samples)',
            data: sampleData,
            backgroundColor: '#f59e0b',
            borderColor: '#d97706',
            pointRadius: 7,
            pointStyle: 'rectRot',
            pointHoverRadius: 9,
            order: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false as any,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              color: textColor,
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 13,
                weight: 500,
              },
              usePointStyle: true,
              padding: 16,
            },
          },
          tooltip: {
            backgroundColor: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
            titleColor: isDark ? '#f8fafc' : '#0f172a',
            bodyColor: isDark ? '#cbd5e1' : '#334155',
            borderColor: isDark ? '#334155' : '#e2e8f0',
            borderWidth: 1,
            padding: 12,
            boxPadding: 6,
            usePointStyle: true,
            callbacks: {
              label: (context) => {
                const raw = context.raw as any;
                const name = raw.name || context.dataset.label;
                return `${name} | 浓度: ${raw.x.toFixed(2)} ng/mL | OD: ${raw.y.toFixed(3)}`;
              },
            },
          },
        },
        scales: {
          x: {
            type: 'linear',
            position: 'bottom',
            title: {
              display: true,
              text: '浓度 Concentration (ng/mL)',
              color: textColor,
              font: {
                size: 13,
                weight: 600,
              },
            },
            grid: {
              color: gridColor,
            },
            ticks: {
              color: textColor,
            },
          },
          y: {
            type: 'linear',
            title: {
              display: true,
              text: '吸光度 OD (450nm - 620nm)',
              color: textColor,
              font: {
                size: 13,
                weight: 600,
              },
            },
            grid: {
              color: gridColor,
            },
            ticks: {
              color: textColor,
            },
          },
        },
      },
    });
  }
}
