"use client";

import { useActionState } from "react";
import type { InquilinoActionState } from "@/lib/inquilinos/types";

type FormDefaults = {
  nombre?: string;
  cedula?: string | null;
  telefono?: string | null;
  email?: string | null;
  direccion?: string | null;
  trabajo?: string | null;
  notas?: string | null;
};

type InquilinoFormProps = {
  mode: "create" | "edit";
  title: string;
  description?: string;
  submitLabel: string;
  action: (state: InquilinoActionState, formData: FormData) => Promise<InquilinoActionState>;
  defaults?: FormDefaults;
};

function FieldError({ value }: { value?: string }) {
  if (!value) {
    return null;
  }

  return <p className="mt-1 text-xs text-red-600">{value}</p>;
}

export function InquilinoForm({ mode, title, description, submitLabel, action, defaults }: InquilinoFormProps) {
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
            <label htmlFor="telefono" className="mb-1 block text-sm font-medium text-gray-700">
              Teléfono
            </label>
            <input
              id="telefono"
              name="telefono"
              defaultValue={defaults?.telefono ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.telefono} />
          </div>

          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              defaultValue={defaults?.email ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.email} />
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
            <FieldError value={state?.fieldErrors?.direccion} />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="trabajo" className="mb-1 block text-sm font-medium text-gray-700">
              Trabajo
            </label>
            <input
              id="trabajo"
              name="trabajo"
              defaultValue={defaults?.trabajo ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.trabajo} />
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
            <FieldError value={state?.fieldErrors?.notas} />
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
