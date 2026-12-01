import { AutoMovieEnginePhysicalHullFaces } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieEntry,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanArmBase } from "./IHumanArmBase";

/*
 * The mirror image across the world's x = 0 plane of what an arm is read
 * against, so a left arm is solved as the right arm in the mirror image of its
 * world and mirrored scenes give mirrored paths.
 */
export namespace HumanArmMirror {
  /*
   * The reflections of one mirroring: every segment it reflects whose shape
   * list is one source list gets one reflected list. A frame counts a segment
   * once however many goals read it, by its bone, its pose and the identity of
   * its shape list (`HumanArmFrame`); the placement owner hands every reading
   * of a segment the same list, and a fresh list per reflection made the two
   * arms' readings of one partner two segments in a mirrored problem, the
   * region a hand is laid on kept as an obstacle in the other reading.
   */
  export interface IReflector {
    /*
     * Another body's placed colliders reflected.
     * Parameter placed: The colliders.
     * Returns: Their mirror image.
     */
    reflected(
      placed: IAutoMovieMotionHumanColliders.IPlaced,
    ): IAutoMovieMotionHumanColliders.IPlaced;

    /*
     * A collider segment's frame and shapes reflected, whatever carries it.
     * Parameter placed: The segment.
     * Returns: Its mirror image, its other members unchanged.
     */
    framed<T extends IAutoMovieMotionHumanColliders.IFramed>(placed: T): T;
  }

  /*
   * The reflector of one mirroring, its shape lists reflected once per source
   * list while the mirroring lasts.
   * Returns: The reflector.
   */
  export function reflector(): IReflector {
    const images: Map<IShapes, IShapes> = new Map();
    function shapesOf(shapes: IShapes): IShapes {
      let found: IShapes | undefined = images.get(shapes);
      if (found === undefined)
        images.set(shapes, (found = reflectShapes(shapes)));
      return found;
    }
    const framedWith: IReflector["framed"] = <
      T extends IAutoMovieMotionHumanColliders.IFramed,
    >(
      placed: T,
    ): T => ({
      ...placed,
      pose: {
        ...placed.pose,
        position: flip(placed.pose.position),
        rotation: turn(placed.pose.rotation),
      },
      shapes: shapesOf(placed.shapes),
    });
    return {
      framed: framedWith,
      reflected: (
        placed: IAutoMovieMotionHumanColliders.IPlaced,
      ): IAutoMovieMotionHumanColliders.IPlaced => ({
        ...framedWith(placed),
        bone: opposite(placed.bone),
      }),
    };
  }

  /*
   * A base's mirror image: the pose's left and right joints exchanged, their
   * clinical angles mirrored already, a midline joint's lateral bend and twist
   * and the root's turn negated (`ExerciseKey.mirror`); another body's
   * colliders reflected.
   * Parameter base: The base.
   * Returns: Its mirror image.
   */
  export function mirrored(
    base: IHumanArmBase,
  ): IHumanArmBase {
    return mirroredWith(base, reflector());
  }

  /*
   * Another body's placed colliders reflected, by a reflector of their own.
   * Parameter placed: The colliders.
   * Returns: Their mirror image.
   */
  export function reflected(
    placed: IAutoMovieMotionHumanColliders.IPlaced,
  ): IAutoMovieMotionHumanColliders.IPlaced {
    return reflector().reflected(placed);
  }

  /*
   * A collider segment's frame and shapes reflected, whatever carries it (a
   * prop's or an animal's segment, `IAutoMovieMotionHumanColliders.IExternal`),
   * by a reflector of its own.
   * Parameter placed: The segment.
   * Returns: Its mirror image, its other members unchanged.
   */
  export function framed<T extends IAutoMovieMotionHumanColliders.IFramed>(
    placed: T,
  ): T {
    return reflector().framed(placed);
  }

  /*
   * A reflected segment no human body carries with the limb parts pressed on
   * it (`IExternal.pressed`) read on the other side, as its image's frame
   * already is.
   * Parameter image: The segment's reflected frame and shapes.
   * Returns: The image with its pressed parts mirrored; itself without any.
   */
  export function pressed(
    image: IAutoMovieMotionHumanColliders.IExternal,
  ): IAutoMovieMotionHumanColliders.IExternal {
    return image.pressed === undefined
      ? image
      : {
          ...image,
          pressed: {
            ...image.pressed,
            bones: image.pressed.bones.map(
              (bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone =>
                opposite(bone),
            ),
          },
        };
  }

  /*
   * A hull's points mirrored.
   * Parameter points: The points.
   * Returns: Their mirror images, a fresh array.
   */
  export function flipped(
    points: readonly IAutoMovieVector3[],
  ): IAutoMovieVector3[] {
    return points.map(flip);
  }

  /*
   * A point's mirror image.
   * Parameter p: The point.
   * Returns: Its image.
   */
  export function flip(p: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: -p.x, y: p.y, z: p.z };
  }

  /*
   * A rotation's mirror image, M R M.
   * Parameter q: The rotation.
   * Returns: Its image.
   */
  export function turn(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return { x: q.x, y: -q.y, z: -q.z, w: q.w };
  }

