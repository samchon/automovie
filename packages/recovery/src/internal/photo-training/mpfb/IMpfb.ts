import type { IMpfbDelta } from "./IMpfbDelta";

export interface IMpfb {
  /** Body quads in source order, indexed from zero. */
  faces: readonly (readonly number[])[];
  vertexCount: number;
  /** Decode a local sculpt displacement against the same OBJ index domain. */
  displacement(text: string): IMpfbDelta;
  /**
   * Return fresh XYZ triples in metres with Z up and the lowest point at zero.
   *
   * Pass one dimensionless control in [0, 1] per axis of the design, in its
   * order. The fixed factors keep their weight. Cup size and firmness stay at
   * their neutral setting.
   * Helpers, local sculpting targets, posing and subdivision are excluded.
   */
  mesh(parameters: readonly number[]): Float64Array;
}
