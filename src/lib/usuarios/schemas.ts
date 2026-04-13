import { Rol } from "@prisma/client";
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

function parseBoolean(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value !== "string") {
    return true;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "false" || normalized === "0" || normalized === "off") {
    return false;
  }

  return true;
}

const requiredPasswordSchema = z.preprocess(
  trimRequired,
  z.string().min(8, "La contraseña debe tener al menos 8 caracteres")
);

const optionalPasswordSchema = z.preprocess(
  normalizeOptional,
  z.union([z.string().min(8, "La contraseña debe tener al menos 8 caracteres"), z.null()])
);

const usuarioBaseSchema = z.object({
  nombre: z.preprocess(trimRequired, z.string().min(1, "El nombre es requerido")),
  email: z.preprocess(normalizeOptionalEmail, z.email("Ingresa un email válido")),
  rol: z.nativeEnum(Rol),
  activo: z.preprocess(parseBoolean, z.boolean()),
});

export const usuarioCreateSchema = usuarioBaseSchema.extend({
  password: requiredPasswordSchema,
});

export const usuarioUpdateSchema = usuarioBaseSchema.extend({
  id: z.string().trim().min(1, "El id es requerido"),
  password: optionalPasswordSchema,
});

export type UsuarioCreateInput = z.infer<typeof usuarioCreateSchema>;
export type UsuarioUpdateInput = z.infer<typeof usuarioUpdateSchema>;
