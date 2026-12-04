import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieMotionHumanUseTool,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { composeMotionHumanAction } from "../phase-clock/composeMotionHumanAction";
import { humanBaseUnder } from "../partner-contact/humanBaseUnder";
import { motionHumanHeld } from "../compose/motionHumanHeld";
import { motionManner } from "../phase-clock/motionManner";
import { prepareMotionHumanTiming } from "../authored-motion-timing/prepareMotionHumanTiming";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { HumanHandAxis } from "../hand-kinematics/HumanHandAxis";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import {
  prepareHumanHandAlignment,
} from "../hand-kinematics/prepareHumanHandAlignment";
import {
  preparePlaceHumanHandSurface,
} from "../hand-placement/preparePlaceHumanHandSurface";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { humanHeldGrip } from "../held-prop/humanHeldGrip";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import { prepareHumanArmMoveMove } from "../arm-motion-phrases/prepareHumanArmMoveMove";
import { prepareHumanArmTargetOrigin } from "../arm-targeting/prepareHumanArmTargetOrigin";
import { prepareHumanArmTargetPoint } from "../arm-targeting/prepareHumanArmTargetPoint";
import { prepareHumanBendTrunk } from "../bend-search/prepareHumanBendTrunk";
import { prepareHumanGripFingers } from "../partner-exchange/prepareHumanGripFingers";
import { prepareHumanHeldPoint } from "../held-prop/prepareHumanHeldPoint";
import { prepareHumanToolTurn } from "./prepareHumanToolTurn";
import type { IHumanToolWork } from "./IHumanToolWork";
import { prepareHumanToolWork } from "./prepareHumanToolWork";
import type { IToolWork } from "./IToolWork";
import { TOOL_AMPLITUDE_ELITE } from "./TOOL_AMPLITUDE_ELITE";
import { TOOL_AMPLITUDE_NOVICE } from "./TOOL_AMPLITUDE_NOVICE";
import { prepareToolPlayback } from "./prepareToolPlayback";
import { prepareToolWorkPhase } from "./prepareToolWorkPhase";
import { prepareUseToolCycle } from "./prepareUseToolCycle";
import { prepareUseToolTarget } from "./prepareUseToolTarget";
import { useToolClock } from "./useToolClock";
import type { IToolGripPose } from "./IToolGripPose";
import { selectHeldPropHand } from "../prop-custody/selectHeldPropHand";
import { useToolPose } from "./useToolPose";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { quantity as humanSkillQuantity } from "../striking-timing/human-skill/quantity";
import { normal as humanSkillNormal } from "../striking-timing/human-skill/normal";

