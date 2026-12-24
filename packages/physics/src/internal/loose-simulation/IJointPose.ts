/** A pose that a joint can take, in its own axes. */
export interface IJointPose {
  /** Origin of the link that it moves, metres. */
  readonly place: readonly number[];

  /** Attitude of that link. */
  readonly turn: readonly [number, number, number, number];

  /** How the link moves with each coordinate: three numbers of a way and three of a turn. */
  readonly moves: readonly (readonly number[])[];
}
