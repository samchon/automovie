import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLunge,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { StrikingLegGoals } from "../../striking/internal/StrikingLegGoals";
import { StrikingTarget } from "../../striking/internal/StrikingTarget";
import { HumanLungePivot } from "./HumanLungePivot";
import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";

/*
 * The lunging handler's stance: the horse's bearing from the circle's centre,
 * read on a grid of half swings and unwrapped from the entry's heading, the
 * pivot steps planned on it (`HumanLungePivot`), and the posture at a second,
 * the pelvis turning to the live bearing over `transition` and the feet
 * pivoting round the centre on the schedule, each lifted on a half-sine of
 * `LIFT` of stature while it swings and reached through the stance's leg goals
 * (`StrikingStance.legs`).
 * Parameter context: The lunge's context.
 * Parameter support: The horse's reader.
 * Parameter seconds: The lunge's length, seconds.
 * Parameter transition: The take-up and let-go interval, seconds.
 * Returns: The centre, the pivot schedule and the stance by action second.
 */
export function prepareHumanLungeStance(
  context: Context,
  support: IAutoMovieMotionHumanPropReader,
  duration: number,
  transition: number,
): HumanLungeStance.IStance {
  const body: Context["body"] = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
    StrikingTarget.feet(context.entry);
  const centre: IAutoMovieVector3 = {
    ...AutoMovieEngineVector3.prepareLerp(
      feet.left.ankle,
      feet.right.ankle,
    )(0.5),
    y: 0,
  };
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)(HUMAN_POSTURE_KNEE);

  // The horse's bearing from the centre, read on a grid of half swings and unwrapped from the entry's heading.
  const swing: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "step.period",
  }).value;
  const dt: number = swing / 2;
  function raw(frame: IAutoMovieRigidTransform): number {
    return (
      (Math.atan2(frame.position.x - centre.x, frame.position.z - centre.z) *
        180) /
      Math.PI
    );
  }
  function unwrap(angle: number, near: number): number {
    return angle + 360 * Math.round((near - angle) / 360);
  }
  const times: readonly number[] =
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(0, duration, 1 / dt);
  const grid: number[] = [];
  for (const time of times)
    grid.push(
      unwrap(raw(support.frame(context.offset + time)), grid.at(-1) ?? entry.yaw),
    );
  const spans: readonly number[] = times.slice(1).map(
    (time, i) => time - times[i]!,
  );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(times.length, (i) => times[i]!);
  function bearing(t: number): number {
    if (t >= duration) return grid.at(-1)!;
    const k: number = Math.max(0, after(t) - 1);
    const u: number = (t - times[k]!) / spans[k]!;
    return grid[k]! + (grid[k + 1]! - grid[k]!) * u;
  }
  const schedule: HumanLungePivot.ISchedule = HumanLungePivot.plan(
    bearing,
    duration,
    entry.yaw,
    swing,
    dt,
  );

  const lift: number = LIFT * body.measure.stature;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...entry.joints,
  };
  // Each foot's own turning round the centre, its ankle's place from the
  // centre, and the entry root's from it, which no second changes.
  const feetAt: Record<
    AutoMovieHumanSide,
    (t: number) => HumanLungePivot.IFoot
  > = {
    left: HumanLungePivot.prepareFoot(schedule, "left"),
    right: HumanLungePivot.prepareFoot(schedule, "right"),
  };
  const around: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: AutoMovieEngineVector3.subtract(feet.left.ankle, centre),
    right: AutoMovieEngineVector3.subtract(feet.right.ankle, centre),
  };
  const rooted: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    entry.root,
    centre,
  );
  // One foot placed at a second, and whether it stands.
  function place(
    side: AutoMovieHumanSide,
    t: number,
  ): { placement: IAutoMovieMotionHumanFoot.IPlacement; down: boolean } {
    const foot: HumanLungePivot.IFoot = feetAt[side](t);
    const turn: IAutoMovieQuaternion = turnAbout(
      foot.heading - schedule.heading,
    );
    return {
      placement: {
        ankle: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            centre,
            AutoMovieEngineQuaternion.rotateVector(turn, around[side]),
          ),
          {
            x: 0,
            y:
              foot.swing === undefined
                ? 0
                : lift * Math.sin(Math.PI * foot.swing),
            z: 0,
          },
        ),
        rotation: AutoMovieEngineQuaternion.multiply(turn, feet[side].rotation),
      },
      down: foot.swing === undefined,
    };
  }
  // The stance: the pelvis on the live bearing, the feet on the schedule.
  function stance(
    t: number,
    horse: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanPosture {
    const facing: number =
      entry.yaw +
      share(Math.min(1, t / transition)) *
        (unwrap(raw(horse), bearing(t)) - entry.yaw);
    const left = place("left", t);
    const right = place("right", t);
    const placed: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = { left: left.placement, right: right.placement };
    const down: Record<AutoMovieHumanSide, boolean> = {
      left: left.down,
      right: right.down,
    };
    const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      centre,
      AutoMovieEngineQuaternion.rotateVector(
        turnAbout(facing - entry.yaw),
        rooted,
      ),
    );
    return lower({
      root: { ...root, y: entry.root.y },
      yaw: facing,
      pitch: entry.pitch,
      roll: entry.roll,
      joints: { ...joints },
      limbs: StrikingLegGoals.prepare(body, placed, down)(),
    });
  }
  return { centre, schedule, at: stance };
}

/*
 * The records of HumanLungeStance.
 */
export namespace HumanLungeStance {
  /*
   * The lunging handler's stance, prepared once per lunge.
   */
  export interface IStance {
    /*
     * The circle's centre between the entry's feet, on the ground, world
     * metres.
     */
    centre: IAutoMovieVector3;

    /*
     * The pivot steps planned on the horse's bearing.
     */
    schedule: HumanLungePivot.ISchedule;

    /*
     * The stance at an action second.
     */
    at: (
      t: number,
      horse: IAutoMovieRigidTransform,
    ) => IAutoMovieMotionHumanPosture;
  }
}

/*
 * Up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The turn about up by degrees.
 */
const turnAbout: (angle: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle(UP);

/*
 * A swinging foot's peak lift, a share of stature: the step law's.
 */
const LIFT: number = 0.015;

/*
 * The lunge's context.
 */
type Context = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLunge>;
