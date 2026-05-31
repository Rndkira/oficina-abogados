import { Rol } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface SessionUser {
  id: string;
  rol: Rol;
}

export interface CalendarioEvento {
  id: string;
  tipo: "audiencia" | "contrato";
  titulo: string;
  subtitulo: string;
  fecha: Date;
  estado: string;
  lugar?: string;
  referenciaId?: string; // casoId o contratoId
}

function esAdmin(rol: Rol): boolean {
  return rol === "ADMIN" || rol === "SUPER_ADMIN";
}

export async function getCalendarioEventos(
  user: SessionUser,
  fechaInicio: Date,
  fechaFin: Date
): Promise<CalendarioEvento[]> {
  const esUsuarioAdmin = esAdmin(user.rol);
  const abogadoId = user.id;

  const scopeCaso = esUsuarioAdmin ? {} : { abogadoId };
  const scopeContrato = esUsuarioAdmin ? {} : { abogadoId };

  // Ejecutamos consultas en paralelo
  const [audiencias, contratos] = await Promise.all([
    // 1. Obtener audiencias
    prisma.audiencia.findMany({
      where: {
        fecha: {
          gte: fechaInicio,
          lte: fechaFin,
        },
        caso: scopeCaso,
      },
      include: {
        caso: {
          select: {
            id: true,
            titulo: true,
          },
        },
      },
      orderBy: { fecha: "asc" },
    }),

    // 2. Obtener vencimientos de contratos
    prisma.contrato.findMany({
      where: {
        fechaFin: {
          gte: fechaInicio,
          lte: fechaFin,
        },
        estado: { in: ["ACTIVO", "EN_RENOVACION"] },
        ...scopeContrato,
      },
      include: {
        inquilino: { select: { nombre: true } },
        propiedad: { select: { nombre: true } },
      },
      orderBy: { fechaFin: "asc" },
    }),
  ]);

  // Transformar y unificar los eventos
  const eventosAudiencias: CalendarioEvento[] = audiencias.map((aud) => ({
    id: aud.id,
    tipo: "audiencia",
    titulo: aud.titulo,
    subtitulo: `Caso: ${aud.caso.titulo}`,
    fecha: aud.fecha,
    estado: aud.estado,
    lugar: aud.lugar || undefined,
    referenciaId: aud.casoId,
  }));

  const eventosContratos: CalendarioEvento[] = contratos.map((con) => ({
    id: con.id,
    tipo: "contrato",
    titulo: `Vence contrato ${con.numero}`,
    subtitulo: `${con.inquilino.nombre} · ${con.propiedad.nombre}`,
    fecha: con.fechaFin,
    estado: con.estado,
    referenciaId: con.id,
  }));

  // Retornar combinados y ordenados cronológicamente
  return [...eventosAudiencias, ...eventosContratos].sort(
    (a, b) => a.fecha.getTime() - b.fecha.getTime()
  );
}
