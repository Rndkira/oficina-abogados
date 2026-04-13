import { EstadoContrato, Prisma, Rol } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { buildContratosWhereByRole, isAdminRole } from "@/lib/contratos/permissions";

type SessionUser = {
  id: string;
  rol: Rol;
  nombre?: string;
};

export type ContratosFilters = {
  search?: string;
  estado?: EstadoContrato;
  page?: number;
  pageSize?: number;
};

const ACTIVE_CONTRACT_STATES: EstadoContrato[] = ["ACTIVO", "EN_RENOVACION"];

function normalizeOptional(value?: string | null): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

export async function getContratosForUser(user: SessionUser, filters: ContratosFilters = {}) {
  const search = filters.search?.trim();
  const page = Number.isInteger(filters.page) && (filters.page ?? 0) > 0 ? (filters.page as number) : 1;
  const pageSize =
    Number.isInteger(filters.pageSize) && (filters.pageSize ?? 0) > 0 ? (filters.pageSize as number) : 10;
  const skip = (page - 1) * pageSize;

  const where: Prisma.ContratoWhereInput = {
    ...buildContratosWhereByRole(user),
    ...(filters.estado ? { estado: filters.estado } : {}),
    ...(search
      ? {
          numero: {
            contains: search,
            mode: Prisma.QueryMode.insensitive,
          },
        }
      : {}),
  };

  const [contratos, total] = await Promise.all([
    prisma.contrato.findMany({
      where,
      include: {
        propiedad: {
          select: {
            id: true,
            nombre: true,
            estado: true,
          },
        },
        inquilino: {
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
    prisma.contrato.count({ where }),
  ]);

  return {
    contratos,
    total,
    page,
    pageSize,
  };
}

export async function getContratoByIdForUser(id: string, user: SessionUser) {
  return prisma.contrato.findFirst({
    where: {
      id,
      ...buildContratosWhereByRole(user),
    },
    include: {
      propiedad: {
        select: {
          id: true,
          nombre: true,
          estado: true,
          direccion: true,
        },
      },
      inquilino: {
        select: {
          id: true,
          nombre: true,
          cedula: true,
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
          pagos: true,
        },
      },
    },
  });
}

export async function getContratoFormCatalogs(user: SessionUser) {
  const propiedades = await prisma.propiedad.findMany({
    where: isAdminRole(user.rol) ? {} : { abogadoId: user.id },
    select: {
      id: true,
      nombre: true,
      estado: true,
      abogadoId: true,
    },
    orderBy: { nombre: "asc" },
  });

  const inquilinos = await prisma.inquilino.findMany({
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
      propiedades,
      inquilinos,
      abogados,
      puedeElegirAbogado: true,
    };
  }

  return {
    propiedades,
    inquilinos,
    abogados: [{ id: user.id, nombre: user.nombre ?? "Abogado" }],
    puedeElegirAbogado: false,
  };
}

export async function isContratoNumeroAvailable(numero?: string | null, currentContratoId?: string): Promise<boolean> {
  const normalizedNumero = normalizeOptional(numero);
  if (!normalizedNumero) {
    return true;
  }

  const existing = await prisma.contrato.findUnique({
    where: { numero: normalizedNumero },
    select: { id: true },
  });

  if (!existing) {
    return true;
  }

  return existing.id === currentContratoId;
}

export async function hasPropiedadActiveContract(propiedadId: string, excludeContratoId?: string): Promise<boolean> {
  const total = await prisma.contrato.count({
    where: {
      propiedadId,
      ...(excludeContratoId ? { id: { not: excludeContratoId } } : {}),
      estado: {
        in: ACTIVE_CONTRACT_STATES,
      },
    },
  });

  return total > 0;
}

export async function getAssignablePropiedadByIdForUser(propiedadId: string, user: SessionUser) {
  return prisma.propiedad.findFirst({
    where: {
      id: propiedadId,
      ...(isAdminRole(user.rol) ? {} : { abogadoId: user.id }),
    },
    select: {
      id: true,
      abogadoId: true,
    },
  });
}
