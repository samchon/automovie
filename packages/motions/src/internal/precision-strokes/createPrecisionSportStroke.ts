import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import type { IMotionIntervalPrepared } from "../phase-clock/IMotionIntervalPrepared";
import { motionHumanHeld } from "../compose/motionHumanHeld";
import { prepareHumanArmTargetGoal } from "../arm-targeting/prepareHumanArmTargetGoal";
import { prepareMotionClock } from "../floor-support/kneeling/prepareMotionClock";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { planStrikingBlade } from "../striking-blade/planStrikingBlade";
import { prepareStrikingHeldPoint } from "../striking-held/prepareStrikingHeldPoint";
import { prepareTurnedStrikingBlade } from "../striking-blade/prepareTurnedStrikingBlade";
import { readStrikingHeldInterrupts } from "../striking-held/readStrikingHeldInterrupts";
import {
  type IPrecisionStrokeFormsForm,
  precisionStrokeFormsClock,
  precisionStrokeFormsHanded,
  preparePrecisionStrokeFormsSwing,
} from "./PrecisionStrokeForms";
import { PRECISION_STROKE_KEYS_FINISH, PRECISION_STROKE_KEYS_COIL } from "./PrecisionStrokeKeys";
import { precisionStrokeTool, type IPrecisionStrokeToolStrokeTool } from "./precisionStrokeTool";
import { prepareAddressPrecisionStroke } from "./prepareAddressPrecisionStroke";
import { prepareTrajectoryPrecisionStroke } from "./prepareTrajectoryPrecisionStroke";
import type { IBall as IHumanBallBall } from "../ballStrike/human-ball/IBall";
import { preparePlaced as humanBallPreparePlaced } from "../ballStrike/human-ball/preparePlaced";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { prepareRotation } from "../hand-placement/human-hand/prepareRotation";

/**
 * Build one row of the held stroke planner. All rows use a resolved ball
 * surface, with a witnessed hand-to-implement-to-ball chain at the authored
 * event. The line and arc paths share the holding and fitting machinery of
 * StrikingBlade.
 */
