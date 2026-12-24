import type { IAutoMovieRenderShapeUpdate } from "../../scene/geometry/IAutoMovieRenderShapeUpdate";
import type { IPartMorphSupport } from "./IPartMorphSupport";
import type { IPreparedShapePart } from "./IPreparedShapePart";

/** What of a shape update an instance can write. */
export interface IAdmittedShapeUpdate {
  /** The update itself, or a copy without the entries that do not fit. */
  readonly shape: IAutoMovieRenderShapeUpdate;

  /** Vertices that a target begins to move, by target name, for each part that has any. */
  readonly grown: ReadonlyMap<IPreparedShapePart, Map<string, IPartMorphSupport>>;
}
