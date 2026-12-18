import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPartAdd,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { baseSupport } from "../../../../internal/base/baseSupport";
import { humanPostureHeading } from "../../../../internal/body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../../../internal/body-kinematics/humanPostureHeadingAngles";
import { prepareCarryHumanPosture } from "../../../../internal/body-kinematics/prepareCarryHumanPosture";
import { prepareLowerHumanPosture } from "../../../../internal/body-kinematics/prepareLowerHumanPosture";
import { prepareResolveHumanPosture } from "../../../../internal/body-kinematics/prepareResolveHumanPosture";
import { prepareHumanFloorRestHeight } from "../../../../internal/floor-support/prepareHumanFloorRestHeight";
import { GET_UP_POSES } from "../../../../internal/floor-support/recovery/GET_UP_POSES";
import { LIE_DOWN_POSES } from "../../../../internal/floor-support/recovery/LIE_DOWN_POSES";
import { writeLyingOrientation } from "../../../../internal/floor-support/recovery/writeLyingOrientation";
import { poseAdd } from "../../../../internal/pose/poseAdd";
import { poseKeysResult } from "../../../../internal/pose/poseKeysResult";
import { poseRoot } from "../../../../internal/pose/poseRoot";
import { TRAJECTORY_STEP } from "../../../../internal/posture-curves/sampling/TRAJECTORY_STEP";
import { prepareHumanSampledTrajectory } from "../../../../internal/posture-curves/sampling/prepareHumanSampledTrajectory";
import { prepareHumanFrame } from "../../../../internal/reference-frames/prepareHumanFrame";
import { prepareHipJoints } from "../../../../internal/rider-placement/equestrian/prepareHipJoints";

/**
 * Declares whole-body shapes, angles added over the body, and the path of a
 * body off its feet.
 *
 * Each function returns one operation of a composition. Its instants are those
 * of the clock it is bound on. Prefer the primitive that names the mechanism,
 * since it keeps contacts for you: a planted lean is
 * `AutoMovieMotionHumanTrunk.lean`, a moving hand `AutoMovieMotionHumanReach`.
 */
export namespace AutoMovieMotionHumanPose {
  /**
   * Pass through whole-body postures stated in the world, over the entry or in a
   * moving frame.
   *
   * The body stops at the first and last keys and at keys marked `stop`. With
   * `support`, whatever part is lowest rests on that surface.
   *
   * @param props The postures, the channels they write, the surface they rest
   *   on and the bone they place.
   * @returns The keyed postures.
   */
  export function keys<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPose.IKeys<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartPoseKeys<Instant>;

