import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingForm } from "./ICrossingForm";
import type { ICrossingPart } from "./ICrossingPart";
import type { IDynamicAabbNode } from "./IDynamicAabbNode";

/** A part of a session. Its triangles are worked on only once another part comes near. */
export interface ICrossingSlot {
  /** The part as it was stated. */
  source: AutoMoviePhysicsSurfaceCrossing.IPart;

  /** Its form, made when it is first asked and shared by the parts of the same triangles. */
  form: () => ICrossingForm;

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

  /** Its leaf in the tree of boxes, or `null` before its first reading. */
  leaf: IDynamicAabbNode | null;

  /** The surface as it was last placed, or `null` before. */
  part: ICrossingPart | null;

  /** Whether `part` stands at the present place in the present shape. */
  posed: boolean;
}
