import type { ActionState } from "@/lib/shared/action-state";

export type PagoField =
  | "contratoId"
  | "mes"
  | "anio"
  | "fechaVencimiento"
  | "fechaPago"
  | "estado"
  | "notas"
  | "recibo";

export type PagoActionState = ActionState<PagoField>;
