import { EstadoPropiedad, Rol, TipoPropiedad } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buildPropiedadesWhereByRole, isAdminRole } from "@/lib/propiedades/permissions";

type SessionUser = {
  id: string;
  rol: Rol;
  nombre?: string;
};

export type PropiedadesFilters = {
  estado?: EstadoPropiedad;
  tipo?: TipoPropiedad;
  q?: string;
};

export async function listPropiedadesForUser(user: SessionUser, filters: PropiedadesFilters) {
  const q = filters.q?.trim();

  return prisma.propiedad.findMany({
    where: {
      ...buildPropiedadesWhereByRole(user),
      ...(filters.estado ? { estado: filters.estado } : {}),
      ...(filters.tipo ? { tipo: filters.tipo } : {}),
      ...(q
        ? {
            OR: [
              { nombre: { contains: q, mode: "insensitive" } },
              { direccion: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      propietario: { select: { id: true, nombre: true } },
      abogado: { select: { id: true, nombre: true } },
    },
    orderBy: { creadoEn: "desc" },
  });
}

export async function getPropiedadDetalleForUser(id: string, user: SessionUser) {
  return prisma.propiedad.findFirst({
    where: {
      id,
      ...buildPropiedadesWhereByRole(user),
    },
    include: {
      propietario: { select: { id: true, nombre: true } },
      abogado: { select: { id: true, nombre: true } },
    },
  });
}

export async function getPropiedadFormCatalogs(user: SessionUser) {
  const propietarios = await prisma.propietario.findMany({
    select: { id: true, nombre: true },
    orderBy: { nombre: "asc" },
  });

  if (isAdminRole(user.rol)) {
    const abogados = await prisma.usuario.findMany({
      where: {
        rol: { in: ["ABOGADO", "ADMIN", "SUPER_ADMIN"] },
        activo: true,
      },
      select: { id: true, nombre: true },
      orderBy: { nombre: "asc" },
    });

    return {
      propietarios,
      abogados,
      puedeElegirAbogado: true,
    };
  }

  return {
    propietarios,
    abogados: [{ id: user.id, nombre: user.nombre ?? "Abogado" }],
    puedeElegirAbogado: false,
  };
}
