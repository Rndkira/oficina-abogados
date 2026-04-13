"use client";

import { useActionState } from "react";
import { EstadoContrato } from "@prisma/client";

import type { ContratoActionState } from "@/lib/contratos/types";

type CatalogItem = {
  id: string;
  nombre: string;
};

type FormDefaults = {
  numero?: string;
  estado?: EstadoContrato;
  fechaInicio?: string;
  fechaFin?: string;
  montoArriendo?: number;
  comisionPct?: number;
  deposito?: number | null;
  clausulas?: string | null;
  propiedadId?: string;
  inquilinoId?: string;
  abogadoId?: string;
};

type ContratoFormProps = {
  mode: "create" | "edit";
  title: string;
  description?: string;
  submitLabel: string;
  action: (state: ContratoActionState, formData: FormData) => Promise<ContratoActionState>;
  propiedades: CatalogItem[];
  inquilinos: CatalogItem[];
  abogados: CatalogItem[];
  puedeElegirAbogado: boolean;
  defaults?: FormDefaults;
};

function FieldError({ value }: { value?: string }) {
  if (!value) {
    return null;
  }

  return <p className="mt-1 text-xs text-red-600">{value}</p>;
}

const ESTADOS: EstadoContrato[] = ["ACTIVO", "EN_RENOVACION", "VENCIDO", "CANCELADO"];

export function ContratoForm({
  mode,
  title,
  description,
  submitLabel,
  action,
  propiedades,
  inquilinos,
  abogados,
  puedeElegirAbogado,
  defaults,
}: ContratoFormProps) {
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
              Número de contrato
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
            <label htmlFor="estado" className="mb-1 block text-sm font-medium text-gray-700">
              Estado
            </label>
            <select
              id="estado"
              name="estado"
              defaultValue={defaults?.estado ?? "ACTIVO"}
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
            <label htmlFor="fechaInicio" className="mb-1 block text-sm font-medium text-gray-700">
              Fecha inicio
            </label>
            <input
              id="fechaInicio"
              name="fechaInicio"
              type="date"
              required
              defaultValue={defaults?.fechaInicio ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.fechaInicio} />
          </div>

          <div>
            <label htmlFor="fechaFin" className="mb-1 block text-sm font-medium text-gray-700">
              Fecha fin
            </label>
            <input
              id="fechaFin"
              name="fechaFin"
              type="date"
              required
              defaultValue={defaults?.fechaFin ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.fechaFin} />
          </div>

          <div>
            <label htmlFor="montoArriendo" className="mb-1 block text-sm font-medium text-gray-700">
              Monto arriendo
            </label>
            <input
              id="montoArriendo"
              name="montoArriendo"
              type="number"
              min="0"
              step="0.01"
              required
              defaultValue={defaults?.montoArriendo ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.montoArriendo} />
          </div>

          <div>
            <label htmlFor="comisionPct" className="mb-1 block text-sm font-medium text-gray-700">
              Comisión (%)
            </label>
            <input
              id="comisionPct"
              name="comisionPct"
              type="number"
              min="0"
              step="0.01"
              required
              defaultValue={defaults?.comisionPct ?? 10}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.comisionPct} />
          </div>

          <div>
            <label htmlFor="deposito" className="mb-1 block text-sm font-medium text-gray-700">
              Depósito (opcional)
            </label>
            <input
              id="deposito"
              name="deposito"
              type="number"
              min="0"
              step="0.01"
              defaultValue={defaults?.deposito ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.deposito} />
          </div>

          <div>
            <label htmlFor="propiedadId" className="mb-1 block text-sm font-medium text-gray-700">
              Propiedad
            </label>
            <select
              id="propiedadId"
              name="propiedadId"
              required
              defaultValue={defaults?.propiedadId ?? propiedades[0]?.id ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {propiedades.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.propiedadId} />
          </div>

          <div>
            <label htmlFor="inquilinoId" className="mb-1 block text-sm font-medium text-gray-700">
              Inquilino
            </label>
            <select
              id="inquilinoId"
              name="inquilinoId"
              required
              defaultValue={defaults?.inquilinoId ?? inquilinos[0]?.id ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {inquilinos.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.inquilinoId} />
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

          <div className="md:col-span-2">
            <label htmlFor="clausulas" className="mb-1 block text-sm font-medium text-gray-700">
              Cláusulas (opcional)
            </label>
            <textarea
              id="clausulas"
              name="clausulas"
              rows={4}
              defaultValue={defaults?.clausulas ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.clausulas} />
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
