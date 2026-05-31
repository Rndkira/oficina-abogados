"use server";

import { auth } from "@/lib/auth";
import { getCalendarioEventos, CalendarioEvento } from "@/lib/calendario/queries";

export async function getEventosAction(
  fechaInicioStr: string,
  fechaFinStr: string
): Promise<{ success: boolean; data?: CalendarioEvento[]; error?: string }> {
  try {
    const session = await auth();
    if (!session?.user) {
      return { success: false, error: "No autorizado. Inicie sesión." };
    }

    const fechaInicio = new Date(fechaInicioStr);
    const fechaFin = new Date(fechaFinStr);

    if (isNaN(fechaInicio.getTime()) || isNaN(fechaFin.getTime())) {
      return { success: false, error: "Fechas inválidas." };
    }

    const data = await getCalendarioEventos(
      { id: session.user.id, rol: session.user.rol },
      fechaInicio,
      fechaFin
    );

    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message || "Error al recuperar eventos." };
  }
}
