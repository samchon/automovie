import {
  type AutoMovieHumanoidBone,
  type IAutoMovieClip,
  type IAutoMovieExpression,
  type IAutoMovieHumanVisemeWeights,
  type IAutoMovieLight,
  type IAutoMovieRigLocalTransform,
  type IAutoMovieRigidTransform,
  type IAutoMovieTransform,
  type IAutoMovieVector3,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderExpressionReadiness } from "./IAutoMovieRenderExpressionReadiness";
import { type IAutoMovieRenderModelObject } from "./IAutoMovieRenderModelObject";
import { applyExpression as applyExpressionImplementation } from "./internal/applyExpression";
import { applyLightMotion as applyLightMotionImplementation } from "./internal/applyLightMotion";
import { applyObjectMotion as applyObjectMotionImplementation } from "./internal/applyObjectMotion";
import { applyObjectMotions as applyObjectMotionsImplementation } from "./internal/applyObjectMotions";
import { applyRigLocals as applyRigLocalsImplementation } from "./internal/applyRigLocals";
import { applyTransform as applyTransformImplementation } from "./internal/applyTransform";
import { createPhysicalPoseAdapter as createPhysicalPoseAdapterImplementation } from "./internal/createPhysicalPoseAdapter";
import { invalidateSkinnedPose as invalidateSkinnedPoseImplementation } from "./internal/invalidateSkinnedPose";
import { readExpressionChannels } from "./internal/readExpressionChannels";
import { readFramedPoints } from "./internal/readFramedPoints";
import { readOccludedPoints } from "./internal/readOccludedPoints";

/** Public operations for Auto Movie Render Scene Motion. */
export namespace AutoMovieRenderSceneMotion {
  /**
   * Start a new pose revision for every skinned mesh under `root`: their CPU
   * deformation and bounds recompute on the next query.
   *
   * Every writer of bones, morph influences or skin geometry calls this after
   * writing, so culling, shadows, framing and picking read the pose the shaders
   * draw rather than the one the bounds were last computed for. A foreign
   * `THREE.SkinnedMesh` gets the same treatment Three asks of an animated skin:
   * its bounds are cleared and recomputed when next read.
   *
   * @param root A built model's root, or any subtree containing skinned meshes.
   */
  export function invalidateSkinnedPose(root: THREE.Object3D): void {
    invalidateSkinnedPoseImplementation(root);
  }

  /**
   * Display complete evaluator-produced bone locals, including translations
   * caused by omitted intermediate joints. Values are absolute parent-relative
   * transforms, rather than deltas from the build's rest pose. `root` places
   * the model in its parent's frame. Every written scale becomes one.
   *
   * The map must contain exactly the target's mapped bone slots. Before any
   * mutation, rejects missing or extra slots, malformed tuples and quaternions
   * whose squared norm differs from one by over 1e-6. An empty map is valid for
   * a nonrigged target. No quaternion is normalized.
   *
   * Refreshes local and world matrices, including changed ancestors, and
   * invalidates skinned bounds and CPU pose caches. The caller owns semantic
   * evaluation, morph weights, imported-runtime flushing and rendering.
   */
  export function applyRigLocals(
    target: IAutoMovieRenderModelObject,
    locals: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieRigLocalTransform>,
    root: IAutoMovieRigLocalTransform,
  ): void {
    applyRigLocalsImplementation(target, locals, root);
  }

  /**
   * Apply solved world bone frames to an existing complete skin rig, retaining
   * unlisted bones' authored local transforms.
   */
  export function createPhysicalPoseAdapter(
    model: IAutoMovieRenderModelObject,
  ): (poses: Readonly<Record<string, IAutoMovieRigidTransform>>) => void {
    return createPhysicalPoseAdapterImplementation(model);
  }

  /**
   * Copy an admitted local TRS to a borrowed Three object: metre translation,
   * engine x/y/z/w quaternion and dimensionless scale. The host updates world
   * matrices when needed; this adapter does not normalize or repair source
   * data.
   */
  export function applyTransform(
    obj: THREE.Object3D,
    t: IAutoMovieTransform,
  ): void {
    applyTransformImplementation(obj, t);
  }

  /**
   * Apply a sampled automovie expression to a viewer model.
   *
   * VRM-style expression targets receive preset and ARKit names directly.
   * Imported meshes with `morphTargetDictionary` receive exact or
   * case-insensitive matching names; generated primitive models simply no-op.
   * Skinned meshes then start a new pose revision, because morphs precede
   * skinning and move their bounds.
   *
   * Optional dialogue viseme weights layer over the authored expression: each
   * MPEG-4 viseme maps onto one of the five mouth presets, and the presets'
   * ARKit channels are summed by weight, so `{ aa: 0.5, O: 0.5 }` opens
   * `jawOpen` to 0.5 × 1 + 0.5 × 0.6 = 0.8. The mouth layer's channels replace
   * the authored values of the same channels.
   */
  export function applyExpression(
    target: IAutoMovieRenderModelObject,
    expression: IAutoMovieExpression | null,
    visemes?: IAutoMovieHumanVisemeWeights,
  ): void {
    applyExpressionImplementation(target, expression, visemes);
  }

  /**
   * Report which essential expression channels a built model can display, as
   * {@link applyExpression} matches them: a mesh morph target by exact or
   * case-insensitive name, or an expression sink for a preset or ARKit name. A
   * missing channel would be silently dropped, so a performance that needs it,
   * such as a signed exchange's nonmanual marker, is not legible on that
   * actor.
   *
   * @param target The built model.
   * @param channels The channels the performance needs.
   * @returns The carried and missing channels, in the order asked.
   */
  export function expressionChannels(
    target: IAutoMovieRenderModelObject,
    channels: readonly string[],
  ): IAutoMovieRenderExpressionReadiness.IChannels {
    return readExpressionChannels(target, channels);
  }

