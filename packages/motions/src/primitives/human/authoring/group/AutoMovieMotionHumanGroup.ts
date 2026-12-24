import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCueTrack,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationMember,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanGroup,
  IAutoMovieMotionHumanManoeuvre,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartBearPerson,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionMovementGroup,
  IAutoMovieMotionSpacingAdvancing,
  IAutoMovieMotionSpacingAvoiding,
  IAutoMovieMotionSpacingReforming,
} from "@automovie/interface";

import { AutoMovieMotionHumanContact } from "../contact/AutoMovieMotionHumanContact";
import { AutoMovieMotionHumanBase } from "../locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../pose/AutoMovieMotionHumanFrame";

type Weight = IAutoMovieMotionHumanPartBearPerson<string>["props"];

/** Give the compiler a single coupled support, contact clock or group path. */
export namespace AutoMovieMotionHumanGroup {
  /** Bind one role to the common partners and load keys for a carry. */
  export function bearPerson<Instant extends string>(
    props: IAutoMovieMotionHumanPartBearPerson<Instant>["props"],
  ): IAutoMovieMotionHumanPartBearPerson<Instant> {
    return { type: "bearPerson", props };
  }

  /** Durations of the lift, supported travel and set-down in seconds. */
  export interface ICarry extends Omit<
    Weight,
    "role" | "start" | "end" | "reach" | "back"
  > {
    lift: number;
    hold: number;
    setDown: number;
  }

  /** The carried role can direct the head independently of the shared lift. */
  export function borne(props: ICarry): IAutoMovieMotionHumanPlay {
    return carry("borne", props);
  }

  /** A bearer's coupling is an overlay on the support or gait supplying the feet. */
  export function bearing(
    props: ICarry,
    role: "bearer" | "second",
  ): IAutoMovieMotionHumanPlay {
    return carry(role, props);
  }

  /** One transfer with a shared hand choice, contact timing and final seated pose. */
  export interface ITransfer
    extends Required<Omit<IAutoMovieMotionHumanAssistedTransfer, "clasp" | "duration">> {
    /**
     * Where the two hands stay together, read live. A place stated from the two
     * bodies goes with them.
     */
    clasp: IAutoMovieMotionFrameTarget;

    /** How long each phase takes. */
    seconds: ITransferSeconds;

    /** The foot of the helped person that steps first; the other one follows. */
    lead: AutoMovieHumanSide;
    upright: IAutoMovieMotionHumanBase.ISupportKey<string>["posture"];
    seated: IAutoMovieMotionHumanBase.ISupportKey<string>["posture"];
    /** Explicit swing-foot clearance above the floor between footfalls, metres. */
    footLift?: number;
  }

  /** The phases of a transfer in their order, seconds each, above 0. */
  export interface ITransferSeconds {
    /** The two wait, the helped person on the first seat. */
    settle: number;

    /** The hands come together. */
    clasp: number;

    /** The helped person comes up over their feet. */
    stand: number;

    /** The leading foot steps. */
    lead: number;

    /** The other foot follows. */
    follow: number;

    /** The helped person goes down on the second seat. */
    sit: number;

    /** The hands part and go back. */
    release: number;
  }

  /** Pair the helped performer with the helper holding their hand. */
  export function assistedTransfer(
    props: ITransfer,
    partners: Record<"helper" | "helped", string>,
  ): Record<"helper" | "helped", IAutoMovieMotionHumanPlay> {
    return {
      helped: assistedTransferBody(props, "helped", partners.helper),
      helper: assistedTransferBody(props, "helper", partners.helped),
    };
  }

