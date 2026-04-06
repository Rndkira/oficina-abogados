import type { ActionState } from "@/lib/shared/action-state";

export type PropietarioField = "nombre" | "cedula" | "email" | "telefono" | "direccion" | "notas";

export type PropietarioActionState = ActionState<PropietarioField>;