  /**
   * Report which world points a camera frames: each point must project inside
   * the frame and the camera's depth range. Use it for the hand and face points
   * a signed handshape or facial marker needs in the delivery shot. Read
   * occlusion with {@link occluded}.
   *
   * @param camera The delivery camera, with updated matrices.
   * @param points The world points, metres.
   * @returns One flag per point, in order.
   */
  export function framed(
    camera: THREE.Camera,
    points: readonly IAutoMovieVector3[],
  ): boolean[] {
    return readFramedPoints(camera, points);
  }

  /**
   * Report which world points something hides from a camera: a visible mesh,
   * the signer's own body included, crosses the sight line from the camera to
   * the point before the point itself. A hit within olerance of the point is
   * its own surface, such as the skin of the hand whose pad is the point.
   * Skinned meshes are hit as displayed. Pose the scene, update its world
   * matrices and the camera's, then read the hand and face points a signed
   * exchange needs; a hidden one is not legible in that shot.
   *
   * @param scene The posed scene.
   * @param camera The delivery camera.
   * @param points The world points, metres.
   * @param tolerance Depth around each point that counts as its own surface,
   *   metres; 0.01 when absent.
   * @returns One flag per point, in order: true when it is hidden.
   */
  export function occluded(
    scene: THREE.Object3D,
    camera: THREE.Camera,
    points: readonly IAutoMovieVector3[],
    tolerance: number = 0.01,
  ): boolean[] {
    return readOccludedPoints(scene, camera, points, tolerance);
  }

  /**
   * Drive scene objects from a world-space node clip: a shot's `objectMotion`
   * (a projectile's baked flight, a prop following a bone) or its
   * `cameraMotion`. Sample the clip at `seconds` and write each node channel
   * straight onto the `THREE.Object3D` that `resolve` returns for that node:
   * translation, rotation and scale onto the object's local transform,
   * `weights` onto the morph influences of every morphable mesh beneath it. A
   * node with no object or a non-node channel is skipped. Light changes ride
   * the shot's `lightMotions` through {@link applyLightMotion}; the artifact
   * gate refuses pointer tracks on a transform clip.
   *
   * World-space clip values therefore require matching parent coordinates, or a
   * host conversion before this writer; it does not invert parent matrices.
   *
   * The shared writer switches on all four current node paths, including morph
   * weights (#1357). Its void-returning switch has no exhaustive-type
   * assertion; adding a path to the interface still requires updating that
   * writer.
   *
   * This is the render side of the engine's clip bakers ({@link compileLaunch},
   * `compileAttach`, `cameraMove`): the object rides its clip each frame, no
   * rig involved. Feeding a shot's `objectMotions` and `cameraMotion` through
   * the same helper keeps every demo's projectile/prop/camera on one code
   * path.
   *
   * Only channels the clip CARRIES are written: a channel absent from the
   * current clip keeps the object's existing value, so a host that swaps clips
   * mid-scene must restore staged bases itself (the engine's `resolveFrame`
   * falls back to rest instead: it owns node rests; this helper does not).
   */
  export function applyObjectMotion(
    clip: IAutoMovieClip,
    seconds: number,
    resolve: (node: string) => THREE.Object3D | undefined,
  ): void {
    applyObjectMotionImplementation(clip, seconds, resolve);
  }

  /**
   * Apply a shot's object clips under the engine's per-channel authority rule.
   * A future-only channel writes nothing. As with {@link applyObjectMotion}, a
   * stateful host must restore staged bases before each seek/frame when no
   * active authority should leave the staged value visible. Samples write
   * parent-local transform fields, so their coordinate frame must match each
   * resolved target.
   */
  export function applyObjectMotions(
    clips: readonly IAutoMovieClip[],
    seconds: number,
    resolve: (node: string) => THREE.Object3D | undefined,
  ): void {
    applyObjectMotionsImplementation(clips, seconds, resolve);
  }

  /**
   * Drive scene lights from a shot's `lightMotions`: evaluate the clips at
   * `seconds` through the engine's {@link resolveShotLighting} and write each
   * resolved light onto the `THREE.Light` that `resolve` returns for its
   * **id**.
   *
   * The render side of #1348, and the reason the axis is not a false green: the
   * engine decides what the light IS at an instant and this writes it, so a
   * candle blown out at 1.6s dims in the viewer at 1.6s instead of holding its
   * staged glow for the whole film.
   *
   * Lights are resolved by id and never by position. `buildScene` adds them as
   * top-level children and the segmentation mask palette is keyed by top-level
   * child index, so an index-addressed light would silently re-target whenever
   * staging inserts one; {@link IAutoMovieRenderSceneObject.lights} is the id
   * index built for exactly this call.
   *
   * Every staged light is written, not only the ones a clip addresses, which is
   * the deliberate difference from {@link applyObjectMotion}. That helper owns
   * no rest poses, so it must leave an unaddressed channel alone; a light
   * carries its rest on the scene, so writing all of them makes the viewer's
   * lighting a pure function of scene, clips and time. A host swapping clips
   * mid-scene gets the staged light back instead of whatever the previous frame
   * left behind.
   *
   * A light the host cannot resolve is skipped: the engine has already refused
   * a clip addressing a light the scene does not stage, so the only way to
   * arrive here unresolved is a host that built a subset of the scene.
   */
  export function applyLightMotion(
    lights: readonly IAutoMovieLight[],
    clips: readonly IAutoMovieClip[],
    seconds: number,
    resolve: (light: string) => THREE.Light | undefined,
  ): void {
    applyLightMotionImplementation(lights, clips, seconds, resolve);
  }
}
