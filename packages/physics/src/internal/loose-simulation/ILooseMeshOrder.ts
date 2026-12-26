import type { prepareSheetDirections } from "./prepareSheetDirections";

/** The order in which the cells of a sheet or a volume are solved, from what holds it outward. */
export interface ILooseMeshOrder {
  /** Its cells. */
  readonly cells: readonly number[];

  /** Its threads. Empty for a volume. */
  readonly threads: readonly number[];

  /** How each point hangs on the points nearer to what holds it: a point after the one on which it hangs. */
  readonly branches: readonly { readonly cell: number; readonly point: number; readonly parent: number }[];

  /** The flat chart for these paths. Cords and volumes have no sheet chart. */
  readonly directions?: ReturnType<typeof prepareSheetDirections>;
}
