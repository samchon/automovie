import type {
  IAutoMovieGeometryError,
  IAutoMovieResolvedRig,
  IAutoMovieResult,
} from "@automovie/interface";

import { modelRigSolids } from "../../internal/rig-drawing/modelRigSolids";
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
   * frames. A node of the model rides the link of its id, and a link without a node moves
   * the parts that it carries. Where the rig of the model has links that the staged one has
   * not, such as a lid or the middle of a forearm, they follow the staged ones by that rig.
   * What no link carries keeps its place. The root link moves the object of the model, in
   * the axes of what the object hangs on.
   *
   * The model has to be at rest. An instance of a prepared model comes to rest by
   * itself, so use {@link IAutoMovieRenderModelInstance.bindBody} there.
   *
   * Cloths, cords and soft volumes are drawn by the points of each sample, whole or
   * cut, with the material and texture of the part of the model that has their id. That
   * part is hidden meanwhile. The surfaces hang on the object, so release their
   * geometries with it.
   *
   * A channel moves what the model states in its `outputs`, or the morph targets of its
   * own name, and the links that the rig of the model couples to it. The lights of the model
   * ride their links.
   *
   * What is drawn otherwise than it should be is a fault on its object: an output that
   * nothing of the rig or the model takes, a loose part that
   * no part of the model shows, or a node whose
   * uneven scale shears what turns below it.
   *
   * @throws If a joint is a node that does not belong to the model.
   */
  export function bind(
    target: IAutoMovieRenderModelObject,
    body: IAutoMovieRenderBody,
  ): IAutoMovieRenderBodyBinding {
    return bindStagedBody(target, body);
  }

  /**
   * Make a model of the solids of a rig, for a body that has no drawn model.
   *
   * Prepare the model with {@link AutoMovieRenderPreparedModel}, and give the rig and
   * the joints to `bindBody` of its instance. A rig states no colour, so everything is
   * drawn in the neutral default.
   *
   * @returns The model and its joints. A solid that is drawn in part or not at all has
   *   an error.
   */
  export function solids(
    rig: IAutoMovieResolvedRig,
  ): IAutoMovieResult<IAutoMovieRenderBody.ISolids, IAutoMovieGeometryError> {
    return modelRigSolids(rig);
  }
}
