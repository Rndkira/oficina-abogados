import { Prisma, TipoClienteLegal } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type ClientesFilters = {
  tipo?: TipoClienteLegal;
  search?: string;
  page?: number;
  pageSize?: number;
};

export async function getClientes(filters: ClientesFilters = {}) {
  const search = filters.search?.trim();
  const page = Number.isInteger(filters.page) && (filters.page ?? 0) > 0 ? (filters.page as number) : 1;
  const pageSize =
    Number.isInteger(filters.pageSize) && (filters.pageSize ?? 0) > 0 ? (filters.pageSize as number) : 10;
  const skip = (page - 1) * pageSize;

  const where: Prisma.ClienteLegalWhereInput = {};

  if (filters.tipo) {
    where.tipo = filters.tipo;
  }

  if (search) {
    where.OR = [
      { nombre: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { cedula: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { rnc: { contains: search, mode: Prisma.QueryMode.insensitive } },
    ];
  }

  const [clientes, total] = await Promise.all([
    prisma.clienteLegal.findMany({
      where,
      include: {
        propietario: true,
        inquilino: true,
        _count: {
          select: {
            casos: true,
            honorarios: true,
          },
        },
      },
      orderBy: { creadoEn: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.clienteLegal.count({ where }),
  ]);

  return {
    clientes,
    total,
    page,
    pageSize,
  };
}

export async function getClienteById(id: string) {
  return prisma.clienteLegal.findUnique({
    where: { id },
    include: {
      propietario: true,
      inquilino: true,
      casos: {
        select: {
          id: true,
          numero: true,
          titulo: true,
          estado: true,
        },
        orderBy: {
          creadoEn: "desc",
        },
        take: 5,
      },
      _count: {
        select: {
          casos: true,
          honorarios: true,
        },
      },
    },
  });
}

export async function getClienteFormCatalogs() {
  const [propietarios, inquilinos] = await Promise.all([
    prisma.propietario.findMany({
      where: { clienteLegal: null },
      select: {
        id: true,
        nombre: true,
      },
      orderBy: { nombre: "asc" },
    }),
    prisma.inquilino.findMany({
      where: { clienteLegal: null },
      select: {
        id: true,
        nombre: true,
      },
      orderBy: { nombre: "asc" },
    }),
  ]);

  return {
    propietarios,
    inquilinos,
  };
}
