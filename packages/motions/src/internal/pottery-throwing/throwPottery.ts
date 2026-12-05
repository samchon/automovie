import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanThrowPottery,
  IAutoMovieMotionPropDrive,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IHumanTrunkPoseWrist } from "../trunk-pose/IHumanTrunkPoseWrist";
import type { IPotteryThrowContact } from "./IPotteryThrowContact";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { composeMotionHumanAction } from "../phase-clock/composeMotionHumanAction";
import { humanArmCarryCarried } from "../arm-trajectory/humanArmCarryCarried";
import { humanArmPlannedTogether } from "../arm-pose-planning/humanArmPlannedTogether";
import { humanBaseUnder } from "../partner-contact/humanBaseUnder";
import { humanTimingTransport } from "../partner-contact/humanTimingTransport";
import { motionClockPhrase } from "../staged-motion/partner-sequences/motionClockPhrase";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { humanTrunkPoseMoving } from "../trunk-pose/humanTrunkPoseMoving";
import { prepareHumanTrunkPoseLean } from "../trunk-pose/prepareHumanTrunkPoseLean";
import { prepareHumanTrunkPoseLeast } from "../trunk-pose/prepareHumanTrunkPoseLeast";
import { POTTERY_THROW_CONTACTS } from "./POTTERY_THROW_CONTACTS";
import { POTTERY_THROW_RPM } from "./POTTERY_THROW_RPM";
import { throwPotteryRise } from "./throwPotteryRise";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * Draw up a clay wall on a turning wheel with both hands. Register as
 * `throwPottery`.
 *
 * The right palm lies on the wall's `outside` face and the left on its `inside`
 * face, each placed by the wrist that puts the palm's surface on the face
 * (`placeHumanHandSurface`'s rule) with the hand's entry attitude. The faces
 * ride the wheel's `raise` slider, which the pull drives from its travel at the
 * start up by `rise` over `seconds`, so both palms rise with the wall and its
 * height grows monotonically; the trunk leans forward over the wheel, by the
 * least hip hinge (`HumanTrunkPose`) that brings every palm place within the
 * arms, coming in and going out with the hands; the head's crank turns at `rpm`
 * throughout. The clay is round about the head's axis, so each palm stays on
 * the same surface in the turning head's frame. The hands reach the wall over
 * the transport movement time and leave over another. Events: `strokeStart` and
 * `strokeEnd` bound the pull.
 *
 * Refusals: a wheel without its head, rise or wall faces; a rise outside the
 * wheel's; a non-positive duration; a face beyond either arm.
 */
export const throwPottery: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanThrowPottery.IParams> =
  {
    name: "throwPottery",
    interrupts: {
      any: [
        {
          window: { start: "strokeEnd", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
    },
    plan,
  };

/**
 * Admit the wheel, then place both palms on the rising wall and drive it.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrowPottery.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanThrowPottery.IParams = context.params;
  if (p.duration <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "duration",
      value: p.duration,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "s",
      },
      reason: "a pull needs a positive duration",
      fix: "give the pull's duration in seconds",
    });
  const wheel: IAutoMovieMotionHumanPropReader = context.prop(p.wheel);
  function site(id: string): IAutoMovieAffordance {
    const found: IAutoMovieAffordance | undefined =
      wheel.prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === id,
      );
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "wheel",
        value: p.wheel,
        feasible: null,
        reason: `${p.wheel} declares no ${id}`,
        fix: "give a wheel with a head crank, a raise slider and outside and inside faces",
      });
    return found;
  }
  site("head");
  const raise: IAutoMovieAffordance = site("raise");
  const travel: number = raise.travel ?? 0;
  const start: number = wheel.state?.(context.offset)?.["raise"] ?? 0;
  const rise: number = throwPotteryRise(p.rise, travel, start);
  const frame: IAutoMovieRigidTransform = wheel.frame(context.offset);
  // A wall face at a lift of the wall: its affordance is read once.
  function prepareFace(id: string): (lift: number) => IAutoMovieVector3 {
    const translation: IAutoMovieVector3 = site(id).frame.translation;
    return (lift: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          AutoMovieEngineVector3.add(translation, {
            x: 0,
            y: start + lift,
            z: 0,
          }),
        ),
      );
  }
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body)(
    context.entry.pose,
  );
  function turn(side: AutoMovieHumanSide): IAutoMovieQuaternion {
    return bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldRotation;
  }
  function local(side: AutoMovieHumanSide): IAutoMovieVector3 {
    return humanHandPrepareOffset(context.body, side, "palm")().point;
  }
  // One hand's wrist at a lift of the wall: the face, and the palm's offset
  // turned with the hand, are the hand's own.
  function prepareWrist(
    side: AutoMovieHumanSide,
    id: string,
  ): (lift: number) => IAutoMovieVector3 {
    const face: (lift: number) => IAutoMovieVector3 = prepareFace(id);
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      turn(side),
      local(side),
    );
    return (lift: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(face(lift), offset);
  }
  const wrists: Record<AutoMovieHumanSide, (lift: number) => IAutoMovieVector3> =
    {
      right: prepareWrist("right", "outside"),
      left: prepareWrist("left", "inside"),
    };
  // The trunk leans over the wheel as little as brings both palms' places,
  // from the wall's start to its top, within the arms.
  const asked: IHumanTrunkPoseWrist[] = POTTERY_THROW_CONTACTS.flatMap(
    (pair: IPotteryThrowContact): IHumanTrunkPoseWrist[] =>
      [0, rise].map(
        (lift: number): IHumanTrunkPoseWrist => ({
          side: pair.side,
          point: wrists[pair.side](lift),
          rotation: turn(pair.side),
        }),
      ),
  );
  const forward: number = prepareHumanTrunkPoseLeast(
    context,
    asked.map((wrist: IHumanTrunkPoseWrist) => wrist.side),
  )(asked);

  const tempo: number = context.tempo ?? 1;
  function reachOf(side: AutoMovieHumanSide): number {
    return AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        wrists[side](0),
        bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldPosition,
      ),
    );
  }
  const transport: number =
    tempo *
    humanTimingTransport(
      Math.max(reachOf("right"), reachOf("left")),
    );
  const clock: IAutoMovieMotionClock = motionClockPhrase({
    prepare: transport,
    attack: tempo * p.duration,
    retract: transport,
  });
  const ready: number = clock.time("strokeStart");
  const done: number = clock.time("strokeEnd");
  const stroke: number = done - ready;
  function lift(t: number): number {
    const u: number = Math.min(1, Math.max(0, (t - ready) / stroke));
    return rise * u * u * (3 - 2 * u);
  }
  const envelope: (t: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  function arm(side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive {
    const wristAt: (lift: number) => IAutoMovieVector3 = wrists[side];
    const turned: IAutoMovieQuaternion = turn(side);
    const palm: IAutoMovieVector3 = local(side);
    const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
      context.body,
      side,
    )(context.entry.posture);
    return humanArmCarryCarried({
      body: context.body,
      side,
      start: 0,
      end: clock.end,
      span: { start: 0, ready, relax: done, end: clock.end },
      // The whole clock is the law's own, lengthened by a slower tempo.
      together: humanArmPlannedTogether(context.handover, true, context.tempo),
      rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
      weight: envelope,
      goal: (
        _posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieHumanLimbGoal => ({
        point: wristAt(lift(t)),
        rotation: turned,
        contact: palm,
        bend,
      }),
    });
  }
  const under: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    clock.end,
  );
  const leanOf: ReturnType<typeof prepareHumanTrunkPoseLean> =
    prepareHumanTrunkPoseLean(context.body);
  const base: IAutoMovieMotionHumanActionPlan = {
    ...humanTrunkPoseMoving(under, forward),
    posture: (t: number): IAutoMovieMotionHumanPosture =>
      leanOf(under.posture(t), forward * envelope(t)),
  };
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base,
    clock,
    primitives: [arm("right"), arm("left")],
    contact: "strokeStart",
  });
  const spin: number = ((p.rpm ?? POTTERY_THROW_RPM) * 360) / 60;
  const head: number = wheel.state?.(context.offset)?.["head"] ?? 0;
  const drives: IAutoMovieMotionPropDrive[] = [
    {
      prop: p.wheel,
      articulation: "head",
      start: 0,
      end: 1,
      travel: (t: number): number => head + spin * t,
    },
    {
      prop: p.wheel,
      articulation: "raise",
      start: ready / clock.end,
      end: done / clock.end,
      travel: (t: number): number => start + lift(t),
    },
  ];
  return {
    ...composed,
    hands: ["right", "left"],
    drives,
    contacts: [
      ...composed.contacts,
      ...POTTERY_THROW_CONTACTS.map(
        (pair: IPotteryThrowContact): IAutoMovieMotionHumanContactWindow => ({
          part: pair.side === "left" ? "leftHand" : "rightHand",
          kind: "bear",
          region: pair.side === "left" ? "palmLeft" : "palmRight",
          start: ready / clock.end,
          end: done / clock.end,
          support: { kind: "prop", subject: p.wheel },
        }),
      ),
    ],
  };
}
