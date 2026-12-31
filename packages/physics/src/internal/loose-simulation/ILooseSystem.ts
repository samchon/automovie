import type { IElimination } from "./IElimination";

/** The linear system of one round, and the forces that it balances. */
export interface ILooseSystem {
  /** Order and places of the blocks. */
  readonly elimination: IElimination;

  /** Node of each point, or -1 for a point that is led. */
  readonly points: readonly number[];

  /** Three translations and three turns per rigid body, or -1 for an independent joint. */
  readonly rigids: readonly number[];

  /** Number of rigid bodies still stepped. Absent when all participate. */
  readonly activeRigids?: number;

  /** Six numbers per joint, or -1 for a detached or independently solved joint. */
  readonly joints: readonly number[];

  /** Node of each relation between coordinates. */
  readonly relations: readonly number[];

  /** Node of each piece, or -1 when both of its points are led. */
  readonly pulls: readonly number[];

  /** Node of the twist of each piece, or -1 for one without an attitude or that a link turns. */
  readonly twists: readonly number[];

  /** Node of each hold, or -1 when it does not act. */
  readonly holds: readonly number[];

  /** Retire mutable numeric buffers once their last solve is over. */
  readonly release?: () => void;

  /** The blocks. */
  readonly values: Float64Array;

  /** What each unknown still misses. */
  readonly right: Float64Array;

  /** Newtons on each point, led ones too, three numbers each. */
  readonly forces: Float64Array;

  /** Assembly and elimination use this buffer in sequence on every round. */
  readonly scratch?: Float64Array;
}
