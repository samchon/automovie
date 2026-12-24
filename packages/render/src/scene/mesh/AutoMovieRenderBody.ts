import { bindStagedBody } from "../../internal/skeletal-pose/bindStagedBody";
import type { IAutoMovieRenderBody } from "./IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyBinding } from "./IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderModelObject } from "./IAutoMovieRenderModelObject";

/** Draw any body of a compiled motion with its model. */
export namespace AutoMovieRenderBody {
  /**
   * Bind a drawn model to the rig of its body, once for each model that is drawn.
   *
   * Links, coordinates and channels are found by their ids here and by number in the
   * frames. A joint of a skeleton and a helper are the node of the link with their id,
   * and a joint without a node moves the parts that it carries. What no link carries
   * keeps its place. The root link moves the object of the model, in the axes of what
   * the object hangs on.
   *
   * The model has to be at rest. An instance of a prepared model comes to rest by
   * itself, so use {@link IAutoMovieRenderModelInstance.bindBody} there.
   *
   * @throws If a node that turns lies below an uneven scale, which would shear it, or
   *   if a skin with contacts or correctives comes without its skeleton.
   */
  export function bind(target: IAutoMovieRenderModelObject, body: IAutoMovieRenderBody): IAutoMovieRenderBodyBinding {
    return bindStagedBody(target, body);
  }
}
