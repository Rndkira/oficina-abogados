"use client";

import { useActionState } from "react";
import type { PropiedadFormState } from "@/app/(app)/propiedades/actions";

type TipoPropiedadValue =
  | "CASA"
  | "APARTAMENTO"
  | "EDIFICIO"
  | "LOCAL_COMERCIAL"
  | "OFICINA"
  | "TERRENO";

type EstadoPropiedadValue =
  | "DISPONIBLE"
  | "ARRENDADA"
  | "EN_MANTENIMIENTO"
  | "INACTIVA";

const TIPOS: TipoPropiedadValue[] = [
  "CASA",
  "APARTAMENTO",
  "EDIFICIO",
  "LOCAL_COMERCIAL",
  "OFICINA",
  "TERRENO",
];

const ESTADOS: EstadoPropiedadValue[] = [
  "DISPONIBLE",
  "ARRENDADA",
  "EN_MANTENIMIENTO",
  "INACTIVA",
];

type CatalogItem = {
  id: string;
  nombre: string;
};

type FormDefaults = {
  nombre?: string;
  tipo?: TipoPropiedadValue;
  estado?: EstadoPropiedadValue;
  direccion?: string;
  sector?: string | null;
  ciudad?: string;
  descripcion?: string | null;
  metrosCuadrados?: number | null;
  habitaciones?: number | null;
  banos?: number | null;
  comisionPct?: number;
  propietarioId?: string;
  abogadoId?: string;
};

type PropiedadFormProps = {
  title: string;
  description?: string;
  action: (
    state: PropiedadFormState,
    payload: FormData
  ) => Promise<PropiedadFormState>;
  propietarios: CatalogItem[];
  abogados: CatalogItem[];
  puedeElegirAbogado: boolean;
  submitLabel: string;
  defaults?: FormDefaults;
};

function FieldError({ value }: { value?: string }) {
  if (!value) return null;

  return <p className="text-xs text-red-600 mt-1">{value}</p>;
}

export function PropiedadForm({
  title,
  description,
  action,
  propietarios,
  abogados,
  puedeElegirAbogado,
  submitLabel,
  defaults,
}: PropiedadFormProps) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const defaultAbogado = defaults?.abogadoId ?? abogados[0]?.id;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        {description ? <p className="text-sm text-gray-500 mt-1">{description}</p> : null}
      </div>

      <form action={formAction} className="bg-white rounded-xl border border-gray-200 p-5 space-y-5">
        {state?.error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="nombre" className="block text-sm font-medium text-gray-700 mb-1">
              Nombre
            </label>
            <input
              id="nombre"
              name="nombre"
              required
              defaultValue={defaults?.nombre ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.nombre} />
          </div>

          <div>
            <label htmlFor="tipo" className="block text-sm font-medium text-gray-700 mb-1">
              Tipo
            </label>
            <select
              id="tipo"
              name="tipo"
              required
              defaultValue={defaults?.tipo ?? "CASA"}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {TIPOS.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.tipo} />
          </div>

          <div>
            <label htmlFor="estado" className="block text-sm font-medium text-gray-700 mb-1">
              Estado
            </label>
            <select
              id="estado"
              name="estado"
              required
              defaultValue={defaults?.estado ?? "DISPONIBLE"}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {ESTADOS.map((estado) => (
                <option key={estado} value={estado}>
                  {estado}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.estado} />
          </div>

          <div>
            <label htmlFor="ciudad" className="block text-sm font-medium text-gray-700 mb-1">
              Ciudad
            </label>
            <input
              id="ciudad"
              name="ciudad"
              defaultValue={defaults?.ciudad ?? "Santo Domingo"}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="direccion" className="block text-sm font-medium text-gray-700 mb-1">
              Dirección
            </label>
            <input
              id="direccion"
              name="direccion"
              required
              defaultValue={defaults?.direccion ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.direccion} />
          </div>

          <div>
            <label htmlFor="sector" className="block text-sm font-medium text-gray-700 mb-1">
              Sector
            </label>
            <input
              id="sector"
              name="sector"
              defaultValue={defaults?.sector ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="propietarioId" className="block text-sm font-medium text-gray-700 mb-1">
              Propietario
            </label>
            <select
              id="propietarioId"
              name="propietarioId"
              required
              defaultValue={defaults?.propietarioId ?? propietarios[0]?.id ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {propietarios.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.propietarioId} />
          </div>

          <div>
            <label htmlFor="abogadoId" className="block text-sm font-medium text-gray-700 mb-1">
              Abogado responsable
            </label>
            <select
              id="abogadoId"
              name="abogadoId"
              required
              defaultValue={defaultAbogado ?? ""}
              disabled={!puedeElegirAbogado}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100"
            >
              {abogados.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
            {!puedeElegirAbogado && defaultAbogado ? (
              <input type="hidden" name="abogadoId" value={defaultAbogado} />
            ) : null}
            <FieldError value={state?.fieldErrors?.abogadoId} />
          </div>

          <div>
            <label htmlFor="metrosCuadrados" className="block text-sm font-medium text-gray-700 mb-1">
              Metros cuadrados
            </label>
            <input
              id="metrosCuadrados"
              name="metrosCuadrados"
              type="number"
              step="0.01"
              min="0"
              defaultValue={defaults?.metrosCuadrados ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="comisionPct" className="block text-sm font-medium text-gray-700 mb-1">
              Comisión (%)
            </label>
            <input
              id="comisionPct"
              name="comisionPct"
              type="number"
              step="0.01"
              min="0"
              defaultValue={defaults?.comisionPct ?? 10}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="habitaciones" className="block text-sm font-medium text-gray-700 mb-1">
              Habitaciones
            </label>
            <input
              id="habitaciones"
              name="habitaciones"
              type="number"
              min="0"
              defaultValue={defaults?.habitaciones ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="banos" className="block text-sm font-medium text-gray-700 mb-1">
              Baños
            </label>
            <input
              id="banos"
              name="banos"
              type="number"
              min="0"
              defaultValue={defaults?.banos ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="descripcion" className="block text-sm font-medium text-gray-700 mb-1">
              Descripción
            </label>
            <textarea
              id="descripcion"
              name="descripcion"
              rows={3}
              defaultValue={defaults?.descripcion ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-blue-400 transition"
          >
            {pending ? "Guardando..." : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
