import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingCouplingDirection,
  IAutoMovieStagingCouplingMember,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInterval,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { passageJoin } from "../../../internal/handling/passageJoin";
import type { IActParts } from "../../../internal/statement/IActParts";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { ZERO } from "../../../internal/statement/ZERO";
import { after } from "../../../internal/statement/after";
import { approached } from "../../../internal/statement/approached";
import { brought } from "../../../internal/statement/brought";
import { closesBehind } from "../../../internal/statement/closesBehind";
import { comes } from "../../../internal/statement/comes";
import { comesLast } from "../../../internal/statement/comesLast";
import { during } from "../../../internal/statement/during";
import { follows } from "../../../internal/statement/follows";
import { joined } from "../../../internal/statement/joined";
import { labelled } from "../../../internal/statement/labelled";
import { located } from "../../../internal/statement/located";
import { sharedApproach } from "../../../internal/statement/sharedApproach";
import { sharedDirections } from "../../../internal/statement/sharedDirections";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { standing } from "../../../internal/statement/standing";
import { stood } from "../../../internal/statement/stood";
import { wished } from "../../../internal/statement/wished";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";

const own = labelled("Handling");
const { act, at, borne, lasts, leading } = own;

/**
 * Things that are taken, moved, used and put down.
 *
 * Whatever holds a thing is a pair of frames, so a hand, a jaw, a hook and a gripper take
 * the same declaration. A thing always has a holder: the next one takes it before the last
 * one lets go.
 */
export namespace AutoMovieMotionHandling {
  /** A place that bears a thing. Site `a` of the place and site `b` of the thing face each other. */
  export interface IRest extends Omit<IAutoMovieMotionJoin, "begin" | "end"> {
    /**
     * Metres by which the thing moves straight off the place, or straight onto it, along the
     * normal of the place.
     *
     * @minimum 0
     */
    readonly clear: number;
  }

  /** How a holder lets go. */
  export interface IOpens extends Pick<
    AutoMovieMotionPosture.IShow,
    "bends" | "arrives"
  > {}

  /** What every act takes that takes hold of a thing. */
  export interface ITake extends IAutoMovieMotionStart {
    /** The holder `a` and the place `b` on the thing where it takes hold. */
    readonly grip: IAutoMovieMotionJoin;

    /** When the holder is there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** When the grip bears the thing, counted from there. The members close until then. Seconds hold exactly. */
    readonly loads: AutoMovieMotionWhen;

    /** The members that close on the thing. `null`, further statements or nobody say it. */
    readonly closes: AutoMovieMotionClosing.IGrasp | null;

    /** How long the grip holds after that. `null`, to the end of the staging. */
    readonly holds: AutoMovieMotionWhen | null;

    /** How the body stands when it takes hold. */
    readonly stance: IAutoMovieMotionStance;
  }

  /** A thing that is lifted off its place. */
  export interface IPickUp extends ITake {
    /** What bears the thing until then. `null`, a statement of the author does, at least until `lifts`. */
    readonly support: IRest | null;

    /** Where a frame of the thing is brought, counted from `lifts`. `null`, nobody states it. */
    readonly carry: AutoMovieMotionReach.IThrough.IPlace | null;

    /** How long it is kept there. A next act that moves it needs an end no later than its begin. `null`, while it is held. */
    readonly stays: AutoMovieMotionWhen | null;
  }

