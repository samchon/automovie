import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingForm } from "./ICrossingForm";

/** A shape with what is made of it. `prepareCrossingShape` makes every shape there is. */
export interface ICrossingShape extends AutoMoviePhysicsSurfaceCrossing.IShape {
  /** The triangles as they were stated. */
  readonly stated: AutoMoviePhysicsSurfaceCrossing.IShapeProps;

  /** Least and greatest corner of the stated triangles. */
  readonly extent: Float64Array;

  /** Its form, made when it is first asked. */
  readonly form: () => ICrossingForm;
}
