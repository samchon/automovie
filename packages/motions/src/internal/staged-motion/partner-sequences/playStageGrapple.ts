import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGrapple,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { performMutual } from "../../layered-action/performMutual";

type Phase =
  | "firstReach"
  | "contact"
  | "contactRelease"
  | "prepare"
  | "accent"
  | "seat"
  | "back"
  | "settled";
type Instant = Phase | "start" | "end";

/** Play one actor's posture cue on the clock both actors share. */
export function playStageGrapple(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGrapple.IParams>,
): ReturnType<typeof performMutual> {
  const p: IAutoMovieMotionHumanGrapple.IParams = context.params;
  const { role, partner, contact }: typeof p = p;
  const other: IAutoMovieMotionHumanGrapple.Role =
    role === "initiator" ? "receiver" : "initiator";
  const blocking: IAutoMovieMotionHumanGrapple.IStageBlocking =
    p.blocking ?? rehearsed(p);
  const shared: IAutoMovieMotionHumanMeeting.IShared | undefined =
    contact && meet(context, contact);
  const agreed: IAutoMovieMotionHumanAgreedRole<Phase, string> = {
    action: "grapple",
    props: { phases: stage(p.duration ?? SECONDS[p.kind]) },
  };

  /** A role's phases: the palm cue, if any, then the blocking. */
  function timed(
    name: IAutoMovieMotionHumanGrapple.Role,
  ): IAutoMovieMotionHumanAgreedRole<Phase, string> {
    if (contact === undefined || shared === undefined) return agreed;
    const approach: IAutoMovieMotionHumanPhases.Length = {
      type: "aimed",
      reach: AutoMovieMotionHumanReach.travel({
        limb: `${contact.hands[name]}Arm`,
        side: contact.hands[name],
        target: shared.frames[name]!,
        effector: { type: "hand", side: contact.hands[name], surface: "palm" },
      }),
      target: shared.width,
    };
    return {
      ...agreed,
      props: {
        phases: [
          {
            name: "firstReach",
            length:
              contact.approach === undefined
                ? approach
                : { type: "longest", of: [contact.approach, approach] },
            event: false,
          },
          {
            name: "contact",
            length: contact.hold ?? AutoMovieMotionHumanMeeting.dwell(shared),
            still: true,
            fixed: true,
          },
          { name: "contactRelease", length: contact.recover, fixed: true },
          ...agreed.props.phases,
        ],
      },
    };
  }

  return performMutual<Instant>(context, {
    family: "grapple",
    decisive: "accent",
    timing: {
      act: "grapple",
      role,
      roles: { initiator: timed("initiator"), receiver: timed("receiver") },
    },
    partners: [{ role: other, subject: partner }],
    body: settle(blocking[role], p.side ?? "right"),
    limbs:
      contact === undefined || shared === undefined
        ? []
        : [
            AutoMovieMotionHumanReach.arm<Instant>({
              side: contact.hands[role],
              stages: [
                {
                  type: "goal",
                  goal: {
                    effector: {
                      type: "hand",
                      side: contact.hands[role],
                      surface: "palm",
                    },
                    target: shared.frames[role]!,
                    align: "frame",
                    approach: { x: 0, y: 1, z: 0 },
                    setback: { shares: { hand: 0.5 } },
                    retreat: { shares: { hand: 0.5 } },
                  },
                  start: "contact",
                  end: "contactRelease",
                  touch: true,
                },
              ],
              back: "prepare",
              recourse: [],
              shape: "flat",
            }),
          ],
  });
}

