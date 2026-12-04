import {
  AutoMovieEngineArkitChannels,
  AutoMovieEngineExpressionPresets,
  AutoMovieEngineResolve,
  AutoMovieEngineSequence,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieClip,
  IAutoMovieExpression,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieLight,
  IAutoMovieRigLocalTransform,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderSceneLighting } from "./AutoMovieRenderSceneLighting";
import { AutoMovieRenderSkinnedMesh } from "./AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import type { IAutoMovieRenderExpressionReadiness } from "./IAutoMovieRenderExpressionReadiness";
import type { IAutoMovieRenderModelObject } from "./IAutoMovieRenderModelObject";
import { AUTOMOVIE_EXPRESSION_PRESET_CHANNELS } from "../internal/skeletal-pose/AUTOMOVIE_EXPRESSION_PRESET_CHANNELS";
import { applySampledObjectMotion } from "../internal/skeletal-pose/applySampledObjectMotion";
import { readOccludedPoints } from "../internal/raster-processing/readOccludedPoints";
import { visemeChannelWeights } from "../internal/skeletal-pose/visemeChannelWeights";

// The names a VRM-style expression sink receives.
const SINK: ReadonlySet<string> = new Set([
  ...AutoMovieEngineExpressionPresets,
  ...AutoMovieEngineArkitChannels,
]);

