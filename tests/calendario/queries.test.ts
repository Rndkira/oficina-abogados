import { beforeEach, describe, expect, it, vi } from "vitest";
import { Rol } from "@prisma/client";

const {
  audienciaFindManyMock,
  contratoFindManyMock,
} = vi.hoisted(() => ({
  audienciaFindManyMock: vi.fn(),
  contratoFindManyMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    audiencia: {
      findMany: audienciaFindManyMock,
    },
    contrato: {
      findMany: contratoFindManyMock,
    },
  },
}));

import { getCalendarioEventos } from "@/lib/calendario/queries";

describe("calendario queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getCalendarioEventos obtiene audiencias y contratos vigentes filtrando por fecha", async () => {
    const inicio = new Date("2026-05-01T00:00:00.000Z");
    const fin = new Date("2026-05-31T23:59:59.000Z");

    const fechaAud = new Date("2026-05-15T10:00:00.000Z");
    const fechaCon = new Date("2026-05-20T00:00:00.000Z");

    audienciaFindManyMock.mockResolvedValueOnce([
      {
        id: "a-1",
        titulo: "Vista Preliminar",
        fecha: fechaAud,
        estado: "PROGRAMADA",
        casoId: "caso-10",
        caso: { id: "caso-10", titulo: "Caso Civil X" },
      },
    ]);

    contratoFindManyMock.mockResolvedValueOnce([
      {
        id: "con-2",
        numero: "CONTRATO-002",
        fechaFin: fechaCon,
        estado: "ACTIVO",
        inquilino: { nombre: "Juan Pérez" },
        propiedad: { nombre: "Apto 2B" },
      },
    ]);

    const user = { id: "admin-1", rol: Rol.ADMIN };
    const result = await getCalendarioEventos(user, inicio, fin);

    expect(audienciaFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          fecha: { gte: inicio, lte: fin },
          caso: {},
        },
      })
    );

    expect(contratoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          fechaFin: { gte: inicio, lte: fin },
          estado: { in: ["ACTIVO", "EN_RENOVACION"] },
        },
      })
    );

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      id: "a-1",
      tipo: "audiencia",
      titulo: "Vista Preliminar",
      subtitulo: "Caso: Caso Civil X",
      fecha: fechaAud,
      estado: "PROGRAMADA",
      lugar: undefined,
      referenciaId: "caso-10",
    });

    expect(result[1]).toEqual({
      id: "con-2",
      tipo: "contrato",
      titulo: "Vence contrato CONTRATO-002",
      subtitulo: "Juan Pérez · Apto 2B",
      fecha: fechaCon,
      estado: "ACTIVO",
      referenciaId: "con-2",
    });
  });

  it("getCalendarioEventos aplica filtro de abogadoId para rol ABOGADO", async () => {
    const inicio = new Date("2026-05-01T00:00:00.000Z");
    const fin = new Date("2026-05-31T23:59:59.000Z");

    audienciaFindManyMock.mockResolvedValueOnce([]);
    contratoFindManyMock.mockResolvedValueOnce([]);

    const user = { id: "abogado-5", rol: Rol.ABOGADO };
    await getCalendarioEventos(user, inicio, fin);

    expect(audienciaFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          fecha: { gte: inicio, lte: fin },
          caso: { abogadoId: "abogado-5" },
        },
      })
    );

    expect(contratoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          fechaFin: { gte: inicio, lte: fin },
          estado: { in: ["ACTIVO", "EN_RENOVACION"] },
          abogadoId: "abogado-5",
        },
      })
    );
  });
});