  /**
   * Take hold of a thing, lift it off its place and bring it where it is carried.
   *
   * Further holders of a load that one alone does not lift take hold with
   * `AutoMovieMotionGrappling.hold`, which arrives at `contact` and has closed at `lifts`.
   *
   * @returns The act with the moments `begin`, `contact`, `lifts` and `end`, which comes
   *   when the thing is where it is carried. The grip outlasts it as `holds` says.
   */
  export function pickUp(props: IPickUp): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { support, grip, arrives, loads, closes, holds, carry, stays, stance },
    ) => ({
      moments: [
        after("contact", at("way/takes/contact"), 0), after("lifts", at("way/takes/parts"), 0),
        after("end", carry === null ? at("lifts") : at("way/carries/arrival"), 0),
      ],
      lasting: borne(stance, at("end")),
      way: [
        AutoMovieMotionContact.handOver({
          id: "takes", location, from: at("begin"), giver: support === null ? null : leaving(support), receiver: grip,
          arrives, overlap: loads, lasts: holds, place: null, stance: standing(stance),
        }),
        ...closesBehind(location, "takes", at("begin"), closes, holds, own),
        ...(carry === null ? [] : [brought("carries", location, at("takes/parts"), carry, stays === null && holds !== null ? at("takes/end") : stays)]),
      ],
    }));
  }

  /**
   * Take hold of a thing that stays with what carries it, before it is drawn out.
   *
   * It is {@link pickUp} without a place that bears the thing and without a way behind it.
   *
   * @returns The act with the moments `begin`, `contact`, `lifts` and `end`, at which the grip bears.
   */
  export function takeFromCarrier(props: ITake): IAutoMovieStagingGroup {
    return pickUp({ ...props, support: null, carry: null, stays: null });
  }

  /** A held thing that finds a place. */
  export interface IPutDown extends IAutoMovieMotionStart {
    /**
     * The holder `a` and the place `b` on the thing. How far it moves straight back is `clear`
     * of its `end`. `null`, a statement of the author holds it, at least until `leaves`.
     */
    readonly grip: IAutoMovieMotionJoin | null;

    /** What bears it afterwards: a table, a hook, a mount or a part of a body that wears it. */
    readonly place: IRest;

    /** When it lies there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long the holder still holds it there. Seconds hold exactly. */
    readonly releases: AutoMovieMotionWhen;

    /** Where the members open, counted from `contact`. `null`, further statements or nobody say it. */
    readonly opens: IOpens | null;

    /** Where the holder goes then, counted from `leaves`. `null`, further statements or nobody say it. */
    readonly returns: AutoMovieMotionReach.IThrough.IPlace | null;

    /** How long the thing stays there after the holder has let go. `null`, to the end of the staging. */
    readonly stays: AutoMovieMotionWhen | null;

    /** How the body stands when the thing lies there. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Put a held thing on a place, let go and come back.
   *
   * The place may be a table, a socket or a link of a body, so it lays down, mounts and
   * dresses alike. To hang up a coat, to put on a hat or a ring, to shelve a book, to stack and
   * to move a piece on a board are this act. Further holders of a load let go with
   * `AutoMovieMotionGrappling.hold`, which lasts until `leaves`.
   *
   * @returns The act with the moments `begin`, `contact`, `leaves` and `end`.
   */
  export function putDown(props: IPutDown): IAutoMovieStagingGroup {
    return act(props, (given) => placing(props, given, []));
  }

  /** A thing that goes through an opening to its place. */
  export interface IPutDownAperture extends IPutDown {
    /**
     * Where a frame of the thing passes on its way, in order: before the opening, in it and
     * behind it. `arrives` counts from the last one.
     *
     * @minItems 1
     */
    readonly through: readonly [AutoMovieMotionReach.IThrough.IPlace, ...AutoMovieMotionReach.IThrough.IPlace[]];
  }

  /**
   * Lead a held thing through an opening to its place, as a key, a plug or a blade, a letter
   * into a box, a coin into a slot or bread into an oven.
   *
   * @returns The act with the moments `begin`, `contact`, `leaves` and `end`. The places on
   *   the way are `way/passes/arrival0` and so on.
   */
  export function putDownAperture(
    props: IPutDownAperture,
  ): IAutoMovieStagingGroup {
    return act(props, ({ through, ...given }) =>
      placing(props, given, through),
    );
  }

  /** A thing that is drawn out of what carries it. */
  export interface IDrawFromCarrier extends IAutoMovieMotionStart {
    /** What guides the thing in the carrier. Its open directions are those along which it comes out. */
    readonly guide: IAutoMovieMotionJoin;

    /** Where a frame of the thing is when it is free, such as the opening of the carrier. */
    readonly free: AutoMovieMotionReach.IThrough.IPlace;

    /** Where it is brought then, counted from `drawn`. `null`, nobody states it. */
    readonly carry: AutoMovieMotionReach.IThrough.IPlace | null;
  }

  /**
   * Draw a held thing out of its carrier, along the way that the carrier leaves open.
   *
   * A statement of the author holds it from the begin on.
   *
   * @returns The act with the moments `begin`, `drawn` and `end`.
   */
  export function drawFromCarrier(
    props: IDrawFromCarrier,
  ): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ guide, free, carry }) => ({
      moments: [
        after("drawn", at("way/draws/arrival"), 0),
        after(
          "end",
          carry === null ? at("drawn") : at("way/carries/arrival"),
          0,
        ),
      ],
      way: [
        AutoMovieMotionContact.hold({
          ...guide,
          id: "guides",
          location,
          from: at("begin"),
          lasts: at("draws/arrival"),
          stance: UNSTATED,
        }),
        brought("draws", location, at("begin"), free),
        ...(carry === null ? [] : [brought("carries", location, at("draws/arrival"), carry)]),
      ],
    }));
  }

  /** A held tool that goes into a passage and comes out again. */
  export interface IRam extends IAutoMovieMotionStart {
    /**
     * What guides the tool, such as the mouth of a barrel, `a`, and its working frame, `b`. Its
     * open directions are those along which the tool goes in.
     */
    readonly guide: IAutoMovieMotionJoin;

    /** When the working frame of the tool is level with the mouth along each way that the guide leaves open, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** Where a frame of the tool is at its deepest, counted from `contact`. */
    readonly home: AutoMovieMotionReach.IThrough.IPlace;

    /** How long it stays there. */
    readonly dwell: AutoMovieMotionWhen;

    /** Where a frame of the tool is when it is out again, counted from `leaves`. */
    readonly out: AutoMovieMotionReach.IThrough.IPlace;

    /** What the tool drives before it and leaves there, such as a charge. `null`, nothing. */
    readonly pushes: IRam.IPushed | null;

    /** How the body stands when the tool is at the mouth. A step to and fro is an act beside this one. */
    readonly stance: IAutoMovieMotionStance;
  }
  export namespace IRam {
    /** A loose thing in the passage. It lies still until the tool meets it, rides on the tool and stays where that leaves it. */
    export interface IPushed {
      /** The passage, `a`, and the thing in it, `b`. */
      readonly guide: IAutoMovieMotionJoin;

      /** The direction, in the axes of both guides, along which the tool goes in and the thing with it. */
      readonly along: keyof IAutoMovieDirections;

      /** Value of the thing along the passage before the tool meets it. */
      readonly waits: IAutoMovieStagingNumber;

      /** Value of the thing along the passage after the tool leaves it at `home`. */
      readonly stays: IAutoMovieStagingNumber;

      /** Both depths of the tool and the thing along the passage, with the tool's value strictly rising. */
      readonly rows: readonly [IRam.IDepth, IRam.IDepth];

      /** Until when the passage guides it. `null`, to the end of the staging. */
      readonly holds: IAutoMovieInstantReference | null;
    }

    /** Values of both guides along the passage, metres, or degrees where it is a turn. */
    export interface IDepth {
      readonly tool: number;
      readonly thing: number;
    }
  }

  /**
   * Lead a held tool into a passage, up to its end, and out again.
   *
   * It swabs or rams a barrel, pricks a vent, cleans a pipe and drives a plug home. A tool that
   * goes to and fro is several acts. A statement of the author holds the tool.
   *
   * What it drives follows the depth of the tool and no clock of its own.
   *
   * @returns The act with the moments `begin`, `contact`, `home`, `leaves` and `end`.
   */
  export function ram(props: IRam): IAutoMovieStagingGroup {
    const { location } = props;
    const { a, b, begin } = props.guide;
    const guide: IAutoMovieMotionJoin = {
      ...props.guide,
      a: sharedFrame("@Handling/guide", a),
      b: sharedFrame("@Handling/tip", b),
      ...(begin?.approach === undefined ? {} : {
        begin: { ...begin, approach: sharedApproach("@Handling/entry", begin.approach) },
      }),
    };
    return act(props, ({ arrives, home, dwell, out, pushes, stance }) => ({
      moments: [
        comes("contact", at("begin"), arrives), comes("home", at("contact"), home.arrives), follows("leaves", at("home"), dwell), comes("end", at("leaves"), out.arrives),
      ],
      lasting: [
        ...(pushes === null ? [] : [deposited(pushes)]),
        ...borne(stance, at("end")),
      ],
      way: [
        joined("guides", during(at("contact"), at("end")), guide.a, guide.b, { ...guide, begin: approached(guide.begin, at("begin")) }),
        // The bore leaves depth free. At entry alone the tip is level with the mouth.
        ...([guide.hold?.x, guide.hold?.y, guide.hold?.z].some((axis) => axis?.type === "open") ? [
          wished("mouth", at("contact"), {
            end: guide.b, target: guide.a,
            hold: {
              x: guide.hold?.x?.type === "open" ? ZERO : OPEN,
              y: guide.hold?.y?.type === "open" ? ZERO : OPEN,
              z: guide.hold?.z?.type === "open" ? ZERO : OPEN,
            },
            ...(guide.begin?.approach === undefined ? {} : { approach: guide.begin.approach }),
          }, at("begin")),
        ] : []),
        ...(pushes === null ? [] : [
          inPassage("waits", during(at("begin"), at("contact")), pushes, { type: "held", value: pushes.waits }),
          inPassage("rides", during(at("contact"), at("home")), pushes, { type: "open" }),
          followed("driven", during(at("contact"), at("home")), { relation: at("rides").id, direction: pushes.along }, { type: "direction", relation: at("guides").id, direction: pushes.along }, pushes.rows.map(({ tool, thing }: IRam.IDepth): IFollowed => ({ at: tool, value: thing }))),
        ]),
        brought("goes", location, at("contact"), { ...home, arrives: at("home") }, at("leaves")),
        brought("returns", location, at("leaves"), { ...out, arrives: at("end") }),
        ...stood(leading("contact", arrives, at("home")), at("contact"), stance),
      ],
    }));

    // The deposit survives withdrawal only if the drive reached home.
    function deposited(pushes: IRam.IPushed): StatementDraft {
      const stays = inPassage("stays", during(at("home"), pushes.holds), pushes, {
        type: "held",
        value: pushes.stays,
      });
      if (props.until === undefined) return stays;
      return {
        type: "choice",
        id: "deposit",
        at: at("home"),
        groups: [
          {
            id: "arrived",
            when: { type: "active", statement: at("way/rides").id },
            statements: located(location, [stays]),
          },
          { id: "interrupted", statements: [] },
        ],
      };
    }
  }

  /** A thing that a moving member takes out of one place and leaves in another. */
  export interface IFeed extends IAutoMovieMotionStart {
    /** A frame of the thing. */
    readonly thing: IAutoMovieFrameReference;

    /** Where that frame lies until it is taken. `null`, a statement of the author holds it, at least until `takes`. */
    readonly rest: IAutoMovieFrameReference | null;

    /** The frame in whose axes it travels and keeps the place reached at `home`. */
    readonly into: IAutoMovieFrameReference;

    /** The member that moves it: a joint, such as a slide, a bolt or a wheel, or a direction of a relation. */
    readonly by: IAutoMovieStagingCouplingMember;

    /**
     * What the thing holds against `into` while it rides. Leave every direction listed in `tracks`
     * open, state a constant direction as held, and omit directions that stay 0.
     */
    readonly hold: IAutoMovieDirections;

    /**
     * Directions that follow the member, each with at least two rows whose `at` rises strictly,
     * straight between two rows and as in the outer one beyond it.
     */
    readonly tracks: Readonly<Partial<Record<keyof IAutoMovieDirections, readonly [IFeed.IRow, IFeed.IRow, ...IFeed.IRow[]]>>>;

    /** When the member takes it, counted from the begin. */
    readonly takes: AutoMovieMotionWhen;

    /** When it is left in its place, counted from there. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long it stays there. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }
  export namespace IFeed {
    /** The value of one direction at one value of the member. */
    export interface IRow {
      /** The value of the member, metres or degrees. It rises strictly from row to row. */
      readonly at: number;

      /** Value of the coupled direction from `into`, metres or degrees. */
      readonly value: number;
    }
  }

  /**
   * Let a moving member take a thing out of one place and leave it in another.
   *
   * The thing follows the member and not a clock of its own, so it goes as fast as the member
   * and stops with it. A slide or a bolt takes a round out of a magazine into the barrel and
   * draws the spent case out again, a driver takes a staple, a wheel a coin and a pusher a
   * sheet. Which joint moves the member is a statement of the author.
   *
   * @returns The act with the moments `begin`, `takes`, `home` and `end`, up to which the
   *   thing stays there.
   */
  export function feed(props: IFeed): IAutoMovieStagingGroup {
    return act(props, (
      { thing: moving, rest, into: destination, by, hold, tracks, takes, arrives, lasts: stays },
    ) => {
      const { moments, end } = lasts("home", stays);
      const thing: IAutoMovieFrameReference = sharedFrame("@Handling/thing", moving);
      const into: IAutoMovieFrameReference = sharedFrame("@Handling/into", destination);
      return {
        moments: [comes("takes", at("begin"), takes), comes("home", at("takes"), arrives), ...moments],
        way: [
          ...(rest === null ? [] : [joined("waits", during(at("begin"), at("takes")), rest, thing, { lead: 1 })]),
          joined("rides", during(at("takes"), at("home")), into, thing, { hold, lead: 1 }),
          ...Object.entries(tracks).flatMap(([direction, rows]): readonly StatementDraft[] =>
            rows === undefined
              ? []
              : [followed(`by ${direction}`, during(at("takes"), at("home")), { relation: at("rides").id, direction: direction as keyof IAutoMovieDirections }, by, rows)]),
          ...(stays === 0 ? [] : [joined("stays", during(at("home"), end), into, thing, { hold: AutoMovieMotionFrame.kept(at("home")), lead: 1 })]),
        ],
      };
    });
  }

  /** Frames that are brought to their marks together. */
  export interface IBring extends IAutoMovieMotionStart {
    /**
     * Each frame with its mark, such as the tip of a pen in one hand and the edge of a sheet
     * in the other one.
     *
     * @minItems 1
     */
    readonly brings: readonly [AutoMovieMotionReach.IThrough.IPlace, ...AutoMovieMotionReach.IThrough.IPlace[]];

    /** How long all of them stay there, more than 0. Seconds hold exactly. */
    readonly stays: AutoMovieMotionWhen;
  }

  /**
   * Bring frames of held things to their marks and hold them there.
   *
   * @returns The act with the moments `begin`, `brought`, at which the last one is there,
   *   and `end`.
   */
  export function bring(props: IBring): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ brings, stays }) => ({
      moments: [
        comesLast(
          "brought",
          brings.map((_: AutoMovieMotionReach.IThrough.IPlace, index: number) =>
            at(`way/brings${index}/arrival`),
          ),
        ),
        follows("end", at("brought"), stays),
      ],
      way: brings.map(
        (
          place: AutoMovieMotionReach.IThrough.IPlace,
          index: number,
        ): StatementDraft =>
          brought(`brings${index}`, location, at("begin"), place, at("end")),
      ),
    }));
  }

  /** A vessel that is tipped over another one. */
  export interface IPour extends IAutoMovieMotionStart {
    /** The lip of the vessel that is tipped. */
    readonly lip: IAutoMovieFrameReference;

    /** The mouth of the one that receives, with `+Y` out of it. */
    readonly mouth: IAutoMovieFrameReference;

    /**
     * Metres from the mouth to the lip along that `+Y`.
     *
     * @minimum 0
     */
    readonly gap: IAutoMovieStagingNumber;

    /** Attitude of the lip to the mouth before and after. An absent turn is open. */
    readonly upright: IPour.ITurns;

    /** Its attitude while it pours. How far it is tipped is the author's choice. */
    readonly tipped: IPour.ITurns;

    /** Seconds of the parts. */
    readonly times: IPour.ITimes;

    /** How the body that tips it stands when the lip is over the mouth. */
    readonly stance: IAutoMovieMotionStance;
  }
  export namespace IPour {
    /** An attitude. */
    export interface ITurns extends Pick<
      IAutoMovieDirections,
      "turnX" | "turnY" | "turnZ"
    > {}

    /** When each part is over, counted from the one before. */
    export interface ITimes {
      /** The lip is over the mouth, still upright. */
      readonly approach: AutoMovieMotionWhen;

      /** It is tipped. */
      readonly tip: AutoMovieMotionWhen;

      /** It has stayed tipped long enough. */
      readonly flow: AutoMovieMotionWhen;

      /** It is upright again. */
      readonly right: AutoMovieMotionWhen;
    }
  }

  /**
   * Hold the lip of a vessel over a mouth, tip it there and set it upright again.
   *
   * What is in the vessel is loose matter of its rig and runs by its weight. A statement of
   * the author holds the vessel.
   *
   * @returns The act with the moments `begin`, `over`, `tipped`, `rights` and `end`.
   */
  export function pour(props: IPour): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { lip: source, mouth: destination, gap: separation, upright: level, tipped, times: { approach, tip, flow, right }, stance },
    ) => {
      const lip: IAutoMovieFrameReference = sharedFrame("@Handling/lip", source);
      const mouth: IAutoMovieFrameReference = sharedFrame("@Handling/mouth", destination);
      const gap = sharedNumber("@Handling/gap", separation);
      const upright: IPour.ITurns = sharedDirections("@Handling/upright", level);
      const over = (
        hold: IPour.ITurns,
        arrives: AutoMovieMotionWhen,
        stands: IAutoMovieMotionStance,
      ): AutoMovieMotionReach.IThrough.IPlace =>
        ({ end: lip, target: AutoMovieMotionFrame.beside(mouth, { y: gap }), hold, arrives, stance: stands });
      return {
        moments: [
          after("over", at("way/comes/arrival"), 0), after("tipped", at("way/tips/arrival"), 0),
          after("rights", at("way/tips/end"), 0), after("end", at("way/rights/arrival"), 0),
        ],
        lasting: borne(stance, at("end")),
        way: [
          brought("comes", location, at("begin"), over(upright, approach, stance)),
          brought("tips", location, at("comes/arrival"), over(tipped, tip, UNSTATED), flow),
          brought("rights", location, at("tips/end"), over(upright, right, UNSTATED)),
        ],
      };
    });
  }

  /** Ends that touch places of an instrument or a board. */
  export interface IPlay extends IAutoMovieMotionStart {
    /**
     * The ends, each with the places that it touches in turn: keys, strings, holes, a pedal.
     *
     * @minItems 1
     */
    readonly voices: readonly [IPlay.IVoice, ...IPlay.IVoice[]];

    /** What bears the instrument while it is played, such as a lap, a strap or a stand. Both sites face each other. */
    readonly supports: readonly IAutoMovieMotionJoin[];

    /** How the body sits or stands while it plays. It stands so at the first touch of the first voice listed. */
    readonly stance: IAutoMovieMotionStance;
  }
  export namespace IPlay {
    /** One end. */
    export interface IVoice extends Omit<
      AutoMovieMotionContact.IPress,
      keyof IAutoMovieMotionStart
    > {
      /** Its id among the voices, without a slash. */
      readonly id: string;
    }
  }

  /**
   * Touch the places of an instrument with several ends, each in its own time.
   *
   * It serves keys, strings and holes alike, so a piano, a harp and a flute. Which end takes
   * which place is the score of the author.
   *
   * @returns The act with the moments `begin` and `end`, at which the last end has left its
   *   last place. The touches of an end are `way/<id>/contact0` and so on.
   */
  export function play(props: IPlay): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ voices, supports, stance }) => {
      const [support, ...further] = supports;
      const [first] = voices;
      return {
        moments: [comesLast("end", voices.map(({ id }: IPlay.IVoice) => at(`way/${id}/end`)))],
        lasting: borne(stance, at("end")),
        way: [
          ...(support === undefined ? [] : [AutoMovieMotionContact.bear({
            id: "supports", location, from: at("begin"), ends: [support, ...further], lasts: at("end"), balanced: [], pose: UNSTATED,
          })]),
          ...voices.map((voice: IPlay.IVoice): StatementDraft => AutoMovieMotionContact.press({ ...voice, location, from: at("begin") })),
          ...stood(
            leading(`${first.id}/contact0`, first.sites[0].when, at("end")),
            at(`${first.id}/contact0`),
            stance,
          ),
        ],
      };
    });
  }

  function placing(
    { location }: IAutoMovieMotionStart,
    { grip, place, arrives, releases, opens, returns, stays, stance }: Omit<IPutDown, "id" | "location">,
    through: readonly AutoMovieMotionReach.IThrough.IPlace[],
  ): IActParts {
    const [first, ...others] = through;
    const { clear, b, ...bears } = place;
    const seated: AutoMovieMotionWhen = first === undefined
      ? arrives
      : at("seated");
    return {
      moments: [
        after("contact", at("way/places/contact"), 0), after("leaves", at("way/places/parts"), 0),
        after("end", returns === null ? at("leaves") : at("way/returns/arrival"), 0),
      ],
      lasting: borne(stance, at("end")),
      way: [
        ...(first === undefined ? [] : [
          AutoMovieMotionReach.through({ id: "passes", location, from: at("begin"), targets: [first, ...others] }),
          comes("seated", at("passes/end"), arrives),
        ]),
        AutoMovieMotionContact.handOver({
          id: "places", location, from: at("begin"), giver: grip,
          receiver: {
            ...bears,
            b: AutoMovieMotionFrame.facing(b),
            begin: first === undefined
              ? { over: 0, clear }
              : { over: 0, clear, approach: { from: at("passes/end") } },
          },
          arrives: seated, overlap: releases, lasts: stays, place: null, stance: standing(stance),
        }),
        ...(opens === null ? [] : [AutoMovieMotionPosture.show({ ...opens, id: "opens", location, from: at("places/contact"), lasts: 0 })]),
        ...(returns === null ? [] : [brought("returns", location, at("places/parts"), returns)]),
      ],
    };
  }

  /** A direction that follows the value of a member through rows, straight between two of them. */
  function followed(
    id: string,
    interval: IAutoMovieStagingInterval,
    follower: Omit<IAutoMovieStagingCouplingDirection, "type">,
    by: IAutoMovieStagingCouplingMember,
    rows: readonly IFollowed[],
  ): StatementDraft {
    return {
      type: "coupling",
      id,
      during: interval,
      tie: {
        type: "table",
        leader: by,
        follower: { type: "direction", ...follower },
        rows: rows.map((row: IFollowed) => ({ leader: row.at, follower: row.value })),
      },
    };
  }

  /** One row: the value of the member and that of what follows it. */
  interface IFollowed {
    readonly at: number;
    readonly value: number;
  }

  /** The thing in its passage, with what holds along it. */
  function inPassage(
    id: "waits" | "rides" | "stays",
    interval: IAutoMovieStagingInterval,
    { guide, along }: IRam.IPushed,
    held: IAutoMovieDirection,
  ): StatementDraft {
    const { a, b, ...contact } = passageJoin(id, guide);
    return joined(id, interval, a, b, {
      ...contact,
      hold: { ...contact.hold, [along]: held },
    });
  }

  /** The place that a thing leaves. */
  function leaving({ clear, b, ...bears }: IRest): IAutoMovieMotionJoin {
    return { ...bears, b: AutoMovieMotionFrame.facing(b), end: { over: 0, clear } };
  }
}
