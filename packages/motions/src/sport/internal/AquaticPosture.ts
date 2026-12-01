import {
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
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { blendHumanJointBetween } from "../../posture/internal/blendHumanJointBetween";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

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
  export function key(
    entry: IAutoMovieMotionHumanPosture,
    target: IAutoMovieMotionHumanExerciseKey.IKey,
    root: IAutoMovieVector3 = entry.root,
  ): IAutoMovieMotionHumanPosture {
    return {
      ...entry,
      root,
      yaw: entry.yaw + target.yaw,
      pitch: target.pitch,
      roll: target.roll,
      joints: target.joints,
      limbs: {},
      rotation: undefined,
    };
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
  ): (share: number) => IAutoMovieMotionHumanPosture {
    const reads: readonly [
      AutoMovieHumanoidBone,
      (share: number) => readonly [number, number, number],
    ][] = [
      ...[
        ...(Object.keys(from.joints) as AutoMovieHumanoidBone[]),
        ...(Object.keys(to.joints) as AutoMovieHumanoidBone[]),
      ].filter(
        (
          value: AutoMovieHumanoidBone,
          at: number,
          list: readonly AutoMovieHumanoidBone[],
        ): boolean => list.indexOf(value) === at,
      ),
    ].map(
      (
        bone: AutoMovieHumanoidBone,
      ): [
        AutoMovieHumanoidBone,
        (share: number) => readonly [number, number, number],
      ] => [
        bone,
        blendHumanJointBetween(
          body,
          bone,
          from.joints[bone] ?? REST,
          to.joints[bone] ?? REST,
        ),
      ],
    );
    function joints(share: number): IAutoMovieMotionHumanPosture["joints"] {
      const out: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const [bone, read] of reads) out[bone] = [...read(share)];
      return out;
    }
    return (share: number): IAutoMovieMotionHumanPosture => {
      const u: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.min(1, Math.max(0, share)),
      );
      return {
        ...to,
        root: AutoMovieEngineVector3.lerp(from.root, to.root, u),
        yaw: from.yaw + (to.yaw - from.yaw) * u,
        pitch: from.pitch + (to.pitch - from.pitch) * u,
        roll: from.roll + (to.roll - from.roll) * u,
        joints: joints(u),
        rotation:
          from.rotation === undefined && to.rotation === undefined
            ? undefined
            : {
                about: AutoMovieEngineVector3.lerp(
                  from.rotation?.about ?? from.root,
                  to.rotation?.about ?? to.root,
                  u,
                ),
                turn: AutoMovieEngineQuaternion.slerp(
                  from.rotation?.turn ?? AutoMovieEngineQuaternion.identity(),
                  to.rotation?.turn ?? AutoMovieEngineQuaternion.identity(),
                  u,
                ),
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
    const requested: readonly AutoMovieHumanoidBone[] = bones.filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
    const read: IHumanPoseBones = preparePoseBones(body, requested);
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
    ).filter(
      (value: Limb, at: number, list: readonly Limb[]): boolean =>
        list.indexOf(value) === at,
    );
    const digits: boolean = bones.some((bone: AutoMovieHumanoidBone): boolean =>
      DIGIT.test(bone),
    );
    function demanded(
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture {
      const kept: Limb[] = [...needed];
      for (let grown: boolean = true; grown; ) {
        grown = false;
        for (const limb of kept) {
          const on: AutoMovieHumanoidBone | undefined = posture.limbs[limb]?.on;
          const rider: Limb | undefined =
            on === undefined
              ? undefined
              : LIMBS.find((other: Limb): boolean => CHAIN[other].test(on));
          if (rider !== undefined && !kept.includes(rider)) {
            kept.push(rider);
            grown = true;
          }
        }
      }
      if (kept.length === LIMBS.length && digits) return posture;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const limb of kept)
        if (posture.limbs[limb] !== undefined)
          limbs[limb] = posture.limbs[limb];
      const out: IAutoMovieMotionHumanPosture = { ...posture, limbs };
      if (!digits) delete out.digits;
      return out;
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
        Object.keys(asked.limbs).length === 0 && asked.digits === undefined
          ? assembleHumanPosture(body, asked).pose
          : resolveHumanPosture(body, asked, undefined, {}, requested).pose,
      );
    };
  }

  /*
   * The arm a posture shows from its own joints, without the arm goals it
   * writes: where a traced arm (`trajectoryArmGoal`) starts when the law's own key
   * holds it at the trajectory's start.
   */
  export function rest(
    body: Context["body"],
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanArmAngles.IAngles {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    delete limbs.leftArm;
    delete limbs.rightArm;
    return humanArmAnglesAngles(
      resolveHumanPosture(body, { ...posture, limbs }).pose,
      side,
    );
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
  export function along(
    entry: IAutoMovieMotionHumanPosture,
    distance: number,
    height: number,
  ): IAutoMovieVector3 {
    return humanFramePoint(
      { origin: { ...entry.root, y: height }, yaw: entry.yaw },
      { x: 0, y: 0, z: distance },
    );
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