export function createPrecisionSportStroke<P extends Stroke>(
  name: string,
  form: IPrecisionStrokeFormsForm,
): IAutoMovieMotionHumanActionLaw<P> {
  return {
    name,
    interrupts: readStrikingHeldInterrupts("strokeEnd"),
    physical: true,
    plan(
      context: IAutoMovieMotionHumanActionContext<P>,
    ): IAutoMovieMotionHumanActionPlan {
      const { body, params } = context;
      const side: AutoMovieHumanSide = params.hand ?? "right";
      const guide: AutoMovieHumanSide = side === "right" ? "left" : "right";
      const cue: boolean = form.point === "tip";
      const impact: number = positive("impact", params.impact ?? form.impact);
      const speed: number = positive("speed", params.speed);
      const time: number = context.offset + impact;
      const sideBones: ISideBones = side === "left" ? LEFT : RIGHT;
      const guideBones: ISideBones = guide === "left" ? LEFT : RIGHT;
      const clock: IAutoMovieMotionClock = precisionStrokeFormsClock(
        impact,
        form.tempo,
      );
      const prop = context.prop(params.ball);
      const incoming: IAutoMovieRigidTransform = prop.frame(time);
      const ball: IHumanBallBall = humanBallPreparePlaced(prop.prop, "ball")
        .read(incoming);
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        context.prepareAim(params.target)(time).point,
        ball.centre,
      );
      const horizontal: IAutoMovieVector3 = { ...toward, y: 0 };
      if (AutoMovieEngineVector3.length(horizontal) <= 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "target",
          value: params.target,
          reason: "the shot needs a horizontal direction away from the ball",
          fix: "give a target with a distinct horizontal position",
        });
      const direction: IAutoMovieVector3 =
        AutoMovieEngineVector3.normalize(horizontal);

      // The implement as the hand holds it, or the bare palm, read as the
      // address reads it (`precisionStrokeTool`).
      const held: IAutoMovieMotionHumanHeld.IHeld | undefined =
        form.bare === true
          ? undefined
          : motionHumanHeld(context, side, implement(params));
      const entryBones: IAutoMovieResolvedBones = preparePoseBones(body, [
        sideBones.hand,
        sideBones.upperArm,
      ])(context.entry.pose);
      const gripOf: ReturnType<typeof humanHandPrepareFrame> =
        humanHandPrepareFrame(body, side, "grip");
      const palmOf: ReturnType<typeof humanHandPrepareFrame> =
        humanHandPrepareFrame(body, guide, "palm");
      const { tool, face, support }: IPrecisionStrokeToolStrokeTool =
        precisionStrokeTool(body, side, form, held, context.entry.pose);
      const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
      const sign: number = precisionStrokeFormsHanded(form, side);
      // A swinging miss passes one ball's diameter under the ball.
      const contact: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        ball.centre,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(direction, ball.radius),
          AutoMovieEngineVector3.scale(
            up,
            params.miss === true ? 2 * ball.radius : 0,
          ),
        ),
      );
      // The swing as the address judged it (`PrecisionStrokeForms.prepareSwing`):
      // the backswing and the follow-through held in front of the trunk and
      // within reach, linear rows as much as swinging ones.
      const swept: (
        ratio: number,
      ) => IAutoMovieMotionHumanStrikingHeld.IHandFrame =
        preparePrecisionStrokeFormsSwing({
          body,
          form,
          side,
          tool,
          contact,
          direction,
          entry: context.entry.posture,
          shoulder: entryBones[sideBones.upperArmIndex]!.worldPosition,
        });

      const plan: IAutoMovieMotionHumanActionPlan = planStrikingBlade(
        context,
        {
          tool,
          clock,
          path: swept,
          back: 0,
          advance: "none",
          line: direction,
          stay: false,
          // A checked swing is arrested part-way and never meets the ball.
          stop: form.check ?? 1,
          turn: sign * form.turn,
          support,
        },
      );

      // The cue slides while the second hand bears on a fixed point on the bed or rail.
      const bridge: IAutoMovieVector3 | undefined =
        params.bridge === undefined
          ? undefined
          : context.prepareAim(params.bridge)(time).point;
      const bridgeRotation: IAutoMovieQuaternion = prepareRotation(
        guide,
      )({
        fingers: direction,
        palm: AutoMovieEngineVector3.scale(up, -1),
      });
      const bridgeBones: IAutoMovieResolvedBones | undefined =
        bridge === undefined
          ? undefined
          : preparePoseBones(body, [guideBones.hand])(context.entry.pose);
      const bridgeEntry: IAutoMovieVector3 | undefined =
        bridgeBones === undefined ? undefined : palmOf(bridgeBones).point;
      const bridgeGoal: ReturnType<typeof prepareHumanArmTargetGoal> | undefined =
        bridge === undefined
          ? undefined
          : prepareHumanArmTargetGoal(body, guide);
      const bridgeHang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
        AutoMovieMotionHumanBend.prepareHang(body, guide);
      const bridgePoint: ((ratio: number) => IAutoMovieVector3) | undefined =
        bridge === undefined || bridgeEntry === undefined
          ? undefined
          : AutoMovieEngineVector3.prepareLerp(bridgeEntry, bridge);
      const bridgeTurn: ((ratio: number) => IAutoMovieQuaternion) | undefined =
        bridgeBones === undefined
          ? undefined
          : AutoMovieEngineQuaternion.prepareSlerp(
              bridgeBones[guideBones.handIndex]!.worldRotation,
              bridgeRotation,
            );
      // A ball below the standing hand's reach, a golf ball on the ground or
      // a cue ball on the bed, is played from an address stance. A bridged
      // cue keeps at least its lean over the bed with the pelvis upright.
      const address: ReturnType<typeof prepareAddressPrecisionStroke> =
        prepareAddressPrecisionStroke(
          body,
          context.entry.posture,
          context.entry.feet,
          side,
          swept(1).point,
          bridge,
          bridge === undefined ? 0 : BRIDGE_INCLINE,
          bridge === undefined ? Infinity : 0,
        );
      const open: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
        side,
        "flat",
      );
      // A second hand the entry leaves off the implement (a putter carried in
      // one hand to the address) joins its handle over the address and
      // leaves it over the recovery, from and to its own place at the entry,
      // by the stroke's own presence, as the striking hand leaves its hold
      // (`StrikingBlade`) and the bridge hand its entry: the support goal
      // sits on the implement throughout, so read at the stroke's ends it
      // reached the free hand across the upright trunk to the holding hand's
      // side, the forearm through the spine where the arm trajectory must land.
      const freedBones: IAutoMovieResolvedBones | undefined =
        bridge === undefined &&
        held !== undefined &&
        context.entry.holds[guide] !== implement(params)
          ? preparePoseBones(body, [guideBones.hand, guideBones.lowerArm])(
              context.entry.pose,
            )
          : undefined;
      const freedHand: IAutoMovieResolvedBone | undefined =
        freedBones?.[guideBones.handIndex];
      const freedLower: IAutoMovieResolvedBone | undefined =
        freedBones?.[guideBones.lowerArmIndex];
      function joined(
        current: IAutoMovieMotionHumanPosture,
        influence: number,
      ): IAutoMovieMotionHumanPosture {
        const goal: IAutoMovieHumanLimbGoal | undefined = guideBones.goal(
          current.limbs,
        );
        if (freedBones === undefined || goal === undefined || influence >= 1)
          return current;
        const hand: IAutoMovieResolvedBone = freedHand!;
        return {
          ...current,
          limbs: {
            ...current.limbs,
            ...guideBones.arm({
              ...goal,
              point: AutoMovieEngineVector3.prepareLerp(
                hand.worldPosition,
                goal.point,
              )(influence),
              rotation: AutoMovieEngineQuaternion.prepareSlerp(
                hand.worldRotation,
                goal.rotation ?? hand.worldRotation,
              )(influence),
              bend: AutoMovieEngineVector3.prepareLerp(
                freedLower!.worldPosition,
                goal.bend,
              )(influence),
            }),
          },
        };
      }
      const presence: (t: number) => number = clock.envelope(
        ["start", "ready"],
        ["relax", "end"],
      );
      const finishing: IMotionIntervalPrepared = prepareMotionClock(
        clock,
        "stroke",
        "strokeEnd",
      );
      const coiling: IMotionIntervalPrepared = prepareMotionClock(
        clock,
        "start",
        "ready",
      );
      const uncoiling: IMotionIntervalPrepared = prepareMotionClock(
        clock,
        "strokeStart",
        "stroke",
      );
      const prepareStroke = (read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read => (
        t,
        projection,
        evaluation,
      ): IAutoMovieMotionHumanPosture => {
        const influence: number = presence(t);
        // A bare hand meets the ball open and firm, with the heel and palm of
        // a float serve or the fingers of a set, never the fist a bare strike
        // closes, whose curled fingers stand off the palm into the thigh the
        // swing passes (provisional: no measured digit angles).
        const raw: IAutoMovieMotionHumanPosture = read(
          t,
          projection,
          evaluation,
        );
        const planned: IAutoMovieMotionHumanPosture =
          held === undefined
            ? { ...raw, joints: { ...raw.joints, ...open } }
            : raw;
        if (influence <= 0) return joined(planned, 0);
        // The swing's key poses (address, top, contact, finish): two hands
        // on one implement coil the trunk away from the shot to the top of
        // the backswing, uncoil it square into the contact and turn it on
        // toward the shot to the finish, so the arms stay across the front of
        // the chest instead of through it (`PrecisionStrokeKeys`).
        const keyed: IAutoMovieMotionHumanPosture =
          form.oneHand === true || held === undefined || form.sweep === 0
            ? address(planned, influence)
            : // The keys' turn returns with the address over the recovery,
              // by the same influence: held to the end, the finish's turn left
              // the trunk turned under an arm already back at its entry
              // angles, the forearm through the spine, and the trunk jumped
              // back where the stroke's posture hands over.
              prepareTurnedStrikingBlade(
                influence *
                  sign *
                  (PRECISION_STROKE_KEYS_FINISH * finishing.progress(t) -
                    PRECISION_STROKE_KEYS_COIL *
                      coiling.progress(t) *
                      (1 - uncoiling.progress(t))),
              )(address(planned, influence));
        const current: IAutoMovieMotionHumanPosture = keyed;
        if (
          bridge === undefined ||
          bridgeEntry === undefined ||
          bridgeBones === undefined
        )
          return joined(current, influence);
        const goal: IAutoMovieHumanLimbGoal = bridgeGoal!({
          surface: "palm",
          shape: "relaxed",
          point: bridgePoint!(influence),
          rotation: bridgeTurn!(influence),
          bend: bridgeHang(current),
        });
        return {
          ...current,
          limbs: { ...current.limbs, ...guideBones.arm(goal) },
        };
      };
      const posture = prepareStroke(plan.posture);
      const requested: readonly AutoMovieHumanoidBone[] = (
        bridge === undefined
          ? [sideBones.hand]
          : [sideBones.hand, guideBones.hand]
      );
      const posed: IAutoMovieResolvedBones = preparePoseBones(
        body,
        requested,
      )(prepareResolveHumanPosture(body, requested)(posture(impact)).pose);
      const achieved: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
        point: gripOf(posed).point,
        rotation: posed[sideBones.handIndex]!.worldRotation,
      };
      const actual: IAutoMovieVector3 = prepareStrikingHeldPoint(tool)(
        achieved,
      );
      const error: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(actual, contact),
      );
      const tolerance: number = Math.min(0.012, 0.2 * ball.radius);
      if (form.check === undefined && error > tolerance)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "ball",
          value: error,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: tolerance,
            unit: "m",
          },
          reason: `${params.tool ?? `the ${side} hand`}'s working point misses the ball surface by ${error.toFixed(3)} m`,
          fix: "position the performer or choose a grip that reaches the ball at impact",
        });
      const facing: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineQuaternion.rotateVector(achieved.rotation, face),
        direction,
      );
      if (form.check === undefined && facing < 0.95)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "tool",
          value: facing,
          feasible: { kind: "range", minimum: 0.95, maximum: 1, unit: "" },
          reason:
            "the fitted implement meets the ball across its working direction",
          fix: "align the stance and the grip so the working surface faces the shot",
        });

      if (bridge !== undefined) {
        const miss: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            palmOf(posed).point,
            bridge,
          ),
        );
        if (miss > 0.015)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "bridge",
            value: miss,
            feasible: { kind: "range", minimum: 0, maximum: 0.015, unit: "m" },
            reason: `the cue bridge misses its planted palm target by ${miss.toFixed(3)} m`,
            fix: "place the bridge in reach of the guide hand",
          });
      }

      const loft: number = (form.loft * Math.PI) / 180;
      const goals: IAutoMovieMotionHumanActionPlan = {
        ...plan,
        physicalWindow: {
          start: clock.time("strokeStart"),
          end: clock.time("strokeEnd"),
        },
        ...(bridge === undefined ? {} : { hands: [side, guide] }),
        posture,
        preparePosture: (channels) => prepareStroke(plan.preparePosture?.(channels) ?? plan.posture),
        launches:
          params.miss === true || form.check !== undefined
            ? []
            : [
                {
                  prop: params.ball,
                  time: impact,
                  point: incoming.position,
                  rotation: incoming.rotation,
                  velocity: AutoMovieEngineVector3.add(
                    AutoMovieEngineVector3.scale(
                      direction,
                      speed * Math.cos(loft),
                    ),
                    AutoMovieEngineVector3.scale(up, speed * Math.sin(loft)),
                  ),
                  sphere: {
                    radius: ball.radius,
                    centre: AutoMovieEngineQuaternion.rotateVector(
                      AutoMovieEngineQuaternion.inverse(incoming.rotation),
                      AutoMovieEngineVector3.subtract(
                        ball.centre,
                        incoming.position,
                      ),
                    ),
                  },
                },
              ],
      };
      // The cue's bridge hand bears on a fixed point of the bed, so the cue
      // stroke keeps its fitted arms; every other stroke lays its arms as one
      // trajectory on the stroke's goals, both hands on a two-handed grip.
      return cue
        ? goals
        : prepareTrajectoryPrecisionStroke(
            goals,
            body,
            side,
            context.entry.pose,
            clock,
            gripOf(entryBones).point,
            form.oneHand === true || held === undefined ? undefined : guide,
          );
    },
  };
}