  /**
   * Hold whole-body key postures at instants of a prepared clock now and move
   * between them.
   *
   * The root, the heading and tips and every joint any key names pass through
   * their values at the named instants; the first and last keys and any key
   * marked `stop` have zero tangent. The path never leaves a joint's range: a
   * path that passes the range is refused, never clamped. A limb goal stands
   * still in every key.
   *
   * @param context The occurrence's context.
   * @param props The phases, the keys, the channels, the support and the
   *   pivot.
   * @returns The fitted part or a `parameter` finding on `keys` for fewer
   *   than two keys, on `keys[i].time` for an instant not after the one
   *   before, on `keys[i].lying` for a lying attitude stated in only some
   *   keys, on a limb goal, rotation or digit goal that differs from the first
   *   key's, or on `keys[i].posture` where a joint's path passes its range.
   */
  export function keys<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IKeys<Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function keys<Instant extends string>(
    ...args:
      | [props: Omit<IAutoMovieMotionHumanPose.IKeys<Instant>, "phases">]
      | [
          context: IAutoMovieMotionHumanActionContext,
          props: IAutoMovieMotionHumanPose.IKeys<Instant>,
        ]
  ):
    | IAutoMovieMotionHumanPartPoseKeys<Instant>
    | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    return args.length === 1
      ? { type: "poseKeys", props: args[0] }
      : poseKeysResult<Instant>(args[0], args[1]);
  }

  /**
   * Pass through body shapes stated over the entry, with or without supports.
   *
   * Declare a supported exercise as the action's base. Carry a load in the same
   * action with `AutoMovieMotionHumanCustody.carry`. Without supports, keys
   * stated by their joints and lift are keyed over the entry root; a shape
   * stated by its trunk and limbs, or the entered body, takes its place from
   * what bears it, so it needs supports and is refused without them.
   *
   * @param props The shapes and the contacts that bear the body.
   * @returns The supported body, or the shapes alone when nothing bears them.
   */
  export function exercise<Instant extends string>(
    props: IAutoMovieMotionHumanPose.IExercise<Instant>,
  ):
    | IAutoMovieMotionHumanPartSupport<Instant>
    | IAutoMovieMotionHumanPartPoseKeys<Instant>;

  /**
   * Prepare exercise shapes on a prepared clock now: the supported body
   * through `AutoMovieMotionHumanBase.support`'s fit, or the shapes alone
   * keyed over the entry when nothing bears them.
   *
   * @param context The performer, displayed entry and staged prop readers.
   * @param props The clock, the shapes and the contacts that bear the body.
   * @returns The prepared part, or the findings of the support fit or of the
   *   keys.
   */
  export function exercise<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IExerciseOn<Instant>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  >;

  export function exercise<Instant extends string>(
    first: IAutoMovieMotionHumanPose.IExercise<Instant> | IAutoMovieMotionHumanActionContext,
    props?: IExerciseOn<Instant>,
  ):
    | IAutoMovieMotionHumanPartSupport<Instant>
    | IAutoMovieMotionHumanPartPoseKeys<Instant>
    | IAutoMovieResult<
      IAutoMovieMotionHumanPreparedPart,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanPreparedPart | null
    > {
    if (props === undefined)
      return declareExercise(first as IAutoMovieMotionHumanPose.IExercise<Instant>);
    const context: IAutoMovieMotionHumanActionContext =
      first as IAutoMovieMotionHumanActionContext;
    const { phases, ...declared }: IExerciseOn<Instant> = props;
    const part:
      | IAutoMovieMotionHumanPartSupport<Instant>
      | IAutoMovieMotionHumanPartPoseKeys<Instant> = declareExercise(declared);
    return part.type === "support"
      ? baseSupport(context, { ...part.props, phases })
      : poseKeysResult(context, { ...part.props, phases });
  }

  /** `exercise`'s inputs on a prepared clock. */
  export interface IExerciseOn<Instant extends string>
    extends IAutoMovieMotionHumanPose.IExercise<Instant> {
    /** The action clock that names each exercise key and contact boundary. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
  }

  function declareExercise<Instant extends string>(
    props: IAutoMovieMotionHumanPose.IExercise<Instant>,
  ):
    | IAutoMovieMotionHumanPartSupport<Instant>
    | IAutoMovieMotionHumanPartPoseKeys<Instant> {
    const { keys, support }: typeof props = props;
    type Key = (typeof keys)[number];
    type Keyed = Omit<Key, "posture"> & { posture: IAutoMovieMotionHumanExerciseKey.IKey };
    const keyed = (key: Key): key is Keyed =>
      typeof key.posture === "object" && "joints" in key.posture && "lift" in key.posture;
    if (support !== undefined || !keys.every(keyed))
      return { type: "support", props: { contacts: [], ...support, keys } };
    return {
      type: "poseKeys",
      props: {
        frame: "entry",
        keys: keys.map(({ time, posture: { lift, ...shape }, stop }: Keyed) => ({
          time,
          lift,
          stop,
          posture: { ...shape, root: { x: 0, y: 0, z: 0 }, limbs: {} },
        })),
      },
    };
  }

  /**
   * Add joint angles over whatever the body already does: a startle, a flinch.
   *
   * @param props The interval and the added clinical angles in degrees, each
   *   fixed or a range read at the performer's skill.
   * @returns The added angles.
   */
  export function add<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPose.IAdd<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartAdd<Instant>;

  /**
   * Add clinical angles over the posture before them through a window of a
   * prepared clock now.
   *
   * Each bone's `[flexion, abduction, twist]` is added to what the posture
   * before it holds, weighed by the phases' influence, whose ramps are
   * minimum-jerk (Flash and Hogan 1985). An angle given as a skill range is
   * read once at the performer's skill and reported in the part's
   * `variations`.
   *
   * @param context The occurrence's context, whose performer reads a ranged
   *   angle.
   * @param props The phases, the window and the angles.
   * @returns The part, or a `parameter` finding on `end` when it does not
   *   follow `start`, on `rise` or `fall` when the ramps exceed the window, or
   *   on `peak` outside 0 to 1.
   */
  export function add<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IAdd<Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function add<Instant extends string>(
    ...args:
      | [props: Omit<IAutoMovieMotionHumanPose.IAdd<Instant>, "phases">]
      | [
          context: IAutoMovieMotionHumanActionContext,
          props: IAutoMovieMotionHumanPose.IAdd<Instant>,
        ]
  ):
    | IAutoMovieMotionHumanPartAdd<Instant>
    | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    return args.length === 1
      ? { type: "add", props: args[0] }
      : poseAdd<Instant>(args[0], args[1]);
  }

  /**
   * Carry the root through placements with no foot planted: a fall, a tip.
   *
   * Other parts drive the joints. Give a somersault or a twist as the posture's
   * whole-body `rotation`.
   *
   * @param props The postures whose roots are kept, with a velocity where the
   *   body is pushed, and the frame they are stated in.
   * @returns The root's path.
   */
  export function root<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanPose.IKeys<Instant>, "phases" | "channels">,
  ): IAutoMovieMotionHumanPartPoseKeys<Instant>;

  /**
   * Place the root rigidly along keys of a prepared clock now, keeping no
   * plant: a body falling, tipping or carried off its feet.
   *
   * Each key is the rig origin's position and the whole body's attitude, in
   * the root's placement as the act was entered (`frame: "entry"`, the
   * default) or in the world. Both move through the keys on prepared key
   * curves (`AutoMovieCoreMotionKeyCurve`), at rest at the first and the last
   * key unless a key declares a `velocity`, the rotation the short way
   * between keys. The joints and limb goals stay as the posture before it
   * holds them.
   *
   * @param context The occurrence's context; its entry posture is the `entry`
   *   frame.
   * @param props The phases, the keys and the frame.
   * @returns The fitted part or a `parameter` finding on `keys` for fewer
   *   than two keys, on `keys[i].time` for an instant not after the one
   *   before, or on `keys[i].velocity` for a velocity that would turn the path
   *   back between that key and a neighbour.
   */
  export function root<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IRoot<Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function root<Instant extends string>(
    ...args:
      | [props: Omit<IAutoMovieMotionHumanPose.IKeys<Instant>, "phases" | "channels">]
      | [
          context: IAutoMovieMotionHumanActionContext,
          props: IAutoMovieMotionHumanPose.IRoot<Instant>,
        ]
  ):
    | IAutoMovieMotionHumanPartPoseKeys<Instant>
    | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    return args.length === 1
      ? { type: "poseKeys", props: { ...args[0], channels: ["root"] } }
      : poseRoot<Instant>(args[0], args[1]);
  }

  /**
   * A posture's root rotation: its heading (`yaw`) about world +Y, then its
   * `pitch` about the turned left axis and its `roll` about the turned forward
   * axis, degrees.
   *
   * @param posture The posture's heading, pitch and roll, degrees.
   * @returns The root's world rotation.
   */
  export function heading(
    posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">,
  ): IAutoMovieQuaternion {
    return humanPostureHeading(posture);
  }

  /**
   * A root rotation's heading, pitch and roll, degrees, as `heading` composes
   * them.
   *
   * @param rotation The root's world rotation.
   * @returns Its `yaw`, `pitch` and `roll`, degrees.
   */
  export function angles(
    rotation: IAutoMovieQuaternion,
  ): Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> {
    const { yaw, pitch, roll }: ReturnType<typeof humanPostureHeadingAngles> =
      humanPostureHeadingAngles(rotation);
    return { yaw, pitch, roll };
  }

  /**
   * The rising key postures' joint angles, clinical degrees by bone, each a
   * stage `AutoMovieMotionHumanBase.getUp` passes through: `sit`, `squat`,
   * `prone`, `quadruped`, `halfKneel` (right knee leading; mirror it for the
   * left) and `stood` (provisional angles).
   *
   * @returns Fresh angles by stage; editing them changes no other caller's.
   */
  export function risingAngles(): Record<
    IAutoMovieMotionHumanGetUp.Stage,
    IAutoMovieMotionHumanJoints.Angles
  > {
    return {
      sit: structuredClone(GET_UP_POSES.sit.joints),
      squat: structuredClone(GET_UP_POSES.squat.joints),
      prone: structuredClone(GET_UP_POSES.prone.joints),
      quadruped: structuredClone(GET_UP_POSES.quadruped.joints),
      halfKneel: structuredClone(GET_UP_POSES.halfKneel.joints),
      stood: structuredClone(GET_UP_POSES.stood.joints),
    };
  }

  /**
   * The lying key postures' joint angles: on the back (`supine`), on the front
   * (`prone`) and on either side (`lateralLeft`, `lateralRight`), clinical
   * degrees by bone, the postures `AutoMovieMotionHumanBase.lieDown` lays a
   * body in (provisional angles).
   *
   * @returns Fresh angles by posture; editing them changes no other caller's.
   */
  export function lyingAngles(): Record<
    "supine" | "prone" | "lateralLeft" | "lateralRight",
    IAutoMovieMotionHumanJoints.Angles
  > {
    return {
      supine: structuredClone(LIE_DOWN_POSES.supine.joints),
      prone: structuredClone(LIE_DOWN_POSES.prone.joints),
      lateralLeft: structuredClone(LIE_DOWN_POSES.lateralLeft.joints),
      lateralRight: structuredClone(LIE_DOWN_POSES.lateralRight.joints),
    };
  }

  /**
   * The whole-body attitude of a lying body at a heading and a turn about its
   * own long axis: `Ry(yaw) Rx(-90) Ry(turn)`, degrees.
   *
   * @param props The heading and the turn.
   * @returns The posture's yaw, pitch and roll.
   */
  export function lying(
    props: IAutoMovieMotionHumanPose.ILying,
  ): Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> {
    return writeLyingOrientation(props);
  }

  /**
   * Resolve a posture into the pose it shows: the root placed and turned, every
   * set joint clamped to the rig's range of motion, then each limb goal fitted
   * by the closed-form two-bone fit on its bend hint, legs before arms, and
   * each digit goal from the hand its arm placed.
   *
   * Modeled on ozz-animation `LocalToModelJob` after Godot `TwoBoneIK3D` per limb.
   *
   * @param context The action's context.
   * @param base The pose for unset bones; clinical zero when absent.
   * @returns The reader of a posture: the pose.
   */
  export function prepareResolve(
    context: IAutoMovieMotionHumanActionContext,
    base?: IAutoMoviePose,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose {
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(context.body);
    return (posture: IAutoMovieMotionHumanPosture): IAutoMoviePose =>
      resolve(posture, { base }).pose;
  }

  /**
   * Lower a posture's root straight down until every planted leg reaches its
   * goal with its knee bent at least a least flexion: a standing body bends
   * its knees rather than lift a planted foot, the root adjustment of
   * footskate cleanup (Kovar, Schreiner and Gleicher 2002).
   *
   * Modeled on Final IK `GrounderFBBIK`'s pelvis lowering over planted feet.
   *
   * @param context The action's context.
   * @param knee The least knee flexion, degrees; a planted leg's when absent.
   * @returns The reader of a posture, whose legs with `planted` goals are kept
   *   reachable.
   */
  export function prepareLower(
    context: IAutoMovieMotionHumanActionContext,
    knee?: number,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
    return prepareLowerHumanPosture(context.body)(knee);
  }

  /**
   * Carry a posture rigidly with a frame that moved: its root and every limb
   * goal not attached to a bone go where the frame's motion takes them, and
   * its heading turns with the frame.
   *
   * Modeled on three.js `Object3D.attach`, the posture riding its carrier's frame.
   *
   * @param posture The posture when the frame was at `origin`.
   * @param origin The carrying frame then, world metres.
   * @returns The reader of the carrying frame at the instant read, world
   *   metres: the carried posture, a fresh posture.
   */
  export function prepareCarry(
    posture: IAutoMovieMotionHumanPosture,
    origin: IAutoMovieRigidTransform,
  ): (now: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture {
    return prepareCarryHumanPosture(origin)(posture);
  }

  /**
   * Where a posture puts the two hip joints: they follow from its root, its
   * heading and its pelvis joint alone, so no other joint is posed.
   *
   * Modeled on ozz-animation `LocalToModelJob` limited to the root and the hips.
   *
   * @param context The action's context.
   * @returns The reader of a posture: each hip joint, world metres.
   */
  export function prepareHips(
    context: IAutoMovieMotionHumanActionContext,
  ): (
    posture: IAutoMovieMotionHumanPosture,
  ) => Record<AutoMovieHumanSide, IAutoMovieVector3> {
    const hips: ReturnType<typeof prepareHipJoints> = prepareHipJoints(
      context.body,
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): Record<AutoMovieHumanSide, IAutoMovieVector3> =>
      hips(posture.root, humanPostureHeading(posture), posture.joints.hips);
  }

  /**
   * Fit a value a law computes at seconds as a prepared trajectory, so later
   * reads are a closed form instead of a recomputation.
   *
   * Knots are placed adaptively where the trajectory misses the value by more
   * than `tolerance` (AutoKnots, Vitenti et al. 2024), down to a finest spacing
   * of `step` seconds. A `mark` is a knot the trajectory passes without
   * stopping; a `break` splits the trajectory, at rest on both sides. Outside
   * `[start, end]` the trajectory holds its end values. No refusal.
   *
   * @param props The window, the value, its tolerance and its knots.
   * @returns The value at a second, one number per component.
   */
  export function trajectory(
    props: IAutoMovieMotionHumanPose.ITrajectory,
  ): (t: number) => number[] {
    return prepareHumanSampledTrajectory({
      start: props.start,
      end: props.end,
      sample: props.sample,
      tolerance: {
        kind: "absolute",
        absolute: props.tolerance ?? AutoMovieCoreFilmTolerance.REFINEMENT,
      },
      step: props.step ?? TRAJECTORY_STEP,
      ...(props.marks === undefined ? {} : { marks: props.marks }),
      ...(props.breaks === undefined ? {} : { breaks: props.breaks }),
    });
  }

  /**
   * The root height at which a posture rests on a level support: its lowest
   * collider touching the support frame's height, its limb goals set aside
   * so only its joint angles and attitude decide what touches.
   *
   * @param context The occurrence's context.
   * @param props The support, read at the action's start.
   * @returns The reader of the root's world height, or the support frame's
   *   finding without a reader for an unknown entity or site.
   */
  export function prepareRest(
    context: IAutoMovieMotionHumanActionContext,
    props: Omit<IAutoMovieMotionHumanPose.IRest, "posture">,
  ): IAutoMovieResult<(posture: IAutoMovieMotionHumanPosture) => number, IAutoMovieMotionError, null> {
    const support: ReturnType<ReturnType<ReturnType<typeof prepareHumanFrame>>["at"]> =
      prepareHumanFrame(context, props.support)().at(0);
    if (!support.success) return support;
    const height: ReturnType<typeof prepareHumanFloorRestHeight> =
      prepareHumanFloorRestHeight(context.body);
    const floor: number = support.value.position.y;
    return {
      ...support,
      value: (posture: IAutoMovieMotionHumanPosture): number => height(posture) + floor,
    };
  }
}