  /** Keep both feet or the seated pelvis supported while the helper grips the palm. */
  export function assistedTransferBody(
    props: ITransfer,
    role: "helper" | "helped",
    partner: string,
  ): IAutoMovieMotionHumanPlay {
    const { seconds, hand: side, clasp } = props;
    const palm = side === "left" ? "palmLeft" : "palmRight";
    const target: IAutoMovieMotionFrameTarget = {
      type: "site",
      entity: partner,
      site: palm,
    };
    const helper = role === "helper";
    return {
      name: "assistedTransfer",
      law: {
        type: "human", timing: { type: "input" },
        base: helper ? { type: "enteredStanding", props: {} }
          : { type: "input", name: "support", operation: "support" },
        parts: [{ type: "inputs", name: "clasp", over: ["base"], chained: true }],
        policy: helper ? {} : { yields: ["head"] },
      },
      binding: {
        timing: {
          phases: (["settle", "clasp", "stand", "lead", "follow", "sit", "release"] as const)
            .map((name) => ({ name, length: seconds[name], fixed: true })),
          names: {
            clasp: "sourceSupported", stand: "clasped", lead: "standingTogether",
            follow: "leadingFoot", sit: "destinationFeet", release: "destinationSupported", end: "released",
          },
        },
        ...(helper ? {} : { operands: { support: transferSupport(props) } }),
        groups: {
          clasp: helper ? [{
            type: "gripOn",
            props: {
              target, side, freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 }, of: target },
              time: "stand", release: "release", back: "end",
            },
          }] : [
            {
              type: "reachArm",
              props: {
                side,
                stages: [{
                  type: "goal", start: "stand", end: "release",
                  goal: {
                    effector: { type: "hand", side },
                    target: clasp,
                    track: "live",
                  },
                }],
                back: "end",
              },
            },
            AutoMovieMotionHumanContact.hold<string>({
              part: `${side}Hand`, kind: "grip", start: "stand", end: "release",
              support: { kind: "person", subject: partner, type: "region", region: palm },
            }),
          ],
        },
      },
    };
  }

  /** An authored gesture and the cue it answers. */
  export interface IReaction extends IAutoMovieMotionHumanGroup.IReaction {
    clock: IAutoMovieMotionHumanPhases.ISequence<string, string>;
    operations: readonly IAutoMovieMotionHumanOperand<string>[];
    latency: IAutoMovieMotionHumanPhases.Length;
    /** Which segments may join the cue gaze; compiler default (`"auto"`) when absent. */
    recruit?: IAutoMovieMotionHumanGaze.Recruit;
  }

  /** Keep the scene's cue target in sight during the declared reaction. */
  export function reactToCue(props: IReaction): IAutoMovieMotionHumanPlay {
    return {
      name: props.reaction,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "response", over: ["base"] }],
        policy: {},
      },
      binding: {
        timing: {
          ...props.clock,
          phases: [
            {
              name: "waiting",
              length: props.latency,
              fixed: true,
              event: false,
            },
            ...props.clock.phases,
          ],
          names: {
            ...props.clock.names,
            prepare: "reaction",
            end: "reactionSettled",
          },
        },
        groups: {
          response: [
            ...props.operations,
            {
              type: "lookAt",
              props: {
                target: AutoMovieMotionHumanFrame.of({ target: props.target }),
                ...(props.recruit === undefined ? {} : { recruit: props.recruit }),
                track: "live",
                start: "start",
                end: "end",
                fall: 0,
              },
            },
          ],
        },
      },
    };
  }

  /** Select a slot in a declared formation. Drift is optional and explicit. */
  export function station(
    props: IAutoMovieMotionHumanFormation.IStation,
  ): IAutoMovieMotionHumanFormation.IStation {
    return { ...props };
  }

  /**
   * Share the opening, wheel and arrival rule across the formation.
   *
   * @todo Waits for a schedule of members who keep places relative to one another
   *   while the group changes its form. The compiler refuses a `reforming`
   *   spacing today, and no walk can follow a member's frame.
   */
  export function manoeuvre(
    props: Omit<IAutoMovieMotionSpacingReforming, "type">,
  ): readonly IAutoMovieMotionHumanManoeuvre.IPart[] {
    return members({ type: "reforming", ...props }).map((frame, member) => ({
      member,
      frame,
      ...(props.rule.arrive === undefined ? {} : { arrive: props.rule.arrive }),
    }));
  }

  /**
   * Keep all declared goals, obstacles and social groups in a single avoid query.
   *
   * @todo Waits for a walk that follows a member's frame. The group itself plays
   *   as a movement today, and only its frame has no reader.
   */
  export function crowd(
    props: Omit<IAutoMovieMotionSpacingAvoiding, "type">,
  ): readonly IAutoMovieMotionHumanFormationMember[] {
    return members({ type: "avoiding", ...props });
  }

  /**
   * Advance each follower to the preceding place when the head exits.
   *
   * @todo Waits for a schedule of members who take the place of the one ahead as
   *   it becomes free. The compiler refuses an `advancing` spacing today, and no
   *   walk can follow a member's frame.
   */
  export function queue(
    props: Omit<IAutoMovieMotionSpacingAdvancing, "type">,
  ): readonly IAutoMovieMotionHumanFormationMember[] {
    return members({ type: "advancing", ...props });
  }

  /** Wave dimensions are explicit metres and metres per second. */
  export function wave(
    props: Omit<IAutoMovieMotionHumanCueTrack.IPassing, "type" | "at"> & {
      subjects: readonly string[];
    },
  ): readonly IAutoMovieMotionHumanGroup.IRaised[] {
    const { subjects, ...front } = props;
    return subjects.map((entity, member) => ({
      member,
      passing: { type: "passing", at: { type: "root", entity }, ...front },
    }));
  }

  /** Share a clap rate with the group while retaining independent member seeds. */
  export function applause(
    props: Omit<IAutoMovieMotionHumanCueTrack.IPulse, "type" | "key" | "staggered"> & {
      subjects: readonly string[];
    },
  ): readonly IAutoMovieMotionHumanGroup.IClaps[] {
    const { subjects, ...pulse } = props;
    return subjects.map((key, member) => ({
      member,
      claps: { type: "pulse", ...pulse, key, staggered: member !== 0 },
    }));
  }
}

