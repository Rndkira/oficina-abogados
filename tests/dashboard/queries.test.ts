import { beforeEach, describe, expect, it, vi } from "vitest";
import { EstadoPago, Rol } from "@prisma/client";

const {
  pagoFindManyMock,
  propiedadGroupByMock,
  casoGroupByMock,
} = vi.hoisted(() => ({
  pagoFindManyMock: vi.fn(),
  propiedadGroupByMock: vi.fn(),
  casoGroupByMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    pago: {
      findMany: pagoFindManyMock,
    },
    propiedad: {
      groupBy: propiedadGroupByMock,
    },
    caso: {
      groupBy: casoGroupByMock,
    },
  },
}));

import { getDashboardChartsData } from "@/lib/dashboard/queries";

describe("dashboard queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getDashboardChartsData aplica alcance global para rol ADMIN", async () => {
    const anioActual = new Date().getFullYear();
    
    pagoFindManyMock.mockResolvedValueOnce([
      { mes: 1, montoBruto: 50000, comisionOficina: 5000, estado: EstadoPago.PAGADO },
      { mes: 1, montoBruto: 30000, comisionOficina: 3000, estado: EstadoPago.PENDIENTE },
    ]);
    propiedadGroupByMock.mockResolvedValueOnce([
      { estado: "DISPONIBLE", _count: { _all: 3 } },
      { estado: "ARRENDADA", _count: { _all: 5 } },
    ]);
    casoGroupByMock.mockResolvedValueOnce([
      { estado: "ABIERTO", _count: { _all: 2 } },
    ]);

    const user = { id: "admin-1", rol: Rol.ADMIN };
    const result = await getDashboardChartsData(user);

    // Verificar queries del lado de prisma
    expect(pagoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { anio: anioActual },
      })
    );
    expect(propiedadGroupByMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
      })
    );
    expect(casoGroupByMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
      })
    );

    // Verificar estructura de retorno de finanzas mensuales
    expect(result.financiero[0]).toEqual({
      mes: "Ene",
      ingresosBrutos: 50000, // solo pagados/parciales
      comisiones: 5000,
      pendientes: 30000,    // pendientes/atrasados
    });

    // Verificar resto de meses vacios
    expect(result.financiero[1]).toEqual({
      mes: "Feb",
      ingresosBrutos: 0,
      comisiones: 0,
      pendientes: 0,
    });

    // Verificar distribuciones
    expect(result.propiedades).toEqual([
      { name: "DISPONIBLE", value: 3 },
      { name: "ARRENDADA", value: 5 },
    ]);
    expect(result.casos).toEqual([
      { name: "ABIERTO", value: 2 },
    ]);
  });

  it("getDashboardChartsData filtra por abogadoId para rol ABOGADO", async () => {
    const anioActual = new Date().getFullYear();

    pagoFindManyMock.mockResolvedValueOnce([]);
    propiedadGroupByMock.mockResolvedValueOnce([]);
    casoGroupByMock.mockResolvedValueOnce([]);

    const user = { id: "abogado-2", rol: Rol.ABOGADO };
    await getDashboardChartsData(user);

    expect(pagoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          anio: anioActual,
          contrato: { abogadoId: "abogado-2" },
        },
      })
    );
    expect(propiedadGroupByMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { abogadoId: "abogado-2" },
      })
    );
    expect(casoGroupByMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { abogadoId: "abogado-2" },
      })
    );
  });
});
