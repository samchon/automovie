import type { IDisplayReduction } from "./IDisplayReduction";

/** Release the canvas's copy, the program and the quad. */
export function disposeDisplayReduction(reduction: IDisplayReduction): void {
  reduction.source?.dispose();
  reduction.source = null;
  reduction.quad.material.dispose();
  reduction.quad.geometry.dispose();
}
