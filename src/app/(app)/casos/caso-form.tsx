"use client";

import { useActionState } from "react";
import { EstadoCaso, TipoCaso } from "@prisma/client";

import type { CasoActionState } from "@/lib/casos/types";

type CatalogItem = {
  id: string;
  nombre: string;
};

type FormDefaults = {
  numero?: string;
  titulo?: string;
  tipo?: TipoCaso;
  estado?: EstadoCaso;
  descripcion?: string | null;
  tribunal?: string | null;
  expediente?: string | null;
  fechaApertura?: string;
  fechaCierre?: string | null;
  notas?: string | null;
  clienteId?: string;
  abogadoId?: string;
};

type CasoFormProps = {
  mode: "create" | "edit";
  title: string;
  description?: string;
  submitLabel: string;
  action: (state: CasoActionState, formData: FormData) => Promise<CasoActionState>;
  clientes: CatalogItem[];
  abogados: CatalogItem[];
  puedeElegirAbogado: boolean;
  defaults?: FormDefaults;
};

const TIPOS: TipoCaso[] = [
  "DIVORCIO",
  "CIVIL",
  "FAMILIAR",
  "INMOBILIARIO",
  "LABORAL",
  "PENAL",
  "ADMINISTRATIVO_TRIBUTARIO",
  "CORPORATIVO",
  "NOTIFICACION",
  "OTRO",
];

const ESTADOS: EstadoCaso[] = ["ABIERTO", "EN_PROCESO", "EN_ESPERA", "CERRADO", "GANADO", "PERDIDO", "DESISTIDO"];

function FieldError({ value }: { value?: string }) {
  if (!value) {
    return null;
  }

  return <p className="mt-1 text-xs text-red-600">{value}</p>;
}

export function CasoForm({
  mode,
  title,
  description,
  submitLabel,
  action,
  clientes,
  abogados,
  puedeElegirAbogado,
  defaults,
}: CasoFormProps) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const defaultAbogado = defaults?.abogadoId ?? abogados[0]?.id;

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
            <label htmlFor="numero" className="mb-1 block text-sm font-medium text-gray-700">
              Número de caso
            </label>
            <input
              id="numero"
              name="numero"
              required
              defaultValue={defaults?.numero ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.numero} />
          </div>

          <div>
            <label htmlFor="titulo" className="mb-1 block text-sm font-medium text-gray-700">
              Título
            </label>
            <input
              id="titulo"
              name="titulo"
              required
              defaultValue={defaults?.titulo ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.titulo} />
          </div>

          <div>
            <label htmlFor="tipo" className="mb-1 block text-sm font-medium text-gray-700">
              Tipo
            </label>
            <select
              id="tipo"
              name="tipo"
              defaultValue={defaults?.tipo ?? "CIVIL"}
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
            <label htmlFor="estado" className="mb-1 block text-sm font-medium text-gray-700">
              Estado
            </label>
            <select
              id="estado"
              name="estado"
              defaultValue={defaults?.estado ?? "ABIERTO"}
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
            <label htmlFor="fechaApertura" className="mb-1 block text-sm font-medium text-gray-700">
              Fecha apertura
            </label>
            <input
              id="fechaApertura"
              name="fechaApertura"
              type="date"
              required
              defaultValue={defaults?.fechaApertura ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.fechaApertura} />
          </div>

          <div>
            <label htmlFor="fechaCierre" className="mb-1 block text-sm font-medium text-gray-700">
              Fecha cierre (opcional)
            </label>
            <input
              id="fechaCierre"
              name="fechaCierre"
              type="date"
              defaultValue={defaults?.fechaCierre ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.fechaCierre} />
          </div>

          <div>
            <label htmlFor="clienteId" className="mb-1 block text-sm font-medium text-gray-700">
              Cliente
            </label>
            <select
              id="clienteId"
              name="clienteId"
              required
              defaultValue={defaults?.clienteId ?? clientes[0]?.id ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {clientes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.clienteId} />
          </div>

          <div>
            <label htmlFor="abogadoId" className="mb-1 block text-sm font-medium text-gray-700">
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
            {!puedeElegirAbogado && defaultAbogado ? <input type="hidden" name="abogadoId" value={defaultAbogado} /> : null}
            <FieldError value={state?.fieldErrors?.abogadoId} />
          </div>

          <div>
            <label htmlFor="expediente" className="mb-1 block text-sm font-medium text-gray-700">
              Expediente
            </label>
            <input
              id="expediente"
              name="expediente"
              defaultValue={defaults?.expediente ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.expediente} />
          </div>

          <div>
            <label htmlFor="tribunal" className="mb-1 block text-sm font-medium text-gray-700">
              Tribunal
            </label>
            <input
              id="tribunal"
              name="tribunal"
              defaultValue={defaults?.tribunal ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.tribunal} />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="descripcion" className="mb-1 block text-sm font-medium text-gray-700">
              Descripción
            </label>
            <textarea
              id="descripcion"
              name="descripcion"
              rows={3}
              defaultValue={defaults?.descripcion ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.descripcion} />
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
