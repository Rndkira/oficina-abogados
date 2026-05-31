import { beforeEach, describe, expect, it, vi } from "vitest";

const { propietarioFindUniqueMock, casoFindUniqueMock } = vi.hoisted(() => ({
  propietarioFindUniqueMock: vi.fn(),
  casoFindUniqueMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    propietario: {
      findUnique: propietarioFindUniqueMock,
    },
    caso: {
      findUnique: casoFindUniqueMock,
    },
  },
}));

import { getReportePropietarioData, getReporteCasoData } from "@/lib/reportes/pdf-queries";

describe("pdf-queries reports layer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getReportePropietarioData should call prisma.propietario.findUnique with proper filters and nested properties/contracts/payments", async () => {
    const mockPropietario = {
      id: "prop-id-123",
      nombre: "Carlos Slim",
      cedula: "001-1234567-8",
      propiedades: [
        {
          id: "prop-1",
          nombre: "Edificio Blue",
          direccion: "Bella Vista",
          estado: "ARRENDADA",
          contratos: [
            {
              id: "con-1",
              numero: "CONTR-101",
              montoArriendo: 50000,
              inquilino: {
                id: "inq-1",
                nombre: "Maria Gomez",
                cedula: "001-9876543-2",
              },
              pagos: [
                {
                  id: "pago-1",
                  mes: 5,
                  anio: 2026,
                  montoBruto: 50000,
                  comisionOficina: 5000,
                  montoNeto: 45000,
                  estado: "PAGADO",
                },
              ],
            },
          ],
        },
      ],
    };

    propietarioFindUniqueMock.mockResolvedValue(mockPropietario);

    const result = await getReportePropietarioData("prop-id-123");

    expect(propietarioFindUniqueMock).toHaveBeenCalledWith({
      where: { id: "prop-id-123" },
      include: {
        propiedades: {
          include: {
            contratos: {
              where: {
                estado: { in: ["ACTIVO", "EN_RENOVACION", "VENCIDO"] },
              },
              include: {
                inquilino: {
                  select: {
                    id: true,
                    nombre: true,
                    cedula: true,
                  },
                },
                pagos: {
                  orderBy: [{ anio: "desc" }, { mes: "desc" }],
                  take: 12,
                },
              },
            },
          },
        },
      },
    });
    expect(result).toEqual(mockPropietario);
  });

  it("getReporteCasoData should call prisma.caso.findUnique with proper filters including lawyer, client, hearings, and fees", async () => {
    const mockCaso = {
      id: "caso-id-456",
      numero: "CAS-2026-999",
      titulo: "Demanda Inmobiliaria",
      tipo: "CIVIL",
      estado: "ABIERTO",
      abogado: {
        nombre: "Lic. Manuel Tejeda",
        email: "manuel@tejeda.com",
        telefono: "809-555-0199",
      },
      cliente: {
        nombre: "Pedro Martinez",
        cedula: "001-1112223-4",
        rnc: null,
        telefono: "829-555-4321",
        email: "pedro@martinez.com",
        direccion: "Naco, DN",
      },
      audiencias: [
        {
          id: "aud-1",
          titulo: "Audiencia de Conciliacion",
          fecha: new Date("2026-06-15T13:00:00Z"),
          lugar: "Corte de Apelacion de Santo Domingo",
          estado: "PROGRAMADA",
        },
      ],
      honorarios: [
        {
          id: "hono-1",
          descripcion: "Avance Inicial de Litigio",
          monto: 150000,
          estado: "PAGADO",
          fechaEmision: new Date("2026-05-10T10:00:00Z"),
        },
      ],
    };

    casoFindUniqueMock.mockResolvedValue(mockCaso);

    const result = await getReporteCasoData("caso-id-456");

    expect(casoFindUniqueMock).toHaveBeenCalledWith({
      where: { id: "caso-id-456" },
      include: {
        abogado: {
          select: {
            nombre: true,
            email: true,
            telefono: true,
          },
        },
        cliente: {
          select: {
            nombre: true,
            cedula: true,
            rnc: true,
            telefono: true,
            email: true,
            direccion: true,
          },
        },
        audiencias: {
          orderBy: { fecha: "asc" },
        },
        honorarios: {
          orderBy: { fechaEmision: "desc" },
        },
      },
    });
    expect(result).toEqual(mockCaso);
  });
});