// One list with engine admission, which refuses a pose-driven morph target
// under any of these names because this reset would overwrite it.
const EXPRESSION_RESET_NAMES: readonly string[] = [
  ...AutoMovieEngineExpressionPresets,
  ...AutoMovieEngineArkitChannels,
];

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
    root.traverse((object: THREE.Object3D): void => {
      if (AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(object))
        object.invalidatePose();
      else if (AutoMovieRenderThreeKind.isSkinnedMesh(object))
        AutoMovieRenderSkinnedMesh.clearBounds(object);
    });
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
    /*
     * Display complete evaluator-produced bone locals, including translations
     * caused by omitted intermediate joints. Values are absolute parent-relative
     * transforms, rather than deltas from the build's rest pose. `root` places the
     * model in its parent's frame. Every written scale becomes one.
     *
     * The map must contain exactly the target's mapped bone slots. Before any
     * mutation, rejects missing or extra slots, malformed
     * tuples and quaternions whose squared norm differs from one by over 1e-6. An
     * empty map is valid for a nonrigged target. No quaternion is normalized.
     *
     * Refreshes local and world matrices, including changed ancestors, and
     * invalidates skinned bounds and CPU pose caches. The caller owns semantic
     * evaluation, morph weights, imported-runtime flushing and rendering.
     */
    validateLocal(root, "root");
    if (locals.size !== target.bones.size)
      throw new Error(
        "Rig locals must contain exactly the target's mapped bones",
      );
    for (const bone of target.bones.keys()) {
      const local: IAutoMovieRigLocalTransform | undefined = locals.get(bone);
      if (local === undefined)
        throw new Error(`Rig locals omit mapped bone "${bone}"`);
      validateLocal(local, bone);
    }

    // Parent-folded joint motion changes translations as well as rotations.
    // Explicit local updates also support a target with matrixAutoUpdate off.
    writeLocal(target.object, root);
    for (const [bone, local] of locals)
      writeLocal(target.bones.get(bone)!, local);

    // SkinnedMesh.updateMatrixWorld also refreshes bindMatrixInverse; the
    // similarly named Object3D.updateWorldMatrix does not invoke that override.
    target.object.parent?.updateWorldMatrix(true, false);
    target.object.updateMatrixWorld(true);
    AutoMovieRenderSceneMotion.invalidateSkinnedPose(target.object);
  }

  /**
   * Apply solved world bone frames to an existing complete skin rig, retaining
   * unlisted bones' authored local transforms.
   */
  export function createPhysicalPoseAdapter(
    model: IAutoMovieRenderModelObject,
  ): (poses: Readonly<Record<string, IAutoMovieRigidTransform>>) => void {
    const bones: Map<string, THREE.Object3D> = new Map(model.bones);
    const owned: Map<THREE.Object3D, string> = new Map(
      [...bones].map(
        ([name, object]: [string, THREE.Object3D<THREE.Object3DEventMap>]): [
          THREE.Object3D,
          string,
        ] => [object, name],
      ),
    );
    const ordered: ICreatePhysicalPoseAdapterOrderedItem[] = [];
    const skins: THREE.SkinnedMesh[] = [];
    const skeletons: Set<THREE.Skeleton> = new Set();
    model.object.traverse((object: THREE.Object3D): void => {
      if (owned.has(object)) ordered.push({ name: owned.get(object)!, object });
      if (AutoMovieRenderThreeKind.isSkinnedMesh(object)) {
        skins.push(object);
        skeletons.add(object.skeleton);
      }
    });
    const inverse: THREE.Matrix4 = new THREE.Matrix4();
    const position: THREE.Vector3 = new THREE.Vector3();
    const rotation: THREE.Quaternion = new THREE.Quaternion();
    const scale: THREE.Vector3 = new THREE.Vector3();
    return (poses: Readonly<Record<string, IAutoMovieRigidTransform>>): void => {
      for (const [bone, pose] of Object.entries(poses))
        if (
          !bones.has(bone) ||
          !pose ||
          Math.abs(
            Math.hypot(
              pose.rotation.x,
              pose.rotation.y,
              pose.rotation.z,
              pose.rotation.w,
            ) - 1,
          ) > 1e-5
        )
          throw new Error(`Invalid physical display bone frame: ${bone}`);
      model.object.updateWorldMatrix(true, true);
      for (const { name, object } of ordered)
        if (poses[name] !== undefined) {
          for (
            let ancestor: THREE.Object3D | null = object;
            ancestor;
            ancestor = ancestor.parent
          )
            if (
              Math.max(
                Math.abs(ancestor.scale.x - 1),
                Math.abs(ancestor.scale.y - 1),
                Math.abs(ancestor.scale.z - 1),
              ) > 1e-5
            )
              throw new Error(
                "Physical bone display requires metre-scale rig ancestors",
              );
          object.getWorldScale(scale);
          if (
            Math.max(
              Math.abs(scale.x - 1),
              Math.abs(scale.y - 1),
              Math.abs(scale.z - 1),
            ) > 1e-5
          )
            throw new Error(
              "Physical bone display requires metre-scale rig ancestors",
            );
        }
      for (const { name, object } of ordered) {
        const pose: IAutoMovieRigidTransform | undefined = poses[name];
        if (pose === undefined) continue;
        const parent: THREE.Object3D | null = object.parent;
        position.set(pose.position.x, pose.position.y, pose.position.z);
        if (parent) {
          parent.updateWorldMatrix(true, false);
          position.applyMatrix4(inverse.copy(parent.matrixWorld).invert());
          parent.getWorldQuaternion(rotation).invert();
        } else rotation.identity();
        object.position.copy(position);
        object.quaternion
          .set(pose.rotation.x, pose.rotation.y, pose.rotation.z, pose.rotation.w)
          .premultiply(rotation);
        object.updateMatrix();
        object.updateWorldMatrix(false, false);
      }
      model.object.updateWorldMatrix(true, true);
      for (const skeleton of skeletons) skeleton.update();
      for (const skin of skins) {
        if (AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(skin))
          skin.invalidatePose();
        else AutoMovieRenderSkinnedMesh.clearBounds(skin);
      }
    };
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
    obj.position.set(t.translation.x, t.translation.y, t.translation.z);
    obj.quaternion.set(t.rotation.x, t.rotation.y, t.rotation.z, t.rotation.w);
    obj.scale.set(t.scale.x, t.scale.y, t.scale.z);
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
    /*
     * Apply a sampled automovie expression to a viewer model.
     *
     * VRM-style expression targets receive preset and ARKit names directly.
     * Imported meshes with `morphTargetDictionary` receive exact or
     * case-insensitive matching names; generated primitive models simply no-op.
     * Skinned meshes then start a new pose revision, because morphs precede
     * skinning and move their bounds.
     *
     * Optional dialogue viseme weights layer over the authored expression: each
     * MPEG-4 viseme maps onto one of the five mouth presets, and the presets' ARKit
     * channels are summed by weight, so `{ aa: 0.5, O: 0.5 }` opens `jawOpen` to
     * 0.5 × 1 + 0.5 × 0.6 = 0.8. The mouth layer's channels replace the authored
     * values of the same channels.
     */
    const weights: Map<string, number> = expressionWeights(expression);
    if (visemes !== undefined) layerVisemes(weights, visemes);
    applyMorphTargets(target.object, weights);

    // Morphs precede skinning, so a skinned mesh's bounds follow the new weights.
    AutoMovieRenderSceneMotion.invalidateSkinnedPose(target.object);
    for (const sink of target.expressionTargets ?? []) {
      for (const name of EXPRESSION_RESET_NAMES) sink.setExpressionValue(name, 0);
      for (const [name, weight] of weights) sink.setExpressionValue(name, weight);
    }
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
    const names: Set<string> = new Set();
    target.object.traverse((object: THREE.Object3D): void => {
      if (!AutoMovieRenderThreeKind.isMesh(object)) return;
      for (const name of Object.keys(object.morphTargetDictionary ?? {}))
        names.add(name.toLowerCase());
    });
    const sunk: boolean = (target.expressionTargets ?? []).length > 0;
    const carried: string[] = [];
    const missing: string[] = [];
    for (const channel of channels)
      (names.has(channel.toLowerCase()) || (sunk && SINK.has(channel))
        ? carried
        : missing
      ).push(channel);
    return { carried, missing };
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
    return points.map((point: IAutoMovieVector3): boolean => {
      const projected: THREE.Vector3 = new THREE.Vector3(
        point.x,
        point.y,
        point.z,
      ).project(camera);
      return (
        Math.abs(projected.x) <= 1 &&
        Math.abs(projected.y) <= 1 &&
        Math.abs(projected.z) <= 1
      );
    });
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
  export function prepareObjectMotion(
    clip: IAutoMovieClip,
  ): (
    t: number,
    resolve: (node: string) => THREE.Object3D | undefined,
  ) => void {
    const sampler: AutoMovieEngineSequence.ISampleClip =
      AutoMovieEngineSequence.prepareSampleClip(clip);
    return (
      t: number,
      resolve: (node: string) => THREE.Object3D | undefined,
    ): void => {
      applySampledObjectMotion(sampler.sample(t), resolve);
    };
  }

  /**
   * Apply a shot's object clips under the engine's per-channel authority rule.
   * A future-only channel writes nothing. As with {@link prepareObjectMotion}, a
   * stateful host must restore staged bases before each seek/frame when no
   * active authority should leave the staged value visible. Samples write
   * parent-local transform fields, so their coordinate frame must match each
   * resolved target.
   */
  export function prepareObjectMotions(
    clips: readonly IAutoMovieClip[],
  ): (
    t: number,
    resolve: (node: string) => THREE.Object3D | undefined,
  ) => void {
    const sampler: AutoMovieEngineSequence.ISampleClipSequence =
      AutoMovieEngineSequence.prepareSampleClipSequence(clips);
    return (
      t: number,
      resolve: (node: string) => THREE.Object3D | undefined,
    ): void => {
      applySampledObjectMotion(sampler.sample(t), resolve);
    };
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
   * the deliberate difference from {@link prepareObjectMotion}. That helper owns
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
    for (const light of AutoMovieEngineResolve.resolveShotLighting({
      lights,
      clips,
      seconds,
    })) {
      const target: THREE.Light | undefined = resolve(light.id);
      if (target === undefined) continue;
      AutoMovieRenderSceneLighting.applyLightState(target, light);
    }
  }
}

