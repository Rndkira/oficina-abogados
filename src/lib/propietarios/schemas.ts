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

const propietarioBaseSchema = z.object({
  nombre: z.preprocess(trimRequired, z.string().min(1, "El nombre es requerido")),
  cedula: optionalCedulaSchema,
  email: optionalEmailSchema,
  telefono: optionalTextSchema,
  direccion: optionalTextSchema,
  notas: optionalTextSchema,
});

export const propietarioCreateSchema = propietarioBaseSchema;

export const propietarioUpdateSchema = propietarioBaseSchema.extend({
  id: z.string().trim().min(1, "El id es requerido"),
});

export type PropietarioCreateInput = z.infer<typeof propietarioCreateSchema>;
export type PropietarioUpdateInput = z.infer<typeof propietarioUpdateSchema>;
