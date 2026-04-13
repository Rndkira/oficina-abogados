import { EstadoPago } from "@prisma/client";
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

const positiveIntegerSchema = z.coerce
  .number()
  .int("Valor inválido")
  .refine((value) => Number.isFinite(value), "Valor inválido");

export const pagoCreateSchema = z
  .object({
    contratoId: z.preprocess(trimRequired, z.string().min(1, "El contrato es requerido")),
    mes: positiveIntegerSchema.min(1, "El mes debe estar entre 1 y 12").max(12, "El mes debe estar entre 1 y 12"),
    anio: positiveIntegerSchema.min(2000, "El año debe ser válido").max(2100, "El año debe ser válido"),
    fechaVencimiento: z.preprocess(parseDate, z.date("La fecha de vencimiento es requerida")),
    fechaPago: z
      .preprocess(parseDate, z.union([z.date(), z.null()]))
      .optional()
      .transform((value) => value ?? null),
    estado: z.enum(EstadoPago),
    notas: z.preprocess(normalizeOptional, z.union([z.string(), z.null()])),
    recibo: z.preprocess(normalizeOptional, z.union([z.string(), z.null()])),
  })
  .superRefine((value, ctx) => {
    if (value.estado === "PAGADO" && !value.fechaPago) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fechaPago"],
        message: "La fecha de pago es requerida cuando el estado es PAGADO",
      });
    }
  });

export type PagoCreateInput = z.infer<typeof pagoCreateSchema>;
