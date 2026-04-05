"use client";

import { TipoClienteLegal } from "@prisma/client";
import { useActionState } from "react";
import type { ActionResult } from "@/app/(app)/clientes/actions";

type CatalogItem = {
  id: string;
  nombre: string;
};

type ClienteFormDefaults = {
  nombre?: string;
  tipo?: TipoClienteLegal;
  cedula?: string | null;
  rnc?: string | null;
  telefono?: string | null;
  email?: string | null;
  direccion?: string | null;
  notas?: string | null;
  propietarioId?: string | null;
  inquilinoId?: string | null;
};

type ClienteFormProps = {
  mode: "create" | "edit";
  title: string;
  description?: string;
  submitLabel: string;
  action: (state: ActionResult, payload: FormData) => Promise<ActionResult>;
  propietarios: CatalogItem[];
  inquilinos: CatalogItem[];
  defaults?: ClienteFormDefaults;
};

function FieldError({ value }: { value?: string }) {
  if (!value) return null;
  return <p className="mt-1 text-xs text-red-600">{value}</p>;
}

export function ClienteForm({
  mode,
  title,
  description,
  submitLabel,
  action,
  propietarios,
  inquilinos,
  defaults,
}: ClienteFormProps) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        {description ? <p className="mt-1 text-sm text-gray-500">{description}</p> : null}
      </div>

      <form action={formAction} className="space-y-5 rounded-xl border border-gray-200 bg-white p-5">
        {state?.error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="nombre" className="mb-1 block text-sm font-medium text-gray-700">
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
            <label htmlFor="tipo" className="mb-1 block text-sm font-medium text-gray-700">
              Tipo de cliente
            </label>
            <select
              id="tipo"
              name="tipo"
              required
              defaultValue={defaults?.tipo ?? "PERSONA_FISICA"}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {Object.values(TipoClienteLegal).map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.tipo} />
          </div>

          <div>
            <label htmlFor="cedula" className="mb-1 block text-sm font-medium text-gray-700">
              Cédula
            </label>
            <input
              id="cedula"
              name="cedula"
              defaultValue={defaults?.cedula ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.cedula} />
          </div>

          <div>
            <label htmlFor="rnc" className="mb-1 block text-sm font-medium text-gray-700">
              RNC
            </label>
            <input
              id="rnc"
              name="rnc"
              defaultValue={defaults?.rnc ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.rnc} />
          </div>

          <div>
            <label htmlFor="telefono" className="mb-1 block text-sm font-medium text-gray-700">
              Teléfono
            </label>
            <input
              id="telefono"
              name="telefono"
              defaultValue={defaults?.telefono ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              name="email"
              defaultValue={defaults?.email ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="direccion" className="mb-1 block text-sm font-medium text-gray-700">
              Dirección
            </label>
            <input
              id="direccion"
              name="direccion"
              defaultValue={defaults?.direccion ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="propietarioId" className="mb-1 block text-sm font-medium text-gray-700">
              Vincular propietario
            </label>
            <select
              id="propietarioId"
              name="propietarioId"
              defaultValue={defaults?.propietarioId ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">Sin vincular</option>
              {propietarios.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.propietarioId} />
          </div>

          <div>
            <label htmlFor="inquilinoId" className="mb-1 block text-sm font-medium text-gray-700">
              Vincular inquilino
            </label>
            <select
              id="inquilinoId"
              name="inquilinoId"
              defaultValue={defaults?.inquilinoId ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">Sin vincular</option>
              {inquilinos.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.inquilinoId} />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="notas" className="mb-1 block text-sm font-medium text-gray-700">
              Notas
            </label>
            <textarea
              id="notas"
              name="notas"
              rows={3}
              defaultValue={defaults?.notas ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:bg-blue-400"
          >
            {pending ? (mode === "create" ? "Creando..." : "Guardando...") : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
