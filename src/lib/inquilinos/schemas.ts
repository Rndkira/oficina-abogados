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
// VALIDACIONES DE LONGITUD Y FORMATOS ESTRICTOS
// ─────────────────────────────────────────────

const requiredNombreSchema = z.preprocess(
  trimRequired,
  z.string()
    .min(1, "El nombre es requerido")
    .max(100, "El nombre no puede exceder los 100 caracteres")
);

const requiredCedulaSchema = z.preprocess(
  trimRequired,
  z.string()
    .regex(/^\d{3}-?\d{7}-?\d{1}$/, "Ingresa una cédula válida de 11 dígitos (ej: 402-1234567-1)")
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

const optionalTrabajoSchema = z.preprocess(
  normalizeOptional,
  z.union([
    z.string().max(100, "El trabajo no puede exceder los 100 caracteres"),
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

const inquilinoBaseSchema = z.object({
  nombre: requiredNombreSchema,
  cedula: requiredCedulaSchema,
  telefono: optionalTelefonoSchema,
  email: optionalEmailSchema,
  direccion: optionalDireccionSchema,
  trabajo: optionalTrabajoSchema,
  notas: optionalNotasSchema,
});

export const inquilinoCreateSchema = inquilinoBaseSchema;

export const inquilinoUpdateSchema = inquilinoBaseSchema.extend({
  id: z.string().trim().min(1, "El id es requerido"),
});

export type InquilinoCreateInput = z.infer<typeof inquilinoCreateSchema>;
export type InquilinoUpdateInput = z.infer<typeof inquilinoUpdateSchema>;
