"use client";

import { useActionState } from "react";
import { EstadoPago } from "@prisma/client";

import type { PagoActionState } from "@/lib/pagos/types";

type ContratoCatalogItem = {
  id: string;
  numero: string;
  inquilino: {
    nombre: string;
  };
  propiedad: {
    nombre: string;
  };
};

type PagoFormProps = {
  title: string;
  description?: string;
  submitLabel: string;
  action: (state: PagoActionState, formData: FormData) => Promise<PagoActionState>;
  contratos: ContratoCatalogItem[];
};

function FieldError({ value }: { value?: string }) {
  if (!value) {
    return null;
  }

  return <p className="mt-1 text-xs text-red-600">{value}</p>;
}

const ESTADOS: EstadoPago[] = ["PENDIENTE", "PAGADO", "ATRASADO", "PARCIAL"];

const MONTHS = [
  { value: 1, label: "Enero" },
  { value: 2, label: "Febrero" },
  { value: 3, label: "Marzo" },
  { value: 4, label: "Abril" },
  { value: 5, label: "Mayo" },
  { value: 6, label: "Junio" },
  { value: 7, label: "Julio" },
  { value: 8, label: "Agosto" },
  { value: 9, label: "Septiembre" },
  { value: 10, label: "Octubre" },
  { value: 11, label: "Noviembre" },
  { value: 12, label: "Diciembre" },
];

export function PagoForm({ title, description, submitLabel, action, contratos }: PagoFormProps) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const now = new Date();
  const defaultMonth = now.getMonth() + 1;
  const defaultYear = now.getFullYear();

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

        <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
          Los montos del pago se calculan automáticamente en servidor usando el arriendo y comisión del contrato.
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="contratoId" className="mb-1 block text-sm font-medium text-gray-700">
              Contrato
            </label>
            <select
              id="contratoId"
              name="contratoId"
              required
              defaultValue={contratos[0]?.id ?? ""}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {contratos.map((contrato) => (
                <option key={contrato.id} value={contrato.id}>
                  {contrato.numero} · {contrato.inquilino.nombre} · {contrato.propiedad.nombre}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.contratoId} />
          </div>

          <div>
            <label htmlFor="mes" className="mb-1 block text-sm font-medium text-gray-700">
              Mes
            </label>
            <select
              id="mes"
              name="mes"
              defaultValue={defaultMonth}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {MONTHS.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
            <FieldError value={state?.fieldErrors?.mes} />
          </div>

          <div>
            <label htmlFor="anio" className="mb-1 block text-sm font-medium text-gray-700">
              Año
            </label>
            <input
              id="anio"
              name="anio"
              type="number"
              min={2000}
              max={2100}
              defaultValue={defaultYear}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.anio} />
          </div>

          <div>
            <label htmlFor="fechaVencimiento" className="mb-1 block text-sm font-medium text-gray-700">
              Fecha de vencimiento
            </label>
            <input
              id="fechaVencimiento"
              name="fechaVencimiento"
              type="date"
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.fechaVencimiento} />
          </div>

          <div>
            <label htmlFor="estado" className="mb-1 block text-sm font-medium text-gray-700">
              Estado
            </label>
            <select
              id="estado"
              name="estado"
              defaultValue="PENDIENTE"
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
            <label htmlFor="fechaPago" className="mb-1 block text-sm font-medium text-gray-700">
              Fecha de pago (opcional)
            </label>
            <input
              id="fechaPago"
              name="fechaPago"
              type="date"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.fechaPago} />
          </div>

          <div>
            <label htmlFor="recibo" className="mb-1 block text-sm font-medium text-gray-700">
              Referencia de recibo (opcional)
            </label>
            <input
              id="recibo"
              name="recibo"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <FieldError value={state?.fieldErrors?.recibo} />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="notas" className="mb-1 block text-sm font-medium text-gray-700">
              Notas (opcional)
            </label>
            <textarea
              id="notas"
              name="notas"
              rows={4}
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
            {pending ? "Guardando..." : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