  /*
   * A bone's name on the other side.
   * Parameter bone: The bone.
   * Returns: The other side's, or the bone itself on the midline.
   */
  export function opposite(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone;

  /*
   * Mirror a bone name carried by a custom rig.
   */
  export function opposite(bone: string): string;

  export function opposite(bone: string): string {
    return bone.startsWith("left")
      ? `right${bone.slice(4)}`
      : bone.startsWith("right")
        ? `left${bone.slice(5)}`
        : bone;
  }

  /*
   * A base's mirror image, its colliders reflected by one reflector.
   */
  function mirroredWith(
    base: IHumanArmBase,
    by: IReflector,
  ): IHumanArmBase {
    return {
      pose: mirroredPose(base.pose),
      // The pose the speed bound's fingertip is read on, as its mirror image.
      ...(base.tip === undefined ? {} : { tip: mirroredPose(base.tip) }),
      ...mirroredOthers(base, by),
      // The own segments the hand rests on, as their mirror images.
      ...(base.restsOwn === undefined
        ? {}
        : {
            restsOwn: base.restsOwn.map(
              (bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone =>
                opposite(bone),
            ),
          }),
      // Each arm's own view, in the same arm order: a mirrored problem keeps
      // its arms' order and turns each to the other side.
      ...(base.arms === undefined
        ? {}
        : {
            arms: base.arms.map(
              (arm: IHumanArmBase): IHumanArmBase =>
                mirroredWith(arm, by),
            ),
          }),
    };
  }

  /*
   * A pose's mirror image: the root reflected, each side's joint read on the
   * other side, and each middle joint's abduction and twist negated.
   */
  function mirroredPose(
    pose: IHumanArmBase["pose"],
  ): IHumanArmBase["pose"] {
    return {
      ...pose,
      root:
        pose.root === null
          ? null
          : {
              ...pose.root,
              translation: flip(pose.root.translation),
              rotation: turn(pose.root.rotation),
            },
      joints: pose.joints.map(
        (joint: IHumanArmBase["pose"]["joints"][number]) =>
          joint.bone.startsWith("left") || joint.bone.startsWith("right")
            ? { ...joint, bone: opposite(joint.bone) }
            : {
                ...joint,
                abduction: joint.abduction === null ? null : -joint.abduction,
                twist: joint.twist === null ? null : -joint.twist,
              },
      ),
    };
  }

  /*
   * The others reflected, and the rests among them as those same reflections.
   */
  function mirroredOthers(
    base: IHumanArmBase,
    by: IReflector,
  ): Pick<IHumanArmBase, MirroredOthersResult> {
    const images: IAutoMovieEntry<IAutoMovieMotionHumanColliders.IPlaced, IAutoMovieMotionHumanColliders.IPlaced>[] = base.others.map((placed: IAutoMovieMotionHumanColliders.IPlaced): IAutoMovieEntry<IAutoMovieMotionHumanColliders.IPlaced, IAutoMovieMotionHumanColliders.IPlaced> => ({ key: placed, value: by.reflected(placed) }));
    return {
      others: base.others.map(
        (
          placed: IAutoMovieMotionHumanColliders.IPlaced,
        ): IAutoMovieMotionHumanColliders.IPlaced => images.findLast((entry: IAutoMovieEntry<IAutoMovieMotionHumanColliders.IPlaced, IAutoMovieMotionHumanColliders.IPlaced>): boolean => entry.key === placed)!.value,
      ),
      ...(base.rests === undefined
        ? {}
        : {
            rests: base.rests.map(
              (
                placed: IAutoMovieMotionHumanColliders.IPlaced,
              ): IAutoMovieMotionHumanColliders.IPlaced =>
                images.findLast((entry: IAutoMovieEntry<IAutoMovieMotionHumanColliders.IPlaced, IAutoMovieMotionHumanColliders.IPlaced>): boolean => entry.key === placed)?.value ?? by.reflected(placed),
            ),
          }),
      ...(base.externals === undefined
        ? {}
        : {
            externals: base.externals.map(
              (
                external: IAutoMovieMotionHumanColliders.IExternal,
              ): IAutoMovieMotionHumanColliders.IExternal =>
                pressed(by.framed(external)),
            ),
          }),
    };
  }
  /*
   * A segment's shape list reflected, a fresh list.
   */
  function reflectShapes(shapes: IShapes): IShapes {
    return shapes.map((shape: IShapes[number]): IShapes[number] => {
      const transform: IShapes[number]["transform"] = {
        ...shape.transform,
        position: flip(shape.transform.position),
        rotation: turn(shape.transform.rotation),
      };
      return shape.kind === "hull"
        ? { ...shape, transform, ...reflectedHull(shape) }
        : { ...shape, transform };
    });
  }
  /*
   * A hull shape's points mirrored with its hull, which is mirrored too.
   */
  function reflectedHull(
    shape: Extract<IShapes[number], { kind: "hull" }>,
  ): IReflectedHullResult {
    const points: IAutoMovieVector3[] = flipped(shape.points);
    return shape.hull === undefined
      ? { points }
      : {
          points,
          hull: AutoMovieEnginePhysicalHullFaces.mirrorHull(points, shape.hull),
        };
  }

  interface IReflectedHullResult {
    points: IAutoMovieVector3[];
    hull?: IAutoMoviePhysicalHullFaces.IHull;
  }
}

/*
 * The alternatives of `MirroredOthersResult`'s site.
 */
type MirroredOthersResult = "others" | "rests";

/*
 * A shape list of a collider segment.
 */
type IShapes = IAutoMovieMotionHumanColliders.IFramed["shapes"];
