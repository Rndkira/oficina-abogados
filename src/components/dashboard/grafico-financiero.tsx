"use client";

import { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { MensualidadFinanciera } from "@/lib/dashboard/queries";

interface Props {
  datos: MensualidadFinanciera[];
}

function formatMonto(monto: number): string {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 0,
  }).format(monto);
}

export function GraficoFinanciero({ datos }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="w-full h-[350px] bg-white border border-gray-100 dark:bg-zinc-900 dark:border-zinc-800 rounded-xl flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400 dark:text-zinc-500">Cargando gráfico financiero...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 p-5 space-y-4 shadow-xs">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-zinc-50">Evolución Financiera</h2>
        <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">Ingresos vs. Pendientes del año en curso</p>
      </div>

      <div className="w-full h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={datos}
            margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
          >
            <defs>
              {/* Degradado para Ingresos Brutos */}
              <linearGradient id="colorBrutos" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
              </linearGradient>
              {/* Degradado para Comisiones Neto */}
              <linearGradient id="colorComisiones" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
              </linearGradient>
              {/* Degradado para Pendientes */}
              <linearGradient id="colorPendientes" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
            
            <XAxis
              dataKey="mes"
              tickLine={false}
              axisLine={false}
              dy={10}
              tick={{ fill: "var(--chart-text)", fontSize: 12 }}
            />
            
            <YAxis
              tickLine={false}
              axisLine={false}
              dx={-10}
              tickFormatter={(value) => `$${value / 1000}k`}
              tick={{ fill: "var(--chart-text)", fontSize: 12 }}
            />

            <Tooltip
              contentStyle={{
                backgroundColor: "var(--tooltip-bg)",
                borderRadius: "12px",
                border: "1px solid var(--tooltip-border)",
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
                padding: "10px 14px",
              }}
              formatter={(value, name) => {
                const labelMap: Record<string, string> = {
                  ingresosBrutos: "Ingreso Bruto",
                  comisiones: "Comisión Oficina (Neto)",
                  pendientes: "Pendiente de Cobro",
                };
                const key = String(name ?? "");
                return [formatMonto(Number(value)), labelMap[key] || key];
              }}
              labelStyle={{ fontWeight: 600, color: "var(--tooltip-label)", marginBottom: "4px" }}
            />

            <Legend
              verticalAlign="top"
              height={36}
              iconType="circle"
              iconSize={8}
              formatter={(value) => {
                const labelMap: Record<string, string> = {
                  ingresosBrutos: "Ingreso Bruto",
                  comisiones: "Comisión Neto",
                  pendientes: "Pendiente",
                };
                return <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">{labelMap[value] || value}</span>;
              }}
            />

            <Area
              type="monotone"
              dataKey="ingresosBrutos"
              stroke="#4f46e5"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorBrutos)"
            />

            <Area
              type="monotone"
              dataKey="comisiones"
              stroke="#10b981"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorComisiones)"
            />

            <Area
              type="monotone"
              dataKey="pendientes"
              stroke="#f59e0b"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              fillOpacity={1}
              fill="url(#colorPendientes)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
