import type { ActionState } from "@/lib/shared/action-state";

export type UsuarioField = "nombre" | "email" | "rol" | "password" | "activo";

export type UsuarioActionState = ActionState<UsuarioField>;
