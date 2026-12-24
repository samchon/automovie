import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";

/** One successful portable source, retained only while a population is built. */
export interface IRigidPrototype {
  readonly values: readonly unknown[];
  readonly representation: IFormationTierRepresentation;
}
