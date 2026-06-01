import { TipoClienteLegal } from "@prisma/client";
import { z } from "zod";

function trimRequired(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeOptional(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  return normalized ? normalized : null;
}

function normalizeOptionalEmail(value: unknown): string | null {
  const normalized = normalizeOptional(value);
  return normalized ? normalized.toLowerCase() : null;
}

// ─────────────────────────────────────────────
// ESQUEMAS DE VALIDACIÓN DETALLADOS Y ESPECÍFICOS
// ─────────────────────────────────────────────

const requiredNombreSchema = z.preprocess(
  trimRequired,
  z.string()
    .min(1, "El nombre es requerido")
    .max(100, "El nombre no puede exceder los 100 caracteres")
);

const optionalCedulaSchema = z.preprocess(
  normalizeOptional,
  z.union([
    z.string()
      .regex(/^\d{3}-?\d{7}-?\d{1}$/, "La cédula debe tener 11 dígitos (ej: 001-1234567-8)"),
    z.null()
  ])
);

const optionalRncSchema = z.preprocess(
  normalizeOptional,
  z.union([
    z.string()
      .regex(/^\d{9}$|^\d{11}$|^\d{3}-?\d{7}-?\d{1}$/, "El RNC debe tener 9 u 11 dígitos (ej: 131-12345-6 o 9 dígitos)"),
    z.null()
  ])
);

const optionalTelefonoSchema = z.preprocess(
  normalizeOptional,
  z.union([
    z.string()
      .regex(/^\+?[0-9\s\-()]{7,20}$/, "Ingresa un número de teléfono válido (mínimo 7 dígitos)")
      .max(20, "El teléfono no puede exceder los 20 caracteres"),
    z.null()
  ])
);

const optionalEmailSchema = z.preprocess(
  normalizeOptionalEmail,
  z.union([
    z.string()
      .email("Ingresa un email válido")
      .max(100, "El email no puede exceder los 100 caracteres"),
    z.null()
  ])
);

const optionalDireccionSchema = z.preprocess(
  normalizeOptional,
  z.union([
    z.string().max(255, "La dirección no puede exceder los 255 caracteres"),
    z.null()
  ])
);

const optionalNotasSchema = z.preprocess(
  normalizeOptional,
  z.union([
    z.string().max(1000, "Las notas no pueden exceder los 1000 caracteres"),
    z.null()
  ])
);

const optionalRelationSchema = z.preprocess(normalizeOptional, z.union([z.string(), z.null()]));

const clienteBaseSchema = z.object({
  nombre: requiredNombreSchema,
  tipo: z.enum([TipoClienteLegal.PERSONA_FISICA, TipoClienteLegal.PERSONA_JURIDICA], {
    error: "Selecciona un tipo válido",
  }),
  cedula: optionalCedulaSchema,
  rnc: optionalRncSchema,
  telefono: optionalTelefonoSchema,
  email: optionalEmailSchema,
  direccion: optionalDireccionSchema,
  notas: optionalNotasSchema,
  propietarioId: optionalRelationSchema,
  inquilinoId: optionalRelationSchema,
});

export const clienteCreateSchema = clienteBaseSchema;

export const clienteUpdateSchema = clienteBaseSchema.extend({
  id: z.string().trim().min(1, "El id es requerido"),
});

export type ClienteCreateInput = z.infer<typeof clienteCreateSchema>;
export type ClienteCreateFormInput = z.input<typeof clienteCreateSchema>;
export type ClienteUpdateInput = z.infer<typeof clienteUpdateSchema>;
