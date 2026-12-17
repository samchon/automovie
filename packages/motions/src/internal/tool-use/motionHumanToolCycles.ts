import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieMotionHumanUseTool,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieRandom,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { mapPreparedHumanPlan } from "../action-preparation/mapPreparedHumanPlan";
import { prepareHumanArmMoveMove } from "../arm-motion-phrases/prepareHumanArmMoveMove";
import { prepareHumanArmObservationArcs } from "../arm-observation/prepareHumanArmObservationArcs";
import { prepareEncodeHumanArm } from "../arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareProjectHumanLimb } from "../arm-pose-planning/prepareProjectHumanLimb";
import { prepareHumanArmTargetOrigin } from "../arm-targeting/prepareHumanArmTargetOrigin";
import { prepareHumanArmTargetPoint } from "../arm-targeting/prepareHumanArmTargetPoint";
import { ENVELOPE } from "../arm-trajectory/human-arm-trajectory-model/ENVELOPE";
import { UNIT } from "../arm-trajectory/human-arm-trajectory-model/UNIT";
import { prepareHumanArmSetup } from "../arm-trajectory/kinematics/prepareHumanArmSetup";
import { prepareHumanArmContinuousDuration } from "../arm-trajectory/timing/prepareHumanArmContinuousDuration";
import { prepareHumanArmKnotRates } from "../arm-trajectory/timing/prepareHumanArmKnotRates";
import { prepareMotionHumanTiming } from "../authored-motion-timing/prepareMotionHumanTiming";
import { prepareHumanBendTrunk } from "../bend-search/prepareHumanBendTrunk";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { readMotionHumanHeld } from "../compose/readMotionHumanHeld";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import {
  preparePlaceHumanHandSurface,
} from "../hand-placement/preparePlaceHumanHandSurface";
import { humanHeldGrip } from "../held-prop/humanHeldGrip";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import { readHumanHeldPoint } from "../held-prop/readHumanHeldPoint";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { humanBaseUnder } from "../partner-contact/humanBaseUnder";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanGripFingers } from "../partner-exchange/prepareHumanGripFingers";
import { composeMotionHumanAction } from "../phase-clock/composeMotionHumanAction";
import { readMotionManner } from "../phase-clock/readMotionManner";
import { selectHeldPropHand } from "../prop-custody/selectHeldPropHand";
import { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { DOWN as PALM } from "../reference-frames/DOWN";
import { FORWARD } from "../reference-frames/FORWARD";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { readStrikingHeldFrame } from "../striking-held/readStrikingHeldFrame";
import { normal as humanSkillNormal } from "../striking-timing/human-skill/normal";
import { quantity as humanSkillQuantity } from "../striking-timing/human-skill/quantity";
import type { IHumanToolWork } from "./IHumanToolWork";
import type { IToolGripPose } from "./IToolGripPose";
import type { IToolWork } from "./IToolWork";
import { TOOL_AMPLITUDE_ELITE } from "./TOOL_AMPLITUDE_ELITE";
import { TOOL_AMPLITUDE_NOVICE } from "./TOOL_AMPLITUDE_NOVICE";
import { TOOL_TURN } from "./TOOL_TURN";
import { admitHumanToolCycleCount } from "./admitHumanToolCycleCount";
import type { IPlanFace } from "./motion-human-tool-cycles/IPlanFace";
import { prepareSameFrame } from "./prepare-tool-playback/prepareSameFrame";
import { KNOTS } from "./prepare-use-tool-target/KNOTS";
import { prepareHumanToolTurn } from "./prepareHumanToolTurn";
import { prepareHumanToolWork } from "./prepareHumanToolWork";
import { prepareStirTurn } from "./prepareStirTurn";
import { prepareToolKnotBend } from "./prepareToolKnotBend";
import { prepareToolKnots } from "./prepareToolKnots";
import { prepareToolPlayback } from "./prepareToolPlayback";
import { prepareToolPosed } from "./prepareToolPosed";
import { prepareToolWorkPhase } from "./prepareToolWorkPhase";
import { prepareUseToolCycle } from "./prepareUseToolCycle";
import { prepareUseToolTarget } from "./prepareUseToolTarget";
import { toolTangent } from "./toolTangent";
import { useToolClock } from "./useToolClock";
import { useToolPose } from "./useToolPose";

/** Prepare a held tool's measured reach, recurring work and return once. */
export function motionHumanToolCycles(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUseTool.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanUseTool.IPlan, IAutoMovieMotionError, IAutoMovieMotionHumanActionPlan | null> {
  const body: IAutoMovieMotionHumanBody = context.body;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const kind: IAutoMovieMotionHumanToolWork.Kind = context.params.tool;
  const subject: string = context.params.prop;
  const side: AutoMovieHumanSide =
    context.params.hand ??
      selectHeldPropHand(context.entry.holds, subject, undefined);
  // Four cycles when the author names none, the contract's default
  // (`IAutoMovieMotionHumanUseTool.IParams.cycles`).
  const admitted: ReturnType<typeof admitHumanToolCycleCount> = admitHumanToolCycleCount(
    context,
    context.params.count ?? 4,
  );
  if (!admitted.success) return admitted;
  const cycles: number = admitted.value;
  const manner: ReturnType<typeof readMotionManner> = readMotionManner(
    context,
    context.params.manner,
  );
  if (!manner.success) return withContactWarnings(manner, admitted);
  const modifiers: IAutoMovieMotionManner.IModifiers = manner.value;
  const yaw: number = context.entry.posture.yaw;
  const axes: (v: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw });
  const forward: IAutoMovieVector3 = axes({ x: 0, y: 0, z: 1 });
  const left: IAutoMovieVector3 = axes({ x: 1, y: 0, z: 0 });
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const inward: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    left,
    side === "left" ? -1 : 1,
  );

  // The held tool: its working point and its line in the hand's frame.
  const custody: ReturnType<typeof readMotionHumanHeld> = readMotionHumanHeld(
    context,
    side,
    subject,
  );
  if (!custody.success) return withContactWarnings(custody, admitted, manner);
  const held: IAutoMovieMotionHumanHeld.IHeld = custody.value;
  const pointOf: ReturnType<typeof readHumanHeldPoint> = readHumanHeldPoint(
    held,
  );
  const faceSite: ReturnType<typeof pointOf> = pointOf("face", context.offset);
  const gripSite: ReturnType<typeof pointOf> = pointOf("grip", context.offset);
  if (!faceSite.success || !gripSite.success)
    return withContactWarnings(humanValidationFailure(context, [
      ...(faceSite.success ? [] : faceSite.errors),
      ...(gripSite.success ? [] : gripSite.errors),
    ]), admitted, manner, custody, faceSite, gripSite);
  const face: IPlanFace = faceSite.value;
  const reach: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    face.point,
    gripSite.value.point,
  );
  const length: number = AutoMovieCoreVector3.length(reach);

  // A face no farther from the grip than the closed hand's own half
  // thickness, bounded by the wrist's radius, lies inside the fist and
  // gives the tool no line to lay on the work.
  if (length <= m.forearmRadius)
    return withContactWarnings(humanValidationFailure(context, [{
      kind: "affordance",
      axis: "prop",
      value: subject,
      reason: `${subject}'s face lies ${(length * 1000).toFixed(1)} mm from its grip, inside the hand that holds it (${(m.forearmRadius * 1000).toFixed(0)} mm)`,
      fix: "hold a tool whose working face stands off its grip, as createTool's do",
    }]), admitted, manner, custody, faceSite, gripSite);
  const line: IAutoMovieVector3 = AutoMovieCoreVector3.scale(reach, 1 / length);
  const task: ReturnType<typeof prepareHumanToolWork> = prepareHumanToolWork(
    context,
    {
      kind,
      on: context.params.on,
      forward,
      length,
    },
  );
  if (!task.success)
    return withContactWarnings(task, admitted, manner, custody, faceSite, gripSite);
  const work: IHumanToolWork = task.value;
  const on: IAutoMovieVector3 = work.on;
  const gripOffset: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "grip",
    "relaxed",
  )().point;
  const placed: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(gripOffset);
  const contact: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    gripOffset,
    face.point,
  );

  // The working pose: the hand turned the least that lays the tool's line
  // on the work's, with a hammer's face and a saw's teeth turned down. A
  // face direction within about 18 degrees of the line (|cos| >= 0.95)
  // names no side to turn down, so the palm keys the turn instead.
  const keyed: boolean =
    (kind === "hammer" || kind === "saw") &&
    Math.abs(AutoMovieCoreVector3.dot(face.direction, line)) < 0.95;
  const toolPosed = kind === "stir" ? undefined : prepareToolPosed({
    line,
    // A shaft along the palm normal takes its roll from the hand's forward axis.
    guide: keyed ? face.direction : toolTangent(PALM, line, FORWARD),
    tip: face.point,
    on,
    forward,
  });
  const surface: IAutoMovieVector3 = work.normal ?? up;
  const intoWork: IAutoMovieVector3 = AutoMovieCoreVector3.scale(surface, -1);
  const alongWork: IAutoMovieVector3 = work.normal === undefined
    ? forward
    : toolTangent(forward, surface, up);
  const turned: IAutoMovieVector3 = keyed ? intoWork : inward;
  function posed(axis: IAutoMovieVector3): IToolWork {
    return toolPosed!(axis, turned);
  }
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const trunk: IAutoMovieMotionHumanBend.ITrunk = prepareHumanBendTrunk(body)(
    posture,
  );
  // The candidate grips and quarter-phase keys all use the entry trunk.
  const solve: AutoMovieMotionHumanBend.PlacedPresetReader =
    AutoMovieMotionHumanBend.prepareSolveAt({ body, side, fallback: "hang" })({
      posture,
      trunk,
    });
  function bendOf(goal: Parameters<typeof solve>[0]): IAutoMovieVector3 {
    return solve(goal).value;
  }
  const strainOf: ReturnType<typeof AutoMovieMotionHumanBend.prepareStrain> =
    AutoMovieMotionHumanBend.prepareStrain({ body, side });
  function goalAt(
    pose: IToolGripPose,
  ): Required<Parameters<typeof strainOf>[0]> {
    return {
      posture,
      trunk,
      point: placed(pose.grip, pose.rotation).point,
      rotation: pose.rotation,
    };
  }
  function fit(
    pose: IToolWork,
  ): NonNullable<ReturnType<typeof useToolPose>["fit"]> {
    const goal = goalAt(pose);
    const bend: IAutoMovieVector3 = bendOf(goal);
    return {
      point: goal.point,
      rotation: goal.rotation,
      bend,
      strain: strainOf(goal, bend),
    };
  }
  // The acquisition can change the trunk and hand. Judge the actual held
  // frame in the posture at the start of the stroke.
  let chosen: ReturnType<typeof useToolPose>;
  if (kind === "stir") {
    const spoon: ReturnType<typeof readStrikingHeldFrame> = readStrikingHeldFrame(
      held,
      { tip: "face", from: "grip" },
      context.offset,
    );
    if (!spoon.success)
      return withContactWarnings(spoon, admitted, manner, custody, faceSite, gripSite, task);
    const turn = prepareStirTurn(body, side)({
      posture,
      tool: spoon.value,
      work,
      forward,
      left,
      inward,
    });
    if (!(turn.error * 1000 <= HUMAN_ARM_TRAJECTORY_TOLERANCE))
      return withContactWarnings(humanValidationFailure(context, [{
        kind: "reach",
        axis: "grasp",
        value: turn.roll,
        reason: Number.isFinite(turn.error)
          ? `the nearest tested roll (${turn.roll} degrees) misses the stirring path by ${(turn.error * 1000).toFixed(2)} mm`
          : "the stirring path has no finite grip fit",
        fix: "hold the tool by a grip that can keep its shaft upright throughout the circle",
      }], 0, work.on), admitted, manner, custody, faceSite, gripSite, task);
    chosen = { pose: turn.pose };
  } else
    chosen = kind === "screwdriver" && work.normal !== undefined
      ? { pose: posed(intoWork) }
      : useToolPose({
          kind,
          posed,
          forward: alongWork,
          up: surface,
          fit,
        });
  const { pose: neutral, fit: sawFit }: ReturnType<typeof useToolPose> = chosen;

  // A round driver can begin at any roll about the screw axis. Keep the
  // preferred roll if the elbow admits both extremes and the midpoint.
  // Rotate the grip and the wrist together about the tip for every trial.
  let pose: IToolWork = neutral;
  if (kind === "screwdriver") {
    const rotate = prepareHumanToolTurn(neutral, neutral.axis, on);
    const turns = new Map<number, boolean>();
    function fits(degrees: number): boolean {
      const key: number = (degrees + 360) % 360;
      const known: boolean | undefined = turns.get(key);
      if (known !== undefined) return known;
      const goal = goalAt(rotate(degrees));
      const accepted: boolean = strainOf(goal, bendOf(goal)) < Infinity;
      turns.set(key, accepted);
      return accepted;
    }
    for (
      const roll of
      [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180]
    ) {
      if (!fits(roll) || !fits(roll - TOOL_TURN) || !fits(roll + TOOL_TURN))
        continue;
      if (roll !== 0) pose = { ...rotate(roll), axis: neutral.axis };
      break;
    }
  }

  // The turning works: a hammer's head rises about the wrist, the axis
  // across the body; a screwdriver turns about its own line through the
  // work point.
  const turn:
    | ((degrees: number) => IToolGripPose)
    | undefined =
    kind === "hammer"
      ? prepareHumanToolTurn(
          pose,
          AutoMovieCoreVector3.cross(surface, pose.axis),
          placed(pose.grip, pose.rotation).point,
        )
      : kind === "screwdriver"
        ? prepareHumanToolTurn(pose, pose.axis, on)
        : undefined;

  // The hand at a phase of the work, 0 at a contact and periodic in 1.
  const cycle: (
    ratio: number,
    amplitude?: number,
  ) => IToolGripPose = prepareUseToolCycle({
    kind,
    turn,
    pose,
    m,
    work,
    forward,
    left,
  });
  const knotBend: ReturnType<typeof prepareToolKnotBend> =
    prepareToolKnotBend(goalAt, bendOf, sawFit);
  const { knots, bends, edge } = prepareToolKnots(
    cycle,
    knotBend,
    kind === "hammer",
  );

  // The clock: reach, the cycles, return.
  const origin: IAutoMovieMotionHumanArmTarget.IOrigin =
    prepareHumanArmTargetOrigin(
      body,
      side,
      "grip",
    )(
      preparePoseBones(body, [side === "left" ? "leftHand" : "rightHand"])(
        context.entry.pose,
      ),
      { origin: context.entry.posture.root, yaw },
    );
  // The reach brings the tool's face onto the work: aimed at the face's
  // own width where the tool declares one, else the timing law's rule for
  // a target of no measured width (`prepareMotionHumanTiming`).
  const start: IAutoMovieVector3 = prepareHumanArmTargetPoint(origin)(
    context.entry.posture,
  );
  const distance: number = AutoMovieCoreVector3.distance(
    kind === "stir" ? edge.grip : pose.grip,
    start,
  );
  const aimed: number = prepareMotionHumanTiming({
    solid: true,
    width: context
      .prop(subject)
      .prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === "face",
      )?.width,
  })(distance);
  // A stirrer can turn a long way while its grip barely moves. Bound the
  // working point's travel by wrist translation plus its arc about the wrist.
  // Minimum-jerk transport peaks at 15/8 of its mean speed.
  let travel: number = aimed;
  let minimumPeriod: number | undefined;
  // The endpoint Hermite half-strokes peak at 4/3 of the uniform speed.
  const phaseRate: number = kind === "stir" || kind === "screwdriver"
    ? 4 / 3
    : 1;
  if (kind === "stir" || kind === "screwdriver") {
    const entry: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      humanFrameTurn(yaw),
      origin.rotation,
    );
    const translation: number = AutoMovieCoreVector3.distance(
      placed(start, entry).point,
      placed(edge.grip, edge.rotation).point,
    );
    const arc: number = AutoMovieCoreVector3.length(contact) *
      AutoMovieCoreQuaternion.angle(entry, edge.rotation);
    // A fixed work point can still move the elbow and the fingertips.
    // Reserve the longest quarter's time on the shared clock before
    // fixing the contact instants. The placed path still checks each span.
    const project: ReturnType<typeof prepareProjectHumanLimb> =
      prepareProjectHumanLimb(body, side === "left" ? "leftArm" : "rightArm");
    const angles: ReturnType<typeof prepareHumanArmAnglesAngles> = prepareHumanArmAnglesAngles(
      side,
    );
    const arms: IAutoMovieMotionHumanArmClearance.IArm[] = knots.map(
      (
        at: IToolGripPose,
        index: number,
      ): IAutoMovieMotionHumanArmClearance.IArm =>
        angles(project(context.entry.pose, {
          ...placed(at.grip, at.rotation),
          bend: bends[index]!,
          contact: gripOffset,
        }, ["left", "right"]).pose),
    );
    const arcs: ReturnType<typeof prepareHumanArmObservationArcs> =
      prepareHumanArmObservationArcs(body, side, true);
    function seconds(
      from: IAutoMovieMotionHumanArmClearance.IArm,
      to: IAutoMovieMotionHumanArmClearance.IArm,
    ): number {
      const { peak, tip }: ReturnType<typeof arcs> = arcs(
        context.entry.pose,
        from,
        to,
      );
      return Math.max(peak, UNIT * tip) / ENVELOPE;
    }
    // The wrist follows a translated and rotated socket, so a single
    // joint-space blend can miss a long elbow arc on the way to the tool.
    // Sample the same quarter instants on the incoming minimum-jerk curve.
    // The outgoing transport retraces this curve on a stationary base.
    const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
    const interpolate = AutoMovieCoreVector3.prepareLerp(start, edge.grip);
    const orient = AutoMovieCoreQuaternion.prepareSlerp(entry, edge.rotation);
    const entered = angles(context.entry.pose);
    const approach = [entered];
    let previous = entered;
    let transport: number = seconds(entered, arms[KNOTS / 2]!);
    for (let i: number = 1; i <= KNOTS; ++i) {
      const weight: number = share(i / KNOTS);
      const next = i === KNOTS ? arms[KNOTS / 2]! : angles(project(context.entry.pose, {
        ...placed(interpolate(weight), orient(weight)),
        bend: bends[KNOTS / 2]!,
        contact: gripOffset,
      }, ["left", "right"]).pose);
      const { elbow, wrist, tip } = arcs(context.entry.pose, previous, next);
      transport =
        Math.max(transport, KNOTS * Math.max(elbow, wrist, tip) / ENVELOPE);
      approach.push(next);
      previous = next;
    }
    // A small tip arc can still reverse the wrist rapidly. Measure the
    // same quarter poses on a unit clock before committing to the work
    // events. The placed pass must still certify the displayed curve.
    const encode = prepareEncodeHumanArm(prepareHumanArmSetup(body, side));
    const times = Array.from({ length: KNOTS + 1 }, (_, i) => i / KNOTS);
    const rates = prepareHumanArmKnotRates(times);
    const secondsFor = prepareHumanArmContinuousDuration({ times }, rates);
    const workPath = arms.map((_, i) => encode(arms[(i + KNOTS / 2) % KNOTS]!));
    workPath.push(workPath[0]!);
    travel = Math.max(
      aimed,
      UNIT * (translation + arc) / ENVELOPE / modifiers.tempo,
      transport / modifiers.tempo,
      secondsFor([approach.map(encode)]) / modifiers.tempo,
    );
    // The outer half-cycle is s(t) = 4t² - 4t³. Its maximum
    // speed is 4/3 and its maximum absolute acceleration is 8.
    const phase = { speed: phaseRate, acceleration: 8 };
    minimumPeriod = Math.max(
      prepareHumanArmContinuousDuration({ times, phase }, rates)([workPath]),
      phaseRate * KNOTS * Math.max(...arms.map(
        (from, index: number): number => seconds(from, arms[(index + 1) % KNOTS]!),
      )),
    );
  }
  const timed: ReturnType<typeof useToolClock> = useToolClock(
    {
      kind,
      work,
      travel,
      minimumPeriod,
      cycles,
      modifiers,
    },
    context.offset,
  );
  if (!timed.success)
    return withContactWarnings(timed, admitted, manner, custody, faceSite, gripSite, task);
  const clock: IAutoMovieMotionClock = timed.value;
  const duration: number = clock.end;
  const ready: number = clock.time("ready");
  const recover: number = clock.time("recover");
  const strokePeriod: number = (recover - ready) / cycles;
  const phaseAt: (t: number) => number = prepareToolWorkPhase(
    ready,
    recover,
    strokePeriod,
    0.5,
    phaseRate !== 1,
  );

  // Experts vary a tool stroke's amplitude less than novices (Bril et al.
  // 2010, J Exp Psychol Hum Percept Perform 36:825). Each interior stroke
  // edge draws its own scale from the performer's path skill on its own
  // stream, and the scale eases between edges, so every contact instant,
  // the contact site and the work's duration stay as the clock set them.
  // The ends of the work keep scale 1, where the hand meets the reach and
  // the recovery. The coefficients of variation are provisional.
  const spread: number = humanSkillQuantity(
    context.skill,
    "path",
    TOOL_AMPLITUDE_NOVICE,
    TOOL_AMPLITUDE_ELITE,
  );
  const draws: IAutoMovieRandom = context.random("toolAmplitude");
  const edges: number[] = Array.from(
    { length: cycles + 1 },
    (_: unknown, k: number): number =>
      k === 0 || k === cycles ? 1 : 1 + spread * humanSkillNormal(draws, 2 * k),
  );
  function amplitude(t: number): number {
    const strokes: number = Math.min(
      cycles,
      Math.max(0, (t - ready) / strokePeriod),
    );
    const k: number = Math.min(cycles - 1, Math.floor(strokes));
    const u: number = strokes - k;
    return edges[k]! + (edges[k + 1]! - edges[k]!) * u * u * (3 - 2 * u);
  }
  /**
   * The complete grip goal on the target-side frame.
   */
  const target: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanArmTarget.ITarget = prepareUseToolTarget({
    cycle,
    amplitude,
    ready,
    recover,
    edge,
    phaseAt,
    bends,
  });

  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    duration,
  );
  if (work.normal !== undefined && work.normal.y < 0) {
    const wrist: IAutoMovieVector3 = placed(pose.grip, pose.rotation).point;
    const contactReach = prepareCheckHumanReach(body, `${side}Arm`)(
      base.posture(ready),
      wrist,
    );
    if (wrist.y > contactReach.root.y && contactReach.shortfall > 0) {
      const lateral: number = Math.hypot(
        wrist.x - contactReach.root.x,
        wrist.z - contactReach.root.z,
      );
      const ceiling: number = contactReach.length ** 2 - lateral ** 2;
      const height: number =
        contactReach.root.y + on.y - wrist.y + Math.sqrt(Math.max(0, ceiling));
      return withContactWarnings(humanValidationFailure(context, [{
        kind: "reach",
        axis: "on",
        value: on.y,
        feasible: ceiling < 0 ? null : {
          kind: "range", minimum: null, maximum: height, unit: "m",
        },
        reason: `the work surface at ${on.y.toFixed(3)} m puts the working wrist ${contactReach.shortfall.toFixed(3)} m beyond the ${side} shoulder's reach`,
        fix: "lower the work surface, move closer beneath it, or stage a higher supported stance",
      }], ready, on), admitted, manner, custody, faceSite, gripSite, task, timed);
    }
  }
  /**
   * Compose the unchanged transport around a current or prepared target
   * reader.
   */
  const reaching: (t: number) => number = clock.ratio("reaching", "ready");
  const recovering: (t: number) => number = clock.ratio("recover", "end");
  function weight(t: number): number {
    return reaching(t) - recovering(t);
  }
  // The held goal is identical on approach and recovery in the entry frame.
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const sameFrame: ReturnType<typeof prepareSameFrame> = prepareSameFrame(
    entry,
  );
  const fixed: IAutoMovieMotionHumanArmTarget.ITarget | undefined =
    context.carrier === undefined ? target(entry, ready) : undefined;
  function frame(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanArmTarget.ITarget {
    if (
      fixed === undefined ||
      (ready < t &&
      t < recover) ||
      !sameFrame(posture)
    )
      return target(posture, t);
    return {
      ...fixed,
      point: { ...fixed.point },
      rotation: { ...fixed.rotation },
      bend: { ...fixed.bend },
    };
  }
  const movement: ReturnType<typeof composeMotionHumanAction> = withContactWarnings(
    composeMotionHumanAction({
      base,
      clock,
      contact: "contact1",
      primitives: [
        prepareHumanArmMoveMove({
          body,
          side,
          start: 0,
          end: duration,
          origin,
          target: frame,
          weight,
        }),
      ],
    }),
    admitted,
    manner,
    custody,
    faceSite,
    gripSite,
    task,
    timed,
  );
  if (!movement.success) return movement;
  const composed: IAutoMovieMotionHumanActionPlan = movement.value;
  // The fingers stay closed on the tool as the grip left them.
  const fingers: IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanGripFingers(side)(context.entry.pose);
  const armChannel: "leftArm" | "rightArm" =
    side === "left" ? "leftArm" : "rightArm";
  const handChannel: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  /**
   * Keep the acquired fingers and the rigid contact on the transported hand.
   */
  function finish(
    read: IAutoMovieMotionHumanActionPlan.Read,
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const arm: boolean = channels === undefined ||
      channels.includes(armChannel);
    const hand: boolean = channels === undefined ||
      channels.includes(handChannel);
    if (!arm && !hand) return read;
    return (...args) => {
      const posture: IAutoMovieMotionHumanPosture = read(...args);
      const goal: IAutoMovieMotionHumanPosture["limbs"][typeof armChannel] =
        arm ? posture.limbs[armChannel] : undefined;
      return {
        ...posture,
        ...(hand ? { joints: { ...posture.joints, ...fingers } } : {}),
        ...(goal === undefined
          ? {}
          : {
              limbs: {
                ...posture.limbs,
                [armChannel]: { ...goal, contact: { ...contact } },
              },
            }),
      };
    };
  }
  const grip: ReturnType<typeof humanHeldGrip> = humanHeldGrip(held);
  const hold: ReturnType<typeof humanHeldHold> = humanHeldHold(context, held);
  function preparedPlan(
    source: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanUseTool.IPlan {
    const { prepare: _prepare, preparePosture, ...prepared } =
      source;
    return {
      ...prepared,
      contacts: [...source.contacts, grip],
      holds: [hold],
      wields: { prop: subject, side, tip: "face" },
      posture: finish(source.posture),
      ...(preparePosture === undefined
        ? {}
        : {
            preparePosture: (channels) =>
              finish(preparePosture.call(source, channels), channels),
          }),
      tool: { offset: face.point, on, kind },
      offers: {
        family: "useTool",
        tool: { offset: face.point, on, kind },
      },
    };
  }
  const plan: IAutoMovieMotionHumanUseTool.IPlan = {
    ...preparedPlan(composed),
    ...(composed.prepare === undefined
      ? {}
      : { prepare: (): ReturnType<typeof mapPreparedHumanPlan> => mapPreparedHumanPlan(composed, preparedPlan) }),
  };

  if (context.carrier === undefined) {
    // The driver rotates around its tip. Keep the grip and tip as
    // separate material constraints throughout the turn.
    const workFace: IAutoMovieVector3 | undefined =
      kind === "stir"
        ? AutoMovieCoreQuaternion.rotateVector(edge.rotation, face.point)
        : undefined;
    const playback: IAutoMovieMotionHumanUseTool.IPlan = prepareToolPlayback({
      plan,
      body,
      side,
      base: base.posture,
      clock,
      fingers,
      ready,
      recover,
      ...(workFace !== undefined
        ? {
            work: {
              contact,
              transportContact: true,
              grip: gripOffset,
              speed: phaseRate * (2 * Math.PI * work.radius) / strokePeriod,
              face: (t: number): IAutoMovieVector3 => {
                const at: ReturnType<typeof cycle> =
                  ready <= t && t < recover ? cycle(phaseAt(t)) : edge;
                return AutoMovieCoreVector3.add(at.grip, workFace);
              },
            },
          }
        : kind === "screwdriver"
          ? { work: { contact, grip: gripOffset, speed: 0, face: (): IAutoMovieVector3 => on } }
          : {}),
    });
    return { ...movement, value: playback };
  }
  return { ...movement, value: plan };
}
