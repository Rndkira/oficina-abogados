"use client";

import { signOut } from "next-auth/react";
import { Rol } from "@prisma/client";
import { LogOut, ChevronDown } from "lucide-react";
import { useState } from "react";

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

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
      {/* Left — page title placeholder (filled by each page) */}
      <div />

      {/* Right — user menu */}
      <div className="relative">
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex items-center gap-3 hover:bg-gray-50 rounded-lg px-3 py-2 transition"
        >
          {/* Avatar */}
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-white">{getInitials(nombre)}</span>
          </div>

          {/* Info */}
          <div className="text-left hidden sm:block">
            <p className="text-sm font-medium text-gray-900 leading-tight">{nombre}</p>
            <p className="text-xs text-gray-500 leading-tight">{ROL_LABELS[rol]}</p>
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
            <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl shadow-lg border border-gray-200 py-1 z-20">
              <div className="px-4 py-2 border-b border-gray-100">
                <p className="text-xs font-medium text-gray-900 truncate">{nombre}</p>
                <p className="text-xs text-gray-500">{ROL_LABELS[rol]}</p>
              </div>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  signOut({ callbackUrl: "/login" });
                }}
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition"
              >
                <LogOut className="w-4 h-4" />
                Cerrar sesión
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
