import type { ActionState } from "@/lib/shared/action-state";

export type InquilinoField = "nombre" | "cedula" | "telefono" | "email" | "direccion" | "trabajo" | "notas";

export type InquilinoActionState = ActionState<InquilinoField>;
