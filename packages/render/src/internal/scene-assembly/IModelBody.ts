/**
 * How the drawn parts of a model with a rig may lie in one another, by their ids.
 * Every other pair of them only touches.
 */
export interface IModelBody {
  /** Every drawn part. */
  readonly parts: readonly string[];

  /** The parts that one link carries, for each link that carries several. */
  readonly links: readonly (readonly string[])[];

  /** The pairs that may lie in each other at any depth. */
  readonly joined: readonly (readonly [string, string])[];

  /** The pairs that may lie in each other as deep as is stated, metres. */
  readonly depths: readonly (readonly [string, string, number])[];
}
