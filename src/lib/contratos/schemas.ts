import { EstadoContrato } from "@prisma/client";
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

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  if (!normalized) {
    return null;
  }

  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

const positiveNumberSchema = z.coerce.number().refine((value) => Number.isFinite(value), "Valor inválido");

const contratoBaseSchema = z
  .object({
    numero: z.preprocess(trimRequired, z.string().min(1, "El número es requerido")),
    estado: z.enum(EstadoContrato),
    fechaInicio: z.preprocess(parseDate, z.date("La fecha de inicio es requerida")),
    fechaFin: z.preprocess(parseDate, z.date("La fecha de fin es requerida")),
    montoArriendo: positiveNumberSchema.gt(0, "El monto de arriendo debe ser mayor que 0"),
    comisionPct: positiveNumberSchema.gte(0, "La comisión no puede ser negativa"),
    deposito: z
      .union([positiveNumberSchema.gte(0, "El depósito no puede ser negativo"), z.null()])
      .optional()
      .transform((value) => value ?? null),
    clausulas: z.preprocess(normalizeOptional, z.union([z.string(), z.null()])),
    propiedadId: z.preprocess(trimRequired, z.string().min(1, "La propiedad es requerida")),
    inquilinoId: z.preprocess(trimRequired, z.string().min(1, "El inquilino es requerido")),
    abogadoId: z.preprocess(trimRequired, z.string().min(1, "El abogado es requerido")),
  })
  .refine((value) => value.fechaFin.getTime() > value.fechaInicio.getTime(), {
    message: "La fecha de fin debe ser mayor que la fecha de inicio",
    path: ["fechaFin"],
  });

export const contratoCreateSchema = contratoBaseSchema;

export const contratoUpdateSchema = contratoBaseSchema.extend({
  id: z.string().trim().min(1, "El id es requerido"),
});

export type ContratoCreateInput = z.infer<typeof contratoCreateSchema>;
export type ContratoUpdateInput = z.infer<typeof contratoUpdateSchema>;
