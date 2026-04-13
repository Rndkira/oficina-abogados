import type { ActionState } from "@/lib/shared/action-state";

export type ContratoField =
  | "numero"
  | "estado"
  | "fechaInicio"
  | "fechaFin"
  | "montoArriendo"
  | "comisionPct"
  | "deposito"
  | "clausulas"
  | "propiedadId"
  | "inquilinoId"
  | "abogadoId";

export type ContratoActionState = ActionState<ContratoField>;
