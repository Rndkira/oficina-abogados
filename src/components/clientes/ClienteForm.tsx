"use client";

import { TipoClienteLegal } from "@prisma/client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ActionResult } from "@/app/(app)/clientes/actions";
import {
  clienteCreateSchema,
  type ClienteCreateFormInput,
  type ClienteCreateInput,
} from "@/lib/clientes/schemas";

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
  return <p className="mt-1 text-xs text-red-600 dark:text-red-400">{value}</p>;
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
  const [globalError, setGlobalError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ClienteCreateFormInput, unknown, ClienteCreateInput>({
    resolver: zodResolver(clienteCreateSchema),
    defaultValues: {
      nombre: defaults?.nombre ?? "",
      tipo: defaults?.tipo ?? TipoClienteLegal.PERSONA_FISICA,
      cedula: defaults?.cedula ?? "",
      rnc: defaults?.rnc ?? "",
      telefono: defaults?.telefono ?? "",
      email: defaults?.email ?? "",
      direccion: defaults?.direccion ?? "",
      notas: defaults?.notas ?? "",
      propietarioId: defaults?.propietarioId ?? "",
      inquilinoId: defaults?.inquilinoId ?? "",
    },
    mode: "onTouched",
  });

  const onSubmit = async (data: ClienteCreateInput) => {
    setGlobalError(null);
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, String(value));
      }
    });

    try {
      const result = await action(undefined, formData);
      if (result) {
        if (result.error) {
          setGlobalError(result.error);
        }
        if (result.fieldErrors) {
          Object.entries(result.fieldErrors).forEach(([field, msg]) => {
            setError(field as keyof ClienteCreateFormInput, {
              type: "server",
              message: msg,
            });
          });
        }
      }
    } catch (err: any) {
      if (err.message === "NEXT_REDIRECT") {
        throw err;
      }
      setGlobalError("Ocurrió un error inesperado al guardar.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100">{title}</h1>
        {description ? <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">{description}</p> : null}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        {globalError ? (
          <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-sm text-red-700 dark:text-red-400">{globalError}</div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="nombre" className="mb-1 block text-sm font-medium text-gray-700 dark:text-zinc-300">
              Nombre
            </label>
            <input
              id="nombre"
              {...register("nombre")}
              className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm dark:bg-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <FieldError value={errors.nombre?.message} />
          </div>

          <div>
            <label htmlFor="tipo" className="mb-1 block text-sm font-medium text-gray-700 dark:text-zinc-300">
              Tipo de cliente
            </label>
            <select
              id="tipo"
              {...register("tipo")}
              className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm dark:bg-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {Object.values(TipoClienteLegal).map((tipo) => (
                <option key={tipo} value={tipo} className="dark:bg-zinc-900">
                  {tipo === "PERSONA_FISICA" ? "Persona Física" : "Persona Jurídica"}
                </option>
              ))}
            </select>
            <FieldError value={errors.tipo?.message} />
          </div>

          <div>
            <label htmlFor="cedula" className="mb-1 block text-sm font-medium text-gray-700 dark:text-zinc-300">
              Cédula
            </label>
            <input
              id="cedula"
              {...register("cedula")}
              className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm dark:bg-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <FieldError value={errors.cedula?.message} />
          </div>

          <div>
            <label htmlFor="rnc" className="mb-1 block text-sm font-medium text-gray-700 dark:text-zinc-300">
              RNC
            </label>
            <input
              id="rnc"
              {...register("rnc")}
              className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm dark:bg-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <FieldError value={errors.rnc?.message} />
          </div>

          <div>
            <label htmlFor="telefono" className="mb-1 block text-sm font-medium text-gray-700 dark:text-zinc-300">
              Teléfono
            </label>
            <input
              id="telefono"
              {...register("telefono")}
              className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm dark:bg-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <FieldError value={errors.telefono?.message} />
          </div>

          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700 dark:text-zinc-300">
              Email
            </label>
            <input
              id="email"
              type="email"
              {...register("email")}
              className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm dark:bg-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <FieldError value={errors.email?.message} />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="direccion" className="mb-1 block text-sm font-medium text-gray-700 dark:text-zinc-300">
              Dirección
            </label>
            <input
              id="direccion"
              {...register("direccion")}
              className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm dark:bg-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <FieldError value={errors.direccion?.message} />
          </div>

          <div>
            <label htmlFor="propietarioId" className="mb-1 block text-sm font-medium text-gray-700 dark:text-zinc-300">
              Vincular propietario
            </label>
            <select
              id="propietarioId"
              {...register("propietarioId")}
              className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm dark:bg-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="" className="dark:bg-zinc-900">Sin vincular</option>
              {propietarios.map((item) => (
                <option key={item.id} value={item.id} className="dark:bg-zinc-900">
                  {item.nombre}
                </option>
              ))}
            </select>
            <FieldError value={errors.propietarioId?.message} />
          </div>

          <div>
            <label htmlFor="inquilinoId" className="mb-1 block text-sm font-medium text-gray-700 dark:text-zinc-300">
              Vincular inquilino
            </label>
            <select
              id="inquilinoId"
              {...register("inquilinoId")}
              className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm dark:bg-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="" className="dark:bg-zinc-900">Sin vincular</option>
              {inquilinos.map((item) => (
                <option key={item.id} value={item.id} className="dark:bg-zinc-900">
                  {item.nombre}
                </option>
              ))}
            </select>
            <FieldError value={errors.inquilinoId?.message} />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="notas" className="mb-1 block text-sm font-medium text-gray-700 dark:text-zinc-300">
              Notas
            </label>
            <textarea
              id="notas"
              rows={3}
              {...register("notas")}
              className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm dark:bg-zinc-850 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <FieldError value={errors.notas?.message} />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:bg-blue-400 dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            {isSubmitting ? (mode === "create" ? "Creando..." : "Guardando...") : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
