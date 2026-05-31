import { Rol } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface SessionUser {
  id: string;
  rol: Rol;
}

export interface NotificacionAlerta {
  id: string;
  tipo: "pago_atrasado" | "contrato_vencer" | "audiencia_proxima";
  nivel: "error" | "warning" | "info";
  titulo: string;
  mensaje: string;
  fecha: Date;
  enlace: string;
}

function esAdmin(rol: Rol): boolean {
  return rol === "ADMIN" || rol === "SUPER_ADMIN";
}

function formatMonto(monto: number): string {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 0,
  }).format(monto);
}

export async function getAlertasNegocio(user: SessionUser): Promise<NotificacionAlerta[]> {
  const ahora = new Date();
  const esUsuarioAdmin = esAdmin(user.rol);
  const abogadoId = user.id;

  const scopePago = esUsuarioAdmin ? {} : { contrato: { abogadoId } };
  const scopeContrato = esUsuarioAdmin ? {} : { abogadoId };
  const scopeCaso = esUsuarioAdmin ? {} : { abogadoId };

  // Ejecutar queries en paralelo para calcular alertas
  const [pagosAtrasados, contratosPorVencer, audienciasProximas] = await Promise.all([
    // 1. Pagos pendientes o atrasados cuya fecha de vencimiento ya pasó
    prisma.pago.findMany({
      where: {
        estado: { in: ["PENDIENTE", "ATRASADO"] },
        fechaVencimiento: { lte: ahora },
        ...scopePago,
      },
      include: {
        contrato: {
          select: {
            id: true,
            numero: true,
            inquilino: { select: { nombre: true } },
          },
        },
      },
      orderBy: { fechaVencimiento: "asc" },
      take: 10,
    }),

    // 2. Contratos activos que vencen en los próximos 30 días
    prisma.contrato.findMany({
      where: {
        estado: "ACTIVO",
        fechaFin: {
          gte: ahora,
          lte: new Date(ahora.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 días
        },
        ...scopeContrato,
      },
      include: {
        inquilino: { select: { nombre: true } },
        propiedad: { select: { nombre: true } },
      },
      orderBy: { fechaFin: "asc" },
      take: 10,
    }),

    // 3. Audiencias programadas para las próximas 48 horas
    prisma.audiencia.findMany({
      where: {
        estado: "PROGRAMADA",
        fecha: {
          gte: ahora,
          lte: new Date(ahora.getTime() + 48 * 60 * 60 * 1000), // 48 horas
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
      take: 10,
    }),
  ]);

  const alertas: NotificacionAlerta[] = [];

  // Mapear alertas de Pagos Atrasados (Nivel: error)
  for (const pago of pagosAtrasados) {
    const vencimiento = new Intl.DateTimeFormat("es-DO", { day: "numeric", month: "short" }).format(pago.fechaVencimiento);
    alertas.push({
      id: `pago-${pago.id}`,
      tipo: "pago_atrasado",
      nivel: "error",
      titulo: "Pago Atrasado",
      mensaje: `Contrato ${pago.contrato.numero} (${pago.contrato.inquilino.nombre}) venció el ${vencimiento} por ${formatMonto(pago.montoBruto)}.`,
      fecha: pago.fechaVencimiento,
      enlace: `/pagos`,
    });
  }

  // Mapear alertas de Contratos por Vencer (Nivel: warning)
  for (const con of contratosPorVencer) {
    const diasRestantes = Math.ceil((con.fechaFin.getTime() - ahora.getTime()) / (1000 * 60 * 60 * 24));
    alertas.push({
      id: `contrato-${con.id}`,
      tipo: "contrato_vencer",
      nivel: "warning",
      titulo: "Contrato por Vencer",
      mensaje: `Contrato ${con.numero} en ${con.propiedad.nombre} vence en ${diasRestantes} días.`,
      fecha: con.fechaFin,
      enlace: `/contratos/${con.id}`,
    });
  }

  // Mapear alertas de Audiencias Próximas (Nivel: info)
  for (const aud of audienciasProximas) {
    const horasRestantes = Math.ceil((aud.fecha.getTime() - ahora.getTime()) / (1000 * 60 * 60));
    alertas.push({
      id: `audiencia-${aud.id}`,
      tipo: "audiencia_proxima",
      nivel: "info",
      titulo: "Audiencia Próxima",
      mensaje: `La audiencia '${aud.titulo}' del caso ${aud.caso.titulo} es en ${horasRestantes} horas.`,
      fecha: aud.fecha,
      enlace: `/casos/${aud.casoId}`,
    });
  }

  // Ordenar cronológicamente (lo más inmediato/vencido primero)
  return alertas.sort((a, b) => a.fecha.getTime() - b.fecha.getTime());
}
