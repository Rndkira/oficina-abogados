import { describe, expect, expectTypeOf, it } from "vitest";

import { inquilinoCreateSchema, inquilinoUpdateSchema } from "@/lib/inquilinos/schemas";
import type { InquilinoActionState } from "@/lib/inquilinos/types";

describe("inquilinos schemas", () => {
  it("valida payload válido y normaliza opcionales vacíos", () => {
    const parsed = inquilinoCreateSchema.parse({
      nombre: "  María López ",
      cedula: " 402-1234567-1 ",
      email: "",
      telefono: " 809-555-1000 ",
      direccion: "  Piantini ",
      trabajo: "  Diseñadora ",
      notas: "  Referida por cliente ",
    });

    expect(parsed).toEqual({
      nombre: "María López",
      cedula: "402-1234567-1",
      telefono: "809-555-1000",
      email: null,
      direccion: "Piantini",
      trabajo: "Diseñadora",
      notas: "Referida por cliente",
    });
  });

  it("rechaza cuando se omite cédula", () => {
    const result = inquilinoCreateSchema.safeParse({
      nombre: "María López",
      email: "inquilino@demo.com",
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    const flattened = result.error.flatten().fieldErrors;
    expect(flattened.cedula?.[0]).toContain("válida");
  });

  it("rechaza nombre vacío y formatos inválidos", () => {
    const result = inquilinoCreateSchema.safeParse({
      nombre: "   ",
      cedula: "x",
      email: "no-valido",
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
    const createParsed = inquilinoCreateSchema.parse({
      nombre: "Luis",
      cedula: "402-0000001-1",
      email: " LUIS@MAIL.COM ",
    });
    const updateParsed = inquilinoUpdateSchema.parse({
      id: "inq-1",
      nombre: "Luis",
      cedula: "402-0000001-1",
      email: " LUIS@MAIL.COM ",
    });

    expect(createParsed.email).toBe("luis@mail.com");
    expect(updateParsed.email).toBe("luis@mail.com");
  });

  it("expone tipos de estado de acción por campo", () => {
    expectTypeOf<InquilinoActionState>().toMatchTypeOf<
      | {
          error?: string;
          success?: string;
          fieldErrors?: Partial<
            Record<"nombre" | "cedula" | "telefono" | "email" | "direccion" | "trabajo" | "notas", string>
          >;
        }
      | undefined
    >();
  });
});
