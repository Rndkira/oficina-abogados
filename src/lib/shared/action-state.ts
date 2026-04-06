export type ActionState<TField extends string> =
  | {
      error?: string;
      success?: string;
      fieldErrors?: Partial<Record<TField, string>>;
    }
  | undefined;
