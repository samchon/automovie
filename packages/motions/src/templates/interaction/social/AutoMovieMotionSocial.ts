import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { brought } from "../../../internal/statement/brought";
import { comes } from "../../../internal/statement/comes";
import { comesLast } from "../../../internal/statement/comesLast";
import { follows } from "../../../internal/statement/follows";
import { gripped } from "../../../internal/statement/gripped";
import { leading } from "../../../internal/statement/leading";
import { returned } from "../../../internal/statement/returned";
import { standing } from "../../../internal/statement/standing";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionPose } from "../../../primitives/act/IAutoMovieMotionPose";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGrappling } from "../grappling/AutoMovieMotionGrappling";
import { AutoMovieMotionExchange } from "../handling/AutoMovieMotionExchange";

/**
 * What bodies do with each other in company: greet, embrace, play for a moment, make way and
 * attend to somebody.
 *
 * One declaration states every body that takes part, so there is one clock and one place where
 * they meet. An end is a site, so a hand, a paw and a trunk take the same act. A touch and a
 * kiss are acts of `AutoMovieMotionTouch`.
 */
export namespace AutoMovieMotionSocial {
  /** An axis that points at something, such as that of an eye, a head or a trunk. */
  export interface IAttends extends Pick<
    AutoMovieMotionReach.ILook,
    "frame" | "axis" | "toward" | "within" | "approach" | "by" | "rank"
  > {}

  /** A hand that is taken and kissed. */
  export interface IHandKiss extends IAutoMovieMotionStart {
    /** The hold on the offered end. */
    readonly hold: AutoMovieMotionClosing.IGrip;

    /** Where the end is offered. `null`, only the hold says it. */
    readonly offers: Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives"> | null;

    /** When it is taken, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** When the members have closed, counted from there. Seconds hold exactly. */
    readonly loads: AutoMovieMotionWhen;

    /** How the bodies stand when it is taken. */
    readonly stance: IAutoMovieMotionStance;

    /** Where the held end is lifted, counted from `closed`. */
    readonly lifts: AutoMovieMotionReach.IThrough.IPlace;

    /** What is kissed, `a`, and what kisses, `b`. Both sites face each other. */
    readonly touch: IAutoMovieMotionJoin;

    /** When it is kissed, counted from `closed`, not before it is lifted. */
    readonly kisses: AutoMovieMotionWhen;

    /** How long the touch lasts, more than 0. */
    readonly dwell: AutoMovieMotionWhen;

    /** How the body stands at the touch, such as how far it bows. */
    readonly bows: IAutoMovieMotionPose;

    /** How long the end is still held then. Seconds hold exactly. */
    readonly releases: AutoMovieMotionWhen;

