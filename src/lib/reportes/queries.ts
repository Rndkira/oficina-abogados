import { EstadoCaso, EstadoContrato, EstadoPago, EstadoPropiedad, Rol } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import type { ReportesOverview, TopInquilino, TopPropietario } from "@/lib/reportes/types";

type SessionUser = {
  id: string;
  rol: Rol;
};

const ADMIN_ROLES = new Set<Rol>(["ADMIN", "SUPER_ADMIN"]);
const CONTRATO_ACTIVO_ESTADOS: EstadoContrato[] = ["ACTIVO"];
const CASO_ABIERTO_ESTADOS: EstadoCaso[] = ["ABIERTO", "EN_PROCESO"];

function isAdminRole(rol: Rol): boolean {
  return ADMIN_ROLES.has(rol);
}

function resolveAbogadoScope(user: SessionUser): { abogadoId?: string } {
  if (isAdminRole(user.rol)) {
    return {};
  }

  return { abogadoId: user.id };
}

async function getTopPropietarios(user: SessionUser): Promise<TopPropietario[]> {
  const wherePropiedad = resolveAbogadoScope(user);

  const grouped = await prisma.propiedad.groupBy({
    by: ["propietarioId"],
    where: wherePropiedad,
    _count: { _all: true },
    orderBy: { _count: { propietarioId: "desc" } },
    take: 5,
  });

  if (grouped.length === 0) {
    return [];
  }

  const propietarios = await prisma.propietario.findMany({
    where: { id: { in: grouped.map((item) => item.propietarioId) } },
    select: {
      id: true,
      nombre: true,
    },
  });

  const propietarioById = new Map(propietarios.map((propietario) => [propietario.id, propietario]));

  return grouped
    .map((item) => {
      const propietario = propietarioById.get(item.propietarioId);
      if (!propietario) {
        return null;
      }

      return {
        id: propietario.id,
        nombre: propietario.nombre,
        totalPropiedades: item._count._all,
      };
    })
    .filter((item): item is TopPropietario => item !== null);
}

async function getTopInquilinos(user: SessionUser): Promise<TopInquilino[]> {
  const whereContrato = resolveAbogadoScope(user);

  const grouped = await prisma.contrato.groupBy({
    by: ["inquilinoId"],
    where: whereContrato,
    _count: { _all: true },
    orderBy: { _count: { inquilinoId: "desc" } },
    take: 5,
  });

  if (grouped.length === 0) {
    return [];
  }

  const inquilinos = await prisma.inquilino.findMany({
    where: { id: { in: grouped.map((item) => item.inquilinoId) } },
    select: {
      id: true,
      nombre: true,
    },
  });

  const inquilinoById = new Map(inquilinos.map((inquilino) => [inquilino.id, inquilino]));

  return grouped
    .map((item) => {
      const inquilino = inquilinoById.get(item.inquilinoId);
      if (!inquilino) {
        return null;
      }

      return {
        id: inquilino.id,
        nombre: inquilino.nombre,
        totalContratos: item._count._all,
      };
    })
    .filter((item): item is TopInquilino => item !== null);
}

export async function getReportesOverview(user: SessionUser): Promise<ReportesOverview> {
  const now = new Date();
  const abogadoScope = resolveAbogadoScope(user);
  const esAdmin = isAdminRole(user.rol);

  const [
    contratosActivos,
    pagosPendientes,
    casosAbiertos,
    audienciasProximas,
    totalPropiedades,
    propiedadesDisponibles,
    totalPropietarios,
    totalInquilinos,
    propiedadesPorEstado,
    propiedadesPorTipo,
    topPropietarios,
    topInquilinos,
    clientesPorTipo,
    casosPorEstado,
    proximasAudiencias,
    pagosPendientesRecientes,
  ] = await Promise.all([
    prisma.contrato.count({
      where: {
        ...abogadoScope,
        estado: { in: CONTRATO_ACTIVO_ESTADOS },
      },
    }),
    prisma.pago.count({
      where: {
        estado: EstadoPago.PENDIENTE,
        contrato: abogadoScope,
      },
    }),
    prisma.caso.count({
      where: {
        ...abogadoScope,
        estado: { in: CASO_ABIERTO_ESTADOS },
      },
    }),
    prisma.audiencia.count({
      where: {
        estado: "PROGRAMADA",
        fecha: { gte: now },
        caso: abogadoScope,
      },
    }),
    prisma.propiedad.count({ where: abogadoScope }),
    prisma.propiedad.count({
      where: {
        ...abogadoScope,
        estado: EstadoPropiedad.DISPONIBLE,
      },
    }),
    prisma.propietario.count({
      where: esAdmin
        ? {}
        : {
            propiedades: {
              some: abogadoScope,
            },
          },
    }),
    prisma.inquilino.count({
      where: esAdmin
        ? {}
        : {
            contratos: {
              some: abogadoScope,
            },
          },
    }),
    prisma.propiedad.groupBy({
      by: ["estado"],
      where: abogadoScope,
      _count: { _all: true },
      orderBy: { estado: "asc" },
    }),
    prisma.propiedad.groupBy({
      by: ["tipo"],
      where: abogadoScope,
      _count: { _all: true },
      orderBy: { tipo: "asc" },
    }),
    getTopPropietarios(user),
    getTopInquilinos(user),
    prisma.clienteLegal.groupBy({
      by: ["tipo"],
      where: esAdmin
        ? {}
        : {
            casos: {
              some: abogadoScope,
            },
          },
      _count: { _all: true },
      orderBy: { tipo: "asc" },
    }),
    prisma.caso.groupBy({
      by: ["estado"],
      where: abogadoScope,
      _count: { _all: true },
      orderBy: { estado: "asc" },
    }),
    prisma.audiencia.findMany({
      where: {
        estado: "PROGRAMADA",
        fecha: { gte: now },
        caso: abogadoScope,
      },
      include: {
        caso: {
          select: {
            id: true,
            numero: true,
            titulo: true,
            estado: true,
          },
        },
      },
      orderBy: { fecha: "asc" },
      take: 5,
    }),
    prisma.pago.findMany({
      where: {
        estado: EstadoPago.PENDIENTE,
        contrato: abogadoScope,
      },
      include: {
        contrato: {
          select: {
            id: true,
            numero: true,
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
      orderBy: [{ fechaVencimiento: "asc" }, { creadoEn: "desc" }],
      take: 5,
    }),
  ]);

  return {
    generadoEn: now,
    kpis: {
      contratosActivos,
      pagosPendientes,
      casosAbiertos,
      audienciasProximas,
      totalPropiedades,
      propiedadesDisponibles,
      totalPropietarios,
      totalInquilinos,
    },
    resumenInmobiliario: {
      propiedadesPorEstado: propiedadesPorEstado.map((item) => ({
        estado: item.estado,
        total: item._count._all,
      })),
      propiedadesPorTipo: propiedadesPorTipo.map((item) => ({
        tipo: item.tipo,
        total: item._count._all,
      })),
      topPropietarios,
      topInquilinos,
    },
    resumenLegal: {
      clientesPorTipo: clientesPorTipo.map((item) => ({
        tipo: item.tipo,
        total: item._count._all,
      })),
      casosPorEstado: casosPorEstado.map((item) => ({
        estado: item.estado,
        total: item._count._all,
      })),
      proximasAudiencias,
    },
    pagosPendientesRecientes,
  };
}
