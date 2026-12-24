import type {
  AutoMovieHumanSide,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { contactPlay } from "../../../internal/play/contactPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanMeeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRepeat } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanRepeat";

type Operand = contactPlay.Operand;
type Role = contactPlay.Role;
type Timing = contactPlay.Timing;

/** Contacts on the entered posture, including a deliberate miss in the target frame. */
export namespace AutoMovieMotionHumanTouch {
  export interface IHand {
    side: AutoMovieHumanSide;
    surface: IAutoMovieMotionHumanHand.Surface;
    target: IAutoMovieMotionFrameTarget;
    /** Rotations allowed while the named surface stays on the target. */
    freedom?: IAutoMovieMotionContactFreedom;
    /** A staged miss follows this offset without requiring touching surfaces. */
    miss?: IAutoMovieRigidTransform;
    /** Authored live approach reaction delay in seconds when tracking a moving partner. */
    delay?: number;
    /** The hand's shape, such as `point` for a fingertip; the fingers as entered when absent. */
    shape?: IAutoMovieMotionHumanHand.Shape;
    /** Strokes spread evenly over `hold`; the hand rests on its target when absent. */
    repeat?: Pick<IAutoMovieMotionHumanRepeat.IOf, "stroke" | "count">;
  }

  export interface ITouch extends Timing {
    hands: readonly [IHand] | readonly [IHand, IHand];
  }

  /** Reach the live sites, perform any strokes, then return both arms. */
  export function touch(props: ITouch): IAutoMovieMotionHumanPlay {
    const parts: Operand[] = [];
    for (const hand of props.hands) {
      const { side, surface, target, miss, delay, shape, repeat } = hand;
      const effector = { type: "hand" as const, side, surface };
      const reachShape = shape === "point" || shape === "flat"
        ? shape
        : undefined;
      parts.push(
        AutoMovieMotionHumanReach.arm({
          side,
          back: "end",
          ...(reachShape ? { shape: reachShape } : {}),
          stages: [
            {
              type: "goal",
              start: "ready",
              end: "relax",
              goal: {
                effector,
                target,
                align: "contact",
                track: "live",
                ...(hand.freedom && { freedom: hand.freedom }),
                ...(miss ? { offset: miss } : {}),
                ...(delay === undefined ? {} : { delay }),
              },
              ...(miss ? {} : { touch: true }),
            },
          ],
        }),
      );
      if (shape && !reachShape)
        parts.push(AutoMovieMotionHumanHand.shape({ side, shape, start: "start", end: "relax" }));
      if (repeat)
        parts.push(AutoMovieMotionHumanRepeat.of({ ...repeat, effector, start: "ready", end: "relax" }));
    }
    return contactPlay.sequence("touch", {
      ...contactPlay.clock(props, [
        { name: "approach", length: props.approach, fixed: true, event: false },
        { name: "ready", length: props.hold, fixed: true },
        { name: "relax", length: props.withdraw, fixed: true },
      ]),
      ...(props.hands.some((hand) => hand.repeat !== undefined) ? { names: { relax: "strokeEnd" } } : {}),
    }, parts, "ready");
  }

  export interface IKiss extends Timing {
    target: IAutoMovieMotionFrameTarget;
    offset?: IAutoMovieRigidTransform;
    lean?: boolean;
  }

  /** Bring the mouth to a moving face or offered hand. */
  export function kiss(props: IKiss): IAutoMovieMotionHumanPlay {
    return contactPlay(
      "kiss",
      props,
      [
        AutoMovieMotionHumanTrunk.head({
          goal: {
            effector: { type: "head", point: "mouth" },
            target: props.target,
            track: "live",
            align: "contact",
            ...(props.offset ? { offset: props.offset } : {}),
          },
          start: "start",
          time: "ready",
          holdEnd: "relax",
          end: "end",
          ...(props.lean === undefined ? {} : { lean: props.lean }),
        }),
      ],
      "ready",
      "relax",
    );
  }

  export interface IParticipant extends Role {
    side: AutoMovieHumanSide;
    glass?: { prop: string; rim: string };
  }

  export interface IFive extends Timing {
    kind: "highFive" | "lowFive" | "fistBump" | "toast";
    participants: readonly [
      IParticipant & { role: "initiator" },
      IParticipant & { role: "responder" },
    ];
    role: "initiator" | "responder";
    /** Width of the meeting surface in metres. */
    width: number;
    at?: IAutoMovieMotionFrameTarget;
  }

  /** Where and how the two hands of each greeting meet. Authored choices. */
  export const FIVE_PLACEMENTS = {
    highFive: { height: "eye", facing: "partner" },
    lowFive: { height: "hip", facing: "up" },
    fistBump: { height: "chest", facing: "up", roll: "down" },
    toast: { height: "chest", facing: "up", roll: "medial" },
  } as const satisfies Record<IFive["kind"], IAutoMovieMotionHumanMeeting.ISharePlacement>;

  /** Bind the hand or glass rim to this role's frame in the shared meeting. */
  export function highFive(props: IFive): IAutoMovieMotionHumanPlay {
    const { participants, role, kind, width, hold, at } = props;
    const actor = participants[role === "initiator" ? 0 : 1];
    const { side, glass } = actor;
    const fist = kind === "fistBump" || kind === "toast";
    const placement = FIVE_PLACEMENTS[kind];
    const meeting = AutoMovieMotionHumanMeeting.share({
      kind,
      width,
      dwell: hold,
      ...(at ? { at } : {}),
      placement,
      roles: participants.map((row) => ({
        name: row.role,
        subject: row.performer,
        side: row.side,
      })),
    });
    const reach: Operand = AutoMovieMotionHumanReach.arm({
      side,
      back: "end",
      ...(glass ? {} : { shape: fist ? "fist" : "flat" }),
      stages: [
        {
          type: "goal",
          start: "meet",
          end: "rebound",
          touch: true,
          goal: {
            effector: glass
              ? { type: "held", prop: glass.prop, site: glass.rim }
              : { type: "hand", side, surface: fist ? "fist" : "palm" },
            target: meeting.frames[role]!,
            align: "frame",
          },
        },
      ],
    });
    const parts: Operand[] = glass
      ? [
          AutoMovieMotionHumanCustody.prepareCarry({
            prop: glass.prop,
            sides: [side],
            start: "start",
            end: "end",
          }),
          reach,
        ]
      : [reach];
    return contactPlay(kind, props, parts, "meet", "rebound", {
      role,
      participants,
    });
  }

  /** The hand that makes a gesture. */
  export interface IActing {
    side: AutoMovieHumanSide;
  }

  /** Lay the open palm of the acting hand against the left chest, where the heart is. */
  export function handOnHeart(
    { side, ...timing }: Timing & IActing,
  ): IAutoMovieMotionHumanPlay {
    return { ...touch({ ...timing, hands: [{
      side, surface: "palm", shape: "flat", target: { type: "site", site: "chestLeft" },
    }] }), name: "handOnHeart" };
  }

  /** Touch the lips and leave the hand there for the send with the same hand. */
  export function blownKiss(
    { side, ...timing }: Pick<Timing, "approach" | "hold"> & IActing,
  ): IAutoMovieMotionHumanPlay {
    return contactPlay(
      "blownKiss",
      { ...timing, withdraw: 0 },
      [
        AutoMovieMotionHumanReach.arm({
          side,
          stages: [
            {
              type: "goal",
              start: "ready",
              end: "end",
              touch: true,
              goal: {
                effector: { type: "hand", side, surface: "indexPad" },
                target: { type: "site", site: "mouth" },
                align: "contact",
                track: "live",
              },
            },
          ],
        }),
      ],
      "ready",
      "send",
    );
  }

  /** Open the hand toward an authored frame, then relax. */
  export function blownKissSend(
    props: Timing & IActing & { to: IAutoMovieMotionFrameTarget },
  ): IAutoMovieMotionHumanPlay {
    const { side } = props;
    return contactPlay(
      "blownKissSend",
      props,
      [
        AutoMovieMotionHumanHand.shape({
          side,
          shape: "flat",
          start: "start",
          end: "relax",
        }),
        AutoMovieMotionHumanReach.arm({
          side,
          back: "end",
          stages: [
            {
              type: "goal",
              start: "ready",
              end: "relax",
              goal: {
                effector: { type: "hand", side, surface: "palm" },
                target: props.to,
                align: "frame",
              },
            },
          ],
        }),
      ],
      "ready",
      "relax",
    );
  }
}
