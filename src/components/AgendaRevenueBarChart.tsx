/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Gráfico de barras interactivo (Recharts) del volumen de ingresos por día de la semana
 * para el módulo "Agenda Global" del Panel Admin.
 */

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';

export interface DailyRevenueDatum {
  dayKey: string;
  dayShort: string;
  dayFull: string;
  revenueUsd: number;
  completedRevenueUsd: number;
  pendingRevenueUsd: number;
  appointmentsCount: number;
}

export interface AgendaRevenueBarChartProps {
  data: DailyRevenueDatum[];
  activeFilterLabel: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailyRevenueDatum }>;
}

const RevenueTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  return (
    <div className="bg-[#0B0B0D] border border-[#D9A05B] rounded-2xl p-3.5 shadow-2xl space-y-1.5 min-w-[190px]">
      <div className="text-xs font-bold text-[#F4F4F6] border-b border-[#26262E] pb-1.5">
        {item.dayFull}
      </div>
      <div className="flex items-center justify-between gap-4 text-xs">
        <span className="text-[#A1A1AA]">Facturación total:</span>
        <span className="font-mono-tabular font-bold text-[#22C55E]">
          ${item.revenueUsd} USD
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[11px]">
        <span className="text-[#A1A1AA]">Completadas:</span>
        <span className="font-mono-tabular text-[#F4F4F6]">
          ${item.completedRevenueUsd}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[11px]">
        <span className="text-[#A1A1AA]">Pendientes:</span>
        <span className="font-mono-tabular text-[#D9A05B]">
          ${item.pendingRevenueUsd}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[11px] pt-1 border-t border-[#26262E]">
        <span className="text-[#A1A1AA]">Turnos válidos:</span>
        <span className="font-mono-tabular font-semibold text-[#F4F4F6]">
          {item.appointmentsCount}
        </span>
      </div>
    </div>
  );
};

export const AgendaRevenueBarChart: React.FC<AgendaRevenueBarChartProps> = ({
  data,
  activeFilterLabel,
}) => {
  const totalWeeklyRevenue = data.reduce((sum, d) => sum + d.revenueUsd, 0);
  const avgDailyRevenue =
    data.length > 0 ? Math.round(totalWeeklyRevenue / data.length) : 0;
  const maxDayRevenue = data.reduce(
    (maxVal, d) => (d.revenueUsd > maxVal ? d.revenueUsd : maxVal),
    0
  );
  const peakDay = data.find(
    (d) => d.revenueUsd === maxDayRevenue && maxDayRevenue > 0
  );

  return (
    <section className="bg-[#16161A] border border-[#26262E] rounded-3xl p-5 sm:p-8 shadow-2xl space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#26262E]">
        <div className="space-y-1">
          <div className="text-xs font-mono-tabular uppercase tracking-widest text-[#D9A05B] font-bold flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4" />
            <span>TENDENCIA DE FACTURACIÓN SEMANAL</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F4F4F6]">
            Volumen de Ingresos por Día de la Semana
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Filtro activo:{' '}
            <strong className="text-[#F4F4F6]">{activeFilterLabel}</strong> ·
            Excluye turnos marcados como &ldquo;No asistió&rdquo;.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E]">
            <div className="text-[10px] font-mono-tabular uppercase text-[#A1A1AA]">
              TOTAL SEMANA
            </div>
            <div className="font-mono-tabular text-lg font-bold text-[#22C55E]">
              ${totalWeeklyRevenue} USD
            </div>
          </div>

          <div className="px-4 py-2.5 rounded-2xl bg-[#0B0B0D] border border-[#26262E]">
            <div className="text-[10px] font-mono-tabular uppercase text-[#A1A1AA]">
              PROMEDIO / DÍA
            </div>
            <div className="font-mono-tabular text-lg font-bold text-[#F4F4F6]">
              ${avgDailyRevenue} USD
            </div>
          </div>

          {peakDay && (
            <div className="px-4 py-2.5 rounded-2xl bg-[#22C55E]/10 border border-[#22C55E]/40">
              <div className="text-[10px] font-mono-tabular uppercase text-[#22C55E] flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                <span>DÍA PICO</span>
              </div>
              <div className="font-mono-tabular text-sm font-bold text-[#F4F4F6]">
                {peakDay.dayShort} · ${peakDay.revenueUsd}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="w-full h-[270px] sm:h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 12, right: 12, left: -8, bottom: 4 }}
          >
            <CartesianGrid
              stroke="#26262E"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="dayShort"
              stroke="#A1A1AA"
              tick={{ fill: '#A1A1AA', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={false}
              axisLine={{ stroke: '#26262E' }}
            />
            <YAxis
              stroke="#A1A1AA"
              tick={{ fill: '#A1A1AA', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val: number) => `$${val}`}
            />
            <Tooltip
              cursor={{ fill: 'rgba(217, 160, 91, 0.08)' }}
              content={<RevenueTooltip />}
            />
            <Bar
              dataKey="revenueUsd"
              name="Ingresos ($ USD)"
              radius={[10, 10, 0, 0]}
              maxBarSize={56}
            >
              {data.map((entry) => {
                const isPeak =
                  entry.revenueUsd === maxDayRevenue && maxDayRevenue > 0;
                const fillColor =
                  entry.revenueUsd === 0
                    ? '#26262E'
                    : isPeak
                    ? '#22C55E'
                    : '#D9A05B';
                return <Cell key={entry.dayKey} fill={fillColor} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#26262E]/70 text-[11px] text-[#A1A1AA]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#22C55E]" />
            <span>Día de mayor ingreso</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#D9A05B]" />
            <span>Ingresos diarios ($ USD)</span>
          </span>
        </div>
        <span className="font-mono-tabular">
          Pasa el cursor o toca una barra para ver el detalle
        </span>
      </div>
    </section>
  );
};
