import { beforeEach, describe, expect, it, vi } from "vitest";
import { Rol, EstadoPago } from "@prisma/client";

const {
  pagoFindManyMock,
  contratoFindManyMock,
  audienciaFindManyMock,
} = vi.hoisted(() => ({
  pagoFindManyMock: vi.fn(),
  contratoFindManyMock: vi.fn(),
  audienciaFindManyMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    pago: {
      findMany: pagoFindManyMock,
    },
    contrato: {
      findMany: contratoFindManyMock,
    },
    audiencia: {
      findMany: audienciaFindManyMock,
    },
  },
}));

import { getAlertasNegocio } from "@/lib/notificaciones/queries";

describe("notificaciones queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getAlertasNegocio calcula correctamente las notificaciones criticas para ADMIN", async () => {
    const fechaVencimiento = new Date(2026, 4, 10);

    pagoFindManyMock.mockResolvedValueOnce([
      {
        id: "pago-1",
        montoBruto: 30000,
        fechaVencimiento,
        estado: EstadoPago.PENDIENTE,
        contrato: {
          numero: "CONTRATO-123",
          inquilino: { nombre: "Carlos Slim" },
        },
      },
    ]);

    contratoFindManyMock.mockResolvedValueOnce([]);
    audienciaFindManyMock.mockResolvedValueOnce([]);

    const user = { id: "admin-1", rol: Rol.ADMIN };
    const result = await getAlertasNegocio(user);

    expect(pagoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          estado: { in: ["PENDIENTE", "ATRASADO"] },
          fechaVencimiento: { lte: expect.any(Date) },
        },
      })
    );

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: "pago-pago-1",
      tipo: "pago_atrasado",
      nivel: "error",
      titulo: "Pago Atrasado",
      mensaje: "Contrato CONTRATO-123 (Carlos Slim) venció el 10 may por RD$30,000.",
      fecha: fechaVencimiento,
      enlace: "/pagos",
    });
  });

  it("getAlertasNegocio filtra por abogadoId para rol ABOGADO", async () => {
    pagoFindManyMock.mockResolvedValueOnce([]);
    contratoFindManyMock.mockResolvedValueOnce([]);
    audienciaFindManyMock.mockResolvedValueOnce([]);

    const user = { id: "abogado-3", rol: Rol.ABOGADO };
    await getAlertasNegocio(user);

    expect(pagoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          estado: { in: ["PENDIENTE", "ATRASADO"] },
          fechaVencimiento: { lte: expect.any(Date) },
          contrato: { abogadoId: "abogado-3" },
        },
      })
    );

    expect(contratoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          estado: "ACTIVO",
          fechaFin: { gte: expect.any(Date), lte: expect.any(Date) },
          abogadoId: "abogado-3",
        },
      })
    );

    expect(audienciaFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          estado: "PROGRAMADA",
          fecha: { gte: expect.any(Date), lte: expect.any(Date) },
          caso: { abogadoId: "abogado-3" },
        },
      })
    );
  });
});
