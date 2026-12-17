import type { IInstanceRepresentation } from "./IInstanceRepresentation";

/** One successful portable source, retained only during instance set setup. */
export interface IRigidPrototype {
  readonly values: readonly unknown[];
  readonly representation: IInstanceRepresentation;
}
