import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanTendHorse,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBaseUnder } from "../../partner-contact/humanBaseUnder";
import { prepareHumanGripFingers } from "../../partner-exchange/prepareHumanGripFingers";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanMountRiderHold } from "../mount-transfers/HumanMountRider";
import { HumanRideHands, type IHumanRideHandsMaterialGrip } from "../riding/HumanRideHands";
import { humanTendHorseDataGripped, HUMAN_TEND_HORSE_DATA_CONTACT } from "./HumanTendHorseData";
import type { IHumanRideHandsHands } from "../riding/IHumanRideHandsHands";
import { type IHumanRideGripTimingTiming } from "../riding/humanRideGripTiming";
import { prepareHumanRideGripTiming } from "../riding/prepareHumanRideGripTiming";
import { preparePlaceRideReinPalm } from "./preparePlaceRideReinPalm";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * A handler's hand on a horse's actual moving contact while the handler stands:
 * brushing, headgear, lead, saddle and a held hoof.
 *
 * The action is an arm overlay: the carrier under it, a stand, a crouch or a
 * walk, owns the handler's feet and trunk. One hand acquires the named contact
 * over `transition` on a minimum-jerk share, holds it, and releases it over
 * `transition`; the contact is read from the horse prop at each film second, so
 * it follows the horse's own responses, such as a hoof the horse lifts. A
 * brushing hand strokes back and forth along the contact's line, one stroke out
 * and back over the hold. While fully held the displayed hand must lie within
 * 10 mm of the contact's surface, or the action refuses: an unreachable care or
 * tack placement is refused, never clamped.
 */
export const HumanTendHorse: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTendHorse> =
  {
    name: "tendHorse",
    overlay: true,
    interrupts: {},
    plan: planHumanTendHorse,
  };

/**
 * Fit and verify the displayed hand against one of the horse's actual moving
 * contacts.
 */
