import type { IElimination } from "./IElimination";

/** The linear system of one round, and the forces that it balances. */
export interface ILooseSystem {
  /** Order and places of the blocks. */
  readonly elimination: IElimination;

  /** Node of each point, or -1 for a point that is led. */
  readonly points: readonly number[];

  /** Node of each rigid body: three numbers of a way and three of a turn. */
  readonly rigids: readonly number[];

  /** Node of each joint, six numbers wide, or -1 for one that came off. Those that its freedoms leave over are 0. */
  readonly joints: readonly number[];

  /** Node of each relation between coordinates. */
  readonly relations: readonly number[];

  /** Node of each piece, or -1 when both of its points are led. */
  readonly pulls: readonly number[];

  /** Node of the twist of each piece, or -1 for one without an attitude or that a link turns. */
  readonly twists: readonly number[];

  /** Node of each hold, or -1 when it does not act. */
  readonly holds: readonly number[];

  /** The blocks. */
  readonly values: Float64Array;

  /** What each unknown still misses. */
  readonly right: Float64Array;

  /** Newtons on each point, led ones too, three numbers each. */
  readonly forces: Float64Array;

  /** Caller-owned scratch buffer reused by `eliminateBlocks`. */
  readonly scratch?: Float64Array;
}
