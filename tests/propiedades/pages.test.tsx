import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  redirectMock,
  notFoundMock,
  listPropiedadesMock,
  getDetalleMock,
  getCatalogsMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  redirectMock: vi.fn(),
  notFoundMock: vi.fn(),
  listPropiedadesMock: vi.fn(),
  getDetalleMock: vi.fn(),
  getCatalogsMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  notFound: notFoundMock,
}));

vi.mock("@/lib/propiedades/queries", () => ({
  listPropiedadesForUser: listPropiedadesMock,
  getPropiedadDetalleForUser: getDetalleMock,
  getPropiedadFormCatalogs: getCatalogsMock,
}));

import PropiedadesPage from "@/app/(app)/propiedades/page";
import PropiedadDetallePage from "@/app/(app)/propiedades/[id]/page";
import NuevaPropiedadPage from "@/app/(app)/propiedades/nueva/page";

describe("propiedades pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renderiza estado vacío cuando no hay propiedades", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO", nombre: "Lic" } });
    listPropiedadesMock.mockResolvedValueOnce([]);

    const ui = await PropiedadesPage({
      searchParams: Promise.resolve({}),
    });
    render(ui);

    expect(screen.getByText("Propiedades")).toBeInTheDocument();
    expect(screen.getByText("No hay propiedades para mostrar")).toBeInTheDocument();
  });

  it("ADMIN ve propiedades de distintos abogados en el listado", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN", nombre: "Admin" } });
    listPropiedadesMock.mockResolvedValueOnce([
      {
        id: "p-1",
        nombre: "Casa Centro",
        direccion: "Calle A",
        tipo: "CASA",
        estado: "DISPONIBLE",
        ciudad: "Santo Domingo",
        propietario: { id: "pr-1", nombre: "Ana" },
        abogado: { id: "ab-1", nombre: "Lic. Uno" },
      },
      {
        id: "p-2",
        nombre: "Apto Naco",
        direccion: "Calle B",
        tipo: "APARTAMENTO",
        estado: "RESERVADA",
        ciudad: "Santiago",
        propietario: { id: "pr-2", nombre: "Luis" },
        abogado: { id: "ab-2", nombre: "Lic. Dos" },
      },
    ]);

    const ui = await PropiedadesPage({
      searchParams: Promise.resolve({}),
    });
    render(ui);

    expect(screen.getByText("Casa Centro")).toBeInTheDocument();
    expect(screen.getByText("Apto Naco")).toBeInTheDocument();
    expect(screen.getByText("Abogado: Lic. Uno")).toBeInTheDocument();
    expect(screen.getByText("Abogado: Lic. Dos")).toBeInTheDocument();
  });

  it("aplica filtros de búsqueda visibles en el listado", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO", nombre: "Lic" } });
    listPropiedadesMock.mockImplementationOnce(
      async (_user, filters: { estado?: string; tipo?: string; q?: string }) => {
        const all = [
          {
            id: "p-1",
            nombre: "Casa Gazcue",
            direccion: "Calle 1",
            tipo: "CASA",
            estado: "DISPONIBLE",
            ciudad: "Santo Domingo",
            propietario: { id: "pr-1", nombre: "Ana" },
            abogado: { id: "ab-1", nombre: "Lic" },
          },
          {
            id: "p-2",
            nombre: "Local Piantini",
            direccion: "Ave 27",
            tipo: "LOCAL",
            estado: "ALQUILADA",
            ciudad: "Santo Domingo",
            propietario: { id: "pr-2", nombre: "Luis" },
            abogado: { id: "ab-1", nombre: "Lic" },
          },
        ];

        return all.filter(
          (item) =>
            (!filters.estado || item.estado === filters.estado) &&
            (!filters.tipo || item.tipo === filters.tipo) &&
            (!filters.q || item.nombre.toLowerCase().includes(filters.q.toLowerCase()))
        );
      }
    );

    const ui = await PropiedadesPage({
      searchParams: Promise.resolve({ estado: "DISPONIBLE", tipo: "CASA", q: "gazcue" }),
    });
    render(ui);

    expect(screen.getByText("Casa Gazcue")).toBeInTheDocument();
    expect(screen.queryByText("Local Piantini")).not.toBeInTheDocument();
    expect(listPropiedadesMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: "ab-1", rol: "ABOGADO" }),
      expect.objectContaining({ estado: "DISPONIBLE", tipo: "CASA", q: "gazcue" })
    );
  });

  it("renderiza detalle de propiedad visible", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN", nombre: "Admin" } });
    getCatalogsMock.mockResolvedValueOnce({
      propietarios: [{ id: "pr-1", nombre: "Juan Pérez" }],
      abogados: [{ id: "ab-1", nombre: "Lic. Díaz" }],
      puedeElegirAbogado: true,
    });
    getDetalleMock.mockResolvedValueOnce({
      id: "prop-1",
      nombre: "Casa Zona Colonial",
      tipo: "CASA",
      estado: "DISPONIBLE",
      direccion: "Calle Hostos",
      ciudad: "Santo Domingo",
      propietario: { id: "pr-1", nombre: "Juan Pérez" },
      abogado: { id: "ab-1", nombre: "Lic. Díaz" },
      descripcion: null,
      sector: null,
      metrosCuadrados: null,
      habitaciones: null,
      banos: null,
      comisionPct: 10,
    });

    const ui = await PropiedadDetallePage({
      params: Promise.resolve({ id: "prop-1" }),
    });
    render(ui);

    expect(screen.getByText("Casa Zona Colonial")).toBeInTheDocument();
    expect(screen.getByText("Juan Pérez")).toBeInTheDocument();
    expect(screen.getByText("Lic. Díaz")).toBeInTheDocument();
  });

  it("dispara notFound cuando no existe o no hay acceso al detalle", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO", nombre: "Lic" } });
    getDetalleMock.mockResolvedValueOnce(null);

    await PropiedadDetallePage({ params: Promise.resolve({ id: "x" }) });

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("muestra estado bloqueante en nueva propiedad cuando no existen propietarios", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN", nombre: "Admin" } });
    getCatalogsMock.mockResolvedValueOnce({
      propietarios: [],
      abogados: [{ id: "ab1", nombre: "Lic" }],
      puedeElegirAbogado: true,
    });

    const ui = await NuevaPropiedadPage();
    render(ui);

    expect(screen.getByText("No hay propietarios disponibles")).toBeInTheDocument();
  });
});
