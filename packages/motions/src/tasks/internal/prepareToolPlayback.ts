import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmTrajectoryGrid } from "../../compose/internal/humanArmTrajectoryGrid";
import { prepareHumanArmObservationSite } from "../../compose/internal/humanArmObservationSite";
import { motionHumanArmBase } from "../../compose/internal/motionHumanArmBase";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { HumanSegmentClock } from "../../perform/internal/HumanSegmentClock";
import { preparePosedHumanFrame } from "../../perform/internal/readHumanFrame";
import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import { HumanArmMirror } from "../../posture/internal/HumanArmMirror";
import { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";
import { mirrorHumanArmRefusal } from "../../posture/internal/mirrorHumanArmRefusal";
import type { HumanArmTrajectoryModel } from "../../posture/internal/HumanArmTrajectoryModel";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { inspectHumanArmFaceTrajectory } from "../../posture/internal/inspectHumanArmFaceTrajectory";
import { HumanArmTrajectoryLaid } from "../../posture/internal/HumanArmTrajectoryLaid";

/*
 * Prepare a placed stirring arm from its actual work poses and a free approach
 * and return, with one continuous trajectory through both joins. A tool outside
 * that scope keeps its authored posture phases.
 */
export function prepareToolPlayback<Plan extends IAutoMovieMotionHumanActionPlan>(
  props: IPrepareToolPlaybackProps<Plan>,
): Plan {
  const { body, side, entry, ready, recover, target, compose, finish } =
    props;
  const frame: IAutoMovieMotionHumanPosture = {
    ...entry,
    root: { ...entry.root },
  };
  const sameFrame: (posture: IAutoMovieMotionHumanPosture) => boolean =
    prepareSameFrame(frame);
  return {
    ...props.plan,
    prepare: (): IAutoMovieMotionHumanActionPlan => {
      const fixed: IAutoMovieMotionHumanArmTarget.ITarget = target(frame, ready);
      const composed: IAutoMovieMotionHumanActionPlan = compose(
        (posture, t) => {
          // Both joins of a still tool motion use the work site's fixed goal.
          if (sameFrame(posture) && (t <= ready || recover <= t))
            return {
              ...fixed,
              point: { ...fixed.point },
              rotation: { ...fixed.rotation },
              bend: { ...fixed.bend },
            };
          return target(posture, t);
        },
      );
      const prepared: IAutoMovieMotionHumanActionPlan =
        composed.prepare?.() ?? composed;
      const { prepare: _prepare, preparePosture: _preparePosture, ...authored } =
        props.plan;
      const plan: IAutoMovieMotionHumanActionPlan = {
        ...authored,
        posture: finish(prepared.posture),
        preparePosture: (channels) =>
          finish(
            prepared.preparePosture?.(channels) ?? prepared.posture,
            channels,
          ),
      };
      const sample: IAutoMovieMotionHumanPlayback.IPhase["sample"] = (
        ...args
      ): IAutoMovieMotionHumanPlayback.ISample => ({
        posture: plan.posture(...args),
      });
      HumanPreparedPlayback.attach(plan, body, {
        mode: "posture",
        ...(props.work === undefined
          ? {}
          : {
              preparePlaced: (person, segment) => {
                const placed = prepareTrajectory({ ...props, plan }, person, segment);
                return placed === undefined
                  ? undefined
                  : { placed, read: prepareUnderTool(props.base, side, props.fingers) };
              },
            }),
        phases: [
          { start: 0, end: ready, sample },
          { start: ready, end: recover, sample },
          { start: recover, end: plan.end, sample },
        ],
      });
      return plan;
    },
  };
}

/*
 * Once the native writer supplies the arm, read its base and acquired grip.
 */
function prepareUnderTool(
  base: IAutoMovieMotionHumanActionPlan.Read,
  side: AutoMovieHumanSide,
  fingers: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanActionPlan.Read {
  type Limbs = IAutoMovieMotionHumanPosture["limbs"];
  const without: (limbs: Limbs) => Limbs =
    side === "left"
      ? ({ leftArm: _arm, ...rest }) => rest
      : ({ rightArm: _arm, ...rest }) => rest;
  return (...args) => {
    const posture: IAutoMovieMotionHumanPosture = base(...args);
    return {
      ...posture,
      limbs: without(posture.limbs),
      joints: { ...posture.joints, ...fingers },
    };
  };
}

/*
 * A reader of whether a posture stands on the frame.
 */
function prepareSameFrame(
  frame: IAutoMovieMotionHumanPosture,
): (posture: IAutoMovieMotionHumanPosture) => boolean {
  const { root, yaw, pitch, roll }: IAutoMovieMotionHumanPosture = frame;
  return (posture: IAutoMovieMotionHumanPosture): boolean =>
    Object.is(posture.root.x, root.x) &&
    Object.is(posture.root.y, root.y) &&
    Object.is(posture.root.z, root.z) &&
    Object.is(posture.yaw, yaw) &&
    Object.is(posture.pitch, pitch) &&
    Object.is(posture.roll, roll);
}

/*
 * A reader of the side's arm goal.
 */
function prepareArmGoal(
  side: AutoMovieHumanSide,
): (
  limbs: IAutoMovieMotionHumanPosture["limbs"],
) => IAutoMovieHumanLimbGoal | undefined {
  return side === "left"
    ? ({ leftArm }) => leftArm
    : ({ rightArm }) => rightArm;
}

/*
 * The record of `IPrepareToolPlaybackProps`'s site.
 */
type IPrepareToolPlaybackProps<
  Plan extends IAutoMovieMotionHumanActionPlan = IAutoMovieMotionHumanActionPlan,
> = {
  plan: Plan;
  body: IAutoMovieMotionHumanBody;
  side: AutoMovieHumanSide;
  entry: IAutoMovieMotionHumanPosture;
  base: IAutoMovieMotionHumanActionPlan.Read;
  clock: IAutoMovieMotionClock;
  fingers: IAutoMovieMotionHumanPosture["joints"];
  ready: number;
  recover: number;
  target: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanArmTarget.ITarget;
  compose: (
    target: IAutoMovieMotionHumanArmTarget.Frame,
  ) => IAutoMovieMotionHumanActionPlan;
  finish: (
    posture: IAutoMovieMotionHumanActionPlan.Read,
    channels?: readonly AutoMovieMotionHumanChannel[],
  ) => IAutoMovieMotionHumanActionPlan.Read;
  work?: IPrepareToolPlaybackProps.IWork;
};

/** Named shapes of `IPrepareToolPlaybackProps`. */
namespace IPrepareToolPlaybackProps {
  export interface IWork {
    contact: IAutoMovieVector3;
    speed: number;
    face(t: number): IAutoMovieVector3;
  }
}

/*
 * One real displayed pose and the work constraint it carries at its second.
 */
interface IWaypoint {
  time: number;
  pose: IAutoMoviePose;
  goal: IAutoMovieHumanLimbGoal;
  site: HumanArmTrajectoryModel.ISite | undefined;
}

/*
 * Lay the native trajectory and refine only intervals with a measured face miss.
 */
function prepareTrajectory(
  props: IPrepareToolPlaybackProps,
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanPlayback.Placed | undefined {
  const { body, side, ready, recover, clock, plan, work } = props;
  const tool = plan.wields;
  const hand = side === "left" ? "leftHand" : "rightHand";
  if (
    work === undefined ||
    tool?.side !== side ||
    (!plan.contacts.some((contact) => contact.part === hand) &&
      !plan.hands?.includes(side)) ||
    segment.context.carrier !== undefined ||
    segment.entryTime !== segment.offset ||
    segment.end !== segment.offset + plan.end ||
    person.layers.length !== 0 ||
    person.overlays.length !== 0 ||
    person.segments.some((one) => one.stops.length !== 0) ||
    (segment.transition !== undefined &&
      segment.transition.kind !== "redirect" &&
      segment.transition.cut + segment.transition.duration >
        segment.offset + ready) ||
    person.holds.some(
      (hold) =>
        hold.source !== segment &&
        hold.start <= segment.end &&
        segment.entryTime <= hold.end + HumanSegmentClock.FADE &&
        (hold.side !== side || hold.prop !== tool.prop),
    )
  )
    return undefined;
  const posedAt = preparePosedHumanFrame(body);
  const channels: readonly AutoMovieHumanLimb[] = [
    side === "left" ? "leftArm" : "rightArm",
  ];
  const postureAt: IAutoMovieMotionHumanActionPlan.Read =
    plan.preparePosture?.(channels) ?? plan.posture;
  const shownAt = segment.composed.read;
  const goalOf: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieHumanLimbGoal | undefined = prepareArmGoal(side);
  const carry: { side: AutoMovieHumanSide; disc: number } = { side, disc: 0 };
  const observe: ReturnType<typeof prepareHumanArmObservationSite> =
    prepareHumanArmObservationSite(body, carry);
  const anglesOf: ReturnType<typeof prepareHumanArmAnglesAngles> =
    prepareHumanArmAnglesAngles(side);
  const times = humanArmTrajectoryGrid({
    start: 0,
    ready,
    relax: recover,
    end: plan.end,
    knots: clock.instants.map((event) => event.time),
  });
  function at(time: number): IWaypoint {
    const goal = goalOf(postureAt(time, body.projection).limbs);
    if (goal === undefined || goal.on !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "on",
        value: time,
        reason: "the tool's working face has no fixed world goal",
        fix: "place the work on a stationary support",
      });
    const pose = posedAt(shownAt(segment.offset + time).posture);
    // The knots at both joins of the work carry its site: the trajectory
    // passes each of them once, and the pieces on both sides share it.
    const target =
      time < ready || recover < time
        ? undefined
        : observe(pose, goal);
    const site =
      target === undefined
        ? undefined
        : {
            ...target,
            limits: [
              ...(target.limits ?? []),
              // The tool face stays on its work within how far a held contact
              // site may lie from it on film
              // (`AutoMovieEngineFilmTolerance.SITE`, 5 mm).
              {
                contact: target.contact,
                bound: AutoMovieEngineFilmTolerance.SITE,
              },
            ],
          };
    return { time, pose, goal, site };
  }
  const opening: IWaypoint = at(0);
  const rest = anglesOf(opening.pose);
  const closing: IWaypoint = at(plan.end);
  const back = anglesOf(closing.pose);
  const reaching: (t: number) => number = clock.ratio("reaching", "ready");
  const recovering: (t: number) => number = clock.ratio("recover", "end");
  function lay(
    knots: readonly IWaypoint[],
  ): HumanArmTrajectoryLaid.IAdmitted {
    const problem: HumanArmTrajectory.IProblem = {
      body,
      times: knots.map(({ time }) => time),
      arms: [{ side, rest, back, sites: knots.map(({ site }) => site) }],
      bases: knots.map(({ pose, goal, site }) =>
        motionHumanArmBase(pose, [{ goal, holding: site !== undefined }]),
      ),
      ratio: (t) => reaching(t) - recovering(t),
    };
    const laid = HumanArmTrajectoryLaid.admitted(problem, [
      knots.map(({ pose, site }) =>
        site === undefined ? undefined : anglesOf(pose),
      ),
    ]);
    if (!laid.admitted) {
      const worst = laid.read.evaluation!.worst;
      const refusal = new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: worst.axis,
        value: worst.value,
        reason: worst.what,
        fix: "put the work where the tool can reach and leave it with the arm clear",
      });
      throw side === "left" ? mirrorHumanArmRefusal(refusal) : refusal;
    }
    return laid;
  }
  const mirrored = side === "left";
  const contact = mirrored ? HumanArmMirror.flip(work.contact) : work.contact;
  const face = mirrored
    ? (t: number): IAutoMovieVector3 => HumanArmMirror.flip(work.face(t))
    : work.face;
  // Bound after narrowing: the hoisted `inspect` below reads it.
  const targetSpeed: number = work.speed;
  function inspect(
    laid: HumanArmTrajectoryLaid.IAdmitted,
  ): ReturnType<typeof inspectHumanArmFaceTrajectory> {
    return inspectHumanArmFaceTrajectory({
      trajectory: laid,
      rates: laid.read.rates!,
      ready,
      recover,
      contact,
      target: face,
      targetSpeed,
    });
  }
  let knots: readonly IWaypoint[] = times.map(
    (t, index): IWaypoint =>
      index === times.length - 1
        ? closing
        : t === 0
          ? opening
          : at(t),
  );
  let laid = lay(knots);
  let checked = inspect(laid);
  while (checked.misses.length !== 0) {
    knots = [...knots, ...checked.misses.map(at)].sort(
      (a, b) => a.time - b.time,
    );
    // Inserting a position changes the shared derivatives, so reread every
    // contact and swept constraint on the rebuilt trajectory.
    laid = lay(knots);
    checked = inspect(laid);
  }
  if (checked.unsupported === true) return undefined;
  const unresolved = checked.uncertain;
  if (unresolved !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "on",
      value: unresolved.time,
      reason:
        unresolved.metres === undefined
          ? `the prepared tool face could not be certified within ${HUMAN_ARM_TRAJECTORY_TOLERANCE} mm of its work throughout the stroke`
          : `the prepared tool face misses its work by ${(unresolved.metres * 1000).toFixed(2)} mm at ${unresolved.time.toFixed(3)} s`,
      fix: "put the work within the arm's continuous reach",
    });
  const read = laid.trajectories[0]!;
  const fingers: IAutoMovieMotionHumanPosture["joints"] = props.fingers;
  const [upper, lower, wrist]: readonly AutoMovieHumanoidBone[] =
    side === "left"
      ? ["leftUpperArm", "leftLowerArm", "leftHand"]
      : ["rightUpperArm", "rightLowerArm", "rightHand"];
  const writes = (bone: AutoMovieHumanoidBone): boolean =>
    bone === upper ||
    bone === lower ||
    bone === wrist ||
    fingers[bone] !== undefined;
  const posed: ReturnType<typeof HumanArmClearance.preparePosed> =
    HumanArmClearance.preparePosed(side);
  return (
    t: number,
    pose: IAutoMoviePose,
    demanded?: readonly AutoMovieHumanoidBone[],
  ): IAutoMoviePose => {
    if (demanded !== undefined && !demanded.some(writes)) return pose;
    const arm: IAutoMovieMotionHumanArmClearance.IArm = read(t);
    return posed(pose, arm);
  };
}
