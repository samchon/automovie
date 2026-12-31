import type { ICollisionTopology } from "./ICollisionTopology";

/** A rigid part of an assembly that is read at several placements. */
export interface IMovedPart {
  /** Uuid of the part. */
  readonly id: string;

  /** Its drawn triangles in its own axes. */
  readonly topology: ICollisionTopology;

  /** What carries it. Parts of one carrier never move against each other and are not compared. */
  readonly carrier: number;
}
