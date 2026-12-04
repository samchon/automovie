import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBoard,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanAuditModelSegments } from "../../posture/internal/humanAuditModelSegments";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { prepareMixHumanPosture } from "../../posture/internal/prepareMixHumanPosture";
import { HumanBoardAdmit } from "./HumanBoardAdmit";
import {
  HUMAN_BOARD_DATA_SETTLE,
  HUMAN_BOARD_DATA_LET_GO,
  HUMAN_BOARD_DATA_GRASP,
} from "./HumanBoardData";
import {
  type IHumanBoardHandoverHandover,
  humanBoardHandoverPlan,
  prepareHumanBoardHandoverWaist,
} from "./HumanBoardHandover";
import { HumanBoardKey, type IHumanBoardKeyKey } from "./HumanBoardKey";
import {
  HumanMountedFrame,
  type IHumanMountedFrameReader,
  humanMountedFrameMove,
  HUMAN_MOUNTED_FRAME_LOCAL,
  prepareHumanMountedFrameContact,
  prepareHumanMountedFramePartnerHold,
  humanMountedFrameTraced,
} from "../rider-placement/equestrian/HumanMountedFrame";
import {
  humanUnseatPoseReachable,
  prepareHumanUnseatPoseReach,
  prepareHumanUnseatPoseHang,
} from "../rider-placement/equestrian/HumanUnseatPose";
import { prepareHumanBoardHandoverStill } from "./prepareHumanBoardHandoverStill";

/*
 * Board a moving carrier's seat (`IAutoMovieMotionHumanBoard`): in the seat
 * contact's moving frame the root travels from where it takes off to its seated
 * place on the seat by a minimum-jerk share, so it leaves and lands with the
 * seat's own velocity, rising `height` over the straight way on a parabola of
 * the share; the shape blends from the entry into an upright astride seat with
 * the legs hanging (`hangMountedLeg`), a held hand keeping its hold until
 * `LET_GO` of the flight. A hand holding a partner's thigh that the flight
 * carries behind the partner's back hands the hold over: the other hand takes
 * the partner's waist on its own side before the first lets go, as its arm
 * would come through the partner's trunk, so a hand holds the partner
 * throughout (`HumanBoardHandover`). Register `HumanBoard` to use it.
 */
export const HumanBoard: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBoard> =
  {
    name: "board",
    interrupts: {},
    plan: planHumanBoard,
  };

/*
 * Admit the boarding, solve the seated key in the seat's frame, then sample.
 */
