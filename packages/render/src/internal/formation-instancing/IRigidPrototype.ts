import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";

/** One successful portable source, retained only during instance set setup. */
export interface IRigidPrototype {
  readonly values: readonly unknown[];
  readonly representation: IFormationTierRepresentation;
}
