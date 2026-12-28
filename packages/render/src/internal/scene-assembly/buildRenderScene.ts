import type { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import type { IAutoMovieRenderSceneObject } from "../../scene/assembly/IAutoMovieRenderSceneObject";
import { buildScene as buildSceneImplementation } from "./buildScene";

/**
 * Build a `three.js` scene from a {@link IAutoMovieSceneDisplay}.
 *
 * `getModelObject` resolves a node's `model` id to a built
 * {@link IAutoMovieRenderModelObject}. If the same model id appears in
 * multiple nodes it should return a distinct object each call (a `three.js`
 * object can live in one place only). Each node is wrapped in a group placed
 * at its world transform, so node placement and a pose's own root transform
 * compose cleanly.
 *
 * Cameras and the four light kinds (point, area, directional and spot) map
 * onto their `three.js` equivalents.
 *
 * Each node's group is named and bound to its node, so a mask finds it in any
 * order of the scene's children (see `AutoMovieRenderSemanticMask.bindNode`).
 *
 * A scene carrying a `space` also gets its structural ground (#1173): the
 * standable surfaces become real meshes under one
 * `AutoMovieRenderSpaceGroupName` group (see
 * {@link AutoMovieRenderSceneSpace.buildObject}), so guide passes describe a
 * world instead of actors floating in a void. Their ordinary material writes
 * no beauty colour or depth, because a semantic support declaration is not
 * evidence that physical floor geometry exists. The whole ground
 * reads as one mask colour rather than one per surface.
 *
 * An optional frame of soft props follows the designed scene objects. Its
 * returned handle updates plain surfaces at later times and releases the
 * meshes. Pass an empty frame to opt in before the first prop appears.
 *
 * The cited refusal contribution covers the supplied shadow profile and
 * unresolved node model. Complete hierarchy, material and numeric admission,
 * lowering receipts and structured safe-retry policy remain with their
 * corresponding owners.
 */
export function buildRenderScene(
  props: AutoMovieRenderSceneLayout.IBuildSceneProps,
): IAutoMovieRenderSceneObject {
  return buildSceneImplementation(
    props.scene,
    props.getModelObject,
    props.environmentTexture,
    props.softFrame,
    props.environmentDrawGroups,
  );
}
