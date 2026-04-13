import type { ActionState } from "@/lib/shared/action-state";

export type CasoField =
  | "numero"
  | "titulo"
  | "tipo"
  | "estado"
  | "descripcion"
  | "tribunal"
  | "expediente"
  | "fechaApertura"
  | "fechaCierre"
  | "notas"
  | "clienteId"
  | "abogadoId";

export type CasoActionState = ActionState<CasoField>;