/* Prepare a held tool's measured reach, recurring work and return once. */
export function motionHumanToolCycles(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUseTool.IParams>,
): IAutoMovieMotionHumanUseTool.IPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const kind: IAutoMovieMotionHumanToolWork.Kind = context.params.tool;
  const subject: string = context.params.prop;
  const side: AutoMovieHumanSide =
    context.params.hand ?? selectHeldPropHand(context.entry.holds, subject, undefined);
  // Four cycles when the author names none, the contract's default
  // (`IAutoMovieMotionHumanUseTool.IParams.cycles`).
  const cycles: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    context.params.count ?? 4,
  );
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    context.params.manner,
  );
  const yaw: number = context.entry.posture.yaw;
  const axes: (v: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw });
  const forward: IAutoMovieVector3 = axes({ x: 0, y: 0, z: 1 });
  const left: IAutoMovieVector3 = axes({ x: 1, y: 0, z: 0 });
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    left,
    side === "left" ? -1 : 1,
  );

  // The held tool: its working point and its line in the hand's frame.
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    subject,
  );
  const pointOf: ReturnType<typeof prepareHumanHeldPoint> =
    prepareHumanHeldPoint(held);
  const face: IPlanFace = pointOf("face");
  const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    face.point,
    pointOf("grip").point,
  );
  const length: number = AutoMovieEngineVector3.length(reach);

  // A face no farther from the grip than the closed hand's own half
  // thickness, bounded by the wrist's radius, lies inside the fist and
  // gives the tool no line to lay on the work.
  if (length <= m.forearmRadius)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: subject,
      reason: `${subject}'s face lies ${(length * 1000).toFixed(1)} mm from its grip, inside the hand that holds it (${(m.forearmRadius * 1000).toFixed(0)} mm)`,
      fix: "hold a tool whose working face stands off its grip, as createTool's do",
    });
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    reach,
    1 / length,
  );
  const work: IHumanToolWork = prepareHumanToolWork(context, {
    kind,
    on: context.params.on,
    forward,
    length,
  });
  const on: IAutoMovieVector3 = work.on;
  const gripOffset: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "grip",
    "relaxed",
  )().point;
  const placed: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(gripOffset);
  const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    gripOffset,
    face.point,
  );

  // The working pose: the hand turned the least that lays the tool's line
  // on the work's, with a hammer's face and a saw's teeth turned down. A
  // face direction within about 18 degrees of the line (|cos| >= 0.95)
  // names no side to turn down, so the palm keys the turn instead.
  const keyed: boolean =
    (kind === "hammer" || kind === "saw") &&
    Math.abs(AutoMovieEngineVector3.dot(face.direction, line)) < 0.95;
  const align: (
    world: Pick<IAutoMovieMotionHumanHand.IFrame, HumanHandAxis>,
  ) => IAutoMovieQuaternion = prepareHumanHandAlignment({
    normal: line,
    forward: keyed ? face.direction : PALM,
  });
  const turned: IAutoMovieVector3 = keyed ? down : inward;
  function posed(axis: IAutoMovieVector3): IToolWork {
    const rotation: IAutoMovieQuaternion = align({
      normal: axis,
      forward: turned,
    });
    return {
      axis,
      grip: AutoMovieEngineVector3.subtract(
        on,
        AutoMovieEngineQuaternion.rotateVector(rotation, face.point),
      ),
      rotation,
    };
  }
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const trunk: IAutoMovieMotionHumanBend.ITrunk = prepareHumanBendTrunk(body)(
    posture,
  );
  // The candidate grips and quarter-phase keys all use the entry trunk.
  const bendOf: ReturnType<ReturnType<typeof AutoMovieMotionHumanBend.prepareSolveAt>> =
    AutoMovieMotionHumanBend.prepareSolveAt({ body, side, fallback: "hang" })({
      posture,
      trunk,
    });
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
  const { pose, fit: sawFit }: ReturnType<typeof useToolPose> = useToolPose({
    kind,
    posed,
    forward,
    down,
    up,
    fit,
  });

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
  const travel: number = prepareMotionHumanTiming({
    solid: true,
    width: context
      .prop(subject)
      .prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === "face",
      )?.width,
  })(
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        pose.grip,
        prepareHumanArmTargetPoint(origin)(context.entry.posture),
      ),
    ),
  );
  const clock: IAutoMovieMotionClock = useToolClock({
    kind,
    work,
    travel,
    cycles,
    modifiers,
  });
  const duration: number = clock.end;
  const ready: number = clock.time("ready");
  const recover: number = clock.time("recover");
  const strokePeriod: number = (recover - ready) / cycles;
  const phaseAt: (t: number) => number = prepareToolWorkPhase(
    ready,
    recover,
    strokePeriod,
    0.5,
  );

  // The turning works: a hammer's head rises about the wrist, the axis
  // across the body; a screwdriver turns about its own line through the
  // work point.
  const turn:
    | ((degrees: number) => IToolGripPose)
    | undefined =
    kind === "hammer"
      ? prepareHumanToolTurn(pose, left, placed(pose.grip, pose.rotation).point)
      : kind === "screwdriver"
        ? prepareHumanToolTurn(pose, forward, on)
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
  const edge: ReturnType<typeof cycle> = cycle(0.5);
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
      k === 0 || k === cycles
        ? 1
        : 1 + spread * humanSkillNormal(draws, 2 * k),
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
  /*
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
    bend: (pose: IToolGripPose, first: boolean): IAutoMovieVector3 => {
      const goal = goalAt(pose);
      const { point, rotation } = goal;
      // Both fits use the same bound entry posture and trunk. Compare the
      // recomposed wrist goal, including signed zero at phase zero.
      if (
        first &&
        sawFit !== undefined &&
        Object.is(point.x, sawFit.point.x) &&
        Object.is(point.y, sawFit.point.y) &&
        Object.is(point.z, sawFit.point.z) &&
        Object.is(rotation.x, sawFit.rotation.x) &&
        Object.is(rotation.y, sawFit.rotation.y) &&
        Object.is(rotation.z, sawFit.rotation.z) &&
        Object.is(rotation.w, sawFit.rotation.w)
      )
        return sawFit.bend;
      return bendOf(goal);
    },
  });

  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    duration,
  );
  /*
   * Compose the unchanged transport around a current or prepared target
   * reader.
   */
  const reaching: (t: number) => number = clock.ratio("reaching", "ready");
  const recovering: (t: number) => number = clock.ratio("recover", "end");
  const weight = (t: number): number => reaching(t) - recovering(t);
  function compose(
    frame: IAutoMovieMotionHumanArmTarget.Frame,
  ): IAutoMovieMotionHumanActionPlan {
    return composeMotionHumanAction({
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
    });
  }
  const composed: IAutoMovieMotionHumanActionPlan = compose(target);
  // The fingers stay closed on the tool as the grip left them.
  const fingers: IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanGripFingers(side)(context.entry.pose);
  const armChannel: "leftArm" | "rightArm" =
    side === "left" ? "leftArm" : "rightArm";
  const handChannel: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  /*
   * Keep the acquired fingers and the rigid contact on the transported hand.
   */
  function finish(
    read: IAutoMovieMotionHumanActionPlan.Read,
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const arm: boolean = channels === undefined || channels.includes(armChannel);
    const hand: boolean = channels === undefined || channels.includes(handChannel);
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
  const grip = humanHeldGrip(held);
  const hold = humanHeldHold(context, held);
  function preparedPlan(source: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanUseTool.IPlan {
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
      : { prepare: () => preparedPlan(composed.prepare!()) }),
  };

  if (context.carrier === undefined) {
    // The placed face certificate covers the round, fixed-angle stir.
    // A hammer changes its working angle at impact, a driver needs its
    // axial roll and a saw puts its teeth along a line. Those tools keep
    // their orientation-dependent re-aim and share the fixed bend setup.
    const workFace: IAutoMovieVector3 | undefined =
      kind === "stir"
        ? AutoMovieEngineQuaternion.rotateVector(edge.rotation, face.point)
        : undefined;
    return prepareToolPlayback({
      plan,
      body,
      side,
      entry: context.entry.posture,
      base: base.posture,
      clock,
      fingers,
      ready,
      recover,
      target,
      compose,
      finish,
      ...(workFace !== undefined
        ? {
            work: {
              contact,
              speed: (2 * Math.PI * work.radius) / strokePeriod,
              face: (t: number): IAutoMovieVector3 => {
                const at: ReturnType<typeof cycle> =
                  ready <= t && t < recover ? cycle(phaseAt(t)) : edge;
                return AutoMovieEngineVector3.add(at.grip, workFace);
              },
            },
          }
        : {}),
    });
  }
  return plan;
}

/*
 * The hand's palm in its own rest axes, the direction `HumanHand.rotation`
 * turns onto the asked palm.
 */
const PALM: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

interface IPlanFace {
  point: IAutoMovieVector3;
  direction: IAutoMovieVector3;
}
