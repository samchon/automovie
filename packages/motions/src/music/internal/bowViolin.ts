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
import { prepareHumanArmMoveMove } from "../../compose/internal/AutoMovieMotionHumanArmMove";
import { prepareHumanArmTargetOrigin } from "../../compose/internal/humanArmTargetOrigin";
import { prepareHumanArmTargetPoint } from "../../compose/internal/humanArmTargetPoint";
import { prepareHumanArmTargetTarget } from "../../compose/internal/prepareHumanArmTargetTarget";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanElbowPath } from "../../compose/internal/prepareHumanElbowPath";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { BowViolinData } from "./BowViolinData";
import { bowViolinGrip } from "./bowViolinGrip";
import { bowViolinHairAxis } from "./bowViolinHairAxis";
import { bowViolinStroke } from "./bowViolinStroke";
import { prepareHumanHeldPoint } from "../../compose/internal/humanHeldPoint";
import { prepareHumanTimingAimed } from "../../compose/internal/humanTimingAimed";
import { prepareHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { prepareAlignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";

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

  const world: IAutoMovieRigidTransform = violin.frame(context.offset);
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
  const pointOf: ReturnType<typeof prepareHumanHeldPoint> =
    prepareHumanHeldPoint(held);
  const frog: IAutoMovieMotionHumanHeld.IPointResult = pointOf("hairFrog");
  const tip: IAutoMovieMotionHumanHeld.IPointResult = pointOf("hairTip");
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
  const rotation: IAutoMovieQuaternion = prepareAlignHumanHandSurface({
    normal: hair,
    forward: frog.direction,
  })({
    normal: hairAxis,
    forward: AutoMovieEngineVector3.scale(outward, -1),
  });
  const grip: (share: number, lift: number) => IAutoMovieVector3 =
    bowViolinGrip(contact, outward, rotation, frog.point, hair);
  const origin: IAutoMovieMotionHumanArmTarget.IOrigin =
    prepareHumanArmTargetOrigin(
      body,
      "right",
      "grip",
    )(preparePoseBones(body)(entry.pose), {
      origin: entry.posture.root,
      yaw: entry.posture.yaw,
    });
  const reach: number = prepareHumanTimingAimed(0.03)(
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        grip(bowViolinStroke.from(params.direction), BowViolinData.CLEARANCE),
        prepareHumanArmTargetPoint(origin)(entry.posture),
      ),
    ),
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
  const surface: IAutoMovieVector3 = HumanHand.prepareOffset(
    body,
    "right",
    "grip",
  )().point;
  const wrist: ReturnType<typeof prepareHumanHandSurface> =
    prepareHumanHandSurface(surface, rotation);
  function pointAt(t: number): IAutoMovieVector3 {
    const at: bowViolinStroke.IStroke = stroked(t);
    return grip(at.share, at.lift);
  }
  const elbow: (t: number) => IAutoMovieVector3 = prepareHumanElbowPath(
    phases.end,
    [phases.time("ready"), phases.time("contact"), phases.time("lift")],
    { body, side: "right" },
    (
      t: number,
    ): Omit<IAutoMovieMotionHumanBend.ISolve, "body" | "side" | "fallback"> => ({
      posture: base.posture(t),
      rotation,
      point: wrist(pointAt(t)).point,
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
    typeof AutoMovieEngineMotionSampling.prepareSeededSmoothNoise
  > = AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
    context.random("elbowWander"),
    phases.end,
    1,
  );
  const steady: (t: number) => number = phases.shape({
    keys: [
      { time: "ready", value: 0 },
      { time: "contact", value: 1 },
      { time: "lift", value: 1 },
      { time: "end", value: 0 },
    ],
  });
  function target(
    _posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanArmTarget.ITarget {
    const bend: IAutoMovieVector3 = elbow(t);
    return emit({
      point: pointAt(t),
      rotation,
      bend: {
        ...bend,
        y: bend.y + wander.value * steady(t) * noise(t / phases.end),
      },
    });
  }
  const arm: IAutoMovieMotionHumanPrimitive = prepareHumanArmMoveMove({
    body,
    side: "right",
    start: 0,
    end: phases.end,
    origin,
    target,
    weight: phases.ratio("approach", "ready"),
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
          start: "start",
          end: "end",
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
      ready: phases.time("ready"),
      relax: phases.end,
      end: phases.end,
    },
  });
}
