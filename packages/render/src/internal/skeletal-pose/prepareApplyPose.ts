import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { prepareRebindableApplyPose } from "./prepareRebindableApplyPose";

/**
 * Apply a IAutoMoviePose to a built model by running the engine's
 * forward kinematics and writing each bone's local rotation onto the
 * corresponding `THREE.Bone`. The pose's root transform (if any) is applied to
 * the model root.
 *
 * The engine owns the math (semantic angles → quaternions), so the viewer only
 * copies results onto `three.js` objects, keeping rendering a thin, swappable
 * layer over the deterministic core.
 *
 * `restFrames` optionally reads each joint angle as **clinical** and maps it
 * into the rig's rest-relative space before articulating (e.g. abduction 180
 * raises either arm overhead regardless of side); omit it to treat the pose's
 * angles as raw rig-space, the historical behaviour.
 *
 * The skeleton's helpers first add the shares of the humanoid bones' angles
 * they follow, as an eyelid follows its eye, then take the local frames
 * `AutoMovieGeometrySkinning.prepareHelperLocals` composes from the pose's
 * `helpers`, the same frames the engine skins with.
 *
 * Morph targets that `buildModel` recorded as pose-driven take the weights
 * `resolveMorphTargetWeights` computes from the same followed pose, so a
 * corrective follows every applied pose; expression-written targets are left
 * alone. Every skinned mesh then starts a new pose revision
 * (invalidateSkinnedPose), so its bounds and vertex queries follow the pose
 * the shader draws.
 *
 * Returns the skeleton bones the FK resolved but the model's bone map does not
 * carry (#1051). A deliberately partial imported map (a VRM without toes)
 * reports its unmapped bones every call: the host compares against what it
 * MEANT to map, so a typo in the bone map is distinguishable from an
 * intentional gap instead of both silently not articulating.
 */
export function prepareApplyPose(
  target: IAutoMovieRenderModelObject,
  skeleton: IAutoMovieSkeleton,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
): IAutoMovieRenderModelInstance["applyPose"] {
  return prepareRebindableApplyPose(target, skeleton, jointAxes, restFrames)
    .apply;
}