/**
 * The shared authorship contract. Cue strokes also name a supporting surface.
 */
type Stroke = IAutoMovieMotionHumanLexiconPrecisionSportParams.IHand &
  Partial<
    Pick<IAutoMovieMotionHumanLexiconPrecisionSportParams.IStroke, "tool">
  > &
  Partial<
    Pick<IAutoMovieMotionHumanLexiconPrecisionSportParams.ICue, "bridge">
  >;

/**
 * The held implement an implement row names; a bare-hand row names none.
 */
function implement(params: Stroke): string {
  if (params.tool !== undefined) return params.tool;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "tool",
    value: params.tool,
    reason: "an implement stroke needs the implement its hand holds",
    fix: "name the held implement in tool",
  });
}

/**
 * One hand's bones: their names for a pose read, their indices into the read,
 * and the arm goal of the posture's limbs that lies at its side.
 */
interface ISideBones {
  hand: "leftHand" | "rightHand";
  lowerArm: "leftLowerArm" | "rightLowerArm";
  upperArm: "leftUpperArm" | "rightUpperArm";
  handIndex: number;
  lowerArmIndex: number;
  upperArmIndex: number;
  goal(
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ): IAutoMovieHumanLimbGoal | undefined;
  arm(goal: IAutoMovieHumanLimbGoal): IAutoMovieMotionHumanPosture["limbs"];
}

