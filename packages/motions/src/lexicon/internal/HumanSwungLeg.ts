import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { HUMAN_ARM_PLANNED_STEP } from "../../compose/internal/HUMAN_ARM_PLANNED_STEP";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { prepareHumanFootSockets } from "../../posture/internal/prepareHumanFootSockets";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareWrittenHumanSeeds } from "../../posture/internal/prepareWrittenHumanSeeds";
import { HumanMountPush } from "./HumanMountPush";
import { HumanMountedPaths } from "./HumanMountedPaths";

/*
 * A leg swung over a seat in joint space: the leg's fitted joints where it
 * leaves, where it lands and at the swing's middle, and the curve through them,
 * for a swing whose world trajectory leaves the leg's range. A world trajectory for a
 * leg swung over a saddle or a frame asks the ankle above and behind the hip,
 * past what the hip's extension and abduction let the leg reach, so the limb
 * fit pins the leg at its range and then drops to its numerical refinement, its
 * knee flipping as it leaves and returns to the closed form. Keyed in the
 * joints instead, as a swing is keyed in animation, the leg passes the middle
 * where the fit of the world trajectory put it, the nearest pose the range allows,
 * and every pose between the keys stays inside the range by construction. The
 * swing is keyed from the frame its foot has lifted off the floor to the
 * landing: a window opened where the trajectory first reaches the range takes its
 * first key from a trajectory already bent the wrong way (a knee lifted ahead under
 * a foot that is to pass behind), and seams the leg there. Up to the lift-off
 * the world trajectory is shown and the landing key is the law's own landing pose,
 * so the foot still lifts off and lands as the law sets it.
 */
export namespace HumanSwungLeg {
  /*
   * One leg's joints by bone, clinical degrees `[flexion, abduction, twist]`.
   */
  export type Joints = IAutoMovieMotionHumanPosture["joints"];

  /*
   * A leg's swing on its action's clock: the seconds it leaves and lands.
   */
  export type Swing = readonly [number, number];