    /** Where ends go when it is let go. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];
  }

  /**
   * Take an offered end, lift it, bow to it with a touch and let it go.
   *
   * @returns The act with the moments `begin`, `contact`, `closed`, `kissed`, `parts`, at which
   *   the touch is over, `leaves`, at which the end is let go, and `end`.
   */
  export function handKiss(props: IHandKiss): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      (
        { hold, offers, arrives, loads, stance, lifts, touch, kisses, dwell, bows, releases, returns },
      ) => {
        const back = returned(location, at("leaves"), returns);
        return {
          moments: [
            comes("contact", at("begin"), arrives),
            follows("closed", at("contact"), loads),
            comes("kissed", at("closed"), kisses),
            comes("parts", at("kissed"), dwell),
            follows("leaves", at("parts"), releases),
            back.end,
          ],
          lasting: borne(stance, at("end")),
          way: [
            ...(offers === null ? [] : [brought("offers", location, at("begin"), { ...offers, arrives: at("contact") })]),
            ...gripped(location, [hold], { contact: at("contact"), closed: at("closed"), until: () => at("leaves") }),
            ...stood(leading("contact", arrives, at("closed")), at("contact"), stance),
            brought("lifts", location, at("closed"), lifts, at("parts")),
            AutoMovieMotionContact.rest({
              ...touch,
              id: "touches",
              location,
              from: at("closed"),
              arrives: at("kissed"),
              lasts: at("parts"),
              stance: standing(bows),
            }),
            ...back.way,
          ],
        };
      },
    );
  }

  /** Members that hook into each other, and a stamp upon it. */
  export interface IPinkyPromise extends Omit<
    AutoMovieMotionExchange.IHandshake,
    "answer"
  > {
    /** The hook, and how both shake it. Both hold it until the stamp is over. */
    readonly hook: Omit<AutoMovieMotionExchange.IClasp, "type" | "dwell">;

    /** What is pressed together upon it, such as two thumbs. Both sites face each other. */
    readonly stamp: IAutoMovieMotionJoin;

    /** When they are pressed, counted from the end of the shake. */
    readonly stamps: AutoMovieMotionWhen;

    /** How long, more than 0. */
    readonly presses: AutoMovieMotionWhen;
  }

  /**
   * Hook members, shake them, and stamp while they are hooked.
   *
   * @returns The act with the moments `begin`, `contact`, `stamped`, `leaves`, at which both let
   *   go, and `end`.
   */
  export function pinkyPromise(props: IPinkyPromise): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      (
        { hook, stamp, stamps, presses, bearings, balanced, until: _, ...offer },
      ) => ({
        moments: [
          after("contact", at("way/hooks/contact"), 0),
          after("stamped", at("way/stamps/contact"), 0),
          after("leaves", at("way/stamps/end"), 0),
          after("end", at("way/hooks/end"), 0),
        ],
        lasting: borne({ bearings, balanced }, at("end")),
        way: [
          AutoMovieMotionExchange.handshake({
            ...offer,
            bearings: [],
            balanced: [],
            id: "hooks",
            location,
            from: at("begin"),
            answer: { ...hook, type: "shakes", dwell: at("leaves") },
          }),
          AutoMovieMotionContact.rest({
            ...stamp,
            id: "stamps",
            location,
            from: at("hooks/shaken"),
            arrives: stamps,
            lasts: presses,
            stance: UNSTATED,
          }),
        ],
      }),
    );
  }

  /** An embrace. */
  export interface IHug extends AutoMovieMotionGrappling.IClinch {
    /** Ends that pat meanwhile. Their passes should be over when the hold is. */
    readonly pats: readonly IHug.IPat[];

    /** What both do together, such as swaying. It names a frame of each, so that neither pulls the other. `null`, they stand still. */
    readonly sways: Pick<AutoMovieMotionPosture.ILayOver, "on" | "law" | "size" | "ramp"> | null;
  }
  export namespace IHug {
    /** Places and touches of one pat, and how many there are. */
    export interface IPat extends Omit<
      AutoMovieMotionReach.IRepeat,
      keyof IAutoMovieMotionStart
    > {
      /** When the first one begins, counted from `closed`. */
      readonly begins: AutoMovieMotionWhen;
    }
  }

  /**
   * Hold a body in one's arms, pat it and sway with it, and let go.
   *
   * The holds say how close: a gap between two chests is the place of one site in the axes of
   * the other. A hug from behind and one with one arm are this act with other holds.
   *
   * @returns The act with the moments `begin`, `contact`, `closed`, `leaves` and `end`.
   */
  export function hug(props: IHug): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ pats, sways, stance, until: _, ...clinch }) => ({
      moments: [
        ...["contact", "closed", "leaves"].map((name: string): StatementDraft => after(name, at(`way/holds/${name}`), 0)),
        comesLast("end", [at("way/holds/end"), ...pats.map((
          _pat: IHug.IPat,
          index: number,
        ) => at(`way/pats${index}/end`))]),
      ],
      lasting: borne(stance, at("end")),
      way: [
        AutoMovieMotionGrappling.clinch({ ...clinch, stance: standing(stance), id: "holds", location, from: at("begin") }),
        ...pats.flatMap((
          { begins, ...pat }: IHug.IPat,
          index: number,
        ): readonly StatementDraft[] => [
          comes(`patsFrom${index}`, at("closed"), begins), AutoMovieMotionReach.repeat({ ...pat, id: `pats${index}`, location, from: at(`patsFrom${index}`) }),
        ]),
        ...(sways === null ? [] : [AutoMovieMotionPosture.layOver({ ...sways, id: "sways", location, from: at("closed"), lasts: at("leaves") })]),
      ],
    }));
  }

  /** Signs that are thrown together. */
  export interface IRockPaperScissors extends IAutoMovieMotionStart {
    /** The beats of all players on one clock. */
    readonly pumps: Omit<AutoMovieMotionReach.IRepeat, keyof IAutoMovieMotionStart>;

    /** Where each end shows its sign. */
    readonly places: readonly Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives">[];

    /** The sign of every player, as values of its members. */
    readonly signs: AutoMovieMotionPosture.IShow["bends"];

    /** When all signs are there, counted from the last beat. */
    readonly opens: AutoMovieMotionWhen;

    /** How long they are shown, more than 0. Seconds hold exactly. */
    readonly stays: AutoMovieMotionWhen;

    /** Where ends go then. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** What bears the players, and what stays in balance over it. */
    readonly stance: Pick<IAutoMovieMotionStance, "bearings" | "balanced">;
  }

  /**
   * Beat together and show a sign at one moment.
   *
   * The author gives each sign, and with it who wins.
   *
   * @returns The act with the moments `begin`, `thrown`, at which the beats are over, `shown`,
   *   `leaves` and `end`.
   */
  export function rockPaperScissors(
    props: IRockPaperScissors,
  ): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { pumps, places, signs, opens, stays, returns, stance },
    ) => {
      const back = returned(location, at("leaves"), returns);
      return {
        moments: [after("thrown", at("way/pumps/end"), 0), comes("shown", at("thrown"), opens), follows("leaves", at("shown"), stays), back.end],
        lasting: borne(stance, at("end")),
        way: [
          AutoMovieMotionReach.repeat({ ...pumps, id: "pumps", location, from: at("begin") }),
          AutoMovieMotionPosture.show({ id: "signs", location, from: at("thrown"), bends: signs, arrives: at("shown"), lasts: at("leaves") }),
          ...places.map((
            place: Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives">,
            index: number,
          ): StatementDraft =>
            brought(`places${index}`, location, at("thrown"), { ...place, arrives: at("shown") }, at("leaves"))),
          ...back.way,
        ],
      };
    });
  }

  /** A bout of strength over a clasp. */
  export interface IArmWrestle extends AutoMovieMotionGrappling.ITakesHold {
    /** Where the clasp, or the member that fights, goes to and fro, the first place counted from `closed`. The author decides who gains. */
    readonly swings: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** What is pinned, `b`, and on what, `a`: the back of a hand on a table, a thumb under a thumb. Both sites face each other. */
    readonly pin: IAutoMovieMotionJoin;

    /** When it is pinned, counted from the last place, or from `closed` where there is none. */
    readonly pins: AutoMovieMotionWhen;

    /** How long, more than 0. Seconds hold exactly. */
    readonly stays: AutoMovieMotionWhen;
  }

  /**
   * Clasp, push to and fro, and pin the other one.
   *
   * Elbows that stay planted are ends of `stance`. A thumb wrestle is this act with the thumb
   * as the member that fights.
   *
   * @returns The act with the moments `begin`, `contact`, `closed`, `pinned`, `leaves` and `end`.
   */
  export function armWrestle(props: IArmWrestle): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { holds, arrives, loads, stance, swings, pin, pins, stays, returns },
    ) => {
      const back = returned(location, at("leaves"), returns);
      const [first, ...others] = swings;
      const fought: IAutoMovieInstantReference = at(first === undefined ? "closed" : "swings/end");
      return {
        moments: [
          comes("contact", at("begin"), arrives), follows("closed", at("contact"), loads),
          after("pinned", at("way/pins/contact"), 0), follows("leaves", at("pinned"), stays), back.end,
        ],
        lasting: borne(stance, at("end")),
        way: [
          ...gripped(location, holds, { contact: at("contact"), closed: at("closed"), until: () => at("leaves") }),
          ...stood(leading("contact", arrives, at("closed")), at("contact"), stance),
          ...(first === undefined ? [] : [AutoMovieMotionReach.through({ id: "swings", location, from: at("closed"), targets: [first, ...others] })]),
          AutoMovieMotionContact.rest({ ...pin, id: "pins", location, from: fought, arrives: pins, lasts: at("leaves"), stance: UNSTATED }),
          ...back.way,
        ],
      };
    });
  }

  /** A greeting of several beats. */
  export interface ISecretHandshake extends IAutoMovieMotionStart {
    /**
     * The beats in order.
     *
     * @minItems 1
     */
    readonly beats: readonly [ISecretHandshake.IBeat, ...ISecretHandshake.IBeat[]];

    /** Where ends go behind the last one. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** What bears both bodies, and what stays in balance over it. */
    readonly stance: Pick<IAutoMovieMotionStance, "bearings" | "balanced">;
  }
  export namespace ISecretHandshake {
    /** One beat: ends that meet, clasp or strike each other. */
    export interface IBeat {
      /**
       * What meets, with the members that close on it: palms, fists, elbows, hooked fingers.
       * With how much speed is `speed` of `begin`.
       *
       * @minItems 1
       */
      readonly meets: readonly [AutoMovieMotionClosing.IGrip, ...AutoMovieMotionClosing.IGrip[]];

      /** When they meet, counted from the end of the beat before, the first one from the begin. */
      readonly arrives: AutoMovieMotionWhen;

      /** When the members have closed, counted from there and at most `stays`. Seconds hold exactly. */
      readonly loads: AutoMovieMotionWhen;

      /** How long they stay together, more than 0. Seconds hold exactly. */
      readonly stays: AutoMovieMotionWhen;

      /** Where the joined ends are drawn meanwhile, each counted from the meeting, such as both chests to the clasp. */
      readonly draws: readonly AutoMovieMotionReach.IThrough.IPlace[];

      /** How the bodies stand when they meet. */
      readonly pose: IAutoMovieMotionPose;
    }
  }

  /**
   * Greet with one beat after another, each with ends of its own.
   *
   * A dap is this act with a slap, a clasp that draws both together, and a bump of fists.
   *
   * @returns The act with the moments `begin` and `end`, and for each beat, counted from 0,
   *   `contact0` and `leaves0`.
   */
  export function secretHandshake(
    props: ISecretHandshake,
  ): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ beats, returns, stance }) => {
      const before = (index: number): IAutoMovieInstantReference => at(index === 0 ? "begin" : `leaves${index - 1}`);
      const last: IAutoMovieInstantReference = at(`leaves${beats.length - 1}`);
      const back = returned(location, last, returns);
      return {
        moments: [
          ...beats.flatMap((
            { arrives, loads, stays }: ISecretHandshake.IBeat,
            index: number,
          ): readonly StatementDraft[] => [
            comes(`contact${index}`, before(index), arrives), follows(`closed${index}`, at(`contact${index}`), loads), follows(`leaves${index}`, at(`contact${index}`), stays),
          ]),
          back.end,
        ],
        lasting: borne(stance, at("end")),
        way: [
          ...beats.map((
            { meets, draws, pose, arrives }: ISecretHandshake.IBeat,
            index: number,
          ): StatementDraft =>
            beating(`beats${index}`, props, { meets, draws, pose, arrives }, { from: before(index), contact: at(`contact${index}`), closed: at(`closed${index}`), leaves: at(`leaves${index}`) })),
          ...back.way,
        ],
      };
    });
  }

  /** Bodies that jump and meet in the air. */
  export interface IChestBump extends IAutoMovieMotionStart {
    /**
     * The jumps, one for each body.
     *
     * @minItems 1
     */
    readonly jumps: readonly [IChestBump.IJump, ...IChestBump.IJump[]];

    /** When all are lowest, counted from the begin. */
    readonly crouches: AutoMovieMotionWhen;

    /** When all leave, counted from then. */
    readonly pushes: AutoMovieMotionWhen;

    /** When all land, counted from then. Weight then gives the height. */
    readonly flies: AutoMovieMotionWhen;

    /**
     * Share of the time in the air at which they meet, one half for the top of an even jump.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    readonly share: number;

    /**
     * What meets, face to face: chests, shoulders, hips. Speeds are those of its `begin` and `end`.
     *
     * @minItems 1
     */
    readonly meets: readonly [IAutoMovieMotionJoin, ...IAutoMovieMotionJoin[]];

    /** How long they touch, more than 0 and less than to the landing. Seconds hold exactly. */
    readonly dwell: AutoMovieMotionWhen;

    /** How long the bodies stand after the landing. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }
  export namespace IChestBump {
    /** The jump of one body. */
    export interface IJump extends Pick<
      AutoMovieMotionPassage.IJump,
      "leaves" | "lands" | "low" | "turns"
    > {
      /** How it is in the air when they meet. */
      readonly air: IAutoMovieMotionPose;
    }
  }

  /**
   * Jump together and meet in the air.
   *
   * @returns The act with the moments `begin`, `low`, `leave`, `contact`, `parts` and `land`, and
   *   `end` where `lasts` states one.
   */
  export function chestBump(props: IChestBump): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { jumps, crouches, pushes, flies, share, meets, dwell, lasts },
    ) => ({
      moments: [
        comes("low", at("begin"), crouches), comes("leave", at("low"), pushes), comes("land", at("leave"), flies),
        after("contact", { type: "between", from: at("leave"), to: at("land"), share }, 0), follows("parts", at("contact"), dwell),
        ...(lasts === null ? [] : [comes("end", at("land"), lasts)]),
      ],
      way: [
        ...jumps.map((
          { air, ...jump }: IChestBump.IJump,
          index: number,
        ): StatementDraft => AutoMovieMotionPassage.jump({
          ...jump, id: `jumps${index}`, location, from: at("begin"), crouches: at("low"), pushes: at("leave"), flies: at("land"), air: { ...air, share }, lasts: lasts === null ? null : at("end"),
        })),
        ...meets.map((
          join: IAutoMovieMotionJoin,
          index: number,
        ): StatementDraft =>
          AutoMovieMotionContact.rest({ ...join, id: `meets${index}`, location, from: at("leave"), arrives: at("contact"), lasts: at("parts"), stance: UNSTATED })),
      ],
    }));
  }

  /** A way through a crowd. */
  export interface ICrowdNavigate extends IAutoMovieMotionStart {
    /** The steps, whose places lead between the others. */
    readonly steps: Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart>;

    /** What keeps apart on the way, by how much and who yields. */
    readonly gaps: readonly Omit<AutoMovieMotionReach.IApart, keyof IAutoMovieMotionStart | "lasts">[];

    /** How the body makes itself narrow or gives way, such as a trunk that turns, each for a time. */
    readonly shows: readonly ICrowdNavigate.IPart<AutoMovieMotionPosture.IShow>[];

    /** Ends that lie on others and move them aside, each for a time. Both sites face each other. */
    readonly parts: readonly (Omit<ICrowdNavigate.IPart<AutoMovieMotionContact.IHold>, "stance">)[];
  }
  export namespace ICrowdNavigate {
    /** A part of the act with a begin of its own. */
    export type IPart<T extends IAutoMovieMotionStart> = Omit<T, keyof IAutoMovieMotionStart> & {
      /** When it begins, counted from the begin of the act. */
      readonly begins: AutoMovieMotionWhen;
    };
  }

  /**
   * Walk between others, narrow, with a way that they give, or with ends that part them.
   *
   * To squeeze through, to yield and to push through are this act with `shows`, with a gap in
   * which the other one yields, and with `parts`.
   *
   * @returns The act with the moments `begin` and `end`, at which the last step is done.
   */
  export function crowdNavigate(props: ICrowdNavigate): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ steps, gaps, shows, parts }) => ({
      moments: [after("end", at("way/walks/end"), 0)],
      way: [
        AutoMovieMotionPassage.steps({ ...steps, id: "walks", location, from: at("begin") }),
        ...gaps.map((
          gap: ICrowdNavigate["gaps"][number],
          index: number,
        ): StatementDraft => AutoMovieMotionReach.apart({ ...gap, id: `gaps${index}`, location, from: at("begin"), lasts: at("end") })),
        ...shows.flatMap((
          { begins, ...show }: ICrowdNavigate["shows"][number],
          index: number,
        ): readonly StatementDraft[] => [
          comes(`showsFrom${index}`, at("begin"), begins), AutoMovieMotionPosture.show({ ...show, id: `shows${index}`, location, from: at(`showsFrom${index}`) }),
        ]),
        ...parts.flatMap((
          { begins, ...part }: ICrowdNavigate["parts"][number],
          index: number,
        ): readonly StatementDraft[] => [
          comes(`partsFrom${index}`, at("begin"), begins), AutoMovieMotionContact.rest({ ...part, id: `parts${index}`, location, from: at(`partsFrom${index}`), stance: UNSTATED }),
        ]),
      ],
    }));
  }

  /** A body that turns to somebody. */
  export interface ITurnToSpeaker extends IAutoMovieMotionStart {
    /**
     * What turns, in any order, such as eyes, head and trunk.
     *
     * @minItems 1
     */
    readonly looks: readonly [ITurnToSpeaker.ILook, ...ITurnToSpeaker.ILook[]];

    /** The turn on the ends that bear the body. `null`, they stay as they are. */
    readonly pivot: (Omit<AutoMovieMotionPassage.ITurn, keyof IAutoMovieMotionStart> & {
      /** When it begins, counted from the begin of the act. */
      readonly begins: AutoMovieMotionWhen;
    }) | null;

    /** How long everything follows after the last part has arrived. */
    readonly lasts: AutoMovieMotionWhen;
  }
  export namespace ITurnToSpeaker {
    /** One part that turns. */
    export interface ILook extends IAttends {
      /** When it sets out, counted from the begin of the act. */
      readonly begins: AutoMovieMotionWhen;

      /** When it points there, counted from then. */
      readonly arrives: AutoMovieMotionWhen;
    }
  }

  /**
   * Turn to somebody part after part, and attend to them.
   *
   * The begins make the order, such as eyes before head before trunk. A blink on the way is a
   * posture of the author.
   *
   * @returns The act with the moments `begin`, `faced`, at which the last part has arrived, and
   *   `end`.
   */
  export function turnToSpeaker(props: ITurnToSpeaker): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ looks, pivot, lasts }) => ({
      moments: [
        comesLast("faced", [...looks.map((
          _: ITurnToSpeaker.ILook,
          index: number,
        ) => at(`way/looks${index}/arrival`)), ...(pivot === null ? [] : [at("way/pivots/arrival")])]),
        comes("end", at("faced"), lasts),
      ],
      way: [
        ...looks.flatMap((
          { begins, ...look }: ITurnToSpeaker.ILook,
          index: number,
        ): readonly StatementDraft[] => [
          comes(`looksFrom${index}`, at("begin"), begins), AutoMovieMotionReach.look({ ...look, id: `looks${index}`, location, from: at(`looksFrom${index}`), lasts: at("end") }),
        ]),
        ...pivoting(props, pivot),
      ],
    }));
  }

  /** Looks that go to several things in turn. */
  export interface IDoubleTake extends IAutoMovieMotionStart {
    /**
     * The looks in order, such as a glance, away from it, and back in surprise.
     *
     * @minItems 1
     */
    readonly takes: readonly [IDoubleTake.ITake, ...IDoubleTake.ITake[]];
  }
  export namespace IDoubleTake {
    /** One look. */
    export interface ITake {
      /**
       * What points where.
       *
       * @minItems 1
       */
      readonly looks: readonly [IAttends, ...IAttends[]];

      /** When all of it points there, counted from the end of the look before, the first one from the begin. */
      readonly arrives: AutoMovieMotionWhen;

      /** How long, more than 0. */
      readonly stays: AutoMovieMotionWhen;

      /** What the body shows with it, such as a face, counted from when the look sets out. `null`, further statements or nobody say it. */
      readonly shows: Pick<AutoMovieMotionPosture.IShow, "bends" | "arrives"> | null;
    }
  }

  /**
   * Look, look away and look again.
   *
   * @returns The act with the moments `begin` and `end`, and for each look, counted from 0,
   *   `arrival0` and `leaves0`.
   */
  export function doubleTake(props: IDoubleTake): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ takes }) => {
      const before = (index: number): IAutoMovieInstantReference => at(index === 0 ? "begin" : `leaves${index - 1}`);
      return {
        moments: [
          ...takes.flatMap((
            { arrives, stays }: IDoubleTake.ITake,
            index: number,
          ): readonly StatementDraft[] => [
            comes(`arrival${index}`, before(index), arrives), comes(`leaves${index}`, at(`arrival${index}`), stays),
          ]),
          after("end", at(`leaves${takes.length - 1}`), 0),
        ],
        way: takes.flatMap((
          { looks, shows }: IDoubleTake.ITake,
          index: number,
        ): readonly StatementDraft[] => [
          ...looks.map((look: IAttends, part: number): StatementDraft =>
            AutoMovieMotionReach.look({ ...look, id: `looks${index}Part${part}`, location, from: before(index), arrives: at(`arrival${index}`), lasts: at(`leaves${index}`) })),
          ...(shows === null ? [] : [AutoMovieMotionPosture.show({ ...shows, id: `shows${index}`, location, from: before(index), lasts: at(`leaves${index}`) })]),
        ]),
      };
    });
  }

  /** A look from behind something. */
  export interface IPeek extends IAutoMovieMotionStart {
    /** The frame that comes out, such as the middle of the eyes, and where, counted from the begin. How far it shows is the author's choice. */
    readonly leans: AutoMovieMotionReach.IThrough.IPlace;

    /** What points where, once it is out. */
    readonly looks: readonly IAttends[];

    /** Ends that lie on the edge meanwhile. Both sites face each other. */
    readonly rests: readonly IAutoMovieMotionJoin[];

    /** How long it stays out, more than 0. Seconds hold exactly. */
    readonly stays: AutoMovieMotionWhen;

    /** Where frames go then. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** What bears the body, and what stays in balance over it. */
    readonly stance: Pick<IAutoMovieMotionStance, "bearings" | "balanced">;
  }

  /**
   * Lean out from behind something, look and draw back.
   *
   * @returns The act with the moments `begin`, `out`, `leaves` and `end`.
   */
  export function peek(props: IPeek): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ leans, looks, rests, stays, returns, stance }) => {
      const back = returned(location, at("leaves"), returns);
      return {
        moments: [comes("out", at("begin"), leans.arrives), follows("leaves", at("out"), stays), back.end],
        lasting: borne(stance, at("end")),
        way: [
          brought("leans", location, at("begin"), { ...leans, arrives: at("out") }, at("leaves")),
          ...looks.map((look: IAttends, index: number): StatementDraft => AutoMovieMotionReach.look({ ...look, id: `looks${index}`, location, from: at("begin"), arrives: at("out"), lasts: at("leaves") })),
          ...rests.map((
            join: IAutoMovieMotionJoin,
            index: number,
          ): StatementDraft =>
            AutoMovieMotionContact.rest({ ...join, id: `rests${index}`, location, from: at("begin"), arrives: at("out"), lasts: at("leaves"), stance: UNSTATED })),
          ...back.way,
        ],
      };
    });
  }

  /** The statements of one beat, in a group of its own. */
  function beating(
    id: string,
    { location }: IAutoMovieMotionStart,
    given: Pick<ISecretHandshake.IBeat, "meets" | "draws" | "pose" | "arrives">,
    times: Readonly<Record<"from" | "contact" | "closed" | "leaves", IAutoMovieInstantReference>>,
  ): StatementDraft {
    return act({ id, location, ...given, ...times }, (
      { meets, draws, pose, arrives, contact, closed, leaves },
    ) => ({
      moments: [after("contact", contact, 0), after("closed", closed, 0), after("end", leaves, 0)],
      way: [
        ...gripped(location, meets, { contact: at("contact"), closed: at("closed"), until: () => at("end") }),
        ...draws.map((
          place: AutoMovieMotionReach.IThrough.IPlace,
          index: number,
        ): StatementDraft => brought(`draws${index}`, location, at("contact"), place, at("end"))),
        ...stood(leading("contact", arrives, at("end")), at("contact"), pose),
      ],
    }));
  }

  function pivoting(
    { location }: IAutoMovieMotionStart,
    pivot: ITurnToSpeaker["pivot"],
  ): readonly StatementDraft[] {
    if (pivot === null) return [];
    const { begins, ...turn } = pivot;
    return [
      comes("pivotsFrom", at("begin"), begins),
      AutoMovieMotionPassage.turn({
        ...turn,
        id: "pivots",
        location,
        from: at("pivotsFrom"),
      }),
    ];
  }
}
