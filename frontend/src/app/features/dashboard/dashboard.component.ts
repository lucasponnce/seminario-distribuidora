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

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, FormsModule, CurrencyArsPipe],
  template: `
    <section class="mx-auto max-w-7xl space-y-3.5">
      <!-- HEADER COMPACTO: Título + Selector de período en 1 sola línea -->
      <div class="flex items-center justify-between border-b border-[#f0f0f0] pb-2.5">
        <div>
          <h2 class="text-xl font-bold tracking-tight text-[#18181b]">Panel principal</h2>
          <p class="text-[11px] text-[#71717a]">
            @if (isAdmin) {
              Tablero de control ejecutivo de la distribuidora
            } @else {
              Resumen operativo de depósito e inventario
            }
          </p>
        </div>

        @if (isAdmin) {
          <!-- Selector rápido de período tipo pastilla compacta -->
          <div class="inline-flex rounded-lg border border-[#e4e4e7] bg-[#f4f4f5] p-0.5 text-[11px] font-medium">
            <button
              type="button"
              (click)="aplicarPreset('7d')"
              [class]="filtroPreset() === '7d' ? 'bg-white text-[#18181b] shadow-2xs rounded-md px-2.5 py-1 font-semibold' : 'text-[#71717a] hover:text-[#18181b] px-2.5 py-1'"
            >
              7 días
            </button>
            <button
              type="button"
              (click)="aplicarPreset('30d')"
              [class]="filtroPreset() === '30d' ? 'bg-white text-[#18181b] shadow-2xs rounded-md px-2.5 py-1 font-semibold' : 'text-[#71717a] hover:text-[#18181b] px-2.5 py-1'"
            >
              30 días
            </button>
            <button
              type="button"
              (click)="aplicarPreset('mes')"
              [class]="filtroPreset() === 'mes' ? 'bg-white text-[#18181b] shadow-2xs rounded-md px-2.5 py-1 font-semibold' : 'text-[#71717a] hover:text-[#18181b] px-2.5 py-1'"
            >
              Este mes
            </button>
            <button
              type="button"
              (click)="aplicarPreset('todo')"
              [class]="filtroPreset() === 'todo' ? 'bg-white text-[#18181b] shadow-2xs rounded-md px-2.5 py-1 font-semibold' : 'text-[#71717a] hover:text-[#18181b] px-2.5 py-1'"
            >
              Histórico
            </button>
          </div>
        }
      </div>

      <!-- FILA 1: KPIs SUPERIORES (Estilo Salleist, 3 columnas simétricas en desktop) -->
      @if (isAdmin) {
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <!-- KPI 1: Facturación -->
          <div class="rounded-xl border border-[#e4e4e7] bg-white p-3.5 shadow-2xs flex flex-col justify-between">
            <div class="flex items-center justify-between text-[11px] text-[#71717a]">
              <span class="font-medium uppercase tracking-wider">Facturación</span>
              <span class="flex h-6 w-6 items-center justify-center rounded-md bg-[#f4f4f5] text-[#18181b]">
                <span class="material-symbols-outlined text-[15px]">payments</span>
              </span>
            </div>
            <p class="mt-1 text-2xl font-bold tracking-tight text-[#18181b]">
              {{ billing()?.totalGeneral | currencyArs }}
            </p>
            <span class="text-[10px] text-[#a1a1aa]">{{ labelPeriodo() }}</span>
          </div>

          <!-- KPI 2: Ventas -->
          <div class="rounded-xl border border-[#e4e4e7] bg-white p-3.5 shadow-2xs flex flex-col justify-between">
            <div class="flex items-center justify-between text-[11px] text-[#71717a]">
              <span class="font-medium uppercase tracking-wider">Ventas</span>
              <span class="flex h-6 w-6 items-center justify-center rounded-md bg-[#f4f4f5] text-[#18181b]">
                <span class="material-symbols-outlined text-[15px]">shopping_bag</span>
              </span>
            </div>
            <p class="mt-1 text-2xl font-bold tracking-tight text-[#18181b]">
              {{ billing()?.cantidadVentas ?? 0 }}
            </p>
            <span class="text-[10px] text-[#a1a1aa]">Operaciones concretadas</span>
          </div>

          <!-- KPI 3: Ticket Promedio -->
          <div class="rounded-xl border border-[#e4e4e7] bg-white p-3.5 shadow-2xs flex flex-col justify-between">
            <div class="flex items-center justify-between text-[11px] text-[#71717a]">
              <span class="font-medium uppercase tracking-wider">Ticket Promedio</span>
              <span class="flex h-6 w-6 items-center justify-center rounded-md bg-[#f4f4f5] text-[#18181b]">
                <span class="material-symbols-outlined text-[15px]">receipt_long</span>
              </span>
            </div>
            <p class="mt-1 text-2xl font-bold tracking-tight text-[#18181b]">
              {{ ticketPromedio() | currencyArs }}
            </p>
            <span class="text-[10px] text-[#a1a1aa]">Por operación</span>
          </div>
        </div>
      }

      <!-- FILA 2: GRÁFICA DE FACTURACIÓN + TOP PRODUCTOS (7 cols / 5 cols, compactos) -->
      @if (isAdmin) {
        <div class="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
          <!-- Gráfica de Facturación Diaria (7 cols) -->
          <div class="rounded-xl border border-[#e4e4e7] bg-white p-3.5 shadow-2xs lg:col-span-7 flex flex-col justify-between">
            <div class="mb-2 flex items-center justify-between">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-[#18181b]">Evolución de facturación</h3>
                <p class="text-[10px] text-[#71717a]">
                  @if (diaSeleccionado()) {
                    <span class="font-medium text-[#18181b]">{{ formatFechaCompleta(diaSeleccionado()!.fecha) }}: </span>
                    <strong class="text-[#16a34a]">{{ diaSeleccionado()!.totalFacturado | currencyArs }}</strong>
                    <span> en {{ diaSeleccionado()!.cantidadVentas }} {{ diaSeleccionado()!.cantidadVentas === 1 ? 'venta' : 'ventas' }}</span>
                  } @else {
                    <span>Monto diario recaudado (click en una barra para ver detalle)</span>
                  }
                </p>
              </div>
              <div class="flex items-center gap-2">
                @if (diaSeleccionado()) {
                  <button
                    type="button"
                    (click)="diaSeleccionado.set(null)"
                    class="rounded bg-[#f4f4f5] px-1.5 py-0.5 text-[9px] font-semibold text-[#71717a] hover:bg-[#e4e4e7] hover:text-[#18181b]"
                  >
                    Ver total
                  </button>
                }
                <span class="text-xs font-bold text-[#16a34a]">
                  {{ (diaSeleccionado() ? diaSeleccionado()!.totalFacturado : billing()?.totalGeneral) | currencyArs }}
                </span>
              </div>
            </div>

            @if (diasFacturacion().length === 0) {
              <div class="flex h-32 items-center justify-center text-xs text-[#a1a1aa]">
                No hay ventas en este período.
              </div>
            } @else {
              <!-- Contenedor con scroll horizontal suave si son muchos días (Histórico) -->
              <div class="w-full overflow-x-auto pb-1">
                <svg
                  [attr.width]="svgWidth()"
                  height="125"
                  class="block"
                >
                  <!-- Líneas guía -->
                  @for (y of yGuideLines(); track y.py) {
                    <line
                      [attr.x1]="chartLeftMargin"
                      [attr.y1]="y.py"
                      [attr.x2]="svgWidth() - 10"
                      [attr.y2]="y.py"
                      stroke="#f4f4f5"
                      stroke-width="1"
                    />
                    <text
                      [attr.x]="chartLeftMargin - 6"
                      [attr.y]="y.py + 3"
                      text-anchor="end"
                      font-size="8.5"
                      fill="#a1a1aa"
                    >{{ y.label }}</text>
                  }

                  <!-- Barras interactivas -->
                  @for (dia of diasFacturacion(); track dia.fecha; let i = $index) {
                    <g
                      class="cursor-pointer group"
                      (click)="seleccionarDia(dia)"
                    >
                      <!-- Zona de click ampliada y transparente -->
                      <rect
                        [attr.x]="barX(i) - 2"
                        [attr.y]="chartTopMargin"
                        [attr.width]="barWidth() + 4"
                        [attr.height]="chartPlotHeight"
                        fill="transparent"
                      />

                      <!-- Barra visual -->
                      <rect
                        [attr.x]="barX(i)"
                        [attr.y]="barY(dia.totalFacturado)"
                        [attr.width]="barWidth()"
                        [attr.height]="barHeight(dia.totalFacturado)"
                        [attr.fill]="diaSeleccionado()?.fecha === dia.fecha ? '#16a34a' : '#18181b'"
                        rx="3"
                        class="transition-all duration-150 group-hover:fill-[#3f3f46]"
                      >
                        <title>{{ dia.fecha }}: {{ dia.totalFacturado | currencyArs }} ({{ dia.cantidadVentas }} ventas)</title>
                      </rect>

                      <!-- Fechas espaciadas para NUNCA superponerse -->
                      @if (debeMostrarFecha(i) || diaSeleccionado()?.fecha === dia.fecha) {
                        <text
                          [attr.x]="barX(i) + barWidth() / 2"
                          [attr.y]="122"
                          text-anchor="middle"
                          font-size="8.5"
                          [attr.fill]="diaSeleccionado()?.fecha === dia.fecha ? '#16a34a' : '#71717a'"
                          [attr.font-weight]="diaSeleccionado()?.fecha === dia.fecha ? 'bold' : '500'"
                        >{{ formatFechaCorta(dia.fecha) }}</text>
                      }
                    </g>
                  }
                </svg>
              </div>
            }
          </div>

          <!-- Top 5 Productos más Vendidos (5 cols) -->
          <div class="rounded-xl border border-[#e4e4e7] bg-white p-3.5 shadow-2xs lg:col-span-5 flex flex-col justify-between">
            <div>
              <div class="mb-2 flex items-center justify-between">
                <div>
                  <h3 class="text-xs font-bold uppercase tracking-wider text-[#18181b]">Top productos</h3>
                  <p class="text-[10px] text-[#71717a]">Más vendidos por unidades</p>
                </div>
                <a routerLink="/productos" class="text-[10px] font-semibold text-[#18181b] hover:underline">
                  Ver catálogo →
                </a>
              </div>

              @if (topProducts().length === 0) {
                <div class="flex h-32 items-center justify-center text-xs text-[#a1a1aa]">
                  Sin registros en el período.
                </div>
              } @else {
                <div class="space-y-2">
                  @for (prod of topProducts().slice(0, 4); track prod.idProducto; let i = $index) {
                    <div class="space-y-0.5">
                      <div class="flex items-center justify-between text-xs">
                        <div class="truncate max-w-[190px]" [title]="prod.descripcion">
                          <span class="font-bold text-[#71717a] mr-1 text-[11px]">#{{ i + 1 }}</span>
                          <span class="font-medium text-[#18181b]">{{ prod.descripcion }}</span>
                        </div>
                        <span class="font-bold text-[#18181b] shrink-0 text-xs">
                          {{ prod.unidadesVendidas }} u.
                        </span>
                      </div>
                      <div class="flex items-center gap-2">
                        <div class="h-1 flex-1 overflow-hidden rounded-full bg-[#f4f4f5]">
                          <div
                            class="h-full rounded-full bg-[#18181b]"
                            [style.width.%]="calcPorcentajeProducto(prod.unidadesVendidas)"
                          ></div>
                        </div>
                        <span class="text-[10px] text-[#71717a] shrink-0 font-medium">
                          {{ prod.montoTotal | currencyArs }}
                        </span>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>

        <!-- FILA 3: RANKING DE CLIENTES (6 cols) + ALERTAS DE DEPÓSITO COMPACTAS (6 cols) -->
        <div class="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
          <!-- Ranking de Clientes (6 cols) -->
          <div class="rounded-xl border border-[#e4e4e7] bg-white p-3.5 shadow-2xs lg:col-span-6 flex flex-col justify-between">
            <div>
              <div class="mb-2 flex items-center justify-between">
                <div>
                  <h3 class="text-xs font-bold uppercase tracking-wider text-[#18181b]">Ranking de clientes</h3>
                  <p class="text-[10px] text-[#71717a]">Top compradores por facturación</p>
                </div>
                <a routerLink="/clientes" class="text-[10px] font-semibold text-[#18181b] hover:underline">
                  Ver clientes →
                </a>
              </div>

              @if (topClients().length === 0) {
                <div class="py-6 text-center text-xs text-[#a1a1aa]">
                  Sin datos en el período.
                </div>
              } @else {
                <div class="divide-y divide-[#f4f4f5]">
                  @for (cli of topClients().slice(0, 4); track cli.idCliente) {
                    <div class="flex items-center justify-between py-1.5 text-xs">
                      <div class="flex items-center gap-2 min-w-0">
                        <span
                          class="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold"
                          [class]="badgePosicion(cli.posicion)"
                        >
                          {{ cli.posicion }}
                        </span>
                        <div class="truncate">
                          <span class="truncate font-semibold text-[#18181b]">{{ cli.razonSocial }}</span>
                          <span class="text-[10px] text-[#a1a1aa] ml-1.5">({{ cli.cantidadCompras }} compras)</span>
                        </div>
                      </div>
                      <span class="shrink-0 font-bold text-[#18181b] ml-2 text-xs">
                        {{ cli.totalFacturado | currencyArs }}
                      </span>
                    </div>
                  }
                </div>
              }
            </div>
          </div>

          <!-- Alertas Críticas de Depósito (6 cols, compactas y profesionales) -->
          <div class="rounded-xl border border-[#e4e4e7] bg-white p-3.5 shadow-2xs lg:col-span-6 flex flex-col justify-between">
            <div>
              <div class="mb-2 flex items-center justify-between">
                <div>
                  <h3 class="text-xs font-bold uppercase tracking-wider text-[#18181b]">Alertas operativas de depósito</h3>
                  <p class="text-[10px] text-[#71717a]">Artículos bajo mínimo y lotes en riesgo</p>
                </div>
                <a routerLink="/inventario" class="text-[10px] font-semibold text-[#dc2626] hover:underline">
                  Ver inventario →
                </a>
              </div>

              @if (totalAlertas() === 0) {
                <div class="flex h-24 items-center justify-center gap-2 text-xs font-medium text-[#16a34a]">
                  <span class="material-symbols-outlined text-sm">check_circle</span>
                  <span>Todo el stock se encuentra en niveles normales.</span>
                </div>
              } @else {
                <div class="space-y-1.5">
                  <!-- Stock mínimo más crítico (máximo 2) -->
                  @for (a of alertasStock.alertas().slice(0, 2); track a.idProducto) {
                    <div class="flex items-center justify-between rounded-lg border border-[#fecaca] bg-[#fffbfa] px-2.5 py-1 text-xs">
                      <div class="flex items-center gap-1.5 truncate">
                        <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-[#dc2626]"></span>
                        <span class="truncate font-medium text-[#18181b]">{{ a.descripcion ?? a.codigoInterno }}</span>
                      </div>
                      <span class="shrink-0 font-bold text-[#dc2626] ml-2 text-[11px]">
                        {{ a.stockActual === 0 ? '0 u. (SIN STOCK)' : a.stockActual + ' / mín ' + a.stockMinimo }}
                      </span>
                    </div>
                  }

                  <!-- Lotes por vencer más críticos (máximo 2) -->
                  @for (v of alertasVencimiento.alertas().slice(0, 2); track v.lote.idLote) {
                    <div class="flex items-center justify-between rounded-lg border border-[#fed7aa] bg-[#fffdf5] px-2.5 py-1 text-xs">
                      <div class="flex items-center gap-1.5 truncate">
                        <span class="h-1.5 w-1.5 shrink-0 rounded-full" [class]="v.dias < 0 ? 'bg-[#dc2626]' : 'bg-[#ea580c]'"></span>
                        <span class="truncate font-medium text-[#18181b]">
                          {{ v.lote.producto?.descripcion ?? 'Lote #' + v.lote.numeroLote }}
                        </span>
                      </div>
                      <span class="shrink-0 font-semibold text-[11px] ml-2" [class]="v.dias < 0 ? 'text-[#dc2626]' : 'text-[#ea580c]'">
                        {{ v.diasTexto }} ({{ v.lote.cantidad }} u.)
                      </span>
                    </div>
                  }
                </div>
              }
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

  readonly filtroPreset = signal<PeriodoPreset>('30d');
  readonly billing = signal<BillingStatistic | null>(null);
  readonly topProducts = signal<TopProductStatistic[]>([]);
  readonly topClients = signal<TopClientStatistic[]>([]);
  readonly diaSeleccionado = signal<BillingStatisticDay | null>(null);

  readonly chartLeftMargin = 55;
  readonly chartPlotHeight = 85;
  readonly chartTopMargin = 12;

  diasFacturacion = computed<BillingStatisticDay[]>(() => {
    return this.billing()?.detallePorDia ?? [];
  });

  ticketPromedio = computed<number>(() => {
    const b = this.billing();
    if (!b || b.cantidadVentas === 0) return 0;
    return Number(b.totalGeneral) / b.cantidadVentas;
  });

  maxFacturacionDia = computed<number>(() => {
    const dias = this.diasFacturacion();
    if (dias.length === 0) return 1;
    const max = Math.max(...dias.map((d) => Number(d.totalFacturado)));
    return max > 0 ? max : 1;
  });

  maxUnidadesVendidas = computed<number>(() => {
    const prods = this.topProducts();
    if (prods.length === 0) return 1;
    const max = Math.max(...prods.map((p) => p.unidadesVendidas));
    return max > 0 ? max : 1;
  });

  totalAlertas = computed<number>(() => {
    return this.alertasStock.total() + this.alertasVencimiento.total();
  });

  labelPeriodo = computed<string>(() => {
    const p = this.filtroPreset();
    if (p === '7d') return 'Últimos 7 días';
    if (p === '30d') return 'Últimos 30 días';
    if (p === 'mes') return 'Este mes';
    return 'Histórico';
  });

  ngOnInit(): void {
    if (this.isAdmin) {
      this.cargarEstadisticas();
    }
  }

  aplicarPreset(preset: PeriodoPreset): void {
    this.filtroPreset.set(preset);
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

  readonly chartBaseWidth = 520;

  svgWidth(): number {
    const slots = this.diasFacturacion().length;
    // Si hay más de 20 días (ej: 30 días o Histórico), el SVG tiene ancho suficiente y scrollea suavemente
    if (slots > 20) {
      return this.chartLeftMargin + slots * 24 + 20;
    }
    // Períodos de 7 días o pocos días: usa exactamente el ancho base para ocupar el 100% de la card
    return this.chartBaseWidth;
  }

  barWidth(): number {
    const count = this.diasFacturacion().length || 1;
    if (count > 20) {
      return 14;
    }
    const availableWidth = this.chartBaseWidth - this.chartLeftMargin - 20;
    const computedW = (availableWidth / count) * 0.6;
    return Math.max(10, Math.min(36, computedW));
  }

  barX(index: number): number {
    const count = this.diasFacturacion().length || 1;
    if (count > 20) {
      return this.chartLeftMargin + index * 24 + 5;
    }
    const availableWidth = this.chartBaseWidth - this.chartLeftMargin - 20;
    const step = availableWidth / count;
    const w = this.barWidth();
    return this.chartLeftMargin + index * step + (step - w) / 2;
  }

  seleccionarDia(dia: BillingStatisticDay): void {
    if (this.diaSeleccionado()?.fecha === dia.fecha) {
      this.diaSeleccionado.set(null);
    } else {
      this.diaSeleccionado.set(dia);
    }
  }

  formatFechaCompleta(fechaStr: string): string {
    const parts = fechaStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return fechaStr;
  }

  barY(totalFacturado: number | string): number {
    const val = Number(totalFacturado);
    const max = this.maxFacturacionDia();
    const height = (val / max) * this.chartPlotHeight;
    return this.chartTopMargin + (this.chartPlotHeight - height);
  }

  barHeight(totalFacturado: number | string): number {
    const val = Number(totalFacturado);
    const max = this.maxFacturacionDia();
    return Math.max(2, (val / max) * this.chartPlotHeight);
  }

  yGuideLines(): { py: number; label: string }[] {
    const max = this.maxFacturacionDia();
    return [1, 0.5, 0].map((frac) => {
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

  debeMostrarFecha(index: number): boolean {
    const total = this.diasFacturacion().length;
    if (total <= 8) return true;
    const step = Math.ceil(total / 6);
    return index % step === 0 || index === total - 1;
  }

  formatFechaCorta(fechaStr: string): string {
    const parts = fechaStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}`;
    }
    return fechaStr;
  }

  calcPorcentajeProducto(unidades: number): number {
    const max = this.maxUnidadesVendidas();
    return Math.round((unidades / max) * 100);
  }

  badgePosicion(posicion: number): string {
    if (posicion === 1) return 'bg-[#fef08a] text-[#854d0e] font-bold';
    if (posicion === 2) return 'bg-[#f4f4f5] text-[#3f3f46] font-bold';
    if (posicion === 3) return 'bg-[#fed7aa] text-[#9a3412] font-bold';
    return 'bg-[#f4f4f5] text-[#71717a]';
  }
}
