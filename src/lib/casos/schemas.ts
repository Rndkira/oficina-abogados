import { EstadoCaso, TipoCaso } from "@prisma/client";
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

const casoBaseSchema = z
  .object({
    numero: z.preprocess(trimRequired, z.string().min(1, "El número es requerido")),
    titulo: z.preprocess(trimRequired, z.string().min(1, "El título es requerido")),
    tipo: z.enum(TipoCaso),
    estado: z.enum(EstadoCaso),
    descripcion: z.preprocess(normalizeOptional, z.union([z.string(), z.null()])),
    tribunal: z.preprocess(normalizeOptional, z.union([z.string(), z.null()])),
    expediente: z.preprocess(normalizeOptional, z.union([z.string(), z.null()])),
    fechaApertura: z.preprocess(parseDate, z.date("La fecha de apertura es requerida")),
    fechaCierre: z
      .preprocess(parseDate, z.union([z.date(), z.null()]))
      .optional()
      .transform((value) => value ?? null),
    notas: z.preprocess(normalizeOptional, z.union([z.string(), z.null()])),
    clienteId: z.preprocess(trimRequired, z.string().min(1, "El cliente es requerido")),
    abogadoId: z.preprocess(trimRequired, z.string().min(1, "El abogado es requerido")),
  })
  .refine((value) => !value.fechaCierre || value.fechaCierre.getTime() >= value.fechaApertura.getTime(), {
    message: "La fecha de cierre no puede ser menor que la fecha de apertura",
    path: ["fechaCierre"],
  });

export const casoCreateSchema = casoBaseSchema;

export const casoUpdateSchema = casoBaseSchema.extend({
  id: z.string().trim().min(1, "El id es requerido"),
});

export type CasoCreateInput = z.infer<typeof casoCreateSchema>;
export type CasoUpdateInput = z.infer<typeof casoUpdateSchema>;
