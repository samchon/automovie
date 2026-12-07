import type { IHumanSoftGripAnchor } from "../IHumanSoftGripAnchor";

/** The grip windows discovered by one settlement. */
export interface IHumanSoftGripOwners {
  /** Every added grip, in order. */
  readonly entries: readonly IHumanSoftGripAnchor[];

  /** Add a discovered grip. */
  add(grip: IHumanSoftGripAnchor): void;

  /** The owners active at a film second. */
  at(t: number): readonly IHumanSoftGripAnchor[];
}
