import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanClinch,
  IAutoMovieMotionHumanGrapple,
  IAutoMovieMotionHumanLexiconStageFightParams,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { playClinch } from "../../../internal/clinch/playClinch";
import { bySide } from "../../../internal/layered-action/bySide";
import type { IMutualAction } from "../../../internal/layered-action/IMutualAction";
import { performMutual } from "../../../internal/layered-action/performMutual";
import { AutoMovieMotionHumanMeeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTouch } from "../touch/AutoMovieMotionHumanTouch";

/**
 * Grappling action templates: a clinch grip taken on a partner and held, and the
 * stage fight's grabs, chokes and holds.
 */
export namespace AutoMovieMotionHumanGrappling {
  /**
   * Play an actor's posture cue in a paired stage scene.
   *
   * Cast both roles with `AutoMovieMotionHumanSocial.grappling()`, each on their
   * own marks. Each actor turns, dips or settles on their own support, and the cue
   * carries no load. With `contact`, both first bring an open palm to one mark and
   * go back.
   *
   * `seoiNage` pairs a chest turn with a settle on the back, and `singleLeg` a
   * shallow dip with a settle on the chosen side. A denied beat is answered
   * standing. Author `blocking` for every other beat.
   *
   * Events: `contact` and `contactRelease` with a palm cue, then `accent`
   * (decisive) and `settled`.
   *
   * @param context The occurrence, with its role, its partner and the scene.
   * @returns The prepared posture cue.
   */
  export function grapple(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGrapple.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IAutoMovieMotionHumanGrapple.IParams = context.params;
    const { role, partner, contact }: typeof p = p;
    const other: IAutoMovieMotionHumanGrapple.Role =
      role === "initiator" ? "receiver" : "initiator";
    const blocking: IAutoMovieMotionHumanGrapple.IStageBlocking =
      p.blocking ?? rehearsedGrapple(p);
    const shared: IAutoMovieMotionHumanMeeting.IShared | undefined =
      contact && grappleMeet(context, contact);
    const agreed: IAutoMovieMotionHumanAgreedRole<GrapplePhase, string> = {
      action: "grapple",
      props: { phases: grappleStage(p.duration ?? GRAPPLE_SECONDS[p.kind]) },
    };
    const timed = (
      name: IAutoMovieMotionHumanGrapple.Role,
    ): IAutoMovieMotionHumanAgreedRole<GrapplePhase, string> => {
      if (contact === undefined || shared === undefined) return agreed;
      const approach: IAutoMovieMotionHumanPhases.Length = {
        type: "aimed",
        reach: AutoMovieMotionHumanReach.travel({
          limb: `${contact.hands[name]}Arm`,
          side: contact.hands[name],
          target: shared.frames[name]!,
          effector: {
            type: "hand",
            side: contact.hands[name],
            surface: "palm",
          },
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
    };
    const limbs: readonly IAutoMovieMotionHumanOperand<GrappleInstant>[] =
      contact === undefined || shared === undefined
        ? []
        : [
            AutoMovieMotionHumanReach.arm<GrappleInstant>({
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
          ];
    const timing: IMutualAction<GrappleInstant>["timing"] = {
      act: "grapple",
      role,
      roles: {
        initiator: timed("initiator"),
        receiver: timed("receiver"),
      },
    };
    return performMutual<GrappleInstant>(
      context,
      bySide<IMutualAction<GrappleInstant>>(
        p.side ?? {
          type: "dominant",
          limb: "hand",
          of: role === "initiator" ? context.subject : partner,
        },
        (side: AutoMovieHumanSide) => ({
          timing,
          family: "grapple",
          decisive: "accent",
          partners: [{ role: other, subject: partner }],
          body: grappleSettle(blocking[role], side),
          limbs,
        }),
      ),
    );
  }

  /**
   * Take a clinch grip on a partner within reach, hold it and let go: the
   * two-handed neck tie of Muay Thai (`plum`), judo's collar and sleeve grip
   * (`collarSleeve`), or a headlock from behind (`headlock`).
   *
   * Both hands follow the partner while they hold. With `under` the hips come
   * under the partner over planted feet, a throw's entry (tsukuri).
   *
   * Events: each hand's `grip` and `release`, `ready` (both hands closed,
   * decisive) and `relax` (they let go).
   *
   * @param context The occurrence, with the partner, the grip and the hold.
   * @returns The prepared clinch.
   */
  export function clinch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanClinch.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playClinch(context);
  }

  /**
   * Hold a partner's head in a headlock from behind: one arm round the neck, its
   * forearm across the throat, and the other palm on the back of the head.
   *
   * Stand the performer at the partner's back first.
   *
   * Events: the clinch's.
   *
   * @param context The occurrence, with the partner.
   * @returns The prepared headlock.
   */
  export function headlock(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["headlock"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playClinch({
      ...context,
      params: { ...context.params, grip: "headlock" },
    });
  }

  /**
   * Restrain a partner in a clinch for three seconds (provisional).
   *
   * Events: the clinch's.
   *
   * @param context The occurrence, with the partner and the clinch's options.
   * @returns The prepared restraint.
   */
  export function restrain(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["restrain"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playClinch({ ...context, params: { ...context.params, hold: 3 } });
  }

  /**
   * Grab a partner's collar, arm or clothing with one hand, hold it and let go.
   *
   * The partner's `grabbed` follows it from `ready`.
   *
   * Events: the touch's `ready` (the hand closed, decisive), `strokeEnd` and
   * `relax`.
   *
   * @param context The occurrence, with the grabbed region as `target`.
   * @returns The prepared grab.
   */
  export function grab(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["grab"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanTouch.touch({
      ...context,
      params: {
        ...context.params,
        effector: "palm",
        kind: "squeeze",
        count: 1,
      },
    });
  }

  /**
   * Pull a partner's hair: the fingers close on the crown, a temple or the nape,
   * hold it and let go.
   *
   * Stand the performer as close as for a slap first. The partner's `grabbed`
   * follows it from `ready`.
   *
   * Events: as `grab`.
   *
   * @param context The occurrence, with the gripped region as `target`.
   * @returns The prepared hair pull.
   */
  export function hairPull(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconStageFightParams["hairPull"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanTouch.touch({
      ...context,
      params: {
        ...context.params,
        effector: "fingertips",
        kind: "squeeze",
        count: 1,
      },
    });
  }
}

type GrapplePhase =
  | "firstReach"
  | "contact"
  | "contactRelease"
  | "prepare"
  | "accent"
  | "seat"
  | "back"
  | "settled";
type GrappleInstant = GrapplePhase | "start" | "end";

function grappleMeet(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGrapple.IParams>,
  contact: IAutoMovieMotionHumanGrapple.IStageContact,
): IAutoMovieMotionHumanMeeting.IShared {
  const { role, partner }: IAutoMovieMotionHumanGrapple.IParams = context.params;
  const leads: boolean = role === "initiator";
  const met: IAutoMovieMotionHumanMeeting.IShared =
    AutoMovieMotionHumanMeeting.share({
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

function grappleStage(
  duration: number,
): readonly IAutoMovieMotionHumanPhases.IPhase<GrapplePhase>[] {
  const quarter: IAutoMovieMotionHumanPhases.Length = {
    type: "part",
    of: duration,
    share: 0.25,
  };
  const eighth: IAutoMovieMotionHumanPhases.Length = {
    type: "part",
    of: duration,
    share: 0.125,
  };
  return [
    { name: "prepare", length: quarter, fixed: true, event: false },
    { name: "accent", length: quarter, fixed: true },
    { name: "seat", length: quarter, fixed: true, event: false },
    { name: "back", length: eighth, fixed: true, event: false },
    { name: "settled", length: eighth, fixed: true },
  ];
}

function grappleSettle(
  cue: IAutoMovieMotionHumanGrapple.Blocking,
  side: "left" | "right",
): readonly IAutoMovieMotionHumanOperand<GrappleInstant>[] {
  const window: IAutoMovieMotionPhases.IInfluence<GrappleInstant> = {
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
        AutoMovieMotionHumanTrunk.turn<GrappleInstant>({
          ...window,
          by: { type: "yaw", degrees: side === "left" ? 20 : -20 },
        }),
      ];
    case "crouch":
      return [
        AutoMovieMotionHumanTrunk.crouch<GrappleInstant>({
          ...window,
          depth: { type: "knee", degrees: 25 },
          pitch: 12,
        }),
      ];
    case "back":
    case "side":
    case "sit":
    default:
      return [
        AutoMovieMotionHumanBase.lieDown<GrappleInstant>({
          start: "accent",
          route: [
            { posture: "sit", time: "seat" },
            ...grappleLanding(cue, side),
          ],
        }),
      ];
  }
}

function grappleLanding(
  cue: "sit" | "back" | "side",
  side: "left" | "right",
): readonly IAutoMovieMotionHumanBase.IFloorStage<GrappleInstant>[] {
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

function rehearsedGrapple(
  scene: IAutoMovieMotionHumanGrapple.IScene,
): IAutoMovieMotionHumanGrapple.IStageBlocking {
  if (scene.blocking !== undefined) return scene.blocking;
  const denied: boolean = "outcome" in scene && scene.outcome === "denied";
  return scene.kind === "seoiNage"
    ? { initiator: "turn", receiver: denied ? "crouch" : "back" }
    : { initiator: "crouch", receiver: denied ? "turn" : "side" };
}

const GRAPPLE_SECONDS: Readonly<Record<IAutoMovieMotionHumanGrapple.Kind, number>> = {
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
