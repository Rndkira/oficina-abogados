"use client";

import { signOut } from "next-auth/react";
import { Rol } from "@prisma/client";
import {
  LogOut,
  ChevronDown,
  Sun,
  Moon,
  Bell,
  AlertCircle,
  AlertTriangle,
  Info,
} from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { useTheme } from "@/components/shared/theme-provider";
import { getAlertasAction } from "@/app/(app)/dashboard/notificaciones-actions";
import { NotificacionAlerta } from "@/lib/notificaciones/queries";

const ROL_LABELS: Record<Rol, string> = {
  SUPER_ADMIN: "Super Administrador",
  ADMIN: "Administrador",
  ABOGADO: "Abogado",
  ASISTENTE: "Asistente",
};

interface HeaderProps {
  nombre: string;
  rol: Rol;
}

function getInitials(nombre: string): string {
  return nombre
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

export function Header({ nombre, rol }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [alertas, setAlertas] = useState<NotificacionAlerta[]>([]);
  const [, startTransition] = useTransition();

  const { theme, setTheme } = useTheme();

  // Cargar alertas automáticas en tiempo real
  useEffect(() => {
    startTransition(async () => {
      const res = await getAlertasAction();
      if (res.success && res.data) {
        setAlertas(res.data);
      }
    });
  }, []);

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0 transition-colors dark:bg-zinc-900 dark:border-zinc-800">
      {/* Left — page title placeholder (filled by each page) */}
      <div />

      {/* Right — user menu + theme toggle + alerts */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Toggle Theme Button */}
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-50 transition-colors dark:text-zinc-400 dark:hover:bg-zinc-800"
          title={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          id="theme-toggle-btn"
        >
          <div className="relative w-5 h-5">
            <Sun className="w-5 h-5 absolute inset-0 transition-all duration-500 rotate-0 scale-100 dark:rotate-90 dark:scale-0 text-amber-500" />
            <Moon className="w-5 h-5 absolute inset-0 transition-all duration-500 -rotate-90 scale-0 dark:rotate-0 dark:scale-100 text-blue-400 dark:text-blue-300" />
          </div>
        </button>

        {/* Bell Alerts */}
        <div className="relative">
          <button
            onClick={() => setAlertsOpen(!alertsOpen)}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-50 dark:text-zinc-400 dark:hover:bg-zinc-800 transition relative"
            title="Alertas y notificaciones"
            id="notifications-bell-btn"
          >
            <Bell className="w-5 h-5" />
            {alertas.length > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-600 border border-white dark:border-zinc-900 rounded-full flex items-center justify-center text-[9px] font-bold text-white">
                {alertas.length}
              </span>
            )}
          </button>

          {alertsOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setAlertsOpen(false)} />
              <div className="absolute right-0 top-full mt-1 w-80 bg-white dark:bg-zinc-900 rounded-xl shadow-lg border border-gray-200 dark:border-zinc-800 py-2 z-20 max-h-[380px] flex flex-col">
                <div className="px-4 py-2 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between flex-shrink-0">
                  <span className="text-xs font-semibold text-gray-900 dark:text-zinc-200">Alertas Operativas</span>
                  {alertas.length > 0 && (
                    <span className="text-[10px] font-semibold text-red-600 bg-red-50 dark:bg-red-950/30 px-1.5 py-0.5 rounded">
                      {alertas.length} pendientes
                    </span>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto min-h-0 divide-y divide-gray-50 dark:divide-zinc-800">
                  {alertas.length === 0 ? (
                    <div className="py-8 text-center text-xs text-gray-400 dark:text-zinc-500">
                      Sin alertas pendientes en este momento
                    </div>
                  ) : (
                    alertas.map((a) => {
                      let Icon = Info;
                      let colorClass = "text-blue-600 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40";
                      if (a.nivel === "error") {
                        Icon = AlertCircle;
                        colorClass = "text-red-600 bg-red-50 dark:bg-red-950/40 dark:text-red-400 border border-red-100 dark:border-red-900/40";
                      } else if (a.nivel === "warning") {
                        Icon = AlertTriangle;
                        colorClass = "text-amber-600 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-100 dark:border-amber-900/40";
                      }

                      return (
                        <a
                          key={a.id}
                          href={a.enlace}
                          onClick={() => setAlertsOpen(false)}
                          className="px-4 py-3 flex items-start gap-3 hover:bg-gray-50 dark:hover:bg-zinc-800/40 transition-colors"
                        >
                          <div className={`p-1.5 rounded-lg flex-shrink-0 ${colorClass}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-gray-900 dark:text-zinc-150 leading-tight">
                              {a.titulo}
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-zinc-400 mt-1 leading-snug break-words">
                              {a.mensaje}
                            </p>
                          </div>
                        </a>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Profile User Dropdown */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-lg px-3 py-2 transition"
          >
            {/* Avatar */}
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold text-white">{getInitials(nombre)}</span>
            </div>

            {/* Info */}
            <div className="text-left hidden sm:block">
              <p className="text-sm font-medium text-gray-900 dark:text-zinc-200 leading-tight">{nombre}</p>
              <p className="text-xs text-gray-500 dark:text-zinc-400 leading-tight">{ROL_LABELS[rol]}</p>
            </div>

            <ChevronDown className="w-4 h-4 text-gray-400" />
          </button>

          {/* Dropdown menu */}
          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-zinc-900 rounded-xl shadow-lg border border-gray-200 dark:border-zinc-800 py-1 z-20">
                <div className="px-4 py-2 border-b border-gray-100 dark:border-zinc-800">
                  <p className="text-xs font-medium text-gray-900 dark:text-zinc-200 truncate">{nombre}</p>
                  <p className="text-xs text-gray-500 dark:text-zinc-400">{ROL_LABELS[rol]}</p>
                </div>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    signOut({ callbackUrl: "/login" });
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                >
                  <LogOut className="w-4 h-4" />
                  Cerrar sesión
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
