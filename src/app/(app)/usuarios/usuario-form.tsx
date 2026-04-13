"use client";

import { Rol } from "@prisma/client";
import { useActionState } from "react";

import type { UsuarioActionState } from "@/lib/usuarios/types";

type FormDefaults = {
  nombre?: string;
  email?: string;
  rol?: Rol;
  activo?: boolean;
};

type UsuarioFormProps = {
  mode: "create" | "edit";
  title: string;
  description?: string;
  submitLabel: string;
  action: (state: UsuarioActionState, formData: FormData) => Promise<UsuarioActionState>;
  defaults?: FormDefaults;
};

function FieldError({ value }: { value?: string }) {
  if (!value) {
    return null;
  }

  return <p className="mt-1 text-xs text-red-600">{value}</p>;
}

export function UsuarioForm({ mode, title, description, submitLabel, action, defaults }: UsuarioFormProps) {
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
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              defaultValue={defaults?.email ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.email} />
          </div>

          <div>
            <label htmlFor="rol" className="mb-1 block text-sm font-medium text-gray-700">
              Rol
            </label>
            <select
              id="rol"
              name="rol"
              defaultValue={defaults?.rol ?? "ABOGADO"}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {Object.values(Rol).map((rol) => (
                <option key={rol} value={rol}>
                  {rol}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.rol} />
          </div>

          <div>
            <label htmlFor="activo" className="mb-1 block text-sm font-medium text-gray-700">
              Estado
            </label>
            <select
              id="activo"
              name="activo"
              defaultValue={(defaults?.activo ?? true) ? "true" : "false"}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="true">Activo</option>
              <option value="false">Inactivo</option>
            </select>
            <FieldError value={state?.fieldErrors?.activo} />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-gray-700">
              {mode === "create" ? "Contraseña" : "Nueva contraseña (opcional)"}
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required={mode === "create"}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-gray-500">
              {mode === "create"
                ? "Debe tener al menos 8 caracteres."
                : "Si la dejas vacía, se conserva la contraseña actual."}
            </p>
            <FieldError value={state?.fieldErrors?.password} />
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
