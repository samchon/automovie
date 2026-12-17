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
   * Pass gender, age, muscle, weight, proportions and height in [0, 1].
   * These are dimensionless MPFB2 controls. Cup size and firmness stay at
   * their neutral setting, and each ancestry channel retains its 0.33 default.
   * Helpers, local sculpting targets, posing and subdivision are excluded.
   */
  mesh(parameters: readonly number[]): Float64Array;
}