function members(
  spacing: IAutoMovieMotionSpacingAdvancing | IAutoMovieMotionSpacingAvoiding | IAutoMovieMotionSpacingReforming,
): readonly IAutoMovieMotionHumanFormationMember[] {
  const group: IAutoMovieMotionMovementGroup = { type: "group", spacing };
  return spacing.members.map(({ subject }) => ({
    kind: "member",
    group,
    subject,
  }));
}

function carry(
  role: Weight["role"],
  props: AutoMovieMotionHumanGroup.ICarry,
): IAutoMovieMotionHumanPlay {
  const { lift, hold, setDown, ...coupling } = props;
  return {
    name: role === "borne" ? "borne" : "bearing",
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [
        {
          type: "input",
          operation: "bearPerson",
          name: "weight",
          over: ["base"],
        },
      ],
      policy: {
        ...(role === "borne" ? { yields: ["head"] as const } : { overlay: true }),
        interrupts: {
          any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
        },
      },
    },
    binding: {
      timing: {
        phases: [
          { name: "lift", length: lift, fixed: true },
          { name: "held", length: hold, fixed: true },
          { name: "setDown", length: setDown, fixed: true },
        ],
      },
      operands: {
        weight: AutoMovieMotionHumanGroup.bearPerson({
          ...coupling,
          role,
          start: "held",
          end: "setDown",
          ...(lift === 0 ? {} : { reach: "start" }),
          ...(setDown === 0 ? {} : { back: "end" }),
        }),
      },
    },
  };
}

/**
 * Declare the supports of a body that changes seats through its feet.
 *
 * The leading foot steps first, then the other one. The seat bones and both
 * feet take the places before the second seat that they had before the first.
 */
function transferSupport(
  props: AutoMovieMotionHumanGroup.ITransfer,
): IAutoMovieMotionHumanPartSupport<string> {
  const { lead, upright } = props;
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const from: IAutoMovieMotionFrameTarget = seat(props.from);
  const to: IAutoMovieMotionFrameTarget = seat(props.to);
  return AutoMovieMotionHumanBase.support<string>({
    contacts: [
      { effector: { type: "pelvis" }, end: "stand" },
      { effector: { type: "foot", side: lead }, end: "lead" },
      { effector: { type: "foot", side: trail }, end: "follow" },
      {
        effector: { type: "foot", side: lead },
        target: grounded(lead === "left" ? "soleLeft" : "soleRight"),
        start: "follow",
        ...(props.footLift === undefined ? {} : { lift: props.footLift }),
      },
      {
        effector: { type: "foot", side: trail },
        target: grounded(trail === "left" ? "soleLeft" : "soleRight"),
        start: "sit",
        ...(props.footLift === undefined ? {} : { lift: props.footLift }),
      },
      { effector: { type: "pelvis" }, target: beside("seat"), start: "release" },
    ],
    keys: [
      { time: "stand", posture: "entered" },
      { time: "lead", posture: upright },
      { time: "follow", posture: upright, facing: to },
      { time: "sit", posture: upright, facing: to },
      { time: "release", posture: props.seated, facing: to },
      { time: "end", posture: props.seated, facing: to },
    ],
    ends: "seated",
  });

  /** The same place on the floor, since the two seats may differ in height. */
  function grounded(
    site: "soleLeft" | "soleRight",
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "proportional",
      of: beside(site),
      y: { from: { type: "root" } },
    };
  }

  /** Where the second seat has what the first one had at the entry. */
  function beside(
    site: "soleLeft" | "soleRight" | "seat",
  ): IAutoMovieMotionFrameTarget {
    return { type: "kept", of: { type: "site", site }, from, to };
  }
}

/** The station along a seat's front edge. */
function seat(
  ref: IAutoMovieMotionHumanAssistedTransfer.ISeatReference,
): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: { type: "site", entity: ref.prop, site: ref.point },
    transform: {
      position: { x: ref.along ?? 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}
