import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type PropietariosFilters = {
  search?: string;
  page?: number;
  pageSize?: number;
};

function normalizeOptional(value?: string | null): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function normalizeOptionalEmail(value?: string | null): string | null {
  const normalized = normalizeOptional(value);
  return normalized ? normalized.toLowerCase() : null;
}

export async function getPropietarios(filters: PropietariosFilters = {}) {
  const search = filters.search?.trim();
  const page = Number.isInteger(filters.page) && (filters.page ?? 0) > 0 ? (filters.page as number) : 1;
  const pageSize =
    Number.isInteger(filters.pageSize) && (filters.pageSize ?? 0) > 0 ? (filters.pageSize as number) : 10;
  const skip = (page - 1) * pageSize;

  const where: Prisma.PropietarioWhereInput = {};

  if (search) {
    where.OR = [
      { nombre: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { cedula: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { email: { contains: search, mode: Prisma.QueryMode.insensitive } },
    ];
  }

  const [propietarios, total] = await Promise.all([
    prisma.propietario.findMany({
      where,
      include: {
        _count: {
          select: {
            propiedades: true,
          },
        },
      },
      orderBy: { creadoEn: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.propietario.count({ where }),
  ]);

  return {
    propietarios,
    total,
    page,
    pageSize,
  };
}

export async function getPropietarioById(id: string) {
  return prisma.propietario.findUnique({
    where: { id },
    include: {
      propiedades: {
        select: {
          id: true,
          nombre: true,
          estado: true,
        },
        orderBy: { creadoEn: "desc" },
        take: 10,
      },
      _count: {
        select: {
          propiedades: true,
        },
      },
    },
  });
}

export async function isPropietarioCedulaAvailable(cedula?: string | null, currentPropietarioId?: string): Promise<boolean> {
  const normalizedCedula = normalizeOptional(cedula);
  if (!normalizedCedula) {
    return true;
  }

  const existing = await prisma.propietario.findUnique({
    where: { cedula: normalizedCedula },
    select: { id: true },
  });

  if (!existing) {
    return true;
  }

  return existing.id === currentPropietarioId;
}

export async function isPropietarioEmailAvailable(email?: string | null, currentPropietarioId?: string): Promise<boolean> {
  const normalizedEmail = normalizeOptionalEmail(email);
  if (!normalizedEmail) {
    return true;
  }

  const existing = await prisma.propietario.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (!existing) {
    return true;
  }

  return existing.id === currentPropietarioId;
}

export async function isPropietarioDeletable(propietarioId: string): Promise<boolean> {
  const totalPropiedades = await prisma.propiedad.count({
    where: { propietarioId },
  });

  return totalPropiedades === 0;
}
