import {
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareFitHumanFixedWrist } from "../hand-kinematics/prepareFitHumanFixedWrist";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanOutgoingTrackSecond } from "../prepared-track-sampling/humanOutgoingTrackSecond";
import { admitHumanMeasuredReach as admittedReach } from "../reach-placement/admitHumanMeasuredReach";
import { humanReachTrajectoryLive } from "../reach-placement/humanReachTrajectoryLive";
import { humanReachTrajectoryPartner } from "../reach-placement/humanReachTrajectoryPartner";
import { observeHumanReach } from "../reach-placement/observeHumanReach";
import { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { prepareFixedHumanReachLower } from "../reach-placement/prepareFixedHumanReachLower";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { humanTracePlace } from "../trace-placement/humanTracePlace";
import type { IHumanTrunkCrouchRoom } from "../trunk-crouch/IHumanTrunkCrouchRoom";
import { prepareHumanTrunkCrouchRoom } from "../trunk-crouch/prepareHumanTrunkCrouchRoom";
import { prepareHumanTrunkPoseFooting } from "../trunk-pose/prepareHumanTrunkPoseFooting";
import { prepareHumanTrunkReachLower } from "../trunk-pose/prepareHumanTrunkReachLower";
import type { IClimb } from "./IClimb";
import type { IGap } from "./IGap";
import type { IReachMiss } from "./IReachMiss";
import type { IRecruit } from "./IRecruit";
import type { ITraced } from "./ITraced";
import type { ITrajectory } from "./ITrajectory";
import { mm } from "./mm";
import { pointsOf } from "./pointsOf";
import { prepareReachComposed } from "./prepareReachComposed";
import { prepareReachPitchedLower } from "./prepareReachPitchedLower";
import { prepareReachRetreatedLower } from "./prepareReachRetreatedLower";
import { prepareRising } from "./prepareRising";
import { prepareTurning } from "./prepareTurning";
import { withParts } from "./withParts";

/**
 * The recourse of every goal, trace and between-stroke stage beyond the arm's
 * reach within its margin at its arrival on the displayed body beneath,
 * climbing the ladder in order. A goal whose wrist the arm's trajectory
 * emits where the composed posture shows the hand, turned as it is there
 * (`prepareReachComposed`), climbs none. Of the rungs, a lean is listed for the
 * trunk's one lean of the arm's goals (`AutoMovieMotionHumanTrunk.within`), from the stage's reach to the upright instant (the arm's return,
 * or the action's end), held to the action's end at the need read at the
 * arrival for a last stage the arm stays on; a lowering is the least upright crouch
 * (`AutoMovieMotionHumanTrunk.crouch`) that sinks the shoulder within reach,
 * if the planted flat feet let the hips sink that far
 * (`prepareHumanTrunkCrouchRoom`); otherwise the least upright crouch that
 * reaches it with the hips retreated as the crouch retreats them past the
 * ankles' range (`prepareReachRetreatedLower`), and failing that, for a
 * ladder that also names a lean, that crouch with the least trunk inclination
 * that lets it fit there (`prepareReachPitchedLower`), recruited once for the
 * act in place of the lean, which serves the goal when no inclination fits;
 * a goal or between-stroke a recruited lowering must also serve joins it only
 * where one retreated crouch, held from the first goal it serves through the
 * latest, keeps every goal it serves within reach on its displayed posture,
 * the targets read again there; a lowering serves no goal read at or after
 * the upright instant, where the body has risen;
 * a turn the least turn of the trunk about the vertical
 * (`AutoMovieMotionHumanTrunk.turn`) that swings it within reach; a rise the
 * least heel rise onto both balls (`AutoMovieMotionHumanFoot.rock`) that
 * lifts it within reach, held from the goal's arrival to its leave; each
 * recruited once for the act, as far as its farthest goal needs. A step is
 * the base's one adjustment step toward the goal's stance
 * (`AutoMovieMotionHumanStep.stance`, walked by
 * `AutoMovieMotionHumanStep.toward`) within the approach, taken once. A rung that
 * cannot close the gap where the target lies (a lowering for a target above
 * the shoulder, too far out or deeper than the legs allow, a turn beyond the
 * trunk's twist, a rise for a target below the shoulder) is passed; a ladder
 * with no rung left refuses the goal, naming the crouch a passed lowering
 * would have needed.
 */
export function recourse(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<string>,
  trajectory: ITrajectory,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieResult<readonly IAutoMovieMotionHumanPreparedPart[], IAutoMovieMotionError, null> {
  /** One endpoint of a between-stroke stage. */
  interface IStrokeEndpoint {
    /** Which endpoint of the stroke the goal names. */
    axis: "from" | "to";

    /** The endpoint's effector goal. */
    goal: IAutoMovieMotionHumanEffectorGoal;
  }

  /**
   * A between-stroke endpoint that lies beyond the arm's standing reach at the
   * stroke's arrival, with the reach gap there.
   */
  interface IStrokeMiss extends IReachMiss {
    /** Which endpoint of the stroke missed reach. */
    axis: "from" | "to";

    /** The endpoint's distance from the shoulder, metres. */
    distance: number;

    /** Whether the endpoint targets the performer's own body. */
    own: boolean;
  }

  /** A lowering passed because the planted feet do not let the hips sink as far. */
  interface IShallow {
    /** The drop the lowering needed, metres. */
    needed: number;

    /** How far the planted feet let the hips sink, and which joint stops them. */
    room: IHumanTrunkCrouchRoom;
  }
  const arm: IAutoMovieMotionHumanReach.Limb =
    props.side === "left" ? "leftArm" : "rightArm";
  const upright: number =
    props.upright === undefined
      ? (trajectory.end ?? props.phases.end)
      : props.phases.time(props.upright);
  if (props.upright !== undefined && upright < trajectory.relax)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "upright",
      value: props.upright,
      reason: `the body is upright at ${upright} s, before the arm leaves its last goal at ${trajectory.relax} s`,
      fix: "name an upright instant at or after the last stage's leave",
    });
  // What every stage of the act climbs: the rungs an act states, or the
  // defaults'.
  const stated: boolean = props.recourse !== undefined;
  const valued: IAutoMovieMotionHumanDefault.IValued | undefined = stated
    ? undefined
    : AutoMovieMotionHumanDefaults.value(context, { key: "reach.recourse" });
  const ladder: readonly IAutoMovieMotionHumanDefault.Recourse[] =
    props.recourse ??
    (Array.isArray(valued?.value)
      ? (valued.value as readonly IAutoMovieMotionHumanDefault.Recourse[])
      : []);
  const leanable: boolean = ladder.some(
    (rung: IAutoMovieMotionHumanDefault.Recourse): boolean => rung === "lean",
  );
  const uprightName: string = props.upright ?? props.back ?? "end";
  const beneath: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation(context);
  function frameAt(target: IAutoMovieMotionFrameTarget, posture: IAutoMovieMotionHumanPosture, time: number): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
    const read: ReturnType<typeof frameAt> =
      prepareHumanFrame(context, target)((): IAutoMovieMotionHumanPosture => posture).at(
        time,
      );
    if (read.success) warnings.push(...(read.warnings ?? []));
    return read;
  }
  const check: ReturnType<typeof prepareCheckHumanReach> =
    prepareCheckHumanReach(context.body, arm);
  const fixing: boolean = props.stages.some(
    (stage: IAutoMovieMotionHumanReach.IStage<string>): boolean =>
      stage.type === "goal" && stage.fixedWrist === true,
  );
  const fixedFit: ReturnType<typeof prepareFitHumanFixedWrist> | undefined = fixing
    ? prepareFitHumanFixedWrist(context.body, props.side)
    : undefined;
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> | undefined = fixing
    ? prepareAssembleHumanPosture(context.body)
    : undefined;
  const lowerFixed: ReturnType<typeof prepareFixedHumanReachLower> | undefined =
    fixedFit !== undefined && ladder.includes("lower")
      ? prepareFixedHumanReachLower(context, props.side, fixedFit)
      : undefined;
  // The lowering with an inclined trunk, offered only where the ladder
  // authorizes both a lowering and a lean.
  const pitchedOf: ReturnType<typeof prepareReachPitchedLower> | undefined =
    leanable && ladder.includes("lower")
      ? prepareReachPitchedLower(context, props.side)
      : undefined;
  // The upright lowering with the hips retreated as its crouch retreats them,
  // prepared once for a ladder that names a lowering.
  const retreatedOf: ReturnType<typeof prepareReachRetreatedLower> | undefined =
    ladder.includes("lower")
      ? prepareReachRetreatedLower(context, props.side)
      : undefined;
  // Whether the arm's emitted wrist at a goal beyond its margin is the hand a
  // composed posture shows, prepared when a goal first lies beyond the margin.
  let composedOf: ReturnType<typeof prepareReachComposed> | undefined;
  function composed(): ReturnType<typeof prepareReachComposed> {
    return (composedOf ??= prepareReachComposed(context, props.side));
  }
  const rising: (gap: IGap) => number | null = prepareRising(context);
  const turning: (gap: IGap) => number | null = prepareTurning(context);
  // How far the upright crouch of a lowering may sink the hips over a
  // posture's planted feet, prepared when a lower rung first needs it.
  let crouchRoom:
    | ((posture: IAutoMovieMotionHumanPosture) => IHumanTrunkCrouchRoom | undefined)
    | undefined;
  function roomBelow(
    posture: IAutoMovieMotionHumanPosture,
  ): IHumanTrunkCrouchRoom | undefined {
    if (crouchRoom === undefined) {
      const footing: ReturnType<typeof prepareHumanTrunkPoseFooting> =
        prepareHumanTrunkPoseFooting(context.body);
      const room: ReturnType<typeof prepareHumanTrunkCrouchRoom> =
        prepareHumanTrunkCrouchRoom(context.body, ["left", "right"]);
      crouchRoom = (
        at: IAutoMovieMotionHumanPosture,
      ): IHumanTrunkCrouchRoom | undefined => room(at, footing(at));
    }
    return crouchRoom(posture);
  }
  function shallowly(shallow: IShallow | undefined): string {
    return shallow === undefined
      ? ""
      : `; a crouch would sink the hips ${mm(shallow.needed)} mm, past the ${mm(Math.max(0, shallow.room.drop))} mm the planted ${shallow.room.side} ${shallow.room.joint} allows over the flat feet`;
  }
  function climbed(so: IClimb): IClimb {
    return { ...so, climbed: true };
  }
  // The trunk has one owner per act, so each rung recruits it once: as deep
  // and as far as its farthest goal needs, from the first goal it serves to
  // the upright instant.
  function recruit(
    known: IRecruit | undefined,
    amount: number,
    from: string,
    opening: number,
    arrival: number,
    leave: number,
  ): IRecruit {
    if (known === undefined)
      return {
        amount,
        from,
        rise: arrival - opening,
        fall: Math.max(0, upright - Math.max(leave, arrival)),
      };
    return Math.abs(amount) > Math.abs(known.amount)
      ? { ...known, amount }
      : known;
  }
  // A goal's target read on a posture at a second, its offset included; a
  // lowering's check reads it again on the posture the lowering displays.
  function locate(
    goal: IAutoMovieMotionHumanEffectorGoal,
    posture: IAutoMovieMotionHumanPosture,
    time: number,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    const read: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> =
      prepareHumanFrame(context, goal.target)((): IAutoMovieMotionHumanPosture => posture).at(
        time,
      );
    if (!read.success) return read;
    return {
      success: true,
      value:
        goal.offset === undefined
          ? read.value.position
          : AutoMovieCoreRigidTransform.preparePoint(read.value)(goal.offset.position),
    };
  }
  // The lowering rung of a goal or a between-stroke whose misses `misses`
  // are, with `drop` the upright crouch that brings them within reach where
  // the planted feet let the hips sink that far straight down, and `shallow`
  // what stopped it where they do not. A lowering holds over [its first
  // goal, the upright instant): a miss read at or after that instant stands
  // on the risen body, so no lowering serves it and the rung passes, the
  // lowering already recruited and its fall left as they are. The first
  // lowering that fits straight down is recruited as it is. Otherwise every
  // goal the lowering already
  // serves is read again with these on one crouch, from the first goal it
  // serves to the upright instant and held through the latest: the least
  // upright crouch, its hips retreated as far as the crouch retreats them
  // (`prepareReachRetreatedLower`), whose displayed posture keeps every goal
  // within the arm; failing that, for a first lowering a ladder that names a
  // lean also offers, the inclined crouch (`prepareReachPitchedLower`). None,
  // or a lowering that already took another form, passes the rung, and the
  // lowering already recruited stays as it is.
  function lowering(
    on: IClimb,
    so: IClimb,
    misses: readonly IReachMiss[],
    drop: number | null,
    shallow: IShallow | undefined,
    reachTime: number,
    leaveTime: number,
  ): IClimb | IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined {
    if (on.fixedLower !== undefined || on.pitchedLower !== undefined) return undefined;
    if (misses.some((miss: IReachMiss): boolean => miss.baseTime >= upright))
      return undefined;
    if (on.lower === undefined && drop !== null)
      return {
        ...on,
        lower: recruit(undefined, drop, so.openedName, so.opened, reachTime, leaveTime),
        lowered: misses,
      };
    if (drop === null && shallow === undefined) return undefined;
    const known: IRecruit | undefined = on.lower;
    // The crouch's fall is a duration before the upright instant, so the
    // shorter one holds it through the later goal.
    const late: number = Math.max(0, upright - Math.max(leaveTime, reachTime));
    const from: string = known?.from ?? so.openedName;
    const rise: number = known?.rise ?? reachTime - so.opened;
    const fall: number = Math.min(known?.fall ?? late, late);
    const span: Omit<
      IAutoMovieMotionHumanTrunk.ICrouch<string>,
      "back" | "depth" | "legs" | "pitch"
    > = { phases: props.phases, start: from, end: uprightName, rise, fall };
    const served: readonly IReachMiss[] = [...(on.lowered ?? []), ...misses];
    const retreated: ReturnType<NonNullable<typeof retreatedOf>> = retreatedOf!(
      span,
      served,
    );
    if (!retreated.success) return retreated;
    warnings.push(...(retreated.warnings ?? []));
    if (retreated.value !== undefined)
      return {
        ...on,
        lower: { amount: retreated.value, from, rise, fall },
        lowered: served,
      };
    if (known !== undefined || shallow === undefined || pitchedOf === undefined)
      return undefined;
    const pitched: ReturnType<NonNullable<typeof pitchedOf>> = pitchedOf(span, misses);
    if (!pitched.success) return pitched;
    warnings.push(...(pitched.warnings ?? []));
    return pitched.value === undefined
      ? undefined
      : {
          ...on,
          pitchedLower: { ...pitched.value, from, rise, fall },
        };
  }
  const warnings: IAutoMovieMotionError[] = [];
  const climb = props.stages.reduce<IClimb | IAutoMovieResult.IFailure<null, IAutoMovieMotionError>>(
    (
      so,
      stage: IAutoMovieMotionHumanReach.IStage<string>,
      i: number,
    ) => {
      if ("success" in so) return so;
      // A traced path's farthest point is offered to the act's lean over the
      // trace, as a goal's target is, so the whole path stays within reach.
      if (stage.type === "trace") {
        const trace: ITraced = trajectory.traces![so.traces]!;
        const passed: IClimb = {
          ...so,
          traces: so.traces + 1,
          opened: trace.end,
          openedName: stage.end,
        };
        if (!(stated && leanable)) {
          const observed: ReturnType<typeof beneath> = beneath(trace.start);
          if (!observed.success) return observed;
          warnings.push(...(observed.warnings ?? []));
          const posture: IAutoMovieMotionHumanPosture = observed.value;
          const located: ReturnType<typeof frameAt> = frameAt(trace.frame, posture, trace.start);
          if (!located.success) return located;
          const frame: IAutoMovieRigidTransform = located.value;
          const shoulder: IAutoMovieVector3 = check(posture, frame.position).root;
          const admitted: ReturnType<typeof admittedReach> = admittedReach(
            context,
            {
              limb: arm,
              side: props.side,
              effector: trace.effector,
              ...(leanable ? {} : { margin: { type: "share", share: 1 } }),
            },
            uses,
          );
          if (!admitted.success) return admitted;
          warnings.push(...(admitted.warnings ?? []));
          const reach: number = admitted.value;
          let missed: boolean = false;
          for (const [index, point] of trace.points.entries()) {
            const distance: number = AutoMovieCoreVector3.distance(
              shoulder,
              humanTracePlace(frame, point),
            );
            if (distance <= reach) continue;
            missed = true;
            if (leanable) break;
            const k: number = index % trace.count;
            return refuseHumanMotion({
              kind: "reach",
              axis: `stages[${trace.index}].path.points[${k}]`,
              value: distance,
              feasible: { kind: "range", minimum: 0, maximum: reach, unit: "m" },
              reason: `at ${trace.start} s, point ${k} lies ${mm(distance)} mm from the ${props.side} shoulder, beyond the arm's ${mm(reach)} mm`,
              fix: "move the path or the performer nearer, so every point is within the arm's reach at the path's smallest and largest drawn size",
            });
          }
          if (!missed) return passed;
        }
        const read: IClimb = stated ? passed : climbed(passed);
        // Every point of the path, at either size a pass can be drawn at,
        // is kept within reach by the one lean: a lean that brings the
        // farthest point in may carry another out.
        return {
          ...read,
          leans: [
            ...read.leans,
            ...pointsOf(trace).map(
              (
                goal: IAutoMovieMotionHumanEffectorGoal,
              ): IAutoMovieMotionHumanTrunk.IWithinLean => ({
                goal,
                side: props.side,
                start: so.opened,
                time: trace.start,
                holdEnd: trace.end,
                end: Math.max(upright, trace.end),
              }),
            ),
          ],
        };
      }
      if (stage.type === "stroke") {
        const reachTime: number = props.phases.time(stage.start);
        const leaveTime: number = props.phases.time(stage.end);
        const passed: IClimb = {
          ...so,
          opened: leaveTime,
          openedName: stage.end,
        };
        if (stage.stroke.type !== "between") return passed;
        const endpoints: readonly IStrokeEndpoint[] = [
          { axis: "from", goal: stage.stroke.from },
          { axis: "to", goal: stage.stroke.to },
        ];
        const leansOf = (): IAutoMovieMotionHumanTrunk.IWithinLean[] =>
          endpoints
            .filter(
              ({ goal }: IStrokeEndpoint): boolean =>
                !(
                  humanReachTrajectoryLive(context, goal.target) &&
                  humanReachTrajectoryPartner(context, goal.target) ===
                    undefined
                ),
            )
            .map(
              ({ goal }: IStrokeEndpoint): IAutoMovieMotionHumanTrunk.IWithinLean => ({
                goal,
                side: props.side,
                start: so.opened,
                time: reachTime,
                holdEnd: leaveTime,
                end: Math.max(upright, leaveTime),
              }),
            );
        if (stated && ladder[0] === "lean") {
          const offered: IAutoMovieMotionHumanTrunk.IWithinLean[] = leansOf();
          return offered.length === 0
            ? passed
            : { ...passed, leans: [...passed.leans, ...offered] };
        }
        const observed: ReturnType<typeof beneath> = (
          so.fixedLower === undefined
            ? beneath
            : prepareHumanBeneathObservation(withParts(context, [so.fixedLower]))
        )(reachTime);
        if (!observed.success) return observed;
        warnings.push(...(observed.warnings ?? []));
        const posture: IAutoMovieMotionHumanPosture = observed.value;
        const misses: IStrokeMiss[] = [];
        for (const { axis, goal } of endpoints) {
          const located: ReturnType<typeof frameAt> = frameAt(goal.target, posture, reachTime);
          if (!located.success) return located;
          const frame: IAutoMovieRigidTransform = located.value;
          const target: IAutoMovieVector3 =
            goal.offset === undefined
              ? frame.position
              : AutoMovieCoreRigidTransform.preparePoint(frame)(
                  goal.offset.position,
                );
          const { root: shoulder, distance }: IAutoMovieMotionHumanReach.ICheck =
            check(posture, target);
          const admitted: ReturnType<typeof admittedReach> = admittedReach(
            context,
            {
              limb: arm,
              side: props.side,
              effector: goal.effector,
              ...(goal.margin === undefined ? {} : { margin: goal.margin }),
            },
            uses,
          );
          if (!admitted.success) return admitted;
          warnings.push(...(admitted.warnings ?? []));
          const reach: number = admitted.value;
          if (distance > reach)
            misses.push({
              axis,
              baseTime: reachTime,
              posture,
              gap: { shoulder, target, reach, pivot: posture.root },
              locate: (
                lowered: IAutoMovieMotionHumanPosture,
              ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> =>
                locate(goal, lowered, reachTime),
              distance,
              own:
                humanReachTrajectoryLive(context, goal.target) &&
                humanReachTrajectoryPartner(context, goal.target) === undefined,
            });
        }
        if (misses.length === 0) return passed;
        const worst: IStrokeMiss = misses.reduce(
          (best: IStrokeMiss, next: IStrokeMiss): IStrokeMiss =>
            next.distance - next.gap.reach > best.distance - best.gap.reach
              ? next
              : best,
        );
        const own: boolean = misses.some(
          (miss: IStrokeMiss): boolean => miss.own,
        );
        const on: IClimb = own ? passed : climbed(passed);
        let shallow: IShallow | undefined;
        for (const rung of own ? [] : ladder) {
          if (rung === "lean")
            return {
              ...on,
              leans: [...on.leans, ...leansOf()],
            };
          if (rung === "lower") {
            let drop: number | null = 0;
            for (const { gap } of misses) {
              const needed: number | null =
                gap.target.y > gap.shoulder.y
                  ? null
                  : prepareHumanTrunkReachLower(gap.reach)(gap);
              if (needed === null) {
                drop = null;
                break;
              }
              drop = Math.max(drop, needed);
            }
            if (drop === null) continue;
            const room: IHumanTrunkCrouchRoom | undefined = roomBelow(posture);
            if (room !== undefined && drop > room.drop) {
              shallow = { needed: drop, room };
              drop = null;
            }
            const lowered: ReturnType<typeof lowering> = lowering(
              on,
              so,
              misses,
              drop,
              shallow,
              reachTime,
              leaveTime,
            );
            if (lowered === undefined) continue;
            return lowered;
          }
          if (rung === "turn") {
            let yaw: number | null = null;
            for (const { gap } of misses) {
              const needed: number | null = turning(gap);
              if (
                needed === null ||
                (yaw !== null && Math.sign(needed) !== Math.sign(yaw))
              ) {
                yaw = null;
                break;
              }
              if (yaw === null || Math.abs(needed) > Math.abs(yaw))
                yaw = needed;
            }
            if (yaw === null) continue;
            return {
              ...on,
              turn: recruit(
                on.turn,
                yaw,
                so.openedName,
                so.opened,
                reachTime,
                leaveTime,
              ),
            };
          }
          if (rung === "step") {
            if (on.stepped !== undefined) return on;
            const placed = AutoMovieMotionHumanStep.stance(context, {
                goals: endpoints.map(
                  ({ goal }: IStrokeEndpoint): IAutoMovieMotionHumanEffectorGoal =>
                    goal,
                ),
                candidates: ["stay", "step"],
              });
            if (!placed.success) return placed;
            warnings.push(...(placed.warnings ?? []));
            const stance: IAutoMovieMotionHumanStep.IStance = placed.value;
            if (stance.candidate === "stay") continue;
            return {
              ...on,
              stepped: {
                root: stance.root,
                from: so.openedName,
                to: stage.start,
              },
            };
          }
          // A rise onto the toes only lifts the shoulder.
          if (rung === "rise") {
            let angle: number | null = 0;
            for (const { gap } of misses) {
              const needed: number | null =
                gap.target.y > gap.shoulder.y ? rising(gap) : null;
              if (needed === null) {
                angle = null;
                break;
              }
              angle = Math.max(angle, needed);
            }
            if (angle === null) continue;
            return {
              ...on,
              risen:
                on.risen === undefined
                  ? {
                      angle,
                      from: so.openedName,
                      peak: stage.start,
                      until: stage.end,
                    }
                  : {
                      ...on.risen,
                      angle: Math.max(on.risen.angle, angle),
                      until: stage.end,
                    },
            };
          }
        }
        return refuseHumanMotion({
          kind: "reach",
          axis: `stages[${i}].stroke.${worst.axis}.target`,
          value: worst.distance,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: worst.gap.reach,
            unit: "m",
          },
          reason: `at ${reachTime} s the ${props.side} arm reaches ${mm(worst.gap.reach)} mm from the displayed shoulder within its margin, and the target lies ${mm(worst.distance)} mm away with no recourse left to close the gap${shallowly(shallow)}`,
          fix: "bring the target nearer, widen the margin, or add a rung such as lean to the recourse",
        });
      }
      if (stage.type !== "goal") return so;
      const reachTime: number = props.phases.time(stage.start);
      const leaveTime: number =
        stage.end === undefined ? reachTime : props.phases.time(stage.end);
      // A last stage the arm stays on holds its goal to the action's end
      // (`trajectory.relax`), so the lean serving it holds as long. Its need is
      // read at the arrival alone and kept, as a hold whose base and goal are
      // fixed keeps its pose (`IWithinLean.readEnd`).
      const kept: boolean =
        stage.end === undefined &&
        i === props.stages.length - 1 &&
        trajectory.end === undefined;
      const goal: IAutoMovieMotionHumanReachGoalStage<string>["goal"] =
        stage.goal;
      const leaning: IAutoMovieMotionHumanTrunk.IWithinLean = {
        goal,
        side: props.side,
        start: so.opened,
        time: reachTime,
        holdEnd: kept ? trajectory.relax : Math.max(reachTime, leaveTime),
        ...(kept ? { readEnd: reachTime } : {}),
        end: Math.max(upright, kept ? trajectory.relax : leaveTime),
      };
      const passed: IClimb = {
        ...so,
        opened: leaveTime,
        openedName: stage.end ?? stage.start,
      };
      // The first zero-length held key at the action start has already been
      // verified to match the entered wrist pose (`stages.ts`). Do not refuse
      // the arm's own entry extension against the reach margin.
      if (
        i === 0 &&
        reachTime === trajectory.start &&
        leaveTime === trajectory.start &&
        goal.effector.type === "held" &&
        (goal.setback ?? 0) === 0
      )
        return passed;
      const own: boolean =
        humanReachTrajectoryLive(context, goal.target) &&
        humanReachTrajectoryPartner(context, goal.target) === undefined;
      if (!own && stated && ladder[0] === "lean")
        return { ...passed, leans: [...passed.leans, leaning] };
      // A fixed touch lies at a wrist with an assigned turn. Its grip offset
      // extends the limb only in the direction that turn gives it.
      const fixedWrist: boolean = stage.fixedWrist === true;
      const sampleTimes: readonly number[] =
        goal.track === "live" && leaveTime > reachTime
          ? [reachTime, (reachTime + leaveTime) / 2, leaveTime]
          : fixedWrist && goal.effector.type === "held" && leaveTime > reachTime
            ? [reachTime, leaveTime]
            : [reachTime];
      const goalMisses: (IReachMiss & {
        time: number;
        distance: number;
        fixed: IAutoMovieHumanLimbGoal | undefined;
      })[] = [];
      for (const sampleTime of sampleTimes) {
        const baseTime: number = fixedWrist
          ? humanOutgoingTrackSecond(sampleTime, props.phases.end)
          : sampleTime;
        const observed: ReturnType<typeof beneath> = (
          so.fixedLower === undefined
            ? beneath
            : prepareHumanBeneathObservation(withParts(context, [so.fixedLower]))
        )(baseTime);
        if (!observed.success) return observed;
        warnings.push(...(observed.warnings ?? []));
        const posture: IAutoMovieMotionHumanPosture = observed.value;
        const liveGripWrist: boolean =
          !fixedWrist &&
          goal.track === "live" &&
          leaveTime > reachTime &&
          goal.effector.type === "hand" &&
          goal.effector.surface === "grip";
        const wrist: ReturnType<typeof observeHumanReach<IAutoMovieHumanLimbGoal>> | undefined =
          fixedWrist || liveGripWrist
            ? observeHumanReach(trajectory.read, posture, sampleTime)
            : undefined;
        if (wrist !== undefined && !wrist.success) return wrist;
        warnings.push(...(wrist?.warnings ?? []));
        const fixed: IAutoMovieHumanLimbGoal | undefined = fixedWrist
          ? wrist?.value
          : undefined;
        const measuredWrist: IAutoMovieHumanLimbGoal | undefined = wrist?.value;
        let target: IAutoMovieVector3;
        if (measuredWrist !== undefined) target = measuredWrist.point;
        else {
          const located: ReturnType<typeof frameAt> = frameAt(goal.target, posture, sampleTime);
          if (!located.success) return located;
          const frame: IAutoMovieRigidTransform = located.value;
          target =
            goal.offset === undefined
              ? frame.position
              : AutoMovieCoreRigidTransform.preparePoint(frame)(
                  goal.offset.position,
                );
        }
        const { root: shoulder, distance }: IAutoMovieMotionHumanReach.ICheck =
          check(posture, target);
        const admitted: ReturnType<typeof admittedReach> = admittedReach(
          context,
          {
            limb: arm,
            side: props.side,
            effector:
              measuredWrist !== undefined
                ? { type: "hand", side: props.side, surface: "wrist" }
                : goal.effector,
            ...(goal.margin === undefined ? {} : { margin: goal.margin }),
          },
          uses,
        );
        if (!admitted.success) return admitted;
        warnings.push(...(admitted.warnings ?? []));
        const reach: number = admitted.value;
        if (distance <= reach) {
          if (fixed === undefined) continue;
          const tested: ReturnType<NonNullable<typeof fixedFit>> = fixedFit!(
            so.fixedLower === undefined && !context.beneath?.length
              ? context.entry.pose
              : assemble!(posture).pose,
            fixed,
            trajectory.placedAt?.(baseTime) ?? [],
            context.offset + sampleTime,
          );
          if (!tested.success) return tested;
          warnings.push(...(tested.warnings ?? []));
          if (tested.value.held) continue;
        } else if (measuredWrist === undefined) {
          // The trajectory's own wrist there, read to judge, not to place.
          const emitted: ReturnType<typeof observeHumanReach<IAutoMovieHumanLimbGoal>> =
            observeHumanReach(trajectory.read, posture, sampleTime);
          if (!emitted.success) return emitted;
          if (composed()(goal, posture, emitted.value)) continue;
        }
        goalMisses.push({
          time: sampleTime,
          baseTime,
          posture,
          gap: { shoulder, target, reach, pivot: posture.root },
          // A measured wrist stays where the trajectory measured it.
          ...(measuredWrist === undefined
            ? {
                locate: (
                  lowered: IAutoMovieMotionHumanPosture,
                ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> =>
                  locate(goal, lowered, sampleTime),
              }
            : {}),
          distance,
          fixed,
        });
      }
      if (goalMisses.length === 0) return passed;
      const worst = goalMisses.reduce((best, next) =>
        next.distance - next.gap.reach > best.distance - best.gap.reach
          ? next
          : best,
      );
      const on: IClimb = own ? passed : climbed(passed);
      let shallow: IShallow | undefined;
      for (const rung of own ? [] : ladder) {
        if (rung === "lean")
          return {
            ...on,
            leans: [...on.leans, leaning],
          };
        if (rung === "lower") {
          if (on.fixedLower !== undefined || on.pitchedLower !== undefined) continue;
          if (worst.fixed !== undefined) {
            const part: ReturnType<ReturnType<typeof prepareFixedHumanReachLower>> = lowerFixed!(
              {
                phases: props.phases,
                start: so.openedName,
                end: uprightName,
                rise: reachTime - so.opened,
                fall: Math.max(0, upright - Math.max(leaveTime, reachTime)),
              },
              worst.time,
              worst.baseTime,
              worst.gap.reach,
              trajectory.read,
              own ? undefined : worst.fixed.point,
              trajectory.placedAt?.(worst.baseTime) ?? [],
            );
            if (!part.success) return part;
            warnings.push(...(part.warnings ?? []));
            if (part.value !== undefined)
              return { ...on, lower: undefined, fixedLower: part.value };
            continue;
          }
          let drop: number | null = 0;
          for (const miss of goalMisses) {
            const needed: number | null =
              miss.gap.target.y > miss.gap.shoulder.y
                ? null
                : prepareHumanTrunkReachLower(miss.gap.reach)(miss.gap);
            if (needed === null) {
              drop = null;
              break;
            }
            const room: IHumanTrunkCrouchRoom | undefined = roomBelow(miss.posture);
            if (room !== undefined && needed > room.drop) {
              shallow = { needed, room };
              drop = null;
              break;
            }
            drop = Math.max(drop, needed);
          }
          const lowered: ReturnType<typeof lowering> = lowering(
            on,
            so,
            goalMisses,
            drop,
            shallow,
            reachTime,
            leaveTime,
          );
          if (lowered === undefined) continue;
          return lowered;
        }
        if (rung === "turn") {
          let yaw: number | null = null;
          for (const miss of goalMisses) {
            const needed: number | null = turning(miss.gap);
            if (
              needed === null ||
              (yaw !== null && Math.sign(needed) !== Math.sign(yaw))
            ) {
              yaw = null;
              break;
            }
            if (yaw === null || Math.abs(needed) > Math.abs(yaw)) yaw = needed;
          }
          if (yaw === null) continue;
          return {
            ...on,
            turn: recruit(
              on.turn,
              yaw,
              so.openedName,
              so.opened,
              reachTime,
              leaveTime,
            ),
          };
        }
        if (rung === "step") {
          if (on.stepped !== undefined) return on;
          const placed = AutoMovieMotionHumanStep.stance(context, {
              goals: [stage.goal],
              candidates: ["stay", "step"],
            });
          if (!placed.success) return placed;
          warnings.push(...(placed.warnings ?? []));
          const stance: IAutoMovieMotionHumanStep.IStance = placed.value;
          if (stance.candidate === "stay") continue;
          return {
            ...on,
            stepped: { root: stance.root, from: so.openedName, to: stage.start },
          };
        }
        // A rise onto the toes only lifts the shoulder.
        if (rung === "rise") {
          let angle: number | null = 0;
          for (const miss of goalMisses) {
            const needed: number | null =
              miss.gap.target.y > miss.gap.shoulder.y ? rising(miss.gap) : null;
            if (needed === null) {
              angle = null;
              break;
            }
            angle = Math.max(angle, needed);
          }
          if (angle === null) continue;
          return {
            ...on,
            risen:
              on.risen === undefined
                ? {
                    angle,
                    from: so.openedName,
                    peak: stage.start,
                    until: stage.end ?? stage.start,
                  }
                : { ...on.risen, angle: Math.max(on.risen.angle, angle) },
          };
        }
      }
      const attitude: boolean = worst.fixed !== undefined && worst.distance <= worst.gap.reach;
      return refuseHumanMotion({
        kind: "reach",
        axis: `stages[${i}].goal.target`,
        value: attitude ? undefined : worst.distance,
        feasible: attitude
          ? null
          : { kind: "range", minimum: 0, maximum: worst.gap.reach, unit: "m" },
        reason: attitude
          ? `at ${worst.time} s no available recourse places the ${props.side} wrist at the fixed contact's attitude`
          : `at ${worst.time} s the ${props.side} arm reaches ${mm(worst.gap.reach)} mm from the displayed shoulder within its margin, and the target lies ${mm(worst.distance)} mm away with no recourse left to close the gap${shallowly(shallow)}`,
        fix: attitude
          ? "allow a supporting body adjustment or choose another contact"
          : "bring the target nearer, widen the margin, or add a rung such as lean to the recourse",
      });
    },
    {
      opened: trajectory.start,
      openedName: props.start ?? "start",
      traces: 0,
      climbed: false,
      leans: [],
    },
  );
  if ("success" in climb) return withContactWarnings(climb, { warnings });
  const parts: IAutoMovieMotionHumanPreparedPart[] = [];
  function place(result: IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined {
    warnings.push(...(result.warnings ?? []));
    if (!result.success) return { ...result, ...(warnings.length === 0 ? {} : { warnings }) };
    parts.push(result.value);
    return undefined;
  }
  const { lower, pitchedLower, fixedLower, turn, risen, stepped } = climb;
  if (fixedLower !== undefined) parts.push(fixedLower);
  else if (pitchedLower !== undefined) {
    const refusal: ReturnType<typeof place> = place(
      AutoMovieMotionHumanTrunk.crouch(context, {
        phases: props.phases,
        start: pitchedLower.from,
        end: uprightName,
        rise: pitchedLower.rise,
        fall: pitchedLower.fall,
        depth: pitchedLower.drop,
        pitch: pitchedLower.pitch,
      }),
    );
    if (refusal !== undefined) return refusal;
  } else if (lower !== undefined) {
    const refusal: ReturnType<typeof place> = place(
      AutoMovieMotionHumanTrunk.crouch(context, {
        phases: props.phases,
        start: lower.from,
        end: uprightName,
        rise: lower.rise,
        fall: lower.fall,
        depth: lower.amount,
        pitch: 0,
      }),
    );
    if (refusal !== undefined) return refusal;
  }
  if (turn !== undefined) {
    const refusal: ReturnType<typeof place> = place(
      AutoMovieMotionHumanTrunk.turn(context, {
        phases: props.phases,
        start: turn.from,
        end: uprightName,
        rise: turn.rise,
        fall: turn.fall,
        by: { type: "yaw", degrees: turn.amount },
      }),
    );
    if (refusal !== undefined) return refusal;
  }
  if (risen !== undefined)
    for (const foot of ["left", "right"] as const) {
      const refusal: ReturnType<typeof place> = place(
        AutoMovieMotionHumanFoot.rock(context, {
          phases: props.phases,
          side: foot,
          point: "ball",
          angle: risen.angle,
          start: risen.from,
          peak: risen.peak,
          holdEnd: risen.until,
          end: uprightName,
        }),
      );
      if (refusal !== undefined) return refusal;
    }
  if (stepped !== undefined) {
    const step: ReturnType<typeof AutoMovieMotionHumanStep.toward> = AutoMovieMotionHumanStep.toward(
      context,
      {
        phases: props.phases,
        target: { type: "world", transform: stepped.root },
        start: stepped.from,
        end: stepped.to,
      },
    );
    const refusal: ReturnType<typeof place> = place(step);
    if (refusal !== undefined) return refusal;
  }
  if (climb.leans.length !== 0) {
    const refusal: ReturnType<typeof place> = place(
      AutoMovieMotionHumanTrunk.within(withParts(context, parts), {
        leans: climb.leans,
      }),
    );
    if (refusal !== undefined) return refusal;
  }
  // The prepared body owns the ladder it used, including when a caller rebinds the arm.
  const first = parts[0];
  if (climb.climbed && valued !== undefined && first !== undefined)
    parts[0] = { ...first, defaults: [...first.defaults, valued.use] };
  return {
    success: true,
    value: parts,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
