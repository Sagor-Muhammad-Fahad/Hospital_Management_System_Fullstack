import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { Chart, ChartConfiguration, ChartType, registerables } from 'chart.js';
import { ThemeService } from '../../../core/services/theme.service';

Chart.register(...registerables);

/** Palette for datasets (matches the design system). */
export const CHART_COLORS = ['#14b8a6', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#22c55e', '#ec4899', '#0ea5e9'];

/**
 * Chart.js wrapper that follows the light/dark theme.
 *   <app-chart type="line" [labels]="labels" [datasets]="[{ label: 'Revenue', data: values }]" [height]="280" />
 */
@Component({
  selector: 'app-chart',
  template: `<div class="chart-box" [style.height.px]="height()"><canvas #canvas></canvas></div>`,
  styles: `.chart-box { position: relative; width: 100%; }`,
})
export class ChartComponent implements AfterViewInit, OnDestroy {
  private theme = inject(ThemeService);
  private canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart?: Chart;
  private ready = false;

  readonly type = input<ChartType>('line');
  readonly labels = input<(string | number)[]>([]);
  readonly datasets = input<ChartConfiguration['data']['datasets']>([]);
  readonly options = input<ChartConfiguration['options']>({});
  readonly height = input<number>(280);
  readonly showLegend = input<boolean>(true);

  constructor() {
    effect(() => {
      // track inputs + theme
      this.labels();
      this.datasets();
      this.theme.mode();
      if (this.ready) this.render();
    });
  }

  ngAfterViewInit(): void {
    this.ready = true;
    this.render();
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private render(): void {
    this.chart?.destroy();
    const dark = this.theme.mode() === 'dark';
    const text = dark ? '#94a3b8' : '#64748b';
    const grid = dark ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.12)';
    const type = this.type();
    const radial = type === 'doughnut' || type === 'pie' || type === 'polarArea';
    const ctx = this.canvas().nativeElement.getContext('2d')!;

    const datasets = this.datasets().map((ds, i) => {
      const color = CHART_COLORS[i % CHART_COLORS.length];
      if (radial) {
        return Object.assign({ backgroundColor: CHART_COLORS, borderWidth: 0, hoverOffset: 8 }, ds);
      }
      if (type === 'line') {
        const g = ctx.createLinearGradient(0, 0, 0, this.height());
        g.addColorStop(0, color + '55');
        g.addColorStop(1, color + '00');
        return Object.assign(
          {
            borderColor: color,
            backgroundColor: g,
            fill: true,
            tension: 0.4,
            borderWidth: 2.5,
            pointRadius: 3,
            pointHoverRadius: 6,
            pointBackgroundColor: color,
          },
          ds,
        );
      }
      return Object.assign({ backgroundColor: color, borderRadius: 8, maxBarThickness: 36 }, ds);
    });

    this.chart = new Chart(ctx, {
      type,
      data: { labels: this.labels(), datasets: datasets as ChartConfiguration['data']['datasets'] },
      options: Object.assign(
        {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 700 },
          plugins: {
            legend: {
              display: this.showLegend(),
              position: radial ? 'bottom' : 'top',
              labels: { color: text, usePointStyle: true, boxWidth: 8, padding: 16, font: { family: 'Inter, Hind Siliguri' } },
            },
            tooltip: { padding: 12, cornerRadius: 10, titleFont: { family: 'Inter' }, bodyFont: { family: 'Inter' } },
          },
          scales: radial
            ? {}
            : {
                x: { grid: { display: false }, ticks: { color: text }, border: { display: false } },
                y: { grid: { color: grid }, ticks: { color: text }, border: { display: false }, beginAtZero: true },
              },
        },
        radial ? { cutout: type === 'doughnut' ? '68%' : undefined } : {},
        this.options(),
      ) as ChartConfiguration['options'],
    });
  }
}
