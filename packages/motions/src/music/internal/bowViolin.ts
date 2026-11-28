import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArm } from "../../compose/internal/AutoMovieMotionHumanArm";
import { AutoMovieMotionHumanArmTarget } from "../../compose/internal/AutoMovieMotionHumanArmTarget";
import { AutoMovieMotionHumanBase } from "../../compose/internal/AutoMovieMotionHumanBase";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { courseArmGoal } from "../../compose/internal/courseArmGoal";
import { motionClock } from "../../compose/internal/motionClock";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { motionHumanTiming } from "../../compose/internal/motionHumanTiming";
import { prepareHumanElbowPath } from "../../compose/internal/prepareHumanElbowPath";
import { HumanGrip } from "../../handling/internal/HumanGrip";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { HumanHand } from "../../posture/internal/HumanHand";
import { placeHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { poseBones } from "../../posture/internal/poseBones";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { BowViolinData } from "./BowViolinData";
import { bowViolinGrip } from "./bowViolinGrip";
import { bowViolinHairAxis } from "./bowViolinHairAxis";
import { bowViolinStroke } from "./bowViolinStroke";

/*
 * One staged open-string violin stroke with a held bow. Register this law with
 * AutoMovieMotionHumanChain.extend and AutoMovieMotionHumanPerformance.laws. The bow moves to a raised ready
 * pose, lowers to contact, slides frog-to-tip or tip-to-frog during the stroke
 * and leaves the string after lift, still in the hand.
 *
 * The straight hair line is perpendicular to the selected string, following the
 * straight-stroke condition in Schoonderwaldt (2010, DOI 10.3813/AAA.918314).
 * The sounding point is one tenth of the bar's length from the bridge, as in
 * the range for a sustained note in Schoonderwaldt (2009, DOI
 * 10.1121/1.3203209, Fig. 1). The provisional stroke travels over 18–42% of the
 * playable hair. Inclination clears the other strings on the simplified
 * coplanar instrument. The performer moves the right arm and holds the same
 * grip throughout. The violin is staged as a fixed prop. This geometry models
 * contact only, with hair deflection and note acoustics outside the law.
 */
export const bowViolin: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBowViolinParams> &
  IBowViolin = {
  name: "bowViolin",
  overlay: true,
  interrupts: {},
  plan: planStroke,
};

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
  const stroke: number = HumanBound.above(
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
  const frog: IAutoMovieMotionHumanHeld.IPointResult = motionHumanHeld.point(
    held,
    "hairFrog",
  );
  const tip: IAutoMovieMotionHumanHeld.IPointResult = motionHumanHeld.point(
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
  const rotation: IAutoMovieQuaternion = HumanHand.align(
    { normal: hair, forward: frog.direction },
    { normal: hairAxis, forward: AutoMovieEngineVector3.scale(outward, -1) },
  );
  const grip: (share: number, lift: number) => IAutoMovieVector3 =
    bowViolinGrip(contact, outward, rotation, frog.point, hair);
  const origin: IAutoMovieMotionHumanArmTarget.IOrigin =
    AutoMovieMotionHumanArm.origin(
      body,
      poseBones(body, entry.pose),
      { origin: entry.posture.root, yaw: entry.posture.yaw },
      "right",
      "grip",
    );
  const reach: number = motionHumanTiming.aimed(
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        grip(bowViolinStroke.from(params.direction), BowViolinData.CLEARANCE),
        AutoMovieMotionHumanArm.point(entry.posture, origin),
      ),
    ),
    0.03,
  );
  const clock: IAutoMovieMotionClock = motionClock.sequence([
    { name: "approach", seconds: reach },
    { name: "ready", seconds: 0.2 },
    { name: "contact", seconds: stroke },
    { name: "lift", seconds: 0.2 },
  ]);
  const stroked: ReturnType<typeof bowViolinStroke> = bowViolinStroke(
    clock,
    params.direction,
    BowViolinData.CLEARANCE,
  );
  const base: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.under(
    context,
    clock.duration,
  );
  const surface: IAutoMovieVector3 = HumanHand.offset(
    body,
    "right",
    "grip",
  ).point;
  const wrist: ReturnType<typeof placeHumanHandSurface.prepare> =
    placeHumanHandSurface.prepare(surface, rotation);
  function pointAt(time: number): IAutoMovieVector3 {
    const at: bowViolinStroke.IStroke = stroked(time);
    return grip(at.share, at.lift);
  }
  const elbow: (seconds: number) => IAutoMovieVector3 = prepareHumanElbowPath(
    clock.duration,
    [clock.at("ready"), clock.at("contact"), clock.at("lift")],
    (seconds: number): IAutoMovieMotionHumanBend.ISolve => ({
      body,
      posture: base.posture(seconds),
      side: "right",
      rotation,
      point: wrist(pointAt(seconds)).point,
    }),
  );
  const emit: ReturnType<typeof AutoMovieMotionHumanArmTarget.prepareTarget> =
    AutoMovieMotionHumanArmTarget.prepareTarget(
      body,
      "right",
      "grip",
      "relaxed",
    );
  // Skill steadies the bowing elbow. A novice's elbow height wanders about the
  // planned path through the stroke and an elite's barely does, while the hand
  // and the bow's contact keep their planned course and only the arm's swivel
  // moves. Bowing-arm joint coordination changes with practice (Konczak,
  // vander Velden and Jaeger 2009, J Mot Behav 41:243); the wander amplitudes
  // and their 1 Hz band are provisional.
  const wander: number = HumanSkill.quantity(
    context.skill,
    "path",
    BowViolinData.WANDER_NOVICE,
    BowViolinData.WANDER_ELITE,
  );
  const noise: ReturnType<
    typeof AutoMovieEngineMotionSampling.seededSmoothNoisePrepare
  > = AutoMovieEngineMotionSampling.seededSmoothNoisePrepare(
    context.random("elbowWander"),
    clock.duration,
    1,
  );
  const steady: (seconds: number) => number = motionClock.prepareEnvelope(
    clock,
    ["ready", "contact"],
    ["lift", "end"],
  );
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
        y: bend.y + wander * steady(time) * noise(time / clock.duration),
      },
    });
  }
  const arm: IAutoMovieMotionHumanPrimitive = AutoMovieMotionHumanArm.move({
    fixedShape: "relaxed",
    body,
    side: "right",
    from: 0,
    to: clock.duration,
    origin,
    target,
    weight: (seconds: number): number =>
      clock.progress("approach", "ready", seconds),
  });
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base,
    clock,
    contact: "contact",
    primitives: [arm],
  });
  const fingers: IAutoMovieMotionHumanPosture["joints"] = HumanGrip.fingers(
    entry.pose,
    "right",
  );
  const endpoints: readonly NonNullable<
    IAutoMovieHumanLimbGoal["limits"]
  >[number][] = [frog.point, tip.point].map((point: IAutoMovieVector3) => ({
    contact: AutoMovieEngineVector3.add(surface, point),
    bound: 0.002,
  }));
  const goals: IAutoMovieMotionHumanActionPlan = {
    ...composed,
    contacts: [...composed.contacts, motionHumanHeld.grip(held)],
    holds: [motionHumanHeld.hold(context, held)],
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
  return courseArmGoal({
    context,
    plan: goals,
    side: "right",
    span: {
      start: 0,
      ready: clock.at("ready"),
      relax: clock.duration,
      end: clock.duration,
    },
  });
}

/*
 * The record of `IBowViolin`'s site.
 */
type IBowViolin = {
  name: "bowViolin";
};
