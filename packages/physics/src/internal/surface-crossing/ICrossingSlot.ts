import type { ICrossingPart } from "./ICrossingPart";
import type { ICrossingShape } from "./ICrossingShape";
import type { IDynamicAabbNode } from "./IDynamicAabbNode";

/** A part at its place. Its triangles are worked on only once another part comes near. */
export interface ICrossingSlot {
  /** Its shape, which other parts may share. */
  shape: ICrossingShape;

  /** The label of each vertex, or `null` when it has none. */
  labels: ArrayLike<number> | null;

  /** The group with which it moves as one. */
  group: number | undefined;

  /** Places of the vertices in the frame of the part, metres. */
  local: ArrayLike<number>;

  /** Metres by which a vertex may be wrong. */
  error: number;

  /** The frame: its three axes and its origin in the world. */
  readonly place: Float64Array;

  /** Least and greatest corner in the frame of the part. */
  extent: Float64Array;

  /** Least and greatest corner of a box in the world that holds it, error included. */
  readonly box: Float64Array;

  /** Its leaf in the tree of boxes, or `null` when it is in none. */
  leaf: IDynamicAabbNode | null;

  /** The surface as it was last placed, or `null` before. */
  part: ICrossingPart | null;

  /** Whether `part` stands at the present place in the present shape. */
  posed: boolean;
}
