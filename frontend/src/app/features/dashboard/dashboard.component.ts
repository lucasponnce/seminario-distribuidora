import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { AuthService } from '../../core/auth/auth.service';
import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';
import { AlertasVencimientoService } from '../../core/services/lotes/alertas-vencimiento.service';
import {
  BillingStatistic,
  BillingStatisticDay,
  StatisticsApiService,
  TopClientStatistic,
  TopProductStatistic,
} from '../../core/services/statistics/statistics.api.service';
import { CurrencyArsPipe } from '../shared/pipes/currency-ars.pipe';

type PeriodoPreset = '7d' | '30d' | 'mes' | 'todo';

interface ChartPoint {
  x: number;
  y: number;
  dia: BillingStatisticDay;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, FormsModule, CurrencyArsPipe, DecimalPipe],
  template: `
    <section class="flex flex-col gap-6 pb-4">

      <!-- ENCABEZADO -->
      <div class="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">
            Bienvenido, {{ nombreUsuario }}
          </h1>
          <p class="mt-1 text-sm text-[#4c4546]">
            @if (isAdmin) {
              Resumen comercial y actividad reciente
            } @else {
              Panel operativo de depósito e inventario
            }
          </p>
        </div>

        @if (isAdmin) {
          <div class="inline-flex rounded-lg border border-[#e2e8f0] bg-white p-0.5 text-xs font-medium shadow-2xs">
            <button type="button" (click)="aplicarPreset('7d')"
              [class]="filtroPreset() === '7d' ? 'rounded-md bg-[#0f172a] text-white px-3 py-1 font-semibold transition-colors' : 'text-[#64748b] hover:text-[#0f172a] px-3 py-1 transition-colors'">
              7 días
            </button>
            <button type="button" (click)="aplicarPreset('30d')"
              [class]="filtroPreset() === '30d' ? 'rounded-md bg-[#0f172a] text-white px-3 py-1 font-semibold transition-colors' : 'text-[#64748b] hover:text-[#0f172a] px-3 py-1 transition-colors'">
              30 días
            </button>
            <button type="button" (click)="aplicarPreset('mes')"
              [class]="filtroPreset() === 'mes' ? 'rounded-md bg-[#0f172a] text-white px-3 py-1 font-semibold transition-colors' : 'text-[#64748b] hover:text-[#0f172a] px-3 py-1 transition-colors'">
              Este mes
            </button>
            <button type="button" (click)="aplicarPreset('todo')"
              [class]="filtroPreset() === 'todo' ? 'rounded-md bg-[#0f172a] text-white px-3 py-1 font-semibold transition-colors' : 'text-[#64748b] hover:text-[#0f172a] px-3 py-1 transition-colors'">
              Histórico
            </button>
          </div>
        }
      </div>

      @if (isAdmin) {

        <!-- FILA 1: 3 KPI CARDS LIMPIOS -->
        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div class="rounded-xl border border-[#e2e8f0] bg-white px-4 py-3 shadow-2xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-[#64748b]">Facturación Total</span>
              <span class="rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">Ingresos</span>
            </div>
            <div class="mt-1.5 flex items-baseline justify-between gap-2">
              <p class="text-2xl font-bold tracking-tight text-[#0f172a]">
                {{ billing()?.totalGeneral | currencyArs }}
              </p>
              <span class="text-[11px] text-[#94a3b8]">{{ labelPeriodo() }}</span>
            </div>
          </div>

          <div class="rounded-xl border border-[#e2e8f0] bg-white px-4 py-3 shadow-2xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-[#64748b]">Ticket Promedio</span>
              <span class="rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">Promedio</span>
            </div>
            <div class="mt-1.5 flex items-baseline justify-between gap-2">
              <p class="text-2xl font-bold tracking-tight text-[#0f172a]">
                {{ ticketPromedio() | currencyArs }}
              </p>
              <span class="text-[11px] text-[#94a3b8]">Por operación</span>
            </div>
          </div>

          <div class="rounded-xl border border-[#e2e8f0] bg-white px-4 py-3 shadow-2xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-[#64748b]">Ventas Realizadas</span>
              <span class="rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">Operaciones</span>
            </div>
            <div class="mt-1.5 flex items-baseline justify-between gap-2">
              <p class="text-2xl font-bold tracking-tight text-[#0f172a]">
                {{ (billing()?.cantidadVentas ?? 0) | number }}
              </p>
              <span class="text-[11px] text-[#94a3b8]">{{ ventasPorDia() }} por día</span>
            </div>
          </div>
        </div>

        <!-- FILA 2: GRÁFICO PRINCIPAL (8 cols) + ALERTAS DE DEPÓSITO (4 cols) -->
        <div class="grid grid-cols-1 gap-3.5 lg:grid-cols-12">

          <!-- Gráfico de Crecimiento / Facturación -->
          <div class="rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-2xs lg:col-span-8 flex flex-col justify-between">
            <div class="flex items-start justify-between mb-2">
              <div>
                <h2 class="text-sm font-semibold text-[#0f172a]">Evolución de Facturación</h2>
                <p class="text-[11px] text-[#64748b]">
                  @if (diaSeleccionado()) {
                    <span class="font-semibold text-[#0f172a]">{{ formatFechaCompleta(diaSeleccionado()!.fecha) }}:</span>
                    {{ diaSeleccionado()!.totalFacturado | currencyArs }} en {{ diaSeleccionado()!.cantidadVentas }} ventas
                  } @else {
                    Deslizá el cursor sobre el gráfico para ver el detalle diario
                  }
                </p>
              </div>
              <div class="flex items-center gap-2">
                @if (diaSeleccionado()) {
                  <button type="button" (click)="diaSeleccionado.set(null)"
                    class="rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-[10px] font-medium text-[#475569] hover:bg-[#f1f5f9]">
                    Ver total
                  </button>
                }
                <span class="text-base font-bold text-[#0f172a]">
                  {{ (diaSeleccionado() ? diaSeleccionado()!.totalFacturado : billing()?.totalGeneral) | currencyArs }}
                </span>
              </div>
            </div>

            @if (diasFacturacion().length === 0) {
              <div class="flex h-36 items-center justify-center text-xs text-[#94a3b8]">
                No hay ventas registradas en este período.
              </div>
            } @else {
              <div class="w-full overflow-x-auto">
                <svg
                  #chartSvg
                  class="block w-full h-auto cursor-crosshair select-none"
                  [attr.viewBox]="'0 0 ' + svgWidth() + ' ' + chartSvgHeight"
                  (mousemove)="onChartMouseMove($event, chartSvg)"
                  (mouseleave)="onChartMouseLeave()"
                >
                  <defs>
                    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#0f172a" stop-opacity="0.14" />
                      <stop offset="100%" stop-color="#0f172a" stop-opacity="0.0" />
                    </linearGradient>
                  </defs>

                  @for (y of yGuideLines(); track y.py) {
                    <line
                      [attr.x1]="chartLeftMargin"
                      [attr.y1]="y.py"
                      [attr.x2]="svgWidth() - 12"
                      [attr.y2]="y.py"
                      stroke="#f1f5f9"
                      stroke-width="1"
                      stroke-dasharray="3 3"
                    />
                    <text
                      [attr.x]="chartLeftMargin - 8"
                      [attr.y]="y.py + 3.5"
                      text-anchor="end"
                      font-size="9.5"
                      font-weight="500"
                      fill="#94a3b8"
                    >{{ y.label }}</text>
                  }

                  <path [attr.d]="splineAreaPath()" fill="url(#areaGrad)" />

                  <path
                    [attr.d]="splineLinePath()"
                    fill="none"
                    stroke="#0f172a"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />

                  @if (peakPoint(); as peak) {
                    @if (!selectedPoint()) {
                      <circle [attr.cx]="peak.x" [attr.cy]="peak.y" r="4" fill="#0f172a" stroke="#ffffff" stroke-width="2" />
                    }
                  }

                  @if (selectedPoint(); as sel) {
                    <line
                      [attr.x1]="sel.x" [attr.y1]="chartTopMargin"
                      [attr.x2]="sel.x" [attr.y2]="chartTopMargin + chartPlotHeight"
                      stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="3 3"
                    />
                    <circle [attr.cx]="sel.x" [attr.cy]="sel.y" r="8" fill="#0f172a" fill-opacity="0.1" />
                    <circle [attr.cx]="sel.x" [attr.cy]="sel.y" r="4.5" fill="#0f172a" stroke="#ffffff" stroke-width="2" />

                    <!-- Tooltip flotante sobre el punto -->
                    <g [attr.transform]="'translate(' + tooltipX(sel.x) + ',' + tooltipY(sel.y) + ')'">
                      <rect x="-46" y="-28" width="92" height="22" rx="6" fill="#0f172a" />
                      <text x="0" y="-13.5" text-anchor="middle" font-size="9.5" font-weight="600" fill="#ffffff">
                        {{ sel.dia.totalFacturado | currencyArs }}
                      </text>
                    </g>
                  }

                  @for (pt of points(); track pt.dia.fecha; let i = $index) {
                    <g>
                      @if (debeMostrarFecha(i)) {
                        <text
                          [attr.x]="pt.x"
                          [attr.y]="chartTopMargin + chartPlotHeight + 15"
                          text-anchor="middle"
                          font-size="9"
                          font-weight="500"
                          [attr.fill]="diaSeleccionado()?.fecha === pt.dia.fecha ? '#0f172a' : '#94a3b8'"
                        >{{ formatFechaCorta(pt.dia.fecha) }}</text>
                      }
                    </g>
                  }
                </svg>
              </div>
            }
          </div>

          <!-- Alertas de Depósito (4 cols) -->
          <div class="rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-2xs lg:col-span-4 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between border-b border-[#f1f5f9] pb-2 mb-2.5">
                <div>
                  <h2 class="text-sm font-semibold text-[#0f172a]">Alertas de Depósito</h2>
                  <p class="text-[11px] text-[#64748b]">Stock mínimo y vencimientos</p>
                </div>
                @if (totalAlertas() > 0) {
                  <span class="rounded-full bg-[#f1f5f9] px-2 py-0.5 text-[11px] font-bold text-[#0f172a]">
                    {{ totalAlertas() }}
                  </span>
                }
              </div>

              @if (totalAlertas() === 0) {
                <div class="flex h-28 items-center justify-center text-center text-xs text-[#475569]">
                  <p class="font-medium">Todo el stock en niveles normales.</p>
                </div>
              } @else {
                <div class="space-y-1.5">
                  @for (a of alertasStock.alertas().slice(0, 2); track a.idProducto) {
                    <div class="flex items-center justify-between rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1.5 text-xs">
                      <div class="min-w-0 pr-2">
                        <p class="font-medium text-[#0f172a] truncate">{{ a.descripcion ?? a.codigoInterno }}</p>
                        <p class="text-[10px] text-[#b91c1c] font-medium">
                          {{ a.stockDisponible === 0 ? 'Sin stock disponible' : 'Disponible bajo: ' + a.stockDisponible + ' u. (total ' + a.stockActual + ')' }}
                        </p>
                      </div>
                      <span class="rounded bg-white border border-[#e2e8f0] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] shrink-0">
                        Mín {{ a.stockMinimo }}
                      </span>
                    </div>
                  }
                  @for (v of alertasVencimiento.alertas().slice(0, 2); track v.lote.idLote) {
                    <div class="flex items-center justify-between rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1.5 text-xs">
                      <div class="min-w-0 pr-2">
                        <p class="font-medium text-[#0f172a] truncate">
                          {{ v.lote.producto?.descripcion ?? 'Lote #' + v.lote.numeroLote }}
                        </p>
                        <p class="text-[10px] text-[#b45309] font-medium">{{ v.diasTexto }}</p>
                      </div>
                      <span class="rounded bg-white border border-[#e2e8f0] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] shrink-0">
                        {{ v.lote.cantidad }} u.
                      </span>
                    </div>
                  }
                </div>
              }
            </div>

            <div class="mt-2 pt-2 border-t border-[#f1f5f9] flex justify-between text-[11px]">
              <a routerLink="/inventario" class="font-medium text-[#0f172a] hover:underline">Ver inventario →</a>
              <a routerLink="/lotes" class="font-medium text-[#475569] hover:underline">Control de lotes →</a>
            </div>
          </div>

        </div>

        <!-- FILA 3: TOP PRODUCTOS + MEJORES CLIENTES -->
        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">

          <div class="rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-2xs">
            <div class="flex items-center justify-between border-b border-[#f1f5f9] pb-2 mb-2">
              <div>
                <h3 class="text-sm font-semibold text-[#0f172a]">Productos Más Vendidos</h3>
                <p class="text-[11px] text-[#64748b]">Mayor rotación por unidades</p>
              </div>
              <a routerLink="/productos" class="text-[11px] font-medium text-[#0f172a] hover:underline">Catálogo →</a>
            </div>

            @if (topProducts().length === 0) {
              <p class="py-3 text-center text-xs text-[#94a3b8]">Sin registros en este período.</p>
            } @else {
              <div class="divide-y divide-[#f8fafc]">
                @for (prod of topProducts().slice(0, 3); track prod.idProducto; let i = $index) {
                  <div class="flex items-center justify-between py-1.5 text-xs">
                    <div class="flex items-center gap-2.5 min-w-0 pr-3">
                      <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#f1f5f9] font-semibold text-[10px] text-[#475569]">
                        {{ i + 1 }}
                      </span>
                      <div class="min-w-0">
                        <p class="font-medium text-[#0f172a] truncate">{{ prod.descripcion }}</p>
                        @if (prod.codigoInterno) {
                          <p class="font-mono text-[10px] text-[#94a3b8]">{{ prod.codigoInterno }}</p>
                        }
                      </div>
                    </div>
                    <div class="text-right shrink-0">
                      <span class="font-semibold text-[#0f172a]">{{ prod.unidadesVendidas }} u.</span>
                      <p class="text-[10px] text-[#64748b]">{{ prod.montoTotal | currencyArs }}</p>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <div class="rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-2xs">
            <div class="flex items-center justify-between border-b border-[#f1f5f9] pb-2 mb-2">
              <div>
                <h3 class="text-sm font-semibold text-[#0f172a]">Mejores Clientes</h3>
                <p class="text-[11px] text-[#64748b]">Mayor facturación acumulada</p>
              </div>
              <a routerLink="/clientes" class="text-[11px] font-medium text-[#0f172a] hover:underline">Clientes →</a>
            </div>

            @if (topClients().length === 0) {
              <p class="py-3 text-center text-xs text-[#94a3b8]">Sin registros en este período.</p>
            } @else {
              <div class="divide-y divide-[#f8fafc]">
                @for (cli of topClients().slice(0, 3); track cli.idCliente) {
                  <div class="flex items-center justify-between py-1.5 text-xs">
                    <div class="flex items-center gap-2.5 min-w-0 pr-3">
                      <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded font-semibold text-[10px]" [class]="badgePosicion(cli.posicion)">
                        {{ cli.posicion }}
                      </span>
                      <div class="min-w-0">
                        <p class="font-medium text-[#0f172a] truncate">{{ cli.razonSocial }}</p>
                        <p class="text-[10px] text-[#94a3b8]">{{ cli.cantidadCompras }} compras</p>
                      </div>
                    </div>
                    <div class="text-right shrink-0">
                      <span class="font-semibold text-[#0f172a]">{{ cli.totalFacturado | currencyArs }}</span>
                      <p class="text-[10px] text-[#059669]">Activo</p>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

        </div>

      } @else {
        <!-- VISTA OPERATIVA (no-Admin) -->
        <div class="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-2xs">
          <div class="border-b border-[#f1f5f9] pb-3 mb-4">
            <h2 class="text-base font-bold text-[#0f172a]">Panel Operativo de Depósito</h2>
            <p class="text-xs text-[#64748b]">Supervisión en tiempo real de inventario y alertas.</p>
          </div>
          <div class="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            <div class="rounded-lg border border-[#e2e8f0] p-4 bg-[#f8fafc]">
              <div class="flex items-center justify-between mb-1.5">
                <h3 class="text-xs font-bold uppercase tracking-wider text-[#0f172a]">Stock bajo mínimo</h3>
                <span class="rounded bg-[#fee2e2] px-2 py-0.5 text-xs font-bold text-[#dc2626]">{{ alertasStock.total() }}</span>
              </div>
              <p class="text-xs text-[#64748b] mb-3">Productos que alcanzaron el umbral mínimo.</p>
              <a routerLink="/inventario" class="text-xs font-bold text-[#0f172a] hover:underline">Gestionar inventario →</a>
            </div>
            <div class="rounded-lg border border-[#e2e8f0] p-4 bg-[#f8fafc]">
              <div class="flex items-center justify-between mb-1.5">
                <h3 class="text-xs font-bold uppercase tracking-wider text-[#0f172a]">Lotes próximos a vencer</h3>
                <span class="rounded bg-[#ffedd5] px-2 py-0.5 text-xs font-bold text-[#ea580c]">{{ alertasVencimiento.total() }}</span>
              </div>
              <p class="text-xs text-[#64748b] mb-3">Lotes con vencimiento en menos de 30 días.</p>
              <a routerLink="/lotes" class="text-xs font-bold text-[#0f172a] hover:underline">Controlar lotes →</a>
            </div>
          </div>
        </div>
      }

    </section>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly statisticsApi = inject(StatisticsApiService);
  protected readonly alertasStock = inject(AlertasStockService);
  protected readonly alertasVencimiento = inject(AlertasVencimientoService);

  readonly isAdmin = this.authService.getCurrentUser()?.role === 'administrador';

  readonly nombreUsuario: string = (() => {
    const u = this.authService.getCurrentUser();
    return u?.firstName ?? u?.name ?? 'Usuario';
  })();

  readonly filtroPreset = signal<PeriodoPreset>('30d');
  readonly billing = signal<BillingStatistic | null>(null);
  readonly topProducts = signal<TopProductStatistic[]>([]);
  readonly topClients = signal<TopClientStatistic[]>([]);
  readonly diaSeleccionado = signal<BillingStatisticDay | null>(null);

  readonly chartLeftMargin = 46;
  readonly chartPlotHeight = 140;
  readonly chartTopMargin = 12;
  readonly chartBottomMargin = 22;
  readonly chartBaseWidth = 680;

  get chartSvgHeight(): number {
    return this.chartTopMargin + this.chartPlotHeight + this.chartBottomMargin;
  }

  diasFacturacion = computed<BillingStatisticDay[]>(() => {
    const raw = this.billing()?.detallePorDia ?? [];
    if (this.filtroPreset() !== 'todo' || raw.length <= 45) {
      return raw;
    }
    const porMes = new Map<string, { totalFacturado: number; cantidadVentas: number }>();
    for (const d of raw) {
      const mes = String(d.fecha).slice(0, 7);
      const prev = porMes.get(mes) ?? { totalFacturado: 0, cantidadVentas: 0 };
      porMes.set(mes, {
        totalFacturado: prev.totalFacturado + Number(d.totalFacturado),
        cantidadVentas: prev.cantidadVentas + Number(d.cantidadVentas),
      });
    }
    return Array.from(porMes.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([mes, vals]) => ({
        fecha: `${mes}-01`,
        totalFacturado: vals.totalFacturado,
        cantidadVentas: vals.cantidadVentas,
      }));
  });

  ticketPromedio = computed<number>(() => {
    const b = this.billing();
    if (!b || b.cantidadVentas === 0) return 0;
    return Number(b.totalGeneral) / b.cantidadVentas;
  });

  ventasPorDia = computed<string>(() => {
    const b = this.billing();
    const cantDias = this.diasFacturacion().length || 1;
    if (!b || b.cantidadVentas === 0) return '0';
    return (b.cantidadVentas / cantDias).toFixed(1);
  });

  maxFacturacionDia = computed<number>(() => {
    const dias = this.diasFacturacion();
    if (dias.length === 0) return 1;
    const rawMax = Math.max(...dias.map((d) => Number(d.totalFacturado)));
    if (rawMax <= 0) return 1;
    const rawStep = rawMax / 4;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const normalized = rawStep / magnitude;
    let niceStep: number;
    if (normalized <= 1) niceStep = 1 * magnitude;
    else if (normalized <= 2) niceStep = 2 * magnitude;
    else if (normalized <= 2.5) niceStep = 2.5 * magnitude;
    else if (normalized <= 5) niceStep = 5 * magnitude;
    else niceStep = 10 * magnitude;
    return niceStep * 4;
  });

  totalAlertas = computed<number>(() => {
    return this.alertasStock.total() + this.alertasVencimiento.total();
  });

  labelPeriodo = computed<string>(() => {
    const p = this.filtroPreset();
    if (p === '7d') return 'Últimos 7 días';
    if (p === '30d') return 'Últimos 30 días';
    if (p === 'mes') return 'Este mes';
    return 'Histórico completo';
  });

  points = computed<ChartPoint[]>(() => {
    const dias = this.diasFacturacion();
    if (dias.length === 0) return [];
    const count = dias.length;
    const availableWidth = this.svgWidth() - this.chartLeftMargin - 20;
    const step = count > 1 ? availableWidth / (count - 1) : availableWidth;
    return dias.map((d, i) => ({
      x: this.chartLeftMargin + (count > 1 ? i * step : availableWidth / 2),
      y: this.pointY(d.totalFacturado),
      dia: d,
    }));
  });

  peakPoint = computed<ChartPoint | null>(() => {
    const pts = this.points();
    if (pts.length === 0) return null;
    return pts.reduce((max, p) => (Number(p.dia.totalFacturado) > Number(max.dia.totalFacturado) ? p : max), pts[0]);
  });

  selectedPoint = computed<ChartPoint | null>(() => {
    const sel = this.diaSeleccionado();
    if (!sel) return null;
    return this.points().find((p) => p.dia.fecha === sel.fecha) ?? null;
  });

  splineLinePath = computed<string>(() => {
    return this.getSmoothPath(this.points());
  });

  splineAreaPath = computed<string>(() => {
    const pts = this.points();
    if (pts.length === 0) return '';
    const bottomY = this.chartTopMargin + this.chartPlotHeight;
    const line = this.splineLinePath();
    const first = pts[0];
    const last = pts[pts.length - 1];
    return `${line} L ${last.x.toFixed(1)} ${bottomY.toFixed(1)} L ${first.x.toFixed(1)} ${bottomY.toFixed(1)} Z`;
  });

  ngOnInit(): void {
    if (this.isAdmin) {
      this.cargarEstadisticas();
    }
  }

  aplicarPreset(preset: PeriodoPreset): void {
    this.filtroPreset.set(preset);
    this.diaSeleccionado.set(null);
    this.billing.set(null);
    this.cargarEstadisticas();
  }

  cargarEstadisticas(): void {
    const { desde, hasta } = this.calcularRangoFechas(this.filtroPreset());
    const filter = { desde, hasta };

    this.statisticsApi.getBilling(filter).subscribe({
      next: (b) => this.billing.set(b),
      error: () => this.billing.set(null),
    });

    this.statisticsApi.getTopProducts({ ...filter, limit: 5 }).subscribe({
      next: (p) => this.topProducts.set(p),
      error: () => this.topProducts.set([]),
    });

    this.statisticsApi.getTopClients({ ...filter, limit: 5 }).subscribe({
      next: (c) => this.topClients.set(c),
      error: () => this.topClients.set([]),
    });
  }

  private calcularRangoFechas(preset: PeriodoPreset): { desde?: string; hasta?: string } {
    const ahora = new Date();
    const hoyStr = ahora.toISOString().slice(0, 10);
    if (preset === '7d') {
      const d = new Date(ahora.getTime() - 7 * 24 * 60 * 60 * 1000);
      return { desde: d.toISOString().slice(0, 10), hasta: hoyStr };
    }
    if (preset === '30d') {
      const d = new Date(ahora.getTime() - 30 * 24 * 60 * 60 * 1000);
      return { desde: d.toISOString().slice(0, 10), hasta: hoyStr };
    }
    if (preset === 'mes') {
      const d = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
      return { desde: d.toISOString().slice(0, 10), hasta: hoyStr };
    }
    return {};
  }

  svgWidth(): number {
    return this.chartBaseWidth;
  }

  pointY(totalFacturado: number | string): number {
    const val = Number(totalFacturado);
    const max = this.maxFacturacionDia();
    const height = (val / max) * this.chartPlotHeight;
    return this.chartTopMargin + (this.chartPlotHeight - height);
  }

  getSmoothPath(points: { x: number; y: number }[]): string {
    if (points.length === 0) return '';
    if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    if (points.length === 2) {
      return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)} ${points[1].y.toFixed(1)}`;
    }
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i === 0 ? 0 : i - 1];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }

  yGuideLines(): { py: number; label: string }[] {
    const max = this.maxFacturacionDia();
    return [1, 0.75, 0.5, 0.25, 0].map((frac) => {
      const py = this.chartTopMargin + (this.chartPlotHeight - frac * this.chartPlotHeight);
      const val = max * frac;
      let label = `$${Math.round(val).toLocaleString('es-AR')}`;
      if (val >= 1_000_000) {
        label = `$${(val / 1_000_000).toFixed(1)}M`;
      } else if (val >= 1_000) {
        label = `$${(val / 1_000).toFixed(0)}k`;
      }
      return { py, label };
    });
  }

  seleccionarDia(dia: BillingStatisticDay): void {
    if (this.diaSeleccionado()?.fecha === dia.fecha) {
      this.diaSeleccionado.set(null);
    } else {
      this.diaSeleccionado.set(dia);
    }
  }

  onChartMouseMove(event: MouseEvent, svgEl: Element): void {
    const pts = this.points();
    if (pts.length === 0) return;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width === 0) return;

    const relX = ((event.clientX - rect.left) / rect.width) * this.svgWidth();
    let closest = pts[0];
    let minDist = Math.abs(relX - closest.x);
    for (let i = 1; i < pts.length; i++) {
      const d = Math.abs(relX - pts[i].x);
      if (d < minDist) {
        minDist = d;
        closest = pts[i];
      }
    }
    this.diaSeleccionado.set(closest.dia);
  }

  onChartMouseLeave(): void {
    this.diaSeleccionado.set(null);
  }

  tooltipX(x: number): number {
    const w = this.svgWidth();
    if (x < 56) return 56;
    if (x > w - 56) return w - 56;
    return x;
  }

  tooltipY(y: number): number {
    return y < 38 ? y + 38 : y;
  }

  formatFechaCompleta(fechaStr: string): string {
    const parts = fechaStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return fechaStr;
  }

  debeMostrarFecha(index: number): boolean {
    const total = this.diasFacturacion().length;
    if (total <= 10) return true;
    const step = Math.ceil(total / 8);
    return index % step === 0 || index === total - 1;
  }

  formatFechaCorta(fechaStr: string): string {
    const parts = fechaStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
    return fechaStr;
  }

  badgePosicion(posicion: number): string {
    if (posicion === 1) return 'bg-[#0f172a] text-white';
    if (posicion === 2) return 'bg-[#334155] text-white';
    if (posicion === 3) return 'bg-[#64748b] text-white';
    return 'bg-[#f1f5f9] text-[#475569]';
  }
}
