import type {
  IAutoMovieClip,
  IAutoMovieRigLocalTransform,
  IAutoMovieRigidTransform,
  IAutoMovieShotLightingInput,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as THREE from "three";

import { readOccludedPoints } from "../../internal/raster-processing/readOccludedPoints";
import { applySceneLightMotion } from "../../internal/skeletal-pose/applySceneLightMotion";
import { applySceneObjectTransform } from "../../internal/skeletal-pose/applySceneObjectTransform";
import { applySceneRigLocals } from "../../internal/skeletal-pose/applySceneRigLocals";
import { applyTargetWeights } from "../../internal/skeletal-pose/applyTargetWeights";
import { createScenePhysicalPoseAdapter } from "../../internal/skeletal-pose/createScenePhysicalPoseAdapter";
import { invalidateSkinnedPose as invalidateSkinnedPoseInternal } from "../../internal/skeletal-pose/invalidateSkinnedPose";
import { isObjectInSceneFrame } from "../../internal/skeletal-pose/isObjectInSceneFrame";
import { prepareSceneObjectMotion } from "../../internal/skeletal-pose/prepareSceneObjectMotion";
import { prepareSceneObjectMotions } from "../../internal/skeletal-pose/prepareSceneObjectMotions";
import type { IAutoMovieRenderModelObject } from "../mesh/IAutoMovieRenderModelObject";

/** Public operations for Auto Movie Render Scene Motion. */
export namespace AutoMovieRenderSceneMotion {
  /**
   * Invalidate posed-mesh caches and bounds under this root.
   *
   * Call after changing bones, morph influences or skin geometry. The next
   * query recomputes them, including bounds on foreign Three.js skinned meshes.
   *
   * @param root A built model's root, or any subtree containing skinned meshes.
   */
  export function invalidateSkinnedPose(root: THREE.Object3D): void {
    invalidateSkinnedPoseInternal(root);
  }

  /**
   * Display complete absolute, parent-relative rig transforms.
   *
   * Write unit scales and refresh world matrices and skin caches. Refuse a
   * missing or extra bone slot, malformed tuple or quaternion whose squared norm
   * differs from one by more than 1e-6 before any mutation. A nonrigged target
   * takes an empty map.
   */
  export function applyRigLocals(
    target: IAutoMovieRenderModelObject,
    locals: ReadonlyMap<string, IAutoMovieRigLocalTransform>,
    root: IAutoMovieRigLocalTransform,
  ): void {
    applySceneRigLocals(target, locals, root);
  }

  /**
   * Apply solved world bone frames to an existing complete skin rig, retaining
   * unlisted bones' authored local transforms.
   */
  export function createPhysicalPoseAdapter(
    model: IAutoMovieRenderModelObject,
  ): (poses: Readonly<Record<string, IAutoMovieRigidTransform>>) => void {
    return createScenePhysicalPoseAdapter(model);
  }

  /**
   * Copy local translation in metres, quaternion and dimensionless scale.
   *
   * The caller owns subsequent world-matrix updates.
   */
  export function applyTransform(
    obj: THREE.Object3D,
    t: IAutoMovieTransform,
  ): void {
    applySceneObjectTransform(obj, t);
  }

  /**
   * Weigh the morph targets below a root by their names and invalidate skin caches.
   *
   * A target that has no weight here goes to rest, and a pose keeps the targets
   * that it drives. Set these weights before applying the pose, so that dynamic
   * contact reads the same surface as the renderer.
   *
   * @param root A built model's root, or any subtree with morph targets.
   * @param weights The weight of each target by its name.
   */
  export function applyWeights(
    root: THREE.Object3D,
    weights: ReadonlyMap<string, number>,
  ): void {
    applyTargetWeights(root, weights);
  }

  /**
   * Test whether each world point lies inside the frame and camera depth range.
   *
   * Update camera matrices first. World points use metres.
   *
   * @param camera The delivery camera, with updated matrices.
   * @param points The world points, metres.
   * @returns One flag per point, in order.
   */
  export function framed(
    camera: THREE.Camera,
    points: readonly IAutoMovieVector3[],
  ): boolean[] {
    return isObjectInSceneFrame(camera, points);
  }

  /** What a tested point belongs to, whose surfaces do not hide it. */
  export interface IPointOwner {
    /** Root of the drawn object the point is part of, clothing included. */
    readonly object: THREE.Object3D;

    /**
     * Names of the joints whose bound surfaces do not hide the point, such as
     * the elbow for a point inside the arm. Other parts of the same object
     * then still hide it, as a chest hides a hand behind the back. Absent, no
     * surface of the object hides the point.
     */
    readonly joints?: readonly string[];
  }

  /**
   * Report which world points something hides from a camera: a visible mesh
   * that stops at least half of the light behind it crosses the sight line
   * before the point itself. Clear glass hides nothing.
   *
   * A joint lies inside its body, behind the skin that is bound to it: name
   * what it belongs to in `owners`. Skinned meshes are hit as displayed. Pose
   * the scene, update its world matrices and the camera's, then read the hand
   * and face points a signed exchange needs; a hidden one is not legible in
   * that shot.
   *
   * @param scene The posed scene.
   * @param camera The delivery camera.
   * @param points The world points, metres.
   * @param tolerance Depth before each point that counts as its own surface,
   *   metres; the rounding of the coordinates when absent.
   * @param owners What each point belongs to, in the order of the points.
   * @returns One flag per point, in order: true when it is hidden.
   */
  export function occluded(
    scene: THREE.Object3D,
    camera: THREE.Camera,
    points: readonly IAutoMovieVector3[],
    tolerance?: number,
    owners?: readonly (IPointOwner | undefined)[],
  ): boolean[] {
    return readOccludedPoints(scene, camera, points, tolerance, owners);
  }

  /**
   * Prepare writes for an object's transform and morph channels.
   *
   * Resolve matching parent coordinates for world-space clip values. Unresolved
   * targets and absent channels receive no writes. Restore staged values before
   * changing clips if later writes should reveal those values.
   */
  export function prepareObjectMotion(
    clip: IAutoMovieClip,
  ): (
    t: number,
    resolve: (node: string) => THREE.Object3D | undefined,
  ) => void {
    return prepareSceneObjectMotion(clip);
  }

  /**
   * Apply object clips by per-channel authority.
   *
   * Future-only channels write nothing. Match target parent coordinates and
   * restore any staged values that should show when authority ends.
   */
  export function prepareObjectMotions(
    clips: readonly IAutoMovieClip[],
  ): (
    t: number,
    resolve: (node: string) => THREE.Object3D | undefined,
  ) => void {
    return prepareSceneObjectMotions(clips);
  }

  /**
   * Write the result of `compiler.film.lighting` at the sampled second.
   *
   * Resolve lights by id. Write staged values even for lights with no clip, and
   * skip lights the host does not supply. A refusal still applies each
   * independently resolved light track and returns the original findings.
   */
  export function applyLightMotion(
    resolved: IAutoMovieShotLightingInput.IResult,
    resolve: (light: string) => THREE.Light | undefined,
  ): IAutoMovieShotLightingInput.IResult {
    return applySceneLightMotion(resolved, resolve);
  }
}
