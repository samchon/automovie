import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAquatic,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../internal/arm-placement/prepareHumanArmAnglesAngles";
import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import {
  prepareAssembleHumanPosture,
} from "../../internal/body-kinematics/prepareAssembleHumanPosture";
import { prepareBlendHumanJointBetween } from "../../internal/joint-interpolation/prepareBlendHumanJointBetween";
import { prepareHumanFrameWorld } from "../../internal/reference-frames/prepareHumanFrameWorld";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * Pool and boat sequences use the same clinical keys and prepared joint blends
 * as existing exercise motion, with a trajectory or support chosen by the law.
 */
export namespace AquaticPosture {
  /*
   * Bound inputs of an aquatic law.
   */
  export type Context =
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAquatic.IParams>;

  /*
   * Nominal shape of a pose at an explicit world root.
   */
  export function prepareKey(
    entry: IAutoMovieMotionHumanPosture,
  ): (
    target: IAutoMovieMotionHumanExerciseKey.IKey,
    root?: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanPosture {
    return (
      target: IAutoMovieMotionHumanExerciseKey.IKey,
      root: IAutoMovieVector3 = entry.root,
    ): IAutoMovieMotionHumanPosture => ({
      ...entry,
      root,
      yaw: entry.yaw + target.yaw,
      pitch: target.pitch,
      roll: target.roll,
      joints: target.joints,
      limbs: {},
      rotation: undefined,
    });
  }

  /*
   * Prepare a posed transition; the caller may replace its root with a support
   * trajectory.
   *
   * Each joint is blended the way it moves (`blendHumanJoint`): a shoulder or
   * a hip inside its swing-twist range, a hinge angle by angle. Blended as
   * three clinical numbers, an arm rising past 90 degrees of flexion while it
   * spreads turned the spread medial halfway: a keeper raising both arms to
   * block met its hands before its face, and a passer's throw dipped the ball
   * at mid-swing.
   * Parameter body: The performer's body, whose joints' axes and ranges the
   * blend reads.
   * Parameter from: The posture at share 0.
   * Parameter to: The posture at share 1.
   * Returns: The posture at a share.
   */
  export function blend(
    body: Context["body"],
    from: IAutoMovieMotionHumanPosture,
    to: IAutoMovieMotionHumanPosture,
  ): (ratio: number) => IAutoMovieMotionHumanPosture {
    // Every bone either posture names: the first's, then the second's that the
    // first leaves out.
    const bones: AutoMovieHumanoidBone[] = Object.keys(
      from.joints,
    ) as AutoMovieHumanoidBone[];
    for (const bone of Object.keys(to.joints) as AutoMovieHumanoidBone[])
      if (from.joints[bone] === undefined) bones.push(bone);
    const reads: ((u: number) => readonly [number, number, number])[] =
      bones.map(
        (
          bone: AutoMovieHumanoidBone,
        ): ((u: number) => readonly [number, number, number]) =>
          prepareBlendHumanJointBetween(body, bone)(
            from.joints[bone] ?? REST,
            to.joints[bone] ?? REST,
          ),
      );
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const rootAt: (u: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(from.root, to.root);
    const rotation =
      from.rotation === undefined && to.rotation === undefined
        ? undefined
        : {
            about: AutoMovieEngineVector3.prepareLerp(
              from.rotation?.about ?? from.root,
              to.rotation?.about ?? to.root,
            ),
            turn: AutoMovieEngineQuaternion.prepareSlerp(
              from.rotation?.turn ?? AutoMovieEngineQuaternion.identity(),
              to.rotation?.turn ?? AutoMovieEngineQuaternion.identity(),
            ),
          };
    return (ratio: number): IAutoMovieMotionHumanPosture => {
      const u: number = share(Math.min(1, Math.max(0, ratio)));
      const joints: IAutoMovieMotionHumanPosture["joints"] = {};
      bones.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
        joints[bone] = [...reads[i]!(u)];
      });
      return {
        ...to,
        root: rootAt(u),
        yaw: from.yaw + (to.yaw - from.yaw) * u,
        pitch: from.pitch + (to.pitch - from.pitch) * u,
        roll: from.roll + (to.roll - from.roll) * u,
        joints,
        rotation:
          rotation === undefined
            ? undefined
            : {
                about: rotation.about(u),
                turn: rotation.turn(u),
              },
      };
    };
  }