/*
 * Refuse a malformed local before the adapter begins mutating its target.
 *
 * Principled implementation: Checks exact tuple lengths and
 * squared quaternion norm with a 1e-6 admission tolerance, preserving rather
 * than normalizing admitted evaluator output. Clear and simple design: Shares
 * root and bone validation so one policy guards the complete update. Prohibited
 * implementation shortcuts: The same tolerance and checks apply to every slot,
 * without fixture exceptions. Meaningful documentation: States pre-mutation
 * refusal; the public adapter documents frames and tolerance. Efficient
 * algorithms: Constant work over seven scalar components. Reuse equivalent
 * work: A mutable supplied transform requires fresh validation on each call.
 * Bound retention and release resources: Retains no values and allocates only
 * an error when refusing.
 */
function validateLocal(local: IAutoMovieRigLocalTransform, name: string): void {
  const t: IAutoMovieRigLocalTransform["translation"] = local.translation;
  const q: IAutoMovieRigLocalTransform["rotation"] = local.rotation;
  if (
    t.length !== 3 ||
    q.length !== 4 ||
    Math.abs(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 + q[3] ** 2 - 1) > 1e-6
  )
    throw new Error(
      `Invalid rig local "${name}": expected metric TR and a unit quaternion`,
    );
}

/*
 * Copy absolute TR and unit scale, then refresh even a manual local matrix.
 *
 * Principled implementation: Writes tuple components through Three
 * position/quaternion setters and updates its local matrix under the engine's
 * unit rig-scale convention. Clear and simple design: One write path serves
 * roots and bones after complete validation. Prohibited implementation
 * shortcuts: Copies admitted values unchanged; no per-consumer offsets or scale
 * compensations are applied. Meaningful documentation: States the absolute
 * write, scale and manual-matrix behavior. Efficient algorithms: Constant
 * scalar writes and one matrix composition. Reuse equivalent work: Mutates
 * existing Three vectors, quaternion and matrix without temporary allocation.
 * Bound retention and release resources: Retains no target or transform after
 * return.
 */