function planHumanTendHorse(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTendHorse>,
): IAutoMovieMotionHumanActionPlan {
  const {
    on,
    side,
    point,
    task,
    duration,
    transition,
  } = context.params;
  const stroke: number = context.params.stroke ?? 0;
  if (
    transition <= 0 ||
    2 * transition >= duration ||
    stroke < 0 ||
    (stroke > 0 && task !== "brush")
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "transition",
      value: transition,
      feasible: null,
      reason:
        "care needs positive acquire, hold and release intervals, and only a brush strokes",
      fix: "Give a transition shorter than half the total seconds and a nonnegative stroke for a brush only.",
    });
  const support: IAutoMovieMotionHumanPropReader = context.prop(on);
  const contact = support.prop.points[point];
  if (contact === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "point",
      value: point,
      feasible: {
        kind: "alternatives",
        values: Object.keys(support.prop.points),
      },
      reason: `${on} has no contact ${point}`,
      fix: "Name one of the horse's contacts.",
    });
  if (context.carrier === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "carrier",
      value: context.entry.base.kind,
      feasible: null,
      reason: "care needs a carrier that owns the handler's stance",
      fix: "Put tendHorse over an authored stand, crouch or walk that yields the requested arm and hand.",
    });
  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    duration,
  );
  const { gripsAt, closures }: IHumanRideHandsHands = HumanRideHands(
    {
      ...context,
      params: {
        on,
        duration,
        hands: side === "left" ? { left: point } : { right: point },
      },
    },
    on,
    support,
    base.posture(0),
    support.frame(context.offset),
    transition,
  );
  const channels = [`${side}Arm`, `${side}Hand`] as const;
  const wrist: AutoMovieHumanoidBone = `${side}Hand`;
  const requested: readonly AutoMovieHumanoidBone[] = [wrist];
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body, requested);
  const readBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    requested,
  );
  // Every care contact is met by the body's measured palm frame, as a rein is: the palm seats on the contact's skin facing it.
  const palm: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    context.body,
    side,
    "palm",
  )();
  const palmPlacement = preparePlaceRideReinPalm(palm);
  const held: IHeldTool | undefined =
    context.params.tool === undefined
      ? undefined
      : heldTool(context, side, palm, context.params.tool);
  // A hand that holds a tool keeps the fingers it closed on the tool for
  // the whole action: the tool, not the horse's contact, is what they
  // grip, and opening them from the carrier's stance would drop the
  // grip's shape at the action's first instant.
  const gripped: IAutoMovieMotionHumanPosture["joints"] | undefined =
    context.params.tool === undefined
      ? undefined
      : prepareHumanGripFingers(side)(context.entry.pose);
  const timing: IHumanRideGripTimingTiming = prepareHumanRideGripTiming(
    transition,
    duration,
  );
  const onShare: number = timing.on;
  const toolGrip: IAutoMovieMotionHumanContactWindow[] =
    context.params.tool === undefined
      ? []
      : [
          {
            part: `${side}Hand`,
            kind: "grip",
            start: 0,
            end: 1,
            support: { kind: "prop", subject: context.params.tool.prop },
          },
        ];
  const offShare: number = timing.off;
  const grasping: boolean = humanTendHorseDataGripped(task);
  const hold = prepareHumanMountRiderHold(context.body, side);
  // The law's goal: the hand on the horse's contact where the horse has
  // it at every second, the fingers closing and opening over the
  // transitions.
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    channels,
    enteredChannels: channels,
    hands: [side],
    events: [
      { name: "careOn", time: onShare * duration },
      { name: "careOff", time: offShare * duration },
    ],
    contacts: [
      {
        part: `${side}Hand`,
        // A care touch (brush, poll, stirrup, hoof) rests the hand on the horse without bearing weight; a held part is gripped.
        kind: grasping ? "grip" : "bear",
        ...(grasping ? {} : { load: 0 }),
        start: onShare,
        end: offShare,
        support: { kind: "prop", subject: on },
      },

      // A held tool stays gripped through the whole action and stays held after it.
      ...toolGrip,
    ],
    ...(context.params.tool === undefined
      ? {}
      : {
          holds: [
            {
              side,
              prop: context.params.tool.prop,
              start: 1,
              ...(context.entry.uses[side] === undefined
                ? {}
                : { use: context.entry.uses[side] }),
            },
          ],
        }),
    posture(t, _channels, projection): IAutoMovieMotionHumanPosture {
      const clamped: number = Math.max(0, Math.min(duration, t));
      const stance: IAutoMovieMotionHumanPosture = base.posture(
        clamped,
        undefined,
        projection,
      );
      const ratio: number = timing.closure(clamped);
      const film: number = context.offset + clamped;
      const reads: ReturnType<typeof gripsAt> = gripsAt(
        film,
        support.frame(film),
      );
      const read: IHumanRideHandsMaterialGrip = (
        side === "left" ? reads.left : reads.right
      )!;

      // One stroke out and back along the contact's line over the hold.
      const along: number =
        stroke === 0 || read.axis === undefined
          ? 0
          : (stroke / 2) *
            (1 -
              Math.cos(
                (2 * Math.PI * Math.max(0, clamped - transition)) /
                  (duration - 2 * transition),
              ));
      // A held tool's face lies `depth` beyond the palm along the palm's normal, so the palm stays that far off the contact.
      const surface: IAutoMovieVector3 =
        along === 0
          ? read.point
          : AutoMovieEngineVector3.addScaled(read.point, read.axis!, along);
      const grip: IHumanRideHandsMaterialGrip = {
        ...read,
        reinPalm: palmPlacement,
        point:
          held === undefined
            ? surface
            : AutoMovieEngineVector3.addScaled(
                surface,
                read.normal,
                held.depth,
              ),
      };
      const hand: ReturnType<typeof hold> = hold(
        stance,
        grip,
        1,
        (side === "left" ? closures.left : closures.right) ?? {},
      );
      const fingers: IAutoMovieMotionHumanPosture["joints"] = {
        ...gripped,
      };
      for (const [bone, closed] of gripped === undefined
        ? Object.entries(hand.fingers)
        : []) {
        if (closed === undefined) continue;
        const open: readonly [number, number, number] = stance.joints[
          bone as AutoMovieHumanoidBone
        ] ?? [0, 0, 0];
        fingers[bone as AutoMovieHumanoidBone] = [
          open[0] + (closed[0] - open[0]) * ratio,
          open[1] + (closed[1] - open[1]) * ratio,
          open[2] + (closed[2] - open[2]) * ratio,
        ];
      }
      const shown: IAutoMovieMotionHumanPosture = {
        ...stance,
        limbs:
          side === "left"
            ? { ...stance.limbs, leftArm: hand.arm }
            : { ...stance.limbs, rightArm: hand.arm },
        joints: { ...stance.joints, ...fingers },
      };
      if (ratio === 1) {
        const pose: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
          resolve(shown);
        const actual: IAutoMovieResolvedBone =
          readBones(pose.pose)[AutoMovieEngineBoneIndex[wrist]]!;
        const effector: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          actual.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            actual.worldRotation,
            hand.arm.contact ?? palm.point,
          ),
        );
        const skin: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
          grip.point,
          grip.normal,
          grip.radius ?? 0,
        );

        // With a tool, the displayed working face must lie on the contact's surface; otherwise the palm must lie on its skin.
        const distance: number =
          held === undefined
            ? AutoMovieEngineVector3.distance(effector, skin)
            : Math.abs(
                AutoMovieEngineVector3.dot(
                  AutoMovieEngineVector3.subtract(
                    AutoMovieEngineVector3.add(
                      actual.worldPosition,
                      AutoMovieEngineQuaternion.rotateVector(
                        actual.worldRotation,
                        held.face,
                      ),
                    ),
                    AutoMovieEngineVector3.addScaled(
                      surface,
                      read.normal,
                      read.radius ?? 0,
                    ),
                  ),
                  read.normal,
                ),
              );
        if (distance > HUMAN_TEND_HORSE_DATA_CONTACT)
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: "careReach",
            value: distance,
            feasible: {
              kind: "range",
              minimum: 0,
              maximum: HUMAN_TEND_HORSE_DATA_CONTACT,
              unit: "m",
            },
            reason: `the displayed ${side} palm at ${JSON.stringify(effector)} misses ${on}.${point} at ${JSON.stringify(skin)} by ${distance} m at film second ${film}`,
            fix: "Stand the handler within reach of the horse's contact.",
          });
      }
      return shown;
    },
  };

  // The arm reaches the horse, tends it and comes back on one planned
  // trajectory from the arm the entry shows, so it never snaps at the
  // onset or the release.
  return trajectoryArmGoal({
    context,
    plan: goals,
    side,
    span: {
      start: 0,
      ready: transition,
      relax: duration - transition,
      end: duration,
    },
  });
}

