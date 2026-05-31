"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Rol } from "@prisma/client";
import {
  LayoutDashboard,
  Building2,
  Users,
  UserCheck,
  FileText,
  CreditCard,
  Scale,
  UserCircle,
  BarChart3,
  Settings,
  Briefcase,
  Calendar,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  roles?: Rol[];
  disabled?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: "",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/calendario", label: "Calendario", icon: Calendar },
    ],
  },
  {
    label: "Propiedades",
    items: [
      { href: "/propiedades", label: "Propiedades", icon: Building2 },
      { href: "/propietarios", label: "Propietarios", icon: UserCheck },
      { href: "/inquilinos", label: "Inquilinos", icon: Users },
      { href: "/contratos", label: "Contratos", icon: FileText },
      { href: "/pagos", label: "Pagos", icon: CreditCard },
    ],
  },
  {
    label: "Legal",
    items: [
      { href: "/casos", label: "Casos", icon: Scale },
      { href: "/clientes", label: "Clientes", icon: UserCircle },
    ],
  },
  {
    label: "Administración",
    items: [
      { href: "/reportes", label: "Reportes", icon: BarChart3 },
      {
        href: "/usuarios",
        label: "Usuarios",
        icon: Settings,
        roles: ["ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
];

interface SidebarProps {
  rol: Rol;
}

function isRouteActive(pathname: string, href: string) {
  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const Icon = item.icon;

  if (item.disabled) {
    return (
      <span
        className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-300 dark:text-zinc-700 cursor-not-allowed"
        title="Próximamente"
      >
        <Icon className="w-4 h-4 flex-shrink-0 text-gray-300 dark:text-zinc-750" />
        {item.label}
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        isActive
          ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
      }`}
    >
      <Icon
        className={`w-4 h-4 flex-shrink-0 ${
          isActive ? "text-blue-600 dark:text-blue-400" : "text-gray-400 dark:text-zinc-500"
        }`}
      />
      {item.label}
    </Link>
  );
}

export function Sidebar({ rol }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="w-64 min-h-screen bg-white dark:bg-zinc-900 border-r border-gray-200 dark:border-zinc-800 flex flex-col transition-colors">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-gray-200 dark:border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900 dark:text-zinc-200 leading-tight">Oficina</p>
            <p className="text-xs text-gray-500 dark:text-zinc-400 leading-tight">de Abogados</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.roles || item.roles.includes(rol)
          );

          if (visibleItems.length === 0) return null;

          return (
            <div key={group.label || "main"}>
              {group.label && (
                <p className="px-3 mb-1.5 text-xs font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const isActive = isRouteActive(pathname, item.href);

                  return (
                    <NavLink key={item.href} item={item} isActive={isActive} />
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
