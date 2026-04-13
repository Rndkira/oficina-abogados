import { Prisma, Rol } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type UsuariosFilters = {
  search?: string;
  rol?: Rol;
  activo?: boolean;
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

export async function getUsuarios(filters: UsuariosFilters = {}) {
  const search = filters.search?.trim();
  const page = Number.isInteger(filters.page) && (filters.page ?? 0) > 0 ? (filters.page as number) : 1;
  const pageSize =
    Number.isInteger(filters.pageSize) && (filters.pageSize ?? 0) > 0 ? (filters.pageSize as number) : 10;
  const skip = (page - 1) * pageSize;

  const where: Prisma.UsuarioWhereInput = {
    ...(filters.rol ? { rol: filters.rol } : {}),
    ...(typeof filters.activo === "boolean" ? { activo: filters.activo } : {}),
  };

  if (search) {
    where.OR = [
      { nombre: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { email: { contains: search, mode: Prisma.QueryMode.insensitive } },
    ];
  }

  const [usuarios, total] = await Promise.all([
    prisma.usuario.findMany({
      where,
      select: {
        id: true,
        nombre: true,
        email: true,
        rol: true,
        activo: true,
        creadoEn: true,
      },
      orderBy: [{ creadoEn: "desc" }],
      skip,
      take: pageSize,
    }),
    prisma.usuario.count({ where }),
  ]);

  return {
    usuarios,
    total,
    page,
    pageSize,
  };
}

export async function getUsuarioById(id: string) {
  return prisma.usuario.findUnique({
    where: { id },
    select: {
      id: true,
      nombre: true,
      email: true,
      rol: true,
      activo: true,
      creadoEn: true,
      actualizadoEn: true,
    },
  });
}

export async function isUsuarioEmailAvailable(email?: string | null, currentUsuarioId?: string): Promise<boolean> {
  const normalizedEmail = normalizeOptionalEmail(email);
  if (!normalizedEmail) {
    return false;
  }

  const existing = await prisma.usuario.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (!existing) {
    return true;
  }

  return existing.id === currentUsuarioId;
}
