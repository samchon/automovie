import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropHold,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { humanArmMoveMove } from "../../compose/internal/AutoMovieMotionHumanArmMove";
import { humanArmTargetOrigin } from "../../compose/internal/humanArmTargetOrigin";
import { humanArmTargetPoint } from "../../compose/internal/humanArmTargetPoint";
import { prepareHumanArmTargetTarget } from "../../compose/internal/prepareHumanArmTargetTarget";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanElbowPath } from "../../compose/internal/prepareHumanElbowPath";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { BowViolinData } from "./BowViolinData";
import { bowViolinGrip } from "./bowViolinGrip";
import { bowViolinHairAxis } from "./bowViolinHairAxis";
import { bowViolinStroke } from "./bowViolinStroke";
import { humanHeldPoint } from "../../compose/internal/humanHeldPoint";
import { humanTimingAimed } from "../../compose/internal/humanTimingAimed";
import { prepareHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { alignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";

/*
 * One scored open-string stroke, with free coordination in the arm and the
 * lift after the last scored instant.
 */
export const bowViolin: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBowViolinParams> & {
  name: "bowViolin";
} = {
  name: "bowViolin",
  overlay: true,
  interrupts: {},
  plan: planStroke,
};

// Konczak, Vander Velden and Jaeger (2009, DOI 10.3200/JMBR.41.3.243-252)
// measured less proximal excursion with practice. The elbow height used here
// and its 1 Hz band are provisional models of that directional effect.
const WANDER: IAutoMovieMotionHumanVariation.IRange = {
  key: "bowViolin.elbowWander",
  novice: BowViolinData.WANDER_NOVICE,
  elite: BowViolinData.WANDER_ELITE,
  unit: "m",
  axis: "path",
  source: {
    type: "provisional",
    missing: "the bowing elbow's height excursion by violin proficiency",
  },
};

// Verrel et al. (2013, DOI 10.3389/fnhum.2013.00157) report differences in
// coordination at the same bow reversal, not the length of a free violin lift.
const LIFT: IAutoMovieMotionHumanVariation.IRange = {
  key: "bowViolin.lift",
  novice: 0.4,
  elite: 0.3,
  unit: "s",
  axis: "speed",
  source: {
    type: "provisional",
    missing:
      "the time to lift the bow clear after a stroke by violin proficiency",
  },
};

type Instant = "start" | "approach" | "ready" | "contact" | "lift" | "end";

/*
 * Place the bow from its held frame, then pose its hand on the four stroke
 * phases.
 */
function planStroke(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBowViolinParams>,
): IAutoMovieMotionHumanActionPlan {
  const {
    body,
    entry,
    params,
  }: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBowViolinParams> =
    context;
  const stroke: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    params.duration ?? 1,
    0,
    "s",
  );
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    "right",
    params.bow,
  );
  const violin: IAutoMovieMotionHumanPropReader = context.prop(params.violin);
  const bar: IAutoMovieAffordance | undefined = violin.prop.affordances?.find(
    (affordance: IAutoMovieAffordance): boolean =>
      affordance.id === params.string && affordance.kind === "bar",
  );
  if (
    !violin.prop.fixed ||
    violin.prop.motion !== undefined ||
    violin.prop.worn !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "violin",
      value: params.violin,
      reason: "the bow stroke requires a fixed violin",
      fix: "stage the violin as a fixed prop at the bowing pose",
    });
  if (
    (params.string !== "string1" && params.string !== "string4") ||
    bar?.length === undefined ||
    bar.length <= 0
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "string",
      value: params.string,
      reason: "the stroke needs a bar at an outer violin string",
      fix: "use string1 or string4 of createInstrument's violin",
    });

  const world: IAutoMovieRigidTransform = violin.frame(context.start);
  const axes: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    world.rotation,
    bar.frame.rotation,
  );
  const longitudinal: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(axes, BowViolinData.X);
  const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    axes,
    BowViolinData.Y,
  );
  const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      world.position,
      AutoMovieEngineQuaternion.rotateVector(
        world.rotation,
        bar.frame.translation,
      ),
    ),
    AutoMovieEngineVector3.scale(longitudinal, -0.4 * bar.length),
  );

  // Across the instrument, the hair rises toward the other three strings.
  const hairAxis: IAutoMovieVector3 = bowViolinHairAxis(
    longitudinal,
    outward,
    params.string,
  );
  const frog: IAutoMovieMotionHumanHeld.IPointResult = humanHeldPoint(
    held,
    "hairFrog",
  );
  const tip: IAutoMovieMotionHumanHeld.IPointResult = humanHeldPoint(
    held,
    "hairTip",
  );
  const hair: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    tip.point,
    frog.point,
  );
  const length: number = AutoMovieEngineVector3.length(hair);
  if (
    length <= 0 ||
    Math.abs(
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.scale(hair, 1 / length),
        frog.direction,
      ),
    ) > 1e-6
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "bow",
      value: params.bow,
      reason:
        "the bow's hair endpoints must be distinct with a transverse frog normal",
      fix: "hold a bow with hairFrog and hairTip as in AutoMovieArchetypeInstrument.createViolinBow",
    });
  const rotation: IAutoMovieQuaternion = alignHumanHandSurface(
    { normal: hair, forward: frog.direction },
    { normal: hairAxis, forward: AutoMovieEngineVector3.scale(outward, -1) },
  );
  const grip: (share: number, lift: number) => IAutoMovieVector3 =
    bowViolinGrip(contact, outward, rotation, frog.point, hair);
  const origin: IAutoMovieMotionHumanArmTarget.IOrigin =
    humanArmTargetOrigin(
      body,
      poseBones(body, entry.pose),
      { origin: entry.posture.root, yaw: entry.posture.yaw },
      "right",
      "grip",
    );
  const reach: number = humanTimingAimed(
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        grip(bowViolinStroke.from(params.direction), BowViolinData.CLEARANCE),
        humanArmTargetPoint(entry.posture, origin),
      ),
    ),
    0.03,
  );
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: reach, fixed: true },
        { name: "ready", length: 0.2, fixed: true },
        { name: "contact", length: stroke, fixed: true },
        { name: "lift", length: { type: "range", range: LIFT } },
      ],
    });
  const stroked: ReturnType<typeof bowViolinStroke> = bowViolinStroke(
    phases.clock,
    params.direction,
    BowViolinData.CLEARANCE,
  );
  const base: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const surface: IAutoMovieVector3 = HumanHand.offset(
    body,
    "right",
    "grip",
  ).point;
  const wrist: ReturnType<typeof prepareHumanHandSurface> =
    prepareHumanHandSurface(surface, rotation);
  function pointAt(time: number): IAutoMovieVector3 {
    const at: bowViolinStroke.IStroke = stroked(time);
    return grip(at.share, at.lift);
  }
  const elbow: (seconds: number) => IAutoMovieVector3 = prepareHumanElbowPath(
    phases.duration,
    [phases.at("ready"), phases.at("contact"), phases.at("lift")],
    (seconds: number): IAutoMovieMotionHumanBend.ISolve => ({
      body,
      posture: base.posture(seconds),
      side: "right",
      rotation,
      point: wrist(pointAt(seconds)).point,
    }),
  );
  const emit: ReturnType<typeof prepareHumanArmTargetTarget> =
    prepareHumanArmTargetTarget(
      body,
      "right",
      "grip",
      "relaxed",
    );
  const wander: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: WANDER });
  const noise: ReturnType<
    typeof AutoMovieEngineMotionSampling.seededSmoothNoisePrepare
  > = AutoMovieEngineMotionSampling.seededSmoothNoisePrepare(
    context.random("elbowWander"),
    phases.duration,
    1,
  );
  const steady: (seconds: number) => number = phases.shape({
    keys: [
      { at: "ready", value: 0 },
      { at: "contact", value: 1 },
      { at: "lift", value: 1 },
      { at: "end", value: 0 },
    ],
  });
  function target(
    _posture: IAutoMovieMotionHumanPosture,
    time: number,
  ): IAutoMovieMotionHumanArmTarget.ITarget {
    const bend: IAutoMovieVector3 = elbow(time);
    return emit({
      point: pointAt(time),
      rotation,
      bend: {
        ...bend,
        y: bend.y + wander.value * steady(time) * noise(time / phases.duration),
      },
    });
  }
  const arm: IAutoMovieMotionHumanPrimitive = humanArmMoveMove({
    body,
    side: "right",
    from: 0,
    to: phases.duration,
    origin,
    target,
    weight: (seconds: number): number =>
      phases.share("approach", "ready", seconds),
  });
  const composed: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanAuthoring.act(context, {
      base,
      phases,
      decisive: "contact",
      parts: [
        AutoMovieMotionHumanAuthoring.part({
          primitives: [arm],
          variations: [wander.use],
        }),
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: params.bow,
          sides: ["right"],
          from: "start",
          to: "end",
        }),
      ],
    });
  const fingers: IAutoMovieMotionPropHold["fingers"] = composed.holds?.find(
    (hold: IAutoMovieMotionPropHold): boolean =>
      hold.side === "right" && hold.prop === params.bow,
  )?.fingers;
  const endpoints: readonly NonNullable<
    IAutoMovieHumanLimbGoal["limits"]
  >[number][] = [frog.point, tip.point].map((point: IAutoMovieVector3) => ({
    contact: AutoMovieEngineVector3.add(surface, point),
    bound: 0.002,
  }));
  const goals: IAutoMovieMotionHumanActionPlan = {
    ...composed,
    posture: (
      ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
    ): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = composed.posture(...args);
      const arm: IAutoMovieHumanLimbGoal | undefined = posture.limbs.rightArm;
      return {
        ...posture,
        joints: { ...posture.joints, ...fingers },
        limbs:
          arm === undefined
            ? posture.limbs
            : {
                ...posture.limbs,
                rightArm: { ...arm, limits: endpoints },
              },
      };
    },
  };
  return trajectoryArmGoal({
    context,
    plan: goals,
    side: "right",
    span: {
      start: 0,
      ready: phases.at("ready"),
      relax: phases.duration,
      end: phases.duration,
    },
  });
}