/**
 * Read where a held tool's working face sits in the holding hand, from the
 * displayed hand and tool where the action begins, as a put-down reads its held
 * offset.
 */
function heldTool(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTendHorse>,
  side: AutoMovieHumanSide,
  palm: IAutoMovieMotionHumanHand.IFrame,
  tool: IAutoMovieMotionHumanTendHorse.ITool,
): IHeldTool {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(tool.prop);
  const face: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (contact: IAutoMovieAffordance): boolean => contact.id === tool.face,
  );
  if (face === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "tool",
      value: tool.face,
      feasible: null,
      reason: `${tool.prop} has no contact ${tool.face}`,
      fix: "Name the held tool's working contact.",
    });
  const hand: IAutoMovieResolvedBone = preparePoseBones(context.body, [
    side === "left" ? "leftHand" : "rightHand",
  ])(context.entry.pose)[
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand
  ]!;
  const frame: IAutoMovieRigidTransform = reader.frame(context.offset);
  const world: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      face.frame.translation,
    ),
  );
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(hand.worldRotation),
    AutoMovieEngineVector3.subtract(world, hand.worldPosition),
  );
  return {
    face: local,
    depth: AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(local, palm.point),
      palm.normal,
    ),
  };
}

/**
 * A held tool's working face in the holding hand's wrist frame, and how far
 * beyond the palm it lies.
 */
interface IHeldTool {
  /**
   * The face's centre in the wrist frame, metres.
   */
  face: IAutoMovieVector3;

  /**
   * The face's distance beyond the palm along the palm's normal, metres.
   */
  depth: number;
}