/** The open palms' shared mark, the same for both actors. */
function meet(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGrapple.IParams>,
  contact: IAutoMovieMotionHumanGrapple.IStageContact,
): IAutoMovieMotionHumanMeeting.IShared {
  const { role, partner }: IAutoMovieMotionHumanGrapple.IParams = context.params;
  const leads: boolean = role === "initiator";
  const met: IAutoMovieMotionHumanMeeting.IShared = AutoMovieMotionHumanMeeting.share({
    kind: "highFive",
    roles: [
      {
        name: "initiator",
        subject: leads ? context.subject : partner,
        side: contact.hands.initiator,
      },
      {
        name: "responder",
        subject: leads ? partner : context.subject,
        side: contact.hands.receiver,
      },
    ],
    ...(contact.at === undefined
      ? {}
      : {
          at: {
            type: "world",
            transform: {
              position: contact.at,
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        }),
  });
  return {
    ...met,
    frames: { ...met.frames, receiver: met.frames.responder! },
  };
}

/**
 * The blocking's phases (provisional screen timing): the accent opens at one
 * quarter, and the settled pose shows for the last eighth.
 */
function stage(
  duration: number,
): readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[] {
  const quarter: number = duration / 4;
  return [
    { name: "prepare", length: quarter, fixed: true, event: false },
    { name: "accent", length: quarter, fixed: true },
    { name: "seat", length: quarter, fixed: true, event: false },
    { name: "back", length: quarter / 2, fixed: true, event: false },
    { name: "settled", length: quarter / 2, fixed: true },
  ];
}

/** The movement that shows a posture cue. */
function settle(
  cue: IAutoMovieMotionHumanGrapple.Blocking,
  side: "left" | "right",
): readonly IAutoMovieMotionHumanOperand<Instant>[] {
  const window: IAutoMovieMotionPhases.IInfluence<Instant> = {
    start: "prepare",
    end: "back",
    rise: { start: "prepare", end: "accent" },
    fall: { start: "seat", end: "back" },
  };
  switch (cue) {
    case "hold":
      return [];
    case "turn":
      return [
        AutoMovieMotionHumanTrunk.turn<Instant>({
          ...window,
          // A small change of the chest's silhouette toward the screen side.
          by: { type: "yaw", degrees: side === "left" ? 20 : -20 },
        }),
      ];
    case "crouch":
      return [
        AutoMovieMotionHumanTrunk.crouch<Instant>({
          ...window,
          // A shallow dip (provisional).
          depth: { type: "knee", degrees: 25 },
          pitch: 12,
        }),
      ];
    case "back":
    case "side":
    case "sit":
    default:
      return [
        AutoMovieMotionHumanBase.lieDown<Instant>({
          start: "accent",
          route: [{ posture: "sit", time: "seat" }, ...landing(cue, side)],
        }),
      ];
  }
}

/** The floor postures after the seat has landed. */
function landing(
  cue: "sit" | "back" | "side",
  side: "left" | "right",
): readonly IAutoMovieMotionHumanBase.IFloorStage<Instant>[] {
  if (cue === "side")
    return [
      { posture: "supine", time: "back" },
      {
        posture: side === "left" ? "lateralLeft" : "lateralRight",
        time: "settled",
      },
    ];
  return [{ posture: cue === "sit" ? "sitLong" : "supine", time: "settled" }];
}

/** The stock cues of the two rehearsed screen beats. */
function rehearsed(
  scene: IAutoMovieMotionHumanGrapple.IScene,
): IAutoMovieMotionHumanGrapple.IStageBlocking {
  if (scene.blocking !== undefined) return scene.blocking;
  const denied: boolean = "outcome" in scene && scene.outcome === "denied";
  return scene.kind === "seoiNage"
    ? { initiator: "turn", receiver: denied ? "crouch" : "back" }
    : { initiator: "crouch", receiver: denied ? "turn" : "side" };
}

/** Provisional seconds of screen time for each story beat. */
const SECONDS: Readonly<Record<IAutoMovieMotionHumanGrapple.Kind, number>> = {
  seoiNage: 3.5,
  oGoshi: 3.8,
  oSotoGari: 3.4,
  deAshiHarai: 3,
  singleLeg: 3.8,
  doubleLeg: 3.6,
  grecoRoman: 3.8,
  judoHold: 5,
  wrestlingFall: 5,
  guardPass: 6,
  mmaReset: 4.2,
  oshiDashi: 4.5,
  yoriKiri: 5,
  uwateNage: 4,
};
