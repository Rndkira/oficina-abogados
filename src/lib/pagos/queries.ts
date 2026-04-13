import { EstadoContrato, EstadoPago, Prisma, Rol } from "@prisma/client";

import { isAdminRole } from "@/lib/contratos/permissions";
import { buildPagosWhereByRole } from "@/lib/pagos/permissions";
import { prisma } from "@/lib/prisma";

type SessionUser = {
  id: string;
  rol: Rol;
};

export type PagosFilters = {
  search?: string;
  estado?: EstadoPago;
  page?: number;
  pageSize?: number;
};

const ELIGIBLE_CONTRACT_STATES: EstadoContrato[] = ["ACTIVO", "EN_RENOVACION"];

export async function getPagosForUser(user: SessionUser, filters: PagosFilters = {}) {
  const search = filters.search?.trim();
  const page = Number.isInteger(filters.page) && (filters.page ?? 0) > 0 ? (filters.page as number) : 1;
  const pageSize =
    Number.isInteger(filters.pageSize) && (filters.pageSize ?? 0) > 0 ? (filters.pageSize as number) : 10;
  const skip = (page - 1) * pageSize;

  const where: Prisma.PagoWhereInput = {
    ...buildPagosWhereByRole(user),
    ...(filters.estado ? { estado: filters.estado } : {}),
    ...(search
      ? {
          OR: [
            {
              contrato: {
                numero: {
                  contains: search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
            },
            {
              contrato: {
                inquilino: {
                  nombre: {
                    contains: search,
                    mode: Prisma.QueryMode.insensitive,
                  },
                },
              },
            },
            {
              contrato: {
                propiedad: {
                  nombre: {
                    contains: search,
                    mode: Prisma.QueryMode.insensitive,
                  },
                },
              },
            },
          ],
        }
      : {}),
  };

  const [pagos, total] = await Promise.all([
    prisma.pago.findMany({
      where,
      include: {
        contrato: {
          select: {
            id: true,
            numero: true,
            montoArriendo: true,
            comisionPct: true,
            abogadoId: true,
            inquilino: {
              select: {
                id: true,
                nombre: true,
              },
            },
            propiedad: {
              select: {
                id: true,
                nombre: true,
              },
            },
          },
        },
      },
      orderBy: [{ anio: "desc" }, { mes: "desc" }, { creadoEn: "desc" }],
      skip,
      take: pageSize,
    }),
    prisma.pago.count({ where }),
  ]);

  return {
    pagos,
    total,
    page,
    pageSize,
  };
}

export async function getPagoFormCatalogs(user: SessionUser) {
  const contratos = await prisma.contrato.findMany({
    where: {
      estado: {
        in: ELIGIBLE_CONTRACT_STATES,
      },
      ...(isAdminRole(user.rol) ? {} : { abogadoId: user.id }),
    },
    select: {
      id: true,
      numero: true,
      montoArriendo: true,
      comisionPct: true,
      abogadoId: true,
      inquilino: {
        select: {
          id: true,
          nombre: true,
        },
      },
      propiedad: {
        select: {
          id: true,
          nombre: true,
        },
      },
    },
    orderBy: { numero: "asc" },
  });

  return {
    contratos,
  };
}

export async function getEligibleContratoByIdForUser(contratoId: string, user: SessionUser) {
  return prisma.contrato.findFirst({
    where: {
      id: contratoId,
      estado: {
        in: ELIGIBLE_CONTRACT_STATES,
      },
      ...(isAdminRole(user.rol) ? {} : { abogadoId: user.id }),
    },
    select: {
      id: true,
      numero: true,
      montoArriendo: true,
      comisionPct: true,
      abogadoId: true,
      estado: true,
      inquilino: {
        select: {
          id: true,
          nombre: true,
        },
      },
      propiedad: {
        select: {
          id: true,
          nombre: true,
        },
      },
    },
  });
}

export async function existsPagoDuplicate(contratoId: string, mes: number, anio: number): Promise<boolean> {
  const existing = await prisma.pago.findFirst({
    where: {
      contratoId,
      mes,
      anio,
    },
    select: {
      id: true,
    },
  });

  return Boolean(existing);
}
