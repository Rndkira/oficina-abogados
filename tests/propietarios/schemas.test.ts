import { describe, expect, expectTypeOf, it } from "vitest";

import { propietarioCreateSchema, propietarioUpdateSchema } from "@/lib/propietarios/schemas";
import type { PropietarioActionState } from "@/lib/propietarios/types";

describe("propietarios schemas", () => {
  it("valida payload válido y normaliza opcionales vacíos", () => {
    const parsed = propietarioCreateSchema.parse({
      nombre: "  Juan Pérez ",
      cedula: " 001-1234567-8 ",
      email: "",
      telefono: " 809-555-0001 ",
      direccion: "  Gazcue ",
      notas: "  Cliente preferente ",
    });

    expect(parsed).toEqual({
      nombre: "Juan Pérez",
      cedula: "001-1234567-8",
      email: null,
      telefono: "809-555-0001",
      direccion: "Gazcue",
      notas: "Cliente preferente",
    });
  });

  it("rechaza cuando se omite cédula", () => {
    const result = propietarioCreateSchema.safeParse({
      nombre: "Juan Pérez",
      email: "propietario@demo.com",
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    const flattened = result.error.flatten().fieldErrors;
    expect(flattened.cedula?.[0]).toContain("válida");
  });

  it("rechaza formatos inválidos y nombre vacío", () => {
    const result = propietarioCreateSchema.safeParse({
      nombre: "   ",
      cedula: "x",
      email: "correo-invalido",
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    const flattened = result.error.flatten().fieldErrors;
    expect(flattened.nombre?.[0]).toContain("requerido");
    expect(flattened.cedula?.[0]).toContain("válida");
    expect(flattened.email?.[0]).toContain("válido");
  });

  it("normaliza email a minúsculas en create y update", () => {
    const createParsed = propietarioCreateSchema.parse({
      nombre: "Ana",
      cedula: "001-0000001-1",
      email: " ANA@MAIL.COM ",
    });
    const updateParsed = propietarioUpdateSchema.parse({
      id: "prop-1",
      nombre: "Ana",
      cedula: "001-0000001-1",
      email: " ANA@MAIL.COM ",
    });

    expect(createParsed.email).toBe("ana@mail.com");
    expect(updateParsed.email).toBe("ana@mail.com");
  });

  it("expone tipos de estado de acción por campo", () => {
    expectTypeOf<PropietarioActionState>().toMatchTypeOf<
      | {
          error?: string;
          success?: string;
          fieldErrors?: Partial<Record<"nombre" | "cedula" | "email" | "telefono" | "direccion" | "notas", string>>;
        }
      | undefined
    >();
  });
});