  /*
   * Prepare one observation of a fixed set of canonical bones for changing
   * poses. The result contains the requested displayed centres in world
   * metres.
   */
  export function markers(
    body: Context["body"],
    bones: readonly AutoMovieHumanoidBone[],
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones {
    const requested: readonly AutoMovieHumanoidBone[] = bones;
    const read: IHumanPoseBones = preparePoseBones(body, requested);
    const resolve = prepareResolveHumanPosture(body, requested);
    const assemble = prepareAssembleHumanPosture(body);
    // A bone's place depends only on its ancestors' turns. A limb fit sets
    // only its own chain's joints, so a limb whose chain holds no ancestor of
    // a requested bone moves none of them: a hip, a hip joint or a shoulder
    // joint needs no limb fitted at all. Those goals are dropped before the
    // resolve, prepared once here; a goal riding a dropped limb's bone keeps
    // that limb (`IAutoMovieHumanLimbGoal.on`). The same pruning as
    // ozz-animation's `LocalToModelJob` `from`/`to`, which limits the update
    // to the part of the hierarchy asked for (744eb9d,
    // include/ozz/animation/runtime/local_to_model_job.h).
    const needed: readonly Limb[] = LIMBS.filter((limb: Limb): boolean =>
      DESCENDANTS[limb].some((pattern: RegExp): boolean =>
        bones.some((bone: AutoMovieHumanoidBone): boolean =>
          pattern.test(bone),
        ),
      ),
    );
    const digits: boolean = bones.some((bone: AutoMovieHumanoidBone): boolean =>
      DIGIT.test(bone),
    );
    // The limb a goal riding a bone keeps, by the bone's index, and the limbs
    // the requested bones need.
    const riders: (Limb | undefined)[] = [];
    for (const bone of Object.keys(
      AutoMovieEngineBoneIndex,
    ) as AutoMovieHumanoidBone[])
      riders[AutoMovieEngineBoneIndex[bone]] = LIMBS.find(
        (other: Limb): boolean => CHAIN[other].test(bone),
      );
    const wanted: Readonly<Record<Limb, boolean>> = {
      leftArm: needed.includes("leftArm"),
      rightArm: needed.includes("rightArm"),
      leftLeg: needed.includes("leftLeg"),
      rightLeg: needed.includes("rightLeg"),
    };
    function demanded(
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture {
      const kept: Record<Limb, boolean> = { ...wanted };
      for (let grown: boolean = true; grown; ) {
        grown = false;
        for (const limb of LIMBS) {
          if (!kept[limb]) continue;
          const on: AutoMovieHumanoidBone | undefined = posture.limbs[limb]?.on;
          const rider: Limb | undefined =
            on === undefined ? undefined : riders[AutoMovieEngineBoneIndex[on]];
          if (rider !== undefined && !kept[rider]) {
            kept[rider] = true;
            grown = true;
          }
        }
      }
      if (
        kept.leftArm &&
        kept.rightArm &&
        kept.leftLeg &&
        kept.rightLeg &&
        digits
      )
        return posture;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const limb of LIMBS)
        if (kept[limb] && posture.limbs[limb] !== undefined)
          limbs[limb] = posture.limbs[limb];
      if (digits) return { ...posture, limbs };
      const { digits: _digits, ...undigited } = posture;
      return { ...undigited, limbs };
    }
    // A demanded posture left with no limb goal and no digit goal resolves to
    // its own assembly: the refit of no goals returns the assembled pose and
    // the digit fit of none returns it unchanged (`refitHumanPosture`,
    // `fitHumanDigits`). So a hip or shoulder marker is read by forward
    // kinematics of that assembly alone, the same records, without the
    // posture memo's key and copies, as ozz-animation's `LocalToModelJob`
    // reads model-space joints straight from the local transforms (744eb9d,
    // `src/animation/runtime/local_to_model_job.cc`).
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones => {
      const asked: IAutoMovieMotionHumanPosture = demanded(posture);
      return read(
        asked.limbs.leftArm === undefined &&
          asked.limbs.rightArm === undefined &&
          asked.limbs.leftLeg === undefined &&
          asked.limbs.rightLeg === undefined &&
          asked.digits === undefined
          ? assemble(asked).pose
          : resolve(asked).pose,
      );
    };
  }

  /*
   * The arm a posture shows from its own joints, without the arm goals it
   * writes: where a traced arm (`trajectoryArmGoal`) starts when the law's own key
   * holds it at the trajectory's start.
   */
  export function prepareRest(
    body: Context["body"],
    posture: IAutoMovieMotionHumanPosture,
  ): (side: AutoMovieHumanSide) => IAutoMovieMotionHumanArmAngles.IAngles {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    if (posture.limbs.leftLeg !== undefined)
      limbs.leftLeg = posture.limbs.leftLeg;
    if (posture.limbs.rightLeg !== undefined)
      limbs.rightLeg = posture.limbs.rightLeg;
    const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
      ...posture,
      limbs,
    }).pose;
    const angles: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanArmAnglesAngles>
    > = {
      left: prepareHumanArmAnglesAngles("left"),
      right: prepareHumanArmAnglesAngles("right"),
    };
    return (side: AutoMovieHumanSide): IAutoMovieMotionHumanArmAngles.IAngles =>
      angles[side](pose);
  }
  /*
   * Place the root at a world point and carry any world-space rotation pivot
   * with it.
   */
  export function translate(
    posture: IAutoMovieMotionHumanPosture,
    root: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture {
    return {
      ...posture,
      root,
      rotation:
        posture.rotation === undefined
          ? undefined
          : {
              ...posture.rotation,
              about: AutoMovieEngineVector3.add(
                posture.rotation.about,
                AutoMovieEngineVector3.subtract(root, posture.root),
              ),
            },
    };
  }

  /*
   * Heading-relative offset from the entry, with an independently chosen world
   * height.
   */
  export function prepareAlong(
    entry: IAutoMovieMotionHumanPosture,
  ): (distance: number, height: number) => IAutoMovieVector3 {
    const { root, yaw } = entry;
    const r: number = (yaw * Math.PI) / 180;
    const world = prepareHumanFrameWorld(Math.cos(r), Math.sin(r));
    return (distance: number, height: number): IAutoMovieVector3 =>
      world({ ...root, y: height }, { x: 0, y: 0, z: distance });
  }
}

