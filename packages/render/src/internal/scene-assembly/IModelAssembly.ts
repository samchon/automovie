import type { IDrawFault } from "../draw-faults/IDrawFault";

/** How the parts of a model without a rig stand to each other, alike in every copy. */
export interface IModelAssembly {
  /** The pairs of parts that touch as built, by their ids. */
  readonly contacts: readonly (readonly [first: string, second: string])[];

  /** What is told of parts that lie in each other. */
  readonly overlaps: readonly IDrawFault[];
}
