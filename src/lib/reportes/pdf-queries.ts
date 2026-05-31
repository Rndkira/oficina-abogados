import { prisma } from "@/lib/prisma";

export async function getReportePropietarioData(propietarioId: string) {
  return prisma.propietario.findUnique({
    where: { id: propietarioId },
    include: {
      propiedades: {
        include: {
          contratos: {
            where: {
              estado: { in: ["ACTIVO", "EN_RENOVACION", "VENCIDO"] },
            },
            include: {
              inquilino: {
                select: {
                  id: true,
                  nombre: true,
                  cedula: true,
                },
              },
              pagos: {
                orderBy: [{ anio: "desc" }, { mes: "desc" }],
                take: 12, // Últimos 12 pagos del historial de rentas
              },
            },
          },
        },
      },
    },
  });
}

export async function getReporteCasoData(casoId: string) {
  return prisma.caso.findUnique({
    where: { id: casoId },
    include: {
      abogado: {
        select: {
          nombre: true,
          email: true,
          telefono: true,
        },
      },
      cliente: {
        select: {
          nombre: true,
          cedula: true,
          rnc: true,
          telefono: true,
          email: true,
          direccion: true,
        },
      },
      audiencias: {
        orderBy: { fecha: "asc" },
      },
      honorarios: {
        orderBy: { fechaEmision: "desc" },
      },
    },
  });
}
