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

const optionalCedulaSchema = z.preprocess(
  normalizeOptional,
  z.union([z.string().min(7, "Ingresa una cédula válida"), z.null()])
);

const optionalEmailSchema = z.preprocess(
  normalizeOptionalEmail,
  z.union([z.email("Ingresa un email válido"), z.null()])
);

const optionalTextSchema = z.preprocess(normalizeOptional, z.union([z.string(), z.null()]));

const inquilinoBaseSchema = z.object({
  nombre: z.preprocess(trimRequired, z.string().min(1, "El nombre es requerido")),
  cedula: optionalCedulaSchema,
  telefono: optionalTextSchema,
  email: optionalEmailSchema,
  direccion: optionalTextSchema,
  trabajo: optionalTextSchema,
  notas: optionalTextSchema,
});

export const inquilinoCreateSchema = inquilinoBaseSchema;

export const inquilinoUpdateSchema = inquilinoBaseSchema.extend({
  id: z.string().trim().min(1, "El id es requerido"),
});

export type InquilinoCreateInput = z.infer<typeof inquilinoCreateSchema>;
export type InquilinoUpdateInput = z.infer<typeof inquilinoUpdateSchema>;