function planHumanBoard(context: Context): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanBoard = context.params;
  const flight: number = params.duration ?? 0.6;
  const height: number = params.height ?? 0.3;
  AutoMovieMotionHumanRefusal.Bound.above("duration", flight, 0, "s");
  AutoMovieMotionHumanRefusal.Bound.least("height", height, 0, "m");
  const support: IAutoMovieMotionHumanPropReader = context.prop(params.on);
  const carrier: IHumanMountedFrameReader = HumanMountedFrame(
    support,
    params.on,
    params.seat,
  );
  const start: IAutoMovieRigidTransform = carrier(context.offset);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const from: IAutoMovieMotionHumanPosture = humanMountedFrameMove(
    entry,
    start,
    HUMAN_MOUNTED_FRAME_LOCAL,
  );

  const { seat, behind, key }: IHumanBoardKeyKey = HumanBoardKey(
    context,
    support,
    carrier,
    from,
    flight,
  );
  HumanBoardAdmit(context, carrier, from, key);

  const duration: number = flight + HUMAN_BOARD_DATA_SETTLE;
  const hand: IAutoMovieMotionHumanBoard.IHand | undefined = params.hand;
  // A partner's bone is held on the body's surface, not at its joint inside
  // the body.
  const heldAt: ((t: number) => IAutoMovieVector3) | undefined =
    hand === undefined
      ? undefined
      : hand.contact !== undefined
        ? prepareHumanMountedFrameContact(support, hand.contact)
        : hand.partner !== undefined && hand.bone !== undefined
          ? prepareHumanMountedFramePartnerHold(
              context.performer(hand.partner),
              hand.bone,
            )
          : undefined;
  function held(t: number): IAutoMovieVector3 | undefined {
    return heldAt?.(t);
  }
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const mix: ReturnType<typeof prepareMixHumanPosture> =
    prepareMixHumanPosture(from, key);
  const rootAt: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.root, key.root);
  // The body without its holding hand: the boarding root and shape in the
  // world at a local second.
  function boarding(t: number): IAutoMovieMotionHumanPosture {
    const clamped: number = Math.max(0, Math.min(duration, t));
    const s: number = share(Math.min(1, clamped / flight));
    const shown: IAutoMovieMotionHumanPosture = mix(s);
    shown.root = AutoMovieEngineVector3.add(
      rootAt(s),
      {
        x: 0,
        y: 4 * height * s * (1 - s),
        z: 0,
      },
    );
    return humanMountedFrameMove(
      shown,
      HUMAN_MOUNTED_FRAME_LOCAL,
      carrier(context.offset + clamped),
    );
  }
  // The hand lets go at the last sampled instant up to `LET_GO` of the
  // flight at which its hold is still within the arm's reach of the
  // shoulder (`HumanUnseatPose.reachable` read from that instant back to
  // the take-off): a hold the vaulting body has carried beyond the arm is
  // let go, never chased past the arm's length.
  const release: number =
    hand === undefined
      ? HUMAN_BOARD_DATA_LET_GO * flight
      : (humanUnseatPoseReachable(
          context.body,
          hand.side,
          HUMAN_BOARD_DATA_LET_GO * flight,
          0,
          boarding,
          (t: number) => held(context.offset + t)!,
        ) ?? 0);
  // A hold on a partner the hand would carry behind the partner's back is
  // handed over to the other hand, which takes the partner's waist on its
  // own side before the first lets go (`HumanBoardHandover`).
  // The partner a hand holds, read here where the hand-over reads it, once.
  const holding: IAutoMovieMotionHumanPerformerReader | undefined =
    hand?.partner === undefined ? undefined : context.performer(hand.partner);
  const handover: IHumanBoardHandoverHandover | undefined =
    hand?.partner === undefined
      ? undefined
      : humanBoardHandoverPlan(
          hand!,
          holding!,
          flight,
          context.offset,
          // The holds as the plan's posture writes a hand on the partner (the
          // hand reached to its point on the boarding, the partner's trunk
          // and thighs the rests the arm keeps clear of up to the wrist),
          // admitted by the trajectory's own still problem there.
          prepareHumanBoardHandoverStill(context, hand!, boarding),
        );
  const lets: number =
    handover === undefined ? release : Math.min(release, handover.lets);
  // The other hand closes no sooner than a hand's grasp after the take-off.
  const takes: number | undefined =
    handover === undefined
      ? undefined
      : Math.min(
          lets,
          Math.max(handover.takes, Math.min(HUMAN_BOARD_DATA_GRASP, lets)),
        );
  const holdWindow: IAutoMovieMotionHumanContactWindow[] =
    hand === undefined
      ? []
      : [
          {
            part: `${hand.side}Hand`,
            kind: "grip",
            start: 0,
            end: lets / duration,
            support:
              hand.contact !== undefined
                ? { kind: "prop", subject: params.on }
                : { kind: "person", subject: hand.partner!, bone: hand.bone! },
          },
          ...(handover === undefined || takes === undefined
            ? []
            : [
                {
                  part: `${handover.side}Hand` as const,
                  kind: "grip" as const,
                  start: takes / duration,
                  end: (HUMAN_BOARD_DATA_LET_GO * flight) / duration,
                  support: {
                    kind: "person" as const,
                    subject: hand.partner!,
                    region: handover.region,
                  },
                },
              ]),
        ];
  // Every segment of the partner the audit reads (`humanAuditModelSegments`),
  // and their colliders as placed.
  const segments: readonly AutoMovieHumanoidBone[] =
    holding === undefined ? [] : humanAuditModelSegments(holding.body);
  const colliders:
    | ReturnType<typeof prepareHumanCollidersPlaced>
    | undefined =
    holding === undefined
      ? undefined
      : prepareHumanCollidersPlaced(holding.body, segments);
  const partnerBones = holding?.prepareBones(segments);
  const waist: ((t: number) => IAutoMovieVector3) | undefined =
    handover === undefined || holding === undefined
      ? undefined
      : prepareHumanBoardHandoverWaist(holding, handover.region);
  const reachHand: ReturnType<typeof prepareHumanUnseatPoseReach> | undefined =
    hand === undefined ? undefined : prepareHumanUnseatPoseReach(hand.side);
  const hangHand: ReturnType<typeof prepareHumanUnseatPoseHang> | undefined =
    hand === undefined ? undefined : prepareHumanUnseatPoseHang(hand.side);
  const reachOther:
    | ReturnType<typeof prepareHumanUnseatPoseReach>
    | undefined =
    handover === undefined
      ? undefined
      : prepareHumanUnseatPoseReach(handover.side);
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: [
      { name: "takeOff", time: 0 },
      { name: "land", time: flight },
    ],
    contacts: [
      ...holdWindow,
      {
        part: "seat",
        kind: "seat",
        start: flight / duration,
        end: 1,
        support: { kind: "prop", subject: params.on },
      },
    ],
    base: {
      kind: "seated",
      seat: {
        at: AutoMovieEngineVector3.add(
          carrier(context.offset + flight).position,
          AutoMovieEngineQuaternion.rotateVector(
            carrier(context.offset + flight).rotation,
            behind,
          ),
        ),
        yaw: 0,
        ...(seat.depth === undefined ? {} : { depth: seat.depth }),
      },
    },
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.max(0, Math.min(duration, t));
      const world: IAutoMovieMotionHumanPosture = boarding(clamped);
      const point: IAutoMovieVector3 | undefined = held(
        context.offset + Math.min(clamped, lets),
      );
      if (point === undefined || hand === undefined) return world;
      // A hand handed over lets go: past it its goal lowers from the hold it
      // left to where a free hand hangs (`HumanUnseatPose.hang`) by the end,
      // which its trajectory returns to, never the hold, now ahead through the
      // partner's back.
      const released: boolean =
        handover !== undefined && takes !== undefined && clamped > lets;
      let reached: IAutoMovieMotionHumanPosture = reachHand!(
        world,
        released
          ? AutoMovieEngineVector3.prepareLerp(point, hangHand!(world))(
              share((clamped - lets) / (duration - lets)),
            )
          : point,
        1,
      );
      // A free hand hangs; it plants on nothing.
      if (released)
        reached.limbs = armGoal(reached.limbs, hand.side, { planted: false });
      // A hand on a partner rests on the partner's body: every segment the audit reads, placed as displayed, is a collider the arm keeps clear of up to the wrist.
      if (partnerBones === undefined || colliders === undefined) return reached;
      function rests(
        until: number,
      ): ReturnType<ReturnType<typeof prepareHumanCollidersPlaced>> {
        return colliders!(
          partnerBones!(context.offset + Math.min(clamped, until)),
        );
      }
      if (!released)
        reached.limbs = armGoal(reached.limbs, hand.side, {
          rests: rests(lets),
        });
      // The other hand holds the partner's waist on its side from the
      // hand-over to the landing: its goal is that hold, as it stands at the
      // hand-over before it, the trajectory reaching it from the rest by then.
      if (handover === undefined || takes === undefined || waist === undefined)
        return reached;
      const landing: number = HUMAN_BOARD_DATA_LET_GO * flight;
      reached = reachOther!(
        reached,
        waist(context.offset + Math.min(Math.max(clamped, takes), landing)),
        1,
      );
      reached.limbs = armGoal(reached.limbs, handover.side, {
        rests: rests(landing),
      });
      return reached;
    },
  };
  if (hand === undefined) return goals;
  // The holding arm is laid as a planned trajectory on its hold: the reach at the take-off, the hold to the landing, the return in the settle.
  // The hold is taken before the take-off, from the ground, as a swing-up takes the rider's waist and a running mount the horn: a hold beyond the arm's reach of the shoulder at the take-off is refused.
  const grasped: number | undefined = humanUnseatPoseReachable(
    context.body,
    hand.side,
    0,
    0,
    (t: number) => goals.posture(t),
    (t: number) => held(context.offset + t)!,
  );
  if (grasped === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "hand",
      value: context.offset,
      feasible: null,
      reason: `the ${hand.side} hand's hold is beyond the arm's reach at the take-off, film second ${context.offset.toFixed(3)}`,
      fix: "take the hold before boarding",
    });
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: Math.max(Math.min(HUMAN_BOARD_DATA_GRASP, lets), grasped),
    relax: Math.max(lets, grasped),
    end: duration,
  };
  return humanMountedFrameTraced(
    goals,
    carrier,
    context.offset,
    (local: IAutoMovieMotionHumanActionPlan) =>
      trajectoryArmGoal({
        context,
        // The grip holds from the instant the hand reaches its hold.
        plan: {
          ...local,
          contacts: local.contacts.map(
            (
              c: IAutoMovieMotionHumanContactWindow,
            ): IAutoMovieMotionHumanContactWindow =>
              c.part === `${hand.side}Hand` && c.kind === "grip"
                ? { ...c, start: grasped / duration }
                : c,
          ),
        },
        side: hand.side,
        span,
        // The other hand's trajectory, solved with the first as one problem
        // over its own instants: from its rest to the hand-over, its hold to
        // the landing, and back in the settle.
        ...(handover === undefined || takes === undefined
          ? {}
          : {
              with: [
                {
                  side: handover.side,
                  rest: prepareHumanArmAnglesAngles(handover.side)(
                    context.entry.pose,
                  ),
                  span: {
                    start: 0,
                    ready: takes,
                    relax: HUMAN_BOARD_DATA_LET_GO * flight,
                    end: duration,
                  },
                },
              ],
            }),
      }),
  );
}

/*
 * The limbs with one arm's goal changed.
 */
function armGoal(
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  side: AutoMovieHumanSide,
  change: Partial<IAutoMovieHumanLimbGoal>,
): IAutoMovieMotionHumanPosture["limbs"] {
  return side === "left"
    ? { ...limbs, leftArm: { ...limbs.leftArm!, ...change } }
    : { ...limbs, rightArm: { ...limbs.rightArm!, ...change } };
}

/*
 * The law's context.
 */
type Context = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBoard>;
