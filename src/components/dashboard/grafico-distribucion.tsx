"use client";

import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { DistribucionItem } from "@/lib/dashboard/queries";

interface Props {
  propiedades: DistribucionItem[];
  casos: DistribucionItem[];
}

const COLORES_PROPIEDADES: Record<string, string> = {
  DISPONIBLE: "#10b981",       // Esmeralda
  ARRENDADA: "#3b82f6",        // Azul
  EN_MANTENIMIENTO: "#f59e0b", // Ámbar
  INACTIVA: "#64748b",         // Gris
};

const TRADUCCION_PROPIEDADES: Record<string, string> = {
  DISPONIBLE: "Disponible",
  ARRENDADA: "Arrendada",
  EN_MANTENIMIENTO: "Mantenimiento",
  INACTIVA: "Inactiva",
};

const COLORES_CASOS: Record<string, string> = {
  ABIERTO: "#6366f1",     // Índigo
  EN_PROCESO: "#3b82f6",  // Azul
  EN_ESPERA: "#f97316",   // Naranja
  CERRADO: "#1e293b",     // Carbón
  GANADO: "#10b981",      // Verde
  PERDIDO: "#ef4444",     // Rojo
  DESISTIDO: "#94a3b8",   // Gris claro
};

const TRADUCCION_CASOS: Record<string, string> = {
  ABIERTO: "Abierto",
  EN_PROCESO: "En Proceso",
  EN_ESPERA: "En Espera",
  CERRADO: "Cerrado",
  GANADO: "Ganado",
  PERDIDO: "Perdido",
  DESISTIDO: "Desistido",
};

const COLOR_FALLBACK = "#cbd5e1";

export function GraficoDistribucion({ propiedades, casos }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="w-full h-[350px] bg-white border border-gray-100 dark:bg-zinc-900 dark:border-zinc-800 rounded-xl flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400 dark:text-zinc-500">Cargando gráficos de distribución...</p>
        </div>
      </div>
    );
  }

  // Sanitizar datos para evitar valores nulos o vacíos en el PieChart
  const dataPropiedades = propiedades
    .filter((item) => item.value > 0)
    .map((item) => ({
      name: TRADUCCION_PROPIEDADES[item.name] || item.name,
      originalKey: item.name,
      value: item.value,
    }));

  const dataCasos = casos
    .filter((item) => item.value > 0)
    .map((item) => ({
      name: TRADUCCION_CASOS[item.name] || item.name,
      originalKey: item.name,
      value: item.value,
    }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Gráfico 1: Propiedades */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 p-5 space-y-4 shadow-xs">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-zinc-50">Estado de Propiedades</h2>
          <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">Ocupación y disponibilidad de inventario</p>
        </div>

        {dataPropiedades.length === 0 ? (
          <div className="h-[220px] flex items-center justify-center text-sm text-gray-400 dark:text-zinc-500">
            Sin datos de propiedades registrados
          </div>
        ) : (
          <div className="w-full h-[220px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dataPropiedades}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {dataPropiedades.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORES_PROPIEDADES[entry.originalKey] || COLOR_FALLBACK}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--tooltip-bg)",
                    borderRadius: "12px",
                    border: "1px solid var(--tooltip-border)",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
                  }}
                  itemStyle={{ color: "var(--foreground)" }}
                  formatter={(value: any) => [`${value} unidades`, "Cantidad"]}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                  iconSize={7}
                  formatter={(value) => (
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-450 ml-1">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Gráfico 2: Casos */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 p-5 space-y-4 shadow-xs">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-zinc-50">Estado de Casos Legales</h2>
          <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">Distribución de litigios y expedientes</p>
        </div>

        {dataCasos.length === 0 ? (
          <div className="h-[220px] flex items-center justify-center text-sm text-gray-400 dark:text-zinc-500">
            Sin datos de casos registrados
          </div>
        ) : (
          <div className="w-full h-[220px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dataCasos}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {dataCasos.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORES_CASOS[entry.originalKey] || COLOR_FALLBACK}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--tooltip-bg)",
                    borderRadius: "12px",
                    border: "1px solid var(--tooltip-border)",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
                  }}
                  itemStyle={{ color: "var(--foreground)" }}
                  formatter={(value: any) => [`${value} casos`, "Cantidad"]}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                  iconSize={7}
                  formatter={(value) => (
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-450 ml-1">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
