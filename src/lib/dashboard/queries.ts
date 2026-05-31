import { EstadoPago, Rol } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface SessionUser {
  id: string;
  rol: Rol;
}

export interface MensualidadFinanciera {
  mes: string;
  ingresosBrutos: number;
  comisiones: number;
  pendientes: number;
}

export interface DistribucionItem {
  name: string;
  value: number;
}

export interface DashboardChartsData {
  financiero: MensualidadFinanciera[];
  propiedades: DistribucionItem[];
  casos: DistribucionItem[];
}

const NOMBRES_MESES = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"
];

function esAdmin(rol: Rol): boolean {
  return rol === "ADMIN" || rol === "SUPER_ADMIN";
}

export async function getDashboardChartsData(user: SessionUser): Promise<DashboardChartsData> {
  const anioActual = new Date().getFullYear();
  const esUsuarioAdmin = esAdmin(user.rol);
  const abogadoId = user.id;

  // Filtros de Rol para las consultas
  const scopePago = esUsuarioAdmin ? {} : { contrato: { abogadoId } };
  const scopePropiedad = esUsuarioAdmin ? {} : { abogadoId };
  const scopeCaso = esUsuarioAdmin ? {} : { abogadoId };

  // Ejecutamos consultas en paralelo
  const [pagos, propiedadesGroupBy, casosGroupBy] = await Promise.all([
    // 1. Pagos del año actual
    prisma.pago.findMany({
      where: {
        anio: anioActual,
        ...scopePago,
      },
      select: {
        mes: true,
        montoBruto: true,
        comisionOficina: true,
        estado: true,
      },
    }),

    // 2. Propiedades por estado
    prisma.propiedad.groupBy({
      by: ["estado"],
      where: scopePropiedad,
      _count: { _all: true },
    }),

    // 3. Casos por estado
    prisma.caso.groupBy({
      by: ["estado"],
      where: scopeCaso,
      _count: { _all: true },
    }),
  ]);

  // Inicializar arreglo de 12 meses
  const datosFinancieros: MensualidadFinanciera[] = NOMBRES_MESES.map((nombreMes) => ({
    mes: nombreMes,
    ingresosBrutos: 0,
    comisiones: 0,
    pendientes: 0,
  }));

  // Agrupar pagos por mes
  for (const pago of pagos) {
    const indiceMes = pago.mes - 1;
    if (indiceMes >= 0 && indiceMes < 12) {
      const registro = datosFinancieros[indiceMes];
      if (pago.estado === EstadoPago.PAGADO || pago.estado === EstadoPago.PARCIAL) {
        registro.ingresosBrutos += pago.montoBruto;
        registro.comisiones += pago.comisionOficina;
      } else if (pago.estado === EstadoPago.PENDIENTE || pago.estado === EstadoPago.ATRASADO) {
        registro.pendientes += pago.montoBruto;
      }
    }
  }

  // Mapear distribuciones
  const distribucionPropiedades: DistribucionItem[] = propiedadesGroupBy.map((item) => ({
    name: item.estado,
    value: item._count._all,
  }));

  const distribucionCasos: DistribucionItem[] = casosGroupBy.map((item) => ({
    name: item.estado,
    value: item._count._all,
  }));

  return {
    financiero: datosFinancieros,
    propiedades: distribucionPropiedades,
    casos: distribucionCasos,
  };
}