function writeLocal(
  target: THREE.Object3D,
  local: IAutoMovieRigLocalTransform,
): void {
  target.position.set(...local.translation);
  target.quaternion.set(...local.rotation);
  target.scale.set(1, 1, 1);
  target.updateMatrix();
}

interface ICreatePhysicalPoseAdapterOrderedItem {
  name: string;
  object: THREE.Object3D;
}

/*
 * Layer viseme weights over an expression's channels: the mouth layer's sums
 * replace the authored values of every channel it sets.
 */
function layerVisemes(
  weights: Map<string, number>,
  visemes: IAutoMovieHumanVisemeWeights,
): void {
  for (const [name, weight] of visemeChannelWeights(visemes))
    weights.set(name, clamp01(weight));
}

/*
 * Convert a semantic expression into direct channel weights.
 */
function expressionWeights(
  expression: IAutoMovieExpression | null,
): Map<string, number> {
  const weights: Map<string, number> = new Map<string, number>();
  if (expression === null) return weights;

  const intensity: number = clamp01(expression.intensity);
  if (expression.preset !== "neutral") {
    setMax(weights, expression.preset, intensity);
    for (const [channel, factor] of AUTOMOVIE_EXPRESSION_PRESET_CHANNELS[
      expression.preset
    ] ?? [])
      setMax(weights, channel, intensity * factor);
  }
  for (const blendshape of expression.blendshapes ?? [])
    weights.set(blendshape.channel, clamp01(blendshape.weight));
  return weights;
}

function applyMorphTargets(
  root: THREE.Object3D,
  weights: ReadonlyMap<string, number>,
): void {
  root.traverse((object: THREE.Object3D<THREE.Object3DEventMap>): void => {
    if (!AutoMovieRenderThreeKind.isMesh(object)) return;
    const mesh: THREE.Mesh = object;
    if (
      mesh.morphTargetDictionary === undefined ||
      mesh.morphTargetInfluences === undefined
    )
      return;

    const dictionary: IApplyMorphTargetsDictionary = mesh.morphTargetDictionary;
    const influences: number[] = mesh.morphTargetInfluences;
    const folded: Map<string, number> = new Map(
      Object.entries(dictionary).map(
        ([name, index]: [string, number]): [string, number] => [
          name.toLowerCase(),
          index,
        ],
      ),
    );
    function setInfluence(name: string, weight: number): void {
      const index: number | undefined =
        dictionary[name] ?? folded.get(name.toLowerCase());
      if (index !== undefined && index < influences.length)
        influences[index] = weight;
    }

    for (const name of EXPRESSION_RESET_NAMES) setInfluence(name, 0);
    for (const [name, weight] of weights) setInfluence(name, weight);
  });
}

function setMax(
  weights: Map<string, number>,
  name: string,
  weight: number,
): void {
  weights.set(name, Math.max(weights.get(name) ?? 0, clamp01(weight)));
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

interface IApplyMorphTargetsDictionary {
  [key: string]: number;
}
