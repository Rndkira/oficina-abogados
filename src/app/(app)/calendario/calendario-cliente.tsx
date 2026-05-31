"use client";

import { useEffect, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Calendar, MapPin, FileText, Scale } from "lucide-react";
import { CalendarioEvento } from "@/lib/calendario/queries";
import { getEventosAction } from "./actions";

interface Props {
  eventosIniciales: CalendarioEvento[];
  anioInicial: number;
  mesInicial: number;
}

const DIAS_SEMANA = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const NOMBRES_MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

export function CalendarioCliente({ eventosIniciales, anioInicial, mesInicial }: Props) {
  const [anio, setAnio] = useState(anioInicial);
  const [mes, setMes] = useState(mesInicial); // 0-11
  const [eventos, setEventos] = useState<CalendarioEvento[]>(eventosIniciales);
  const [isPending, startTransition] = useTransition();

  const [eventoSeleccionado, setEventoSeleccionado] = useState<CalendarioEvento | null>(null);

  // Hook para cargar eventos cuando cambia el mes/año
  useEffect(() => {
    // Evitar cargar en la primera renderización ya que usamos los iniciales
    if (anio === anioInicial && mes === mesInicial) {
      return;
    }

    const primerDia = new Date(anio, mes, 1);
    const ultimoDia = new Date(anio, mes + 1, 0);
    // Extender rango 7 días antes y después para cubrir celdas vacías
    const inicio = new Date(primerDia.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const fin = new Date(ultimoDia.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

    startTransition(async () => {
      const res = await getEventosAction(inicio, fin);
      if (res.success && res.data) {
        setEventos(res.data);
      }
    });
  }, [anio, mes, anioInicial, mesInicial]);

  const irAlMesAnterior = () => {
    if (mes === 0) {
      setMes(11);
      setAnio((a) => a - 1);
    } else {
      setMes((m) => m - 1);
    }
  };

  const irAlMesSiguiente = () => {
    if (mes === 11) {
      setMes(0);
      setAnio((a) => a + 1);
    } else {
      setMes((m) => m + 1);
    }
  };

  // Lógica para construir la grilla de celdas (42 celdas)
  const obtenerCeldasCalendario = () => {
    const primerDiaMes = new Date(anio, mes, 1);
    const diaSemanaPrimerDia = primerDiaMes.getDay(); // 0 = Dom, 1 = Lun, etc.
    const totalDiasMes = new Date(anio, mes + 1, 0).getDate();

    const celdas = [];
    const hoy = new Date();

    // Relleno de días del mes anterior
    const totalDiasMesAnterior = new Date(anio, mes, 0).getDate();
    for (let i = diaSemanaPrimerDia - 1; i >= 0; i--) {
      const fecha = new Date(mes === 0 ? anio - 1 : anio, mes === 0 ? 11 : mes - 1, totalDiasMesAnterior - i);
      celdas.push({
        fecha,
        esMesActual: false,
        esHoy: fecha.toDateString() === hoy.toDateString(),
      });
    }

    // Días del mes actual
    for (let i = 1; i <= totalDiasMes; i++) {
      const fecha = new Date(anio, mes, i);
      celdas.push({
        fecha,
        esMesActual: true,
        esHoy: fecha.toDateString() === hoy.toDateString(),
      });
    }

    // Relleno de días del mes siguiente para completar las 42 celdas
    const diasRestantes = 42 - celdas.length;
    for (let i = 1; i <= diasRestantes; i++) {
      const fecha = new Date(mes === 11 ? anio + 1 : anio, mes === 11 ? 0 : mes + 1, i);
      celdas.push({
        fecha,
        esMesActual: false,
        esHoy: fecha.toDateString() === hoy.toDateString(),
      });
    }

    return celdas;
  };

  const celdas = obtenerCeldasCalendario();

  const getEventosDelDia = (fecha: Date) => {
    return eventos.filter((e) => new Date(e.fecha).toDateString() === fecha.toDateString());
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Header del Calendario */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-50 tracking-tight">Calendario</h1>
          <p className="text-gray-500 dark:text-zinc-400 text-sm mt-0.5">
            Planificación y agenda mensual de audiencias y contratos
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 p-1.5 rounded-xl shadow-xs transition-colors">
          <button
            onClick={irAlMesAnterior}
            disabled={isPending}
            className="p-2 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-lg text-gray-600 dark:text-zinc-400 disabled:opacity-50 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="text-sm font-semibold text-gray-800 dark:text-zinc-200 px-2 min-w-[130px] text-center">
            {NOMBRES_MESES[mes]} {anio}
          </span>

          <button
            onClick={irAlMesSiguiente}
            disabled={isPending}
            className="p-2 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-lg text-gray-600 dark:text-zinc-400 disabled:opacity-50 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid del Calendario */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-xs transition-colors">
        {/* Cabecera de días de la semana */}
        <div className="grid grid-cols-7 bg-gray-50 dark:bg-zinc-800/40 border-b border-gray-200 dark:border-zinc-800 text-center py-3 text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">
          {DIAS_SEMANA.map((dia) => (
            <div key={dia}>{dia}</div>
          ))}
        </div>

        {/* Celdas del mes */}
        {isPending ? (
          <div className="h-[550px] w-full flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-gray-400">Actualizando agenda...</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-7 grid-rows-6 divide-x divide-y divide-gray-200 dark:divide-zinc-800 border-l border-t border-transparent">
            {celdas.map((celda, idx) => {
              const eventosDia = getEventosDelDia(celda.fecha);
              return (
                <div
                  key={idx}
                  className={`min-h-[96px] p-2 flex flex-col justify-between transition-colors ${
                    celda.esMesActual
                      ? "bg-white dark:bg-zinc-900"
                      : "bg-gray-50/50 dark:bg-zinc-950/20 text-gray-400 dark:text-zinc-650"
                  } ${celda.esHoy ? "bg-blue-50/20 dark:bg-blue-950/10" : ""}`}
                >
                  {/* Número de día */}
                  <div className="flex justify-between items-center mb-1">
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        celda.esHoy
                          ? "bg-blue-600 text-white"
                          : celda.esMesActual
                          ? "text-gray-900 dark:text-zinc-200"
                          : "text-gray-400 dark:text-zinc-600"
                      }`}
                    >
                      {celda.fecha.getDate()}
                    </span>
                    {eventosDia.length > 0 && (
                      <span className="text-[10px] font-semibold text-gray-400 dark:text-zinc-500">
                        {eventosDia.length}
                      </span>
                    )}
                  </div>

                  {/* Listado rápido de eventos (max 2 para evitar saturar) */}
                  <div className="flex-1 space-y-1 overflow-hidden">
                    {eventosDia.slice(0, 2).map((e) => (
                      <button
                        key={e.id}
                        onClick={() => setEventoSeleccionado(e)}
                        className={`w-full text-left truncate text-[10px] font-semibold px-1.5 py-0.5 rounded-md border text-ellipsis ${
                          e.tipo === "audiencia"
                            ? "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-100 dark:border-blue-900/40"
                            : "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-900/40"
                        }`}
                      >
                        {e.titulo}
                      </button>
                    ))}
                    {eventosDia.length > 2 && (
                      <div className="text-[9px] font-medium text-gray-400 dark:text-zinc-500 px-1">
                        + {eventosDia.length - 2} más
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de Detalle de Evento */}
      {eventoSeleccionado && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div
            className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl shadow-xl w-full max-w-md overflow-hidden transition-all duration-300 transform scale-100"
            id="event-detail-modal"
          >
            {/* Cabecera del Modal */}
            <div className={`p-4 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between ${
              eventoSeleccionado.tipo === "audiencia"
                ? "bg-blue-50/40 dark:bg-blue-950/20"
                : "bg-amber-50/40 dark:bg-amber-950/20"
            }`}>
              <div className="flex items-center gap-2">
                {eventoSeleccionado.tipo === "audiencia" ? (
                  <Scale className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                ) : (
                  <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                )}
                <span className={`text-xs font-bold uppercase tracking-wider ${
                  eventoSeleccionado.tipo === "audiencia"
                    ? "text-blue-700 dark:text-blue-400"
                    : "text-amber-700 dark:text-amber-400"
                }`}>
                  {eventoSeleccionado.tipo === "audiencia" ? "Audiencia Legal" : "Fin de Contrato"}
                </span>
              </div>
              <button
                onClick={() => setEventoSeleccionado(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            {/* Cuerpo del Modal */}
            <div className="p-5 space-y-4">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-zinc-50 leading-snug">
                  {eventoSeleccionado.titulo}
                </h3>
                <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
                  {eventoSeleccionado.subtitulo}
                </p>
              </div>

              <div className="space-y-2 text-sm text-gray-600 dark:text-zinc-300">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span>
                    {new Intl.DateTimeFormat("es-DO", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      hour: eventoSeleccionado.tipo === "audiencia" ? "2-digit" : undefined,
                      minute: eventoSeleccionado.tipo === "audiencia" ? "2-digit" : undefined,
                    }).format(new Date(eventoSeleccionado.fecha))}
                  </span>
                </div>

                {eventoSeleccionado.lugar && (
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span>{eventoSeleccionado.lugar}</span>
                  </div>
                )}
              </div>

              {/* Botón de acción rápida */}
              <div className="pt-2">
                <a
                  href={
                    eventoSeleccionado.tipo === "audiencia"
                      ? `/casos/${eventoSeleccionado.referenciaId}`
                      : `/contratos/${eventoSeleccionado.referenciaId}`
                  }
                  className={`w-full inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium text-white transition ${
                    eventoSeleccionado.tipo === "audiencia"
                      ? "bg-blue-600 hover:bg-blue-700"
                      : "bg-amber-600 hover:bg-amber-700"
                  }`}
                >
                  {eventoSeleccionado.tipo === "audiencia" ? "Ver Caso Legal" : "Ver Contrato"}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
