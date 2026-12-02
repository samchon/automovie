import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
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
import { HumanSegment } from "../../perform/internal/HumanSegment";
import { HumanSegmentPose } from "../../perform/internal/HumanSegmentPose";
import { prepareHumanSegmentPose } from "../../perform/internal/prepareHumanSegmentPose";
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
export function prepareToolPlayback(props: IPrepareToolPlaybackProps): void {
  const { plan, body, side, entry, ready, recover, target, compose, finish } =
    props;
  const frame: IAutoMovieMotionHumanPosture = {
    ...entry,
    root: { ...entry.root },
  };
  const sameFrame: (posture: IAutoMovieMotionHumanPosture) => boolean =
    prepareSameFrame(frame);
  const withoutArm: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieMotionHumanPosture["limbs"] = prepareWithoutArm(side);

  let fixed: IAutoMovieMotionHumanArmTarget.ITarget | undefined;
  const prepared: IAutoMovieMotionHumanActionPlan = compose(
    (posture, t) => {
      if (!sameFrame(posture)) return target(posture, t);
      // The joins of the work hold the fixed target, as the trajectory lays
      // the work's site on both (`trajectory`).
      if ((t <= ready || recover <= t) && fixed !== undefined)
        return {
          ...fixed,
          point: { ...fixed.point },
          rotation: { ...fixed.rotation },
          bend: { ...fixed.bend },
        };
      return target(posture, t);
    },
  );
  // The admitted writer supplies the arm after the original display offset.
  // Before that writer is installed the original sample supplies the observed
  // poses the preparation uses.
  const sample: IAutoMovieMotionHumanPlayback.IPhase["sample"] = (
    ...args: Parameters<IAutoMovieMotionHumanPlayback.IPhase["sample"]>
  ): IAutoMovieMotionHumanPlayback.ISample => {
    if (plan.playback?.placed === undefined)
      return {
        posture: finish(prepared.posture(args[0], undefined, args[2])),
      };
    const posture = props.base(args[0], undefined, args[2]);
    return {
      posture: {
        ...posture,
        limbs: withoutArm(posture.limbs),
        joints: { ...posture.joints, ...props.fingers },
      },
    };
  };
  HumanPreparedPlayback.attach(plan, body, {
    mode: "posture",
    prepare: (): void => {
      fixed = target(frame, ready);
    },
    ...(props.work === undefined
      ? {}
      : {
          preparePlaced: (person, segment) =>
            trajectory(props, person, segment),
        }),
    phases: [
      { start: 0, end: ready, sample },
      { start: ready, end: recover, sample },
      { start: recover, end: plan.end, sample },
    ],
  });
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
 * A reader of the limbs' goals without the side's arm.
 */
function prepareWithoutArm(
  side: AutoMovieHumanSide,
): (
  limbs: IAutoMovieMotionHumanPosture["limbs"],
) => IAutoMovieMotionHumanPosture["limbs"] {
  return side === "left"
    ? ({ leftArm: _arm, ...others }) => others
    : ({ rightArm: _arm, ...others }) => others;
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
type IPrepareToolPlaybackProps = {
  plan: IAutoMovieMotionHumanActionPlan;
  body: IAutoMovieMotionHumanBody;
  side: AutoMovieHumanSide;
  entry: IAutoMovieMotionHumanPosture;
  base: IAutoMovieMotionHumanActionPlan["posture"];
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
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture;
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
function trajectory(
  props: IPrepareToolPlaybackProps,
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanPlayback.Placed | undefined {
  const { body, side, ready, recover, clock, plan, work } = props;
  const tool = plan.wields;
  if (
    work === undefined ||
    tool?.side !== side ||
    !HumanSegment.drives(plan, side) ||
    segment.context.carrier !== undefined ||
    segment.entryTime !== segment.offset ||
    segment.end !== segment.offset + plan.end ||
    person.layers.length !== 0 ||
    person.overlays.length !== 0 ||
    person.stops.size !== 0 ||
    (segment.transition !== undefined &&
      segment.transition.kind !== "redirect" &&
      segment.transition.cut + segment.transition.duration >
        segment.offset + ready) ||
    person.holds.some(
      (hold) =>
        hold.source !== segment &&
        hold.start <= segment.end &&
        segment.entryTime <= hold.end + HumanSegment.FADE &&
        (hold.side !== side || hold.prop !== tool.prop),
    )
  )
    return undefined;
  const prepared = prepareHumanSegmentPose(body);
  const channels: readonly AutoMovieHumanLimb[] = [
    side === "left" ? "leftArm" : "rightArm",
  ];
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
    const goal = goalOf(plan.posture(time, channels, prepared.clamp).limbs);
    if (goal === undefined || goal.on !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "on",
        value: time,
        reason: "the tool's working face has no fixed world goal",
        fix: "place the work on a stationary support",
      });
    const pose = HumanSegmentPose(
      person,
      segment,
      segment.offset + time,
      prepared,
    );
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
  const rest = anglesOf(at(0).pose);
  const back = anglesOf(at(plan.end).pose);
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
  let knots: readonly IWaypoint[] = times.map(at);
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
  const [upper, lower, hand]: readonly AutoMovieHumanoidBone[] =
    side === "left"
      ? ["leftUpperArm", "leftLowerArm", "leftHand"]
      : ["rightUpperArm", "rightLowerArm", "rightHand"];
  const writes = (bone: AutoMovieHumanoidBone): boolean =>
    bone === upper ||
    bone === lower ||
    bone === hand ||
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