/*
 * The angles of a joint a posture leaves out: clinical zero.
 */
const REST: readonly [number, number, number] = [0, 0, 0];

/*
 * A limb whose goal a resolve fits.
 */
type Limb = "leftArm" | "rightArm" | "leftLeg" | "rightLeg";

/*
 * The limbs, in a fixed order.
 */
const LIMBS: readonly Limb[] = ["leftArm", "rightArm", "leftLeg", "rightLeg"];

/*
 * The bones each limb's fit moves the place of: those below its chain's first
 * bone (`HumanLimbFit.chain`), the digits of an arm's hand included.
 */
const DESCENDANTS: Readonly<Record<Limb, readonly RegExp[]>> = {
  leftArm: [
    /^leftLowerArm$/,
    /^leftHand$/,
    /^left(Thumb|Index|Middle|Ring|Little)/,
  ],
  rightArm: [
    /^rightLowerArm$/,
    /^rightHand$/,
    /^right(Thumb|Index|Middle|Ring|Little)/,
  ],
  leftLeg: [/^leftLowerLeg$/, /^leftFoot$/, /^leftToes$/],
  rightLeg: [/^rightLowerLeg$/, /^rightFoot$/, /^rightToes$/],
};

/*
 * The bones of each limb's own chain, which a goal riding the limb reads.
 */
const CHAIN: Readonly<Record<Limb, RegExp>> = {
  leftArm: /^left(UpperArm|LowerArm|Hand)$/,
  rightArm: /^right(UpperArm|LowerArm|Hand)$/,
  leftLeg: /^left(UpperLeg|LowerLeg|Foot)$/,
  rightLeg: /^right(UpperLeg|LowerLeg|Foot)$/,
};

/*
 * A digit bone, whose goals a resolve fits after the hands.
 */
const DIGIT: RegExp = /(Thumb|Index|Middle|Ring|Little)/;
