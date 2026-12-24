/** A piece of a cord whose two points one link carries, so that it turns with that link. */
export interface ILooseClamp {
  /** The piece. */
  readonly piece: number;

  /** Number of the mover that carries both points, or -1. */
  readonly mover: number;

  /** Number of the rigid body that carries both points, or -1. */
  readonly rigid: number;

  /** Number of the known movement of the link inside that body, or -1 where it stands in it. */
  readonly shift: number;

  /** From the axes of the rest shape into those of that mover or body, as a unit quaternion. */
  readonly turn: readonly [number, number, number, number];
}
