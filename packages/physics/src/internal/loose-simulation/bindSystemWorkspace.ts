import type { ILooseSystem } from "./ILooseSystem";

/**
 * Bind a fresh mutable numeric workspace (`values`, `right`, `forces`, `scratch`) to an
 * immutable symbolic loose-system layout so callers never alias live buffers across transitions.
 */
export function bindSystemWorkspace(
  layout: Omit<ILooseSystem, "values" | "right" | "forces" | "scratch">,
  massCount: number,
): ILooseSystem {
  const { elimination } = layout;
  return {
    ...layout,
    values: new Float64Array(elimination.numbers),
    right: new Float64Array(elimination.unknowns),
    forces: new Float64Array(3 * massCount),
    scratch: new Float64Array(elimination.maxBlock),
  };
}
