import { EstadoContrato, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type InquilinosFilters = {
  search?: string;
  page?: number;
  pageSize?: number;
};

const ACTIVE_CONTRACT_STATES: EstadoContrato[] = ["ACTIVO", "EN_RENOVACION"];

function normalizeOptional(value?: string | null): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

export async function getInquilinos(filters: InquilinosFilters = {}) {
  const search = filters.search?.trim();
  const page = Number.isInteger(filters.page) && (filters.page ?? 0) > 0 ? (filters.page as number) : 1;
  const pageSize =
    Number.isInteger(filters.pageSize) && (filters.pageSize ?? 0) > 0 ? (filters.pageSize as number) : 10;
  const skip = (page - 1) * pageSize;

  const where: Prisma.InquilinoWhereInput = {};

  if (search) {
    where.OR = [
      { nombre: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { cedula: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { email: { contains: search, mode: Prisma.QueryMode.insensitive } },
    ];
  }

  const [inquilinos, total] = await Promise.all([
    prisma.inquilino.findMany({
      where,
      include: {
        _count: {
          select: {
            contratos: true,
          },
        },
      },
      orderBy: { creadoEn: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.inquilino.count({ where }),
  ]);

  return {
    inquilinos,
    total,
    page,
    pageSize,
  };
}

export async function getInquilinoById(id: string) {
  return prisma.inquilino.findUnique({
    where: { id },
    include: {
      contratos: {
        select: {
          id: true,
          numero: true,
          estado: true,
          fechaInicio: true,
          fechaFin: true,
        },
        orderBy: { creadoEn: "desc" },
        take: 10,
      },
      _count: {
        select: {
          contratos: true,
        },
      },
    },
  });
}

export async function isInquilinoCedulaAvailable(cedula?: string | null, currentInquilinoId?: string): Promise<boolean> {
  const normalizedCedula = normalizeOptional(cedula);
  if (!normalizedCedula) {
    return true;
  }

  const existing = await prisma.inquilino.findUnique({
    where: { cedula: normalizedCedula },
    select: { id: true },
  });

  if (!existing) {
    return true;
  }

  return existing.id === currentInquilinoId;
}

export async function hasInquilinoActiveContracts(inquilinoId: string): Promise<boolean> {
  const activeContracts = await prisma.contrato.count({
    where: {
      inquilinoId,
      estado: {
        in: ACTIVE_CONTRACT_STATES,
      },
    },
  });

  return activeContracts > 0;
}
