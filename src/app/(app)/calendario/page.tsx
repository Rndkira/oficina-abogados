import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCalendarioEventos } from "@/lib/calendario/queries";
import { CalendarioCliente } from "./calendario-cliente";

export default async function CalendarioPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = ahora.getMonth(); // 0-11

  // Rango para el mes actual extendido (del primero al último, +/- 7 días)
  const primerDia = new Date(anio, mes, 1);
  const ultimoDia = new Date(anio, mes + 1, 0);
  const fechaInicio = new Date(primerDia.getTime() - 7 * 24 * 60 * 60 * 1000);
  const fechaFin = new Date(ultimoDia.getTime() + 7 * 24 * 60 * 60 * 1000);

  // Carga inicial en el servidor
  const eventosIniciales = await getCalendarioEventos(
    { id: session.user.id, rol: session.user.rol },
    fechaInicio,
    fechaFin
  );

  return (
    <CalendarioCliente
      eventosIniciales={eventosIniciales}
      anioInicial={anio}
      mesInicial={mes}
    />
  );
}
