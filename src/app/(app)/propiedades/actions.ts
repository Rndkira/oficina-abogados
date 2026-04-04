"use server";

import { EstadoPropiedad, TipoPropiedad } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPropiedadDetalleForUser } from "@/lib/propiedades/queries";
import { resolveAbogadoIdForSave } from "@/lib/propiedades/permissions";

export type PropiedadFormState =
  | {
      error?: string;
      fieldErrors?: Record<string, string>;
    }
  | undefined;

type ParsedPayload = {
  nombre: string;
  tipo: TipoPropiedad;
  estado: EstadoPropiedad;
  direccion: string;
  sector?: string;
  ciudad: string;
  descripcion?: string;
  metrosCuadrados?: number;
  habitaciones?: number;
  banos?: number;
  comisionPct: number;
  propietarioId: string;
  abogadoId?: string;
};

const TIPOS = new Set(Object.values(TipoPropiedad));
const ESTADOS = new Set(Object.values(EstadoPropiedad));

function parseOptionalNumber(value: FormDataEntryValue | null): number | undefined {
  if (typeof value !== "string" || value.trim() === "") {
    return undefined;
  }

  const num = Number(value);
  if (Number.isNaN(num)) {
    return undefined;
  }

  return num;
}

function parseAndValidate(formData: FormData): { data?: ParsedPayload; errors?: Record<string, string> } {
  const nombre = String(formData.get("nombre") ?? "").trim();
  const tipo = String(formData.get("tipo") ?? "").trim();
  const estado = String(formData.get("estado") ?? "").trim() || "DISPONIBLE";
  const direccion = String(formData.get("direccion") ?? "").trim();
  const sector = String(formData.get("sector") ?? "").trim();
  const ciudad = String(formData.get("ciudad") ?? "").trim() || "Santo Domingo";
  const descripcion = String(formData.get("descripcion") ?? "").trim();
  const propietarioId = String(formData.get("propietarioId") ?? "").trim();
  const abogadoId = String(formData.get("abogadoId") ?? "").trim();

  const errors: Record<string, string> = {};

  if (!nombre) errors.nombre = "El nombre es requerido";
  if (!direccion) errors.direccion = "La dirección es requerida";
  if (!propietarioId) errors.propietarioId = "El propietario es requerido";
  if (!TIPOS.has(tipo as TipoPropiedad)) {
    errors.tipo = "Selecciona un tipo válido";
  }
  if (!ESTADOS.has(estado as EstadoPropiedad)) {
    errors.estado = "Selecciona un estado válido";
  }

  const metrosCuadrados = parseOptionalNumber(formData.get("metrosCuadrados"));
  const habitaciones = parseOptionalNumber(formData.get("habitaciones"));
  const banos = parseOptionalNumber(formData.get("banos"));
  const comisionPct = parseOptionalNumber(formData.get("comisionPct")) ?? 10;

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    data: {
      nombre,
      tipo: tipo as TipoPropiedad,
      estado: estado as EstadoPropiedad,
      direccion,
      sector: sector || undefined,
      ciudad,
      descripcion: descripcion || undefined,
      metrosCuadrados,
      habitaciones,
      banos,
      comisionPct,
      propietarioId,
      abogadoId: abogadoId || undefined,
    },
  };
}

export async function createPropiedadAction(
  _prevState: PropiedadFormState,
  formData: FormData
): Promise<PropiedadFormState> {
  const session = await auth();
  if (!session?.user) {
    return { error: "Sesión inválida. Inicia sesión de nuevo." };
  }

  const parsed = parseAndValidate(formData);
  if (!parsed.data) {
    return { fieldErrors: parsed.errors };
  }

  const propietario = await prisma.propietario.findUnique({
    where: { id: parsed.data.propietarioId },
    select: { id: true },
  });

  if (!propietario) {
    return { error: "El propietario seleccionado no existe." };
  }

  const abogadoId = resolveAbogadoIdForSave(session.user, parsed.data.abogadoId);
  if (!abogadoId) {
    return { fieldErrors: { abogadoId: "Debes seleccionar un abogado responsable" } };
  }

  if (session.user.rol === "ADMIN" || session.user.rol === "SUPER_ADMIN") {
    const abogado = await prisma.usuario.findUnique({
      where: { id: abogadoId },
      select: { id: true },
    });

    if (!abogado) {
      return { error: "El abogado seleccionado no existe." };
    }
  }

  let createdId: string | undefined;
  try {
    const created = await prisma.propiedad.create({
      data: {
        nombre: parsed.data.nombre,
        tipo: parsed.data.tipo,
        estado: parsed.data.estado,
        direccion: parsed.data.direccion,
        sector: parsed.data.sector,
        ciudad: parsed.data.ciudad,
        descripcion: parsed.data.descripcion,
        metrosCuadrados: parsed.data.metrosCuadrados,
        habitaciones: parsed.data.habitaciones ? Math.trunc(parsed.data.habitaciones) : undefined,
        banos: parsed.data.banos ? Math.trunc(parsed.data.banos) : undefined,
        comisionPct: parsed.data.comisionPct,
        propietarioId: parsed.data.propietarioId,
        abogadoId,
      },
      select: { id: true },
    });
    createdId = created.id;
  } catch {
    return { error: "No se pudo crear la propiedad. Intenta de nuevo." };
  }

  revalidatePath("/propiedades");
  redirect(`/propiedades/${createdId}`);
}

export async function updatePropiedadAction(
  propiedadId: string,
  _prevState: PropiedadFormState,
  formData: FormData
): Promise<PropiedadFormState> {
  const session = await auth();
  if (!session?.user) {
    return { error: "Sesión inválida. Inicia sesión de nuevo." };
  }

  const existing = await getPropiedadDetalleForUser(propiedadId, session.user);
  if (!existing) {
    return { error: "No tienes permiso para editar esta propiedad." };
  }

  const parsed = parseAndValidate(formData);
  if (!parsed.data) {
    return { fieldErrors: parsed.errors };
  }

  const abogadoId = resolveAbogadoIdForSave(session.user, parsed.data.abogadoId);
  if (!abogadoId) {
    return { fieldErrors: { abogadoId: "Debes seleccionar un abogado responsable" } };
  }

  try {
    await prisma.propiedad.update({
      where: { id: propiedadId },
      data: {
        nombre: parsed.data.nombre,
        tipo: parsed.data.tipo,
        estado: parsed.data.estado,
        direccion: parsed.data.direccion,
        sector: parsed.data.sector,
        ciudad: parsed.data.ciudad,
        descripcion: parsed.data.descripcion,
        metrosCuadrados: parsed.data.metrosCuadrados,
        habitaciones: parsed.data.habitaciones ? Math.trunc(parsed.data.habitaciones) : undefined,
        banos: parsed.data.banos ? Math.trunc(parsed.data.banos) : undefined,
        comisionPct: parsed.data.comisionPct,
        propietarioId: parsed.data.propietarioId,
        abogadoId,
      },
    });
  } catch {
    return { error: "No se pudo actualizar la propiedad." };
  }

  revalidatePath("/propiedades");
  revalidatePath(`/propiedades/${propiedadId}`);
  redirect(`/propiedades/${propiedadId}`);
}