  /*
   * A plan whose swinging legs are keyed in joint space where their world
   * trajectory leaves the leg's range: over that swing (`window`) each such leg's
   * world goal gives way to the joints `at` reads between its keys, found once
   * a leg, at the minimum-jerk share of the swing (Flash and Hogan 1985), so
   * the leg leaves and lands at rest in its joints as the world trajectory leaves
   * and lands at rest on its feet; elsewhere the plan's posture is returned as
   * it was.
   * Parameter body: The body.
   * Parameter plan: The plan, its legs on their world goals.
   * Parameter swingOf: Each leg's swing, or null for a leg that does not swing.
   * Returns: The plan with the swinging legs keyed where they must be.
   */
  export function plan(
    body: IAutoMovieMotionHumanBody,
    plan: IAutoMovieMotionHumanActionPlan,
    swingOf: (side: AutoMovieHumanSide) => Swing | null,
  ): IAutoMovieMotionHumanActionPlan {
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const keys = (side: AutoMovieHumanSide): IKeys | null => {
      const swing: Swing | null = swingOf(side);
      if (
        swing === null ||
        Math.max(0, swing[0]) >= Math.min(plan.end, swing[1])
      )
        return null;
      return window(body, side, plan.posture, swing);
    };
    // Each swinging leg's keys with the reader of its joints and the limbs without its goal.
    const swings: ISwinging[] = [];
    const left: IKeys | null = keys("left");
    if (left !== null)
      swings.push({
        keys: left,
        joints: prepareAt(body, left),
        omit: HumanMountedPaths.prepareWithout(["leftLeg"]),
      });
    const right: IKeys | null = keys("right");
    if (right !== null)
      swings.push({
        keys: right,
        joints: prepareAt(body, right),
        omit: HumanMountedPaths.prepareWithout(["rightLeg"]),
      });
    const prepareSwing = (read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read =>
      (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
        const clamped: number = Math.min(plan.end, Math.max(0, t));
        let out: IAutoMovieMotionHumanPosture = read(t, projection, evaluation);
        for (const { keys: found, joints, omit } of swings) {
          if (!(found.start <= clamped && clamped < found.end)) continue;
          out = {
            ...out,
            joints: {
              ...out.joints,
              ...joints(
                share((clamped - found.start) / (found.end - found.start)),
              ),
            },
            limbs: omit(out.limbs),
          };
        }
        return out;
      };
    return {
      ...plan,
      posture: prepareSwing(plan.posture),
      preparePosture: (channels) =>
        prepareSwing(plan.preparePosture?.(channels) ?? plan.posture),
    };
  }

  /*
   * A swung leg's keys over a swing whose world trajectory leaves the range.
   */
  export interface IKeys {
    /*
     * The second the window opens, action seconds.
     */
    start: number;

    /*
     * The second the window closes, action seconds.
     */
    end: number;

    /*
     * The joints where the window opens.
     */
    from: Joints;

    /*
     * The joints at the window's middle.
     */
    apex: Joints;

    /*
     * The joints where the window closes.
     */
    to: Joints;
  }

  /*
   * Prepare the three joint keys of a swing chosen by the law. Its release and
   * landing keep the support trajectory's fitted poses. Only the airborne middle
   * fits the world goal independently, where there is no support to continue.
   * Parameter body: The performer.
   * Parameter side: The swinging leg.
   * Parameter span: The exact release and landing, action seconds.
   * Parameter supported: The law's prepared world goals at the two contacts.
   * Parameter middle: The law's airborne midpoint goal on the same clock.
   * Returns: The keys of the swing read by `at`.
   */
  export function anchored(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    [start, end]: Swing,
    supported: (t: number) => IAutoMovieMotionHumanPosture,
    middle: IAutoMovieMotionHumanPosture,
  ): IKeys {
    const field: ILegField = prepareLegField(side);
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const fitted = (posture: IAutoMovieMotionHumanPosture): Joints =>
      angles(
        side,
        resolve({
          ...posture,
          limbs: field.only(posture.limbs),
        }).pose,
      );
    return {
      start,
      end,
      from: fitted(supported(start)),
      apex: fitted(middle),
      to: fitted(supported(end)),
    };
  }

  /*
   * The keys of a swing whose world trajectory leaves the leg's range. The swing is
   * fitted on the frame grid (`STEP`), its first frame cold and each later one
   * continuing the frame before, as a display continues a free leg; a frame
   * whose hip or knee lies within `EDGE` of a bound is pinned there. A swing
   * with a pinned frame is keyed from its first frame whose sole sockets all
   * stand higher than `HUMAN_FOOT_BEARING` above the lowest the foot left from
   * (the audit's own reading of a foot on the floor), or from the frame before
   * the first pinned one if that comes earlier, to the landing, and its keys
   * are the fits at its ends and at its middle: the start is the pose shown as
   * the foot comes off; the landing is fitted as the display fits it, its own
   * fit on a plant or a contact and the continued one otherwise; and the middle
   * is the nearest legal pose to the world trajectory.
   * Parameter body: The body.
   * Parameter side: The leg.
   * Parameter asked: The law's posture at a second, its leg on its world goal.
   * Parameter swing: The seconds the leg leaves and lands.
   * Returns: The keys, or null where no frame is pinned.
   */
  export function window(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    asked: (t: number) => IAutoMovieMotionHumanPosture,
    swing: Swing,
  ): IKeys | null {
    const limb: AutoMovieHumanLimb = side === "left" ? "leftLeg" : "rightLeg";
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const written: ReturnType<typeof prepareWrittenHumanSeeds> =
      prepareWrittenHumanSeeds(body);
    const readBones: ReturnType<typeof preparePoseBones> =
      preparePoseBones(body);
    const socketsOf: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(body, side);
    // One frame's fit: the joints, the seeds the next frame continues and the
    // lowest of its sole sockets, world metres.
    const fitted = (
      t: number,
      seeds: Fitted,
    ): { joints: Joints; seeds: Fitted; low: number } => {
      // Every limb continues the frame before's fit of it; on the first frame
      // the other limbs are placed at the swivels their written joints give
      // (`writtenHumanSeeds`) and the swung leg is fitted cold, so no frame
      // sweeps another limb's goal afresh.
      const posture: IAutoMovieMotionHumanPosture = asked(t);
      const near: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> =
        {};
      if (seeds === undefined) {
        const first: Partial<
          Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>
        > = written(posture);
        for (const [other, seed] of Object.entries(first) as [
          AutoMovieHumanLimb,
          IAutoMovieSwivelNear,
        ][])
          if (other !== limb) near[other] = seed;
      } else
        for (const [other, seed] of Object.entries(seeds) as [
          AutoMovieHumanLimb,
          IAutoMovieSwivelSeed | null | undefined,
        ][])
          if (seed !== undefined && seed !== null)
            near[other] = {
              ...seed,
              tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
            };
      const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolve(posture, { near });
      return {
        joints: angles(side, solved.pose),
        seeds: solved.seeds,
        low: Math.min(
          ...socketsOf(readBones(solved.pose)).map(
            (socket: IAutoMovieMotionHumanFoot.ISocket): number =>
              socket.point.y,
          ),
        ),
      };
    };
    const times: number[] = [];
    for (let t: number = swing[0]; t < swing[1]; t += HUMAN_ARM_PLANNED_STEP)
      times.push(t);
    times.push(swing[1]);
    // The hips and the knee, each axis's bounds, fixed by the leg.
    const pins: { leg: ILegBone; limits: readonly (readonly [number, number])[] }[] =
      LEGS[side]
        .filter((leg: ILegBone): boolean => leg.pinned)
        .map((leg: ILegBone) => ({
          leg,
          limits: [0, 1, 2].map(
            (axis: number): readonly [number, number] =>
              bounds(body, leg.bone, axis),
          ),
        }));
    const atBound = (
      value: number | undefined,
      [low, high]: readonly [number, number],
      knee: boolean,
    ): boolean => {
      if (value === undefined) return false;
      // An immobile axis holds no range to leave, and a straight knee
      // is the leg at its reach, not past its range.
      if (high <= low) return false;
      return (value <= low + EDGE && !knee) || value >= high - EDGE;
    };
    const isPinned = (joints: Joints): boolean =>
      pins.some(({ leg, limits }): boolean => {
        const angles: readonly [number, number, number] | undefined =
          joints[leg.bone];
        return (
          atBound(angles?.[0], limits[0]!, leg.knee) ||
          atBound(angles?.[1], limits[1]!, leg.knee) ||
          atBound(angles?.[2], limits[2]!, leg.knee)
        );
      });
    // The frames fit in order, each continuing the fit before it, and the
    // first frame pinned at a bound and the first lifted off the floor are
    // noted as they are fitted.
    let seeds: Fitted = undefined;
    const fits: Joints[] = [];
    // The lowest sole socket of the first fitted frame, world metres.
    let floor: number = 0;
    let pinnedAt: number = -1;
    let lifted: number = -1;
    for (const [i, t] of times.entries()) {
      const fit = fitted(t, seeds);
      seeds = fit.seeds;
      fits.push(fit.joints);
      if (i === 0) floor = fit.low;
      if (pinnedAt < 0 && isPinned(fit.joints)) pinnedAt = i;
      if (lifted < 0 && fit.low - floor > HUMAN_FOOT_BEARING) lifted = i;
    }
    // A trajectory that leaves the range anywhere is keyed from the frame its
    // foot has lifted off the floor it left, every sole socket higher than
    // the audit reads on it (`HUMAN_FOOT_BEARING`), to the landing: a joint
    // curve from the leave itself would slide the sole still on the floor,
    // and a window opened later, where the trajectory first reaches the range,
    // would take its first key from a trajectory already bent the wrong way.
    if (pinnedAt < 0) return null;
    const open: number = Math.min(
      lifted < 0 ? pinnedAt : lifted,
      Math.max(0, pinnedAt - 1),
    );
    const start: number = times[open]!;
    const end: number = swing[1];
    if (end <= start) return null;
    // A leg landing on a plant or a contact keeps its own fit there, as a
    // display shows it; a leg landing free continues its chain.
    const landed: IAutoMovieHumanLimbGoal | undefined = asked(end).limbs[limb];
    const planted: boolean =
      landed?.planted === true || landed?.contact !== undefined;
    // The middle and the landing fit the swung leg on its own, the other
    // limbs continuing their fits.
    const unswung: ILegField = prepareLegField(side);
    const middle = fitted((start + end) / 2, unswung.unseed(seeds));
    return {
      start,
      end,
      from: fits[open]!,
      apex: middle.joints,
      to: planted
        ? fitted(end, unswung.unseed(middle.seeds)).joints
        : fits[fits.length - 1]!,
    };
  }

  /*
   * The leg's joints a share of the way through its window: each angle on the
   * quadratic through the three keys, `from + (to - from) s + 4 s (1 - s)
   * (apex
   *
   * - (from + to) / 2)`, held within its range of motion, and a foot that bears
   *   nothing held within the unloaded ankle's dorsal range
   *   (`HumanMountPush.DORSAL`) unless an end key itself bends it further.
   * Parameter body: The body, whose joint ranges are read.
   * Parameter keys: The keys.
   * Parameter ratio: 0 where the window opens to 1 where it closes.
   * Returns: The joints.
   */
  export function prepareAt(
    body: IAutoMovieMotionHumanBody,
    keys: IKeys,
  ): (ratio: number) => Joints {
    // Each bone the keys hold, with its keys and each axis's bounds, fixed by the keys.
    const bones: IBoneKeys[] = [];
    for (const { bone, foot } of [...LEGS.left, ...LEGS.right]) {
      const first: readonly [number, number, number] | undefined =
        keys.from[bone];
      const last: readonly [number, number, number] | undefined =
        keys.to[bone];
      const peak: readonly [number, number, number] | undefined =
        keys.apex[bone];
      if (first === undefined || last === undefined || peak === undefined)
        continue;
      const limits = (axis: AtAngleAxis): readonly [number, number] => {
        const [low, bound]: readonly [number, number] = bounds(
          body,
          bone,
          axis,
        );
        const high: number =
          axis === 0 && foot
            ? Math.min(
                bound,
                Math.max(HumanMountPush.DORSAL, first[0], last[0]),
              )
            : bound;
        return [low, high];
      };
      bones.push({
        bone,
        first,
        last,
        peak,
        limits: [limits(0), limits(1), limits(2)],
      });
    }
    return (ratio: number): Joints => {
      const s: number = Math.min(1, Math.max(0, ratio));
      const out: Joints = {};
      for (const { bone, first, last, peak, limits } of bones) {
        const angle = (axis: AtAngleAxis): number => {
          const value: number =
            first[axis] +
            (last[axis] - first[axis]) * s +
            4 * s * (1 - s) * (peak[axis] - (first[axis] + last[axis]) / 2);
          const [low, high]: readonly [number, number] = limits[axis]!;
          return Math.min(high, Math.max(low, value));
        };
        out[bone] = [angle(0), angle(1), angle(2)];
      }
      return out;
    };
  }

  /*
   * A swinging leg: its keys, the reader of its joints and the limbs without
   * its goal.
   */
  interface ISwinging {
    keys: IKeys;
    joints: (ratio: number) => Joints;
    omit: (
      goals: IAutoMovieMotionHumanPosture["limbs"],
    ) => IAutoMovieMotionHumanPosture["limbs"];
  }

  /*
   * A bone's three keys and each axis's bounds, low and high.
   */
  interface IBoneKeys {
    bone: AutoMovieHumanoidBone;
    first: readonly [number, number, number];
    last: readonly [number, number, number];
    peak: readonly [number, number, number];
    limits: readonly [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ];
  }

  /*
   * Read the leg's fitted joints in the clinical angle order of the keys.
   */
  function angles(side: AutoMovieHumanSide, pose: IAutoMoviePose): Joints {
    const out: Joints = {};
    const own: readonly (ILegBone | undefined)[] = LEG_AT[side];
    for (const joint of pose.joints)
      if (own[AutoMovieEngineBoneIndex[joint.bone]] !== undefined)
        out[joint.bone] = [
          joint.flexion ?? 0,
          joint.abduction ?? 0,
          joint.twist ?? 0,
        ];
    return out;
  }

  /*
   * A joint axis's range, degrees: the range table's, zero for an immobile
   * axis, open for an unconstrained one.
   */
  function bounds(
    body: IAutoMovieMotionHumanBody,
    bone: AutoMovieHumanoidBone,
    axis: number,
  ): readonly [number, number] {
    const constraint: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(
        bone,
        readHumanBone(body, bone)?.constraint ?? null,
      );
    const range: IAutoMovieAngleRange | null | undefined =
      constraint === null ? undefined : constraint[AXES[axis]!];
    if (range === null) return [0, 0];
    return [range?.min ?? -Infinity, range?.max ?? Infinity];
  }

  /*
   * The frame grid a swing is scanned on, seconds: the display leg chain's
   * (`AutoMovieMotionHumanArmTrajectory.STEP`).
   */

  /*
   * How near a bound a fitted angle reads as pinned there, degrees: a tenth of
   * a degree, ten times the range table's own tolerance (`AutoMovieEngineRomTolerance`), so a
   * fit projected onto a bound is caught.
   */
  const EDGE: number = 10 * AutoMovieEngineRomTolerance;

  /*
   * A leg's bones, hip to toes.
   */
  const LEGS: Record<AutoMovieHumanSide, readonly ILegBone[]> = {
    left: [
      {
        bone: "leftUpperLeg",
        index: AutoMovieEngineBoneIndex.leftUpperLeg,
        pinned: true,
        knee: false,
        foot: false,
      },
      {
        bone: "leftLowerLeg",
        index: AutoMovieEngineBoneIndex.leftLowerLeg,
        pinned: true,
        knee: true,
        foot: false,
      },
      {
        bone: "leftFoot",
        index: AutoMovieEngineBoneIndex.leftFoot,
        pinned: false,
        knee: false,
        foot: true,
      },
      {
        bone: "leftToes",
        index: AutoMovieEngineBoneIndex.leftToes,
        pinned: false,
        knee: false,
        foot: false,
      },
    ],
    right: [
      {
        bone: "rightUpperLeg",
        index: AutoMovieEngineBoneIndex.rightUpperLeg,
        pinned: true,
        knee: false,
        foot: false,
      },
      {
        bone: "rightLowerLeg",
        index: AutoMovieEngineBoneIndex.rightLowerLeg,
        pinned: true,
        knee: true,
        foot: false,
      },
      {
        bone: "rightFoot",
        index: AutoMovieEngineBoneIndex.rightFoot,
        pinned: false,
        knee: false,
        foot: true,
      },
      {
        bone: "rightToes",
        index: AutoMovieEngineBoneIndex.rightToes,
        pinned: false,
        knee: false,
        foot: false,
      },
    ],
  };

  /*
   * Each side's leg bones by the bone's index in the rig: the stage that
   * declares the leg tells which bone is a leg's, so no list is searched.
   */
  const LEG_AT: Record<
    AutoMovieHumanSide,
    readonly (ILegBone | undefined)[]
  > = { left: legAt(LEGS.left), right: legAt(LEGS.right) };

  /*
   * One leg bone: its name and index, whether the hips or knee pin it, whether
   * it is the knee or the foot.
   */
  interface ILegBone {
    bone: AutoMovieHumanoidBone;
    index: number;
    pinned: boolean;
    knee: boolean;
    foot: boolean;
  }

  /*
   * A side's leg field: the limbs holding only the leg's goal, and the seeds
   * without the leg's.
   */
  interface ILegField {
    only: (
      limbs: IAutoMovieMotionHumanPosture["limbs"],
    ) => IAutoMovieMotionHumanPosture["limbs"];
    unseed: (seeds: Fitted) => Fitted;
  }

  /*
   * The reader of a side's leg field.
   */
  function prepareLegField(side: AutoMovieHumanSide): ILegField {
    return side === "left"
      ? {
          only: (limbs) => ({ leftLeg: limbs.leftLeg }),
          unseed: (seeds) =>
            seeds === undefined ? undefined : { ...seeds, leftLeg: undefined },
        }
      : {
          only: (limbs) => ({ rightLeg: limbs.rightLeg }),
          unseed: (seeds) =>
            seeds === undefined ? undefined : { ...seeds, rightLeg: undefined },
        };
  }

  /*
   * A leg's bones laid out by their index in the rig.
   */
  function legAt(list: readonly ILegBone[]): (ILegBone | undefined)[] {
    const at: (ILegBone | undefined)[] = [];
    for (const leg of list) at[leg.index] = leg;
    return at;
  }

  /*
   * The clinical axes in a joint record's order.
   */
  const AXES: readonly ["flexion", "abduction", "twist"] = [
    "flexion",
    "abduction",
    "twist",
  ];
}

/*
 * The alternatives of `AtAngleAxis`'s site.
 */
type AtAngleAxis = 0 | 1 | 2;

/*
 * The fits a swing's frame continues: each limb's seed at the frame fitted
 * before it; none before the first.
 */
type Fitted =
  | IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"]
  | undefined;
