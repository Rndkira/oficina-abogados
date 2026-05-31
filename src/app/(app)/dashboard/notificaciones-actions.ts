"use server";

import { auth } from "@/lib/auth";
import { getAlertasNegocio, NotificacionAlerta } from "@/lib/notificaciones/queries";

export async function getAlertasAction(): Promise<{
  success: boolean;
  data?: NotificacionAlerta[];
  error?: string;
}> {
  try {
    const session = await auth();
    if (!session?.user) {
      return { success: false, error: "No autorizado." };
    }

    const data = await getAlertasNegocio({
      id: session.user.id,
      rol: session.user.rol,
    });

    return { success: true, data };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Error al recuperar alertas.",
    };
  }
}
