import {
  EstadoAudiencia,
  EstadoCaso,
  EstadoPago,
  EstadoPropiedad,
  TipoClienteLegal,
  TipoPropiedad,
} from "@prisma/client";

export type ReporteKpis = {
  contratosActivos: number;
  pagosPendientes: number;
  casosAbiertos: number;
  audienciasProximas: number;
  totalPropiedades: number;
  propiedadesDisponibles: number;
  totalPropietarios: number;
  totalInquilinos: number;
};

export type ConteoPorEstadoPropiedad = {
  estado: EstadoPropiedad;
  total: number;
};

export type ConteoPorTipoPropiedad = {
  tipo: TipoPropiedad;
  total: number;
};

export type TopPropietario = {
  id: string;
  nombre: string;
  totalPropiedades: number;
};

export type TopInquilino = {
  id: string;
  nombre: string;
  totalContratos: number;
};

export type ConteoClientesPorTipo = {
  tipo: TipoClienteLegal;
  total: number;
};

export type ConteoCasosPorEstado = {
  estado: EstadoCaso;
  total: number;
};

export type ProximaAudiencia = {
  id: string;
  titulo: string;
  fecha: Date;
  lugar: string | null;
  estado: EstadoAudiencia;
  caso: {
    id: string;
    numero: string;
    titulo: string;
    estado: EstadoCaso;
  };
};

export type PagoPendienteReciente = {
  id: string;
  mes: number;
  anio: number;
  montoBruto: number;
  fechaVencimiento: Date;
  estado: EstadoPago;
  contrato: {
    id: string;
    numero: string;
    inquilino: {
      id: string;
      nombre: string;
    };
    propiedad: {
      id: string;
      nombre: string;
    };
  };
};

export type ReportesOverview = {
  generadoEn: Date;
  kpis: ReporteKpis;
  resumenInmobiliario: {
    propiedadesPorEstado: ConteoPorEstadoPropiedad[];
    propiedadesPorTipo: ConteoPorTipoPropiedad[];
    topPropietarios: TopPropietario[];
    topInquilinos: TopInquilino[];
  };
  resumenLegal: {
    clientesPorTipo: ConteoClientesPorTipo[];
    casosPorEstado: ConteoCasosPorEstado[];
    proximasAudiencias: ProximaAudiencia[];
  };
  pagosPendientesRecientes: PagoPendienteReciente[];
};