const LEFT: ISideBones = {
  hand: "leftHand",
  lowerArm: "leftLowerArm",
  upperArm: "leftUpperArm",
  handIndex: AutoMovieEngineBoneIndex.leftHand,
  lowerArmIndex: AutoMovieEngineBoneIndex.leftLowerArm,
  upperArmIndex: AutoMovieEngineBoneIndex.leftUpperArm,
  goal: (limbs): IAutoMovieHumanLimbGoal | undefined => limbs.leftArm,
  arm: (goal): IAutoMovieMotionHumanPosture["limbs"] => ({ leftArm: goal }),
};

const RIGHT: ISideBones = {
  hand: "rightHand",
  lowerArm: "rightLowerArm",
  upperArm: "rightUpperArm",
  handIndex: AutoMovieEngineBoneIndex.rightHand,
  lowerArmIndex: AutoMovieEngineBoneIndex.rightLowerArm,
  upperArmIndex: AutoMovieEngineBoneIndex.rightUpperArm,
  goal: (limbs): IAutoMovieHumanLimbGoal | undefined => limbs.rightArm,
  arm: (goal): IAutoMovieMotionHumanPosture["limbs"] => ({ rightArm: goal }),
};

/**
 * The cue's least lean over the bed while the bridge hand bears on it, degrees;
 * provisional.
 */
const BRIDGE_INCLINE: number = 27;

/**
 * Positive authored timing and speed, with admission kept at the
 * stroke.
 */
function positive(axis: string, value: number): number {
  if (value > 0) return value;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason: `${axis} must be positive`,
    fix: `give a positive ${axis}`,
  });
}
