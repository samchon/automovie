import type { IControl } from "./IControl";

/** Importers initialize unlisted controls from their own defaults. */
export function mpfbDocument(rows: readonly IControl[]): string {
  return ["version v1.2.0", "name AutoMovie",
    ...rows.map(({ modifier, value }: IControl): string => "modifier " + modifier + " " + value), ""].join("\n");
}
