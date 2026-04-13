import { EstadoCaso, Prisma, Rol, TipoCaso } from "@prisma/client";

import { buildCasosWhereByRole, isAdminRole } from "@/lib/casos/permissions";
import { prisma } from "@/lib/prisma";

type SessionUser = {
  id: string;
  rol: Rol;
  nombre?: string;
};

export type CasosFilters = {
  search?: string;
  estado?: EstadoCaso;
  tipo?: TipoCaso;
  page?: number;
  pageSize?: number;
};

function normalizeOptional(value?: string | null): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

export async function getCasosForUser(user: SessionUser, filters: CasosFilters = {}) {
  const search = filters.search?.trim();
  const page = Number.isInteger(filters.page) && (filters.page ?? 0) > 0 ? (filters.page as number) : 1;
  const pageSize =
    Number.isInteger(filters.pageSize) && (filters.pageSize ?? 0) > 0 ? (filters.pageSize as number) : 10;
  const skip = (page - 1) * pageSize;

  const where: Prisma.CasoWhereInput = {
    ...buildCasosWhereByRole(user),
    ...(filters.estado ? { estado: filters.estado } : {}),
    ...(filters.tipo ? { tipo: filters.tipo } : {}),
    ...(search
      ? {
          OR: [
            {
              numero: {
                contains: search,
                mode: Prisma.QueryMode.insensitive,
              },
            },
            {
              titulo: {
                contains: search,
                mode: Prisma.QueryMode.insensitive,
              },
            },
            {
              expediente: {
                contains: search,
                mode: Prisma.QueryMode.insensitive,
              },
            },
            {
              cliente: {
                nombre: {
                  contains: search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
            },
          ],
        }
      : {}),
  };

  const [casos, total] = await Promise.all([
    prisma.caso.findMany({
      where,
      include: {
        cliente: {
          select: {
            id: true,
            nombre: true,
          },
        },
        abogado: {
          select: {
            id: true,
            nombre: true,
          },
        },
      },
      orderBy: { creadoEn: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.caso.count({ where }),
  ]);

  return {
    casos,
    total,
    page,
    pageSize,
  };
}

export async function getCasoByIdForUser(id: string, user: SessionUser) {
  return prisma.caso.findFirst({
    where: {
      id,
      ...buildCasosWhereByRole(user),
    },
    include: {
      cliente: {
        select: {
          id: true,
          nombre: true,
          tipo: true,
          email: true,
          telefono: true,
        },
      },
      abogado: {
        select: {
          id: true,
          nombre: true,
        },
      },
      _count: {
        select: {
          audiencias: true,
          documentos: true,
          honorarios: true,
        },
      },
    },
  });
}

export async function getCasoFormCatalogs(user: SessionUser) {
  const clientes = await prisma.clienteLegal.findMany({
    select: {
      id: true,
      nombre: true,
    },
    orderBy: { nombre: "asc" },
  });

  if (isAdminRole(user.rol)) {
    const abogados = await prisma.usuario.findMany({
      where: {
        rol: { in: ["ABOGADO", "ADMIN", "SUPER_ADMIN"] },
        activo: true,
      },
      select: {
        id: true,
        nombre: true,
      },
      orderBy: { nombre: "asc" },
    });

    return {
      clientes,
      abogados,
      puedeElegirAbogado: true,
    };
  }

  return {
    clientes,
    abogados: [{ id: user.id, nombre: user.nombre ?? "Abogado" }],
    puedeElegirAbogado: false,
  };
}

export async function isCasoNumeroAvailable(numero?: string | null, currentCasoId?: string): Promise<boolean> {
  const normalizedNumero = normalizeOptional(numero);
  if (!normalizedNumero) {
    return true;
  }

  const existing = await prisma.caso.findUnique({
    where: { numero: normalizedNumero },
    select: { id: true },
  });

  if (!existing) {
    return true;
  }

  return existing.id === currentCasoId;
}

export async function existsClienteById(clienteId: string): Promise<boolean> {
  const cliente = await prisma.clienteLegal.findUnique({
    where: { id: clienteId },
    select: { id: true },
  });

  return Boolean(cliente);
}

export async function existsAbogadoActivoById(abogadoId: string): Promise<boolean> {
  const abogado = await prisma.usuario.findUnique({
    where: { id: abogadoId },
    select: { id: true, activo: true },
  });

  return Boolean(abogado?.activo);
}
