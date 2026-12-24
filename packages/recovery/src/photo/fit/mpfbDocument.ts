import type { IControl } from "./IControl";

/**
 * Write the sliders in the MHM text format, version 1.2.0.
 *
 * Importers initialize unlisted controls from their own defaults.
 *
 * @param name The character's name in the document, on one line.
 */
export function mpfbDocument(
  rows: readonly IControl[],
  name: string = "AutoMovie",
): string {
  return ["version v1.2.0", "name " + name.replace(/\s+/gu, " "),
    ...rows.map(({ modifier, value }: IControl): string => "modifier " + modifier + " " + value), ""].join("\n");
}
