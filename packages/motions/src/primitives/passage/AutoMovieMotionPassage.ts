import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingApproach,
  IAutoMovieStagingBase,
  IAutoMovieStagingCycle,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInterval,
  IAutoMovieStagingNumber,
  IAutoMovieStagingPace,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import { OPEN_PLACE } from "../../internal/statement/OPEN_PLACE";
import { OPEN_TURNS } from "../../internal/statement/OPEN_TURNS";
import { PASSAGE } from "../../internal/statement/PASSAGE";
import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { after } from "../../internal/statement/after";
import { approached } from "../../internal/statement/approached";
import { balancing } from "../../internal/statement/balancing";
import { based } from "../../internal/statement/based";
import { carried } from "../../internal/statement/carried";
import { clockNumber } from "../../internal/statement/clockNumber";
import { comes } from "../../internal/statement/comes";
import { during } from "../../internal/statement/during";
import { facing } from "../../internal/statement/facing";
import { goalInterval } from "../../internal/statement/goalInterval";
import { isMoment } from "../../internal/statement/isMoment";
import { joined } from "../../internal/statement/joined";
import { located } from "../../internal/statement/located";
import { measured } from "../../internal/statement/measured";
import { posed } from "../../internal/statement/posed";
import { settled } from "../../internal/statement/settled";
import { sharedMoment } from "../../internal/statement/sharedMoment";
import { sharedNumber } from "../../internal/statement/sharedNumber";
import { stated } from "../../internal/statement/stated";
import { stood } from "../../internal/statement/stood";
import { supported } from "../../internal/statement/supported";
import { valued } from "../../internal/statement/valued";
import { wished } from "../../internal/statement/wished";
import type { AutoMovieMotionWhen } from "../act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBend } from "../act/IAutoMovieMotionBend";
import type { IAutoMovieMotionCarrier } from "../act/IAutoMovieMotionCarrier";
import type { IAutoMovieMotionJoin } from "../act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionPlacing } from "../act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionPose } from "../act/IAutoMovieMotionPose";
import type { IAutoMovieMotionStart } from "../act/IAutoMovieMotionStart";
import type { AutoMovieMotionReach } from "../target/AutoMovieMotionReach";

const { act, at, edge, label, lasts, shareOf, touchesOf } =
  PASSAGE;

/**
 * A body that goes from place to place, or from one stance to the next: on ends that step, up
 * and down over those that stand, through the air, over changing contacts, by turning, or on
 * something that carries it.
 */
export namespace AutoMovieMotionPassage {
  /** A contact with its own begin and end. */
  export interface IContact extends IAutoMovieMotionJoin {
    /** When it begins. */
    readonly from: IAutoMovieInstantReference;

    /** When it ends. `null`, with the staging. */
    readonly to: IAutoMovieInstantReference | null;
  }

  /** A body that goes on ends that take turns. */
  export interface ISteps extends IAutoMovieMotionStart {
    /**
     * The ends, such as two feet, four hooves, or hands and feet on a ladder.
     *
     * @minItems 1
     */
    readonly ends: readonly [ISteps.IEnd, ...ISteps.IEnd[]];

    /** Seconds of one pass, in which every end takes its turn once. */
    readonly period: IAutoMovieStagingCycle["period"];

    /**
     * Number of passes.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** By how much every place moves from pass to pass. `null`, not at all. */
    readonly shift: IAutoMovieStagingCycle.IShift | null;

    /**
     * Seconds from the begin of the act to the first pass, in which every end still stands and
     * the weight goes over those that stay. `beside` holds the ends there. Absent, the first
     * pass begins with the act.
     */
    readonly loads?: IAutoMovieStagingNumber;

    /**
     * Contacts beside the passes: those that already stand when the first pass begins and
     * those that follow the last one. Without them such an end hangs in the air there.
     */
    readonly beside: readonly IContact[];

    /** The way of what the ends carry. `null`, contacts, mass and further wishes place it. */
    readonly carrier: IAutoMovieMotionCarrier | null;

    /** Where what the ends carry is from `arrives` until the act ends. Absent, `carrier` or a statement of the author says it. */
    readonly rests?: IAutoMovieMotionPlacing;

    /**
     * When what the ends carry has gone its way, where it comes to rest before the last end has
     * done its last pass. The end of the act is named beside the act, such as `walks/end`. Absent, that end.
     */
    readonly arrives?: IAutoMovieInstantReference;

    /** Bodies whose common weight stays over what bears them. Empty where it may fall forward, as in a run. */
    readonly balanced: readonly string[];
  }
  export namespace ISteps {
    /** One end. */
    export interface IEnd extends Pick<
      IAutoMovieStagingCycle.IMember,
      "phase" | "symmetries"
    > {
      /** Its id among the ends, without a slash. */
      readonly id: string;

      /**
       * What it stands on during a pass, in order, such as first the heel and then the toes.
       * Empty when it bears only beside the passes or another statement provides the contacts.
       */
      readonly contacts: readonly ISteps.IStand[];

      /**
       * Whether nothing holds the end when the act begins. Its first swing then sets out with
       * the act and each later one where the end let go. Otherwise its first contact begins with
       * the act, or `beside` or a statement of the author holds it until its first swing.
       * With `"pass"` the swing starts at the begin of this member's pass, including its phase.
       */
      readonly hangs: boolean | "pass";

      /** How its limb moves, where that is more than the contacts ask for. `null`, they decide alone. */
      readonly limb: ISteps.ILimb | null;

      /**
       * Where what the ends carry is in every pass, such as the hips over the foot that stands
       * while this one swings. It gives way to the contacts, and what it leaves open they and the
       * weight decide. Absent, nothing is asked at this end.
       */
      readonly over?: ISteps.IOver;

      /**
       * Contacts of this end before its first pass, from the begin of the cycle to its first pass.
       * Without a `phase` there is no such time, and they do not happen. Absent, none.
       */
      readonly before?: readonly ISteps.IBeside[];

      /**
       * Contacts of this end after its last pass, from the end of its last pass to the end of the
       * cycle, placed as for the last pass. Where this end finishes with the cycle there is no
       * such time, and they do not happen. Absent, none.
       */
      readonly after?: readonly ISteps.IBeside[];
    }

    /** One contact beside the passes of an end (`before` or `after`). Both sites face each other. */
    export interface IBeside extends IAutoMovieMotionJoin {
      /** When the contact ends. Absent, it lasts to the end of the interval. */
      readonly to?: IAutoMovieInstantReference;
    }

    /** Where what the ends carry is at a share of the pass. */
    export interface IOver extends IAutoMovieMotionPlacing {
      /**
       * The share, counted from the phase of the end. The body needs time to come there.
       *
       * @exclusiveMinimum 0
       * @maximum 1
       */
      readonly share: IAutoMovieStagingNumber;
    }

    /** One contact of an end. */
    export interface IStand extends IAutoMovieMotionJoin {
      /**
       * Share of the pass at which it begins, counted from the phase of the end.
       *
       * @minimum 0
       */
      readonly from: IAutoMovieStagingNumber;

      /** Share at which it ends. A stated number beyond 1 lasts into the next pass. */
      readonly to: IAutoMovieStagingNumber;
    }

    /** Joints of a limb over the pass, as a base. */
    export interface ILimb extends Pick<IAutoMovieStagingBase, "ramp"> {
      /** The body. */
      readonly body: string;

      /**
       * Values at shares of the pass, counted from the phase of the end.
       *
       * @minItems 2
       */
      readonly keys: readonly [ILimb.IKey, ILimb.IKey, ...ILimb.IKey[]];

      /** How time runs between them. */
      readonly pace: IAutoMovieStagingPace;
    }
    export namespace ILimb {
      /** Values at a share of the pass. */
      export interface IKey {
        /**
         * The share.
         *
         * @minimum 0
         * @maximum 1
         */
        readonly share: IAutoMovieStagingNumber;

        /**
         * The joints.
         *
         * @minItems 1
         */
        readonly values: readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]];
      }
    }
  }

  /**
   * Go on ends that take turns: walk, run, crawl, climb, dance a figure.
   *
   * Order, times and places of the contacts make the gait. Any number of ends and any
   * phases do. In a contact both sites face each other. How a foot or a hoof tilts while it
   * bears is stated in the `hold` of its contact.
   *
   * A stroll, a march, a jog, a sprint, a tiptoe, a limp, a stagger, a skip and a sidestep
   * are other shares, places and periods, and so are a trot and a gallop. A bear crawl, a crab
   * walk and an inchworm go on hands and feet, a ladder, a tree and stairs have rungs, branches
   * and treads as places, and a shimmy goes on hands alone. A crutch or a cane is one more end.
   * To follow, lead or escort someone, the places are stated in that one's frame.
   *
   * @returns The act with the moments `begin` and `end`. Its passes are the cycle `pass`.
   */
  export function steps(props: ISteps): IAutoMovieStagingGroup {
    const { location } = props;
    const arrives = props.arrives === undefined || props.carrier === null || props.rests === undefined
      ? props.arrives : sharedMoment("@Passage/arrives", props.arrives);
    return act(props, (
      { ends, period, count, shift, loads, beside, carrier, rests, balanced },
    ) => ({
      moments: [after("end", edge("way/pass", "end"), 0)],
      way: [
        stated({
          type: "cycle" as const, id: "pass", label, from: at("begin", loads), until: { type: "passes" as const, count }, period, shift: shift ?? undefined,
          members: ends.map((
            { id, phase, symmetries, contacts, limb, hangs, over, before, after: afterStands }: ISteps.IEnd,
          ) => {
            const besideOf = (
              kind: "Before" | "After",
              list: readonly ISteps.IBeside[] | undefined,
            ) => list === undefined || list.length === 0
              ? undefined
              : located(location, list.map(({ to, a, b, ...join }: ISteps.IBeside, index: number): StatementDraft =>
                joined(
                  `${id}${kind}${index}`,
                  during(
                    edge("pass", "begin"),
                    to === undefined ? edge("pass", "end")
                      : sharedMoment(`@Passage/${kind}${index}.to`, to, true, "clock"),
                  ),
                  a,
                  facing(b),
                  join,
                )));
            return stated({
              phase, symmetries,
              before: besideOf("Before", before),
              after: besideOf("After", afterStands),
              statements: located(location, [
                after(passedBy(id), edge("pass", "end"), 0),
                // The first pass has none before it, and then this edge is the begin of the act.
                ...contacts.map((
                  stand: ISteps.IStand,
                  index: number,
                ): StatementDraft =>
                  standing(id, index, stand, !hangs || index !== 0 ? null
                    : hangs === "pass" ? edge("pass", "begin") : edge(`${id}${contacts.length - 1}`, "end", -1))),
                ...(limb === null ? [] : [swung(id, limb)]),
                ...(over === undefined ? [] : [settled(
                  `${id}Over`,
                  shareOf("pass", clockNumber("@Passage/over.share", over.share, true)),
                  over,
                )]),
              ]),
            });
          }),
        }),
        ...beside.map((
          { from, to, a, b, ...join }: IContact,
          index: number,
        ): StatementDraft => joined(
          `beside${index}`,
          during(
            sharedMoment(`@Passage/beside${index}.from`, from, undefined, "clock"),
            to === null ? null : sharedMoment(`@Passage/beside${index}.to`, to, undefined, "clock"),
          ),
          a,
          facing(b),
          join,
        )),
        ...(carrier === null ? [] : [carried(carrier, during(at("begin"), arrives ?? at("end")))]),
        ...(rests === undefined ? [] : [settled("rests", arrives === undefined ? at("end") : goalInterval(arrives, at("end")), rests)]),
        ...balancing(balanced, during(at("begin"), at("end"))),
      ],
    }));
  }

  /** Stances that come again and again. */
  export interface IRepeat extends IAutoMovieMotionStart {
    /**
     * What goes through its positions together. Parts with another phase or a symmetry let two
     * sides take turns.
     *
     * @minItems 1
     */
    readonly parts: readonly [IRepeat.IPart, ...IRepeat.IPart[]];

    /** Seconds of one pass. */
    readonly period: IAutoMovieStagingCycle["period"];

    /**
     * Number of passes.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Emit a separate instant for every position in every pass. Defaults to true. With false, refer to the position by name and zero-based `pass`. */
    readonly numbered?: boolean;
  }
  export namespace IRepeat {
    /** What goes through its positions together. Its shares count from its own phase. */
    export interface IPart extends Pick<
      IAutoMovieStagingCycle.IMember,
      "phase" | "symmetries"
    > {
      /** Its id among the parts, without a slash. */
      readonly id: string;

      /**
       * The positions in order of their shares. The first sets out from rest where the
       * preceding pass left off. Each later position sets out where the preceding one is left,
       * except where the two lead the same coordinates and overlap.
       */
      readonly positions: readonly IRepeat.IPosition[];

      /**
       * Share of each later approach that may precede the previous arrival on shared
       * coordinates, from 0 to one half. 0 stops at each position, and more goes through
       * them without a stop. Holds and reversals still come to rest.
       */
      readonly overlap: IAutoMovieStagingNumber;

      /** What touches in every pass alone, such as a foot that steps out, or that stays from one pass into the next. What stays all the time is stated beside the act. */
      readonly contacts: readonly AutoMovieMotionReach.IRepeat.ITouch[];

      /** When in every pass whose weight stays over what bears it. Absent, a statement beside the act says it or the weight may fall. */
      readonly balanced?: readonly IRepeat.IBalance[];

      /** Joints over the pass, as bases: how the body goes between its positions, or how a machine moves. */
      readonly joints: readonly ISteps.ILimb[];
    }

    /** Between which shares of every pass a common weight stays over what bears the bodies. */
    export interface IBalance
      extends
        Pick<ICourse.IBalance, "bodies">,
        Pick<AutoMovieMotionReach.IRepeat.ITouch, "from" | "to" | "of"> {}

    /** How a body stands at a share of the pass. */
    export interface IPosition extends Pick<
      IAutoMovieMotionPose,
      "root" | "named"
    > {
      /** Its id, without a slash. No other position has it. */
      readonly name: string;

      /**
       * Share of the pass at which the body has it, or the instant at which it arrives.
       * A share of 1 is the border of two passes.
       *
       * @exclusiveMinimum 0
       * @maximum 1
       */
      readonly share: IAutoMovieStagingNumber | IAutoMovieInstantReference;

      /**
       * Share until which it stays so. Absent, it only passes.
       *
       * @exclusiveMinimum 0
       * @maximum 1
       */
      readonly until?: IAutoMovieStagingNumber;

      /**
       * Total of which both shares are parts, such as the seconds of the pass where they are
       * seconds too. They are at most this then. Absent, 1.
       *
       * @exclusiveMinimum 0
       */
      readonly of?: IAutoMovieStagingNumber;

      /** Ends that are at a target there, such as a hand at the shoulder. Absent, none. */
      readonly ends?: readonly AutoMovieMotionReach.ITarget[];

      /** Joints whose values are meant there. Each gives way to those before it. */
      readonly bends: readonly IAutoMovieMotionBend[];
    }
  }

  /**
   * Go through stated stances again and again: down and up, out and back, side by side.
   *
   * A foot that taps keeps its heel in contact, and its other frames come back in every pass.
   *
   * @returns The act with the moments `begin` and `end`. Its passes are the cycle `pass`. A
   *   position `low` by default comes at the moments `way/low0`, `way/low1` and so on, one for each pass.
   *   Each position name and pass must spell a distinct moment id; a duplicate is reported by the
   *   compiler.
   */
  export function repeat(props: IRepeat): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ parts, period, count, numbered = true }) => ({
      moments: [after("end", edge("way/pass", "end"), 0)],
      way: [
        {
          type: "cycle", id: "pass", label, from: at("begin"), until: { type: "passes", count }, period,
          members: parts.map((
            { phase, symmetries, ...part }: IRepeat.IPart,
          ) => stated({ phase, symmetries, statements: located(location, taken(part)) })),
        },
        ...(numbered ? parts.flatMap(({ positions }: IRepeat.IPart) => positions.flatMap((
          { name }: IRepeat.IPosition,
        ): readonly StatementDraft[] =>
          Array.from({ length: count }, (
            _: unknown,
            pass: number,
          ): StatementDraft => after(`${name}${pass}`, { ...at(name), pass }, 0)))) : []),
      ],
    }));
  }

  /** A body that leaves the ground and comes down. */
  export interface IJump extends IAutoMovieMotionStart {
    /** What bears it until it leaves. Both sites face each other. Empty, statements of the author do. */
    readonly leaves: readonly IAutoMovieMotionJoin[];

    /** What bears it when it comes down. Empty, it comes down on nothing that is stated here. */
    readonly lands: readonly IAutoMovieMotionJoin[];

    /** When it is lowest, counted from the begin. */
    readonly crouches: AutoMovieMotionWhen;

    /** How it stands there. How deep it goes is the author's choice. */
    readonly low: IAutoMovieMotionPose;

    /** When it leaves, counted from then. */
    readonly pushes: AutoMovieMotionWhen;

    /** When it lands, counted from then. Weight then gives height and speed together. */
    readonly flies: AutoMovieMotionWhen;

    /** How it is in the air. */
    readonly air: IJump.IAir;

    /** Whole turns in the air, as a wish on a frame at the landing. `null`, it takes the shortest turn. */
    readonly turns: IJump.ITurns | null;

    /** How long it stands after the landing. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;
  }
  export namespace IJump {
    /** A pose in the air. */
    export interface IAir extends IAutoMovieMotionPose {
      /**
       * Share of the time in the air at which the body has it.
       *
       * @exclusiveMinimum 0
       * @exclusiveMaximum 1
       */
      readonly share: IAutoMovieStagingNumber;
    }

    /** Turns between leaving and landing. */
    export interface ITurns extends IAutoMovieStagingAimFrame.IDeclaredTurns {
      /** The frame that turns. */
      readonly frame: IAutoMovieFrameReference;

      /** The frame in which its attitude is stated. */
      readonly in: IAutoMovieFrameReference;

      /** Its attitude at the landing. An absent turn is open. */
      readonly hold?: Pick<IAutoMovieDirections, "turnX" | "turnY" | "turnZ">;
    }
  }

  /**
   * Leave the ground, fly and land.
   *
   * A hop, a leap over a puddle, a salto and a jump down from a wall are other places, times
   * and turns.
   *
   * Where the body lands follows from `lands`. Its speed at the start follows from that
   * place, the time in the air and the weight.
   *
   * @returns The moments `begin`, `low`, `leave`, `air` and `land`, plus `end` for a finite stay.
   */
  export function jump(props: IJump): IAutoMovieStagingGroup {
    return act(props, (
      { leaves, lands, crouches, low, pushes, flies, air, turns, lasts: stays },
    ) => {
      const { moments, end } = lasts("land", stays);
      const flown: IAutoMovieInstantReference = {
        type: "between",
        from: at("leave"),
        to: at("land"),
        share: air.share,
      };
      return {
        moments: [comes("low", at("begin"), crouches), comes("leave", at("low"), pushes), comes("land", at("leave"), flies), after("air", flown, 0), ...moments],
        way: [
          ...leaves.map((
            { a, b, ...join }: IAutoMovieMotionJoin,
            index: number,
          ): StatementDraft => joined(`leaves${index}`, during(at("begin"), at("leave")), a, facing(b), join)),
          ...lands.map((
            { a, b, ...join }: IAutoMovieMotionJoin,
            index: number,
          ): StatementDraft => joined(`lands${index}`, during(at("land"), end), a, facing(b), join, "frames", at("leave"))),
          ...(turns === null ? [] : [turned("turns", at("leave"), at("land"), turns)]),
          ...stood(during(at("begin"), at("low")), at("low"), low, "Low"),
          ...stood(during(at("leave"), at("air")), at("air"), air, "Air"),
        ],
      };
    });
  }

  /** A body that goes through stances on contacts that come and go. */
  export interface ICourse extends IAutoMovieMotionStart {
    /**
     * The beats in order. Each names a moment, and beside `begin` the contacts and turns count
     * from these names.
     *
     * @minItems 1
     */
    readonly beats: readonly [ICourse.IBeat, ...ICourse.IBeat[]];

    /** What touches between which beats. Where nothing bears the body, it flies. */
    readonly contacts: readonly ICourse.IContact[];

    /** When whose weight stays over what bears it. Empty where it may fall all the time. */
    readonly balanced: readonly ICourse.IBalance[];
  }
  export namespace ICourse {
    /** The name of a beat of the act, or `begin`. A moment beside the act is a reference. */
    export type IMoment = string | IAutoMovieInstantReference;

    /** Between which moments something counts. */
    export interface ISpan {
      /** When it begins. */
      readonly from: ICourse.IMoment;

      /** When it ends. `null`, it lasts to the end of the staging. */
      readonly to: ICourse.IMoment | null;
    }

    /** One moment, and how the body then is. */
    export interface IBeat extends IAutoMovieMotionPose {
      /** Its name, without a slash. `begin` and `end` are taken. */
      readonly name: string;

      /** When it comes. In a flight the weight gives the height with it. */
      readonly arrives: AutoMovieMotionWhen;

      /**
       * Earlier beat or `begin` from which to count the duration in `arrives`.
       * Absent, count from the preceding beat or the begin for the first one.
       * The preceding beat must still come no later than this one.
       */
      readonly after?: string;

      /**
       * Beat, or `begin`, at which root and further frames set out for it. The first beat that
       * names a frame states it, else the frame may set out before the act. `null`, they pass
       * on from the beat before that led them, without a stop there.
       */
      readonly sets: string | null;

      /** A separate departure for the root. Null continues through the preceding beat. Absent, use `sets`. */
      readonly rootSets?: string | null;

      /**
       * Ends that are at a target there, such as a foot that lands as the act is over. Absent, none.
       * `sets` does not count for them: one sets out when its own `approach` says, or else when
       * nothing holds it any more.
       */
      readonly ends?: readonly AutoMovieMotionReach.ITarget[];

      /** Joints whose values are meant at it, such as a knee that is straight or an elbow that is square. Each gives way to those before it, to the root and to the further frames. */
      readonly bends?: readonly IAutoMovieMotionBend[];

      /** Whole turns that are done at it. `null`, the body takes the shortest turn. */
      readonly turns: ICourse.ITurns | null;
    }

    /** Turns between two beats. */
    export interface ITurns extends IJump.ITurns {
      /** Earlier beat, or `begin`, from which it turns. */
      readonly from: string;
    }

    /** One contact. Both sites face each other. */
    export interface IContact extends IAutoMovieMotionJoin, ISpan {
      /**
       * Beat, or `begin`, at which the free end sets out for it, not before what holds the end
       * lets go. `null` where it touches from the begin on, or where a beat in between leads the
       * end, which then passes on from there without a stop.
       */
      readonly sets: string | null;
    }

    /** Bodies whose common weight stays over what bears them. */
    export interface IBalance extends ISpan {
      /**
       * The bodies.
       *
       * @minItems 1
       */
      readonly bodies: readonly [string, ...string[]];
    }
  }

  /**
   * Go once through stances while hands, feet, a seat or a back take turns in bearing the body.
   *
   * A cartwheel is hand, hand, foot, foot. A handspring, a vault over a thing, a high jump, a
   * start out of the blocks, a dive for a ball, a slide on the ground, a swing on a bar with its
   * release, and a form of a martial art are other contacts and beats. A roll gives each region of the
   * back its contact, and the next one begins before the last one ends.
   *
   * To sit, kneel or lie down, get up, turn over, climb over an edge, curtsy, duck, dodge, slip,
   * stagger, catch the balance and fall are also this act. How many steps a body takes to catch
   * itself, and where they land, is stated by the author.
   *
   * @returns The act with the moments `begin` and `end`, which comes with the last beat, and a
   *   moment for each beat under its name.
   */
  export function course(props: ICourse): IAutoMovieStagingGroup {
    return act(props, ({ beats, contacts, balanced }) => {
      const boundaries = [at("begin"), ...beats.map(({ name }) => at(name))];
      const moment = (field: string, one: ICourse.IMoment): IAutoMovieInstantReference =>
        typeof one === "string" ? at(one) : sharedMoment(`@Passage/${field}`, one, undefined, "clock");
      const spanned = (
        id: string,
        { from, to }: ICourse.ISpan,
      ): IAutoMovieStagingInterval => during(moment(`${id}.from`, from), to === null ? null : moment(`${id}.to`, to));
      return {
        moments: [...beats.map((
          { name, arrives, after: origin }: ICourse.IBeat,
          index: number,
        ): StatementDraft => {
          const previous = boundaries[index]!;
          if (origin === undefined) return comes(name, previous, arrives);
          const beat = comes(name, at(origin), arrives);
          return { ...beat, bounds: [{ after: previous, least: 0 }, ...beat.bounds!] };
        }), after("end", boundaries.at(-1)!, 0)],
        way: [
          ...contacts.map((
            { from, to, sets, a, b, ...join }: ICourse.IContact,
            index: number,
          ): StatementDraft =>
            joined(`touch${index}`, spanned(`touch${index}`, { from, to }), a, facing(b), join, "frames", sets === null ? undefined : at(sets))),
          ...balanced.map((
            { bodies, ...span }: ICourse.IBalance,
            index: number,
          ): StatementDraft => measured(`balance${index}`, spanned(`balance${index}`, span), { type: "support", bodies }, { least: 0 })),
          ...beats.flatMap((
            { name, sets, rootSets, turns, joints, root, named, free, ends = [], bends = [] }: ICourse.IBeat,
            index: number,
          ): readonly StatementDraft[] => [
            ...(turns === null ? [] : [turned(`turns${index}`, at(turns.from), at(name), turns)]),
            ...based(during(boundaries[index]!, at(name)), at(name), joints, `At${index}`),
            ...posed(at(name), { root, named, free }, `At${index}`, sets === null ? undefined : at(sets), true, typeof rootSets === "string" ? at(rootSets) : rootSets),
            ...ends.map((
              target: AutoMovieMotionReach.ITarget,
              order: number,
            ): StatementDraft => wished(`end${order}At${index}`, at(name), target)),
            ...bends.map((
              bend: IAutoMovieMotionBend,
              order: number,
            ): StatementDraft => ({ ...valued(`bend${order}At${index}`, at(name), bend), ...(sets === null ? {} : { approach: { from: at(sets), omitAtArrival: true } }) })),
          ]),
        ],
      };
    });
  }

  /** A body that turns where it stands. */
  export interface ITurn extends IAutoMovieMotionStart {
    /** What turns, and to which facing. */
    readonly faces: IAutoMovieMotionPlacing & { readonly facing: IAutoMovieStagingNumber };

    /**
     * What it turns on. Both sites face each other. A stated `hold` leaves the turn about the
     * common normal open unless it states `turnY`. One that is held there works against `faces`.
     * Without a `hold`, what both sites state counts, and they must leave it open.
     */
    readonly pivots: readonly IAutoMovieMotionJoin[];

    /** Bodies whose common weight stays over what bears them. Empty where it may be lost. */
    readonly balanced: readonly string[];

    /** When it faces there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How it comes there. Its begin is that of the act unless it states one. */
    readonly approach?: IAutoMovieStagingApproach;
  }

  /**
   * Turn on the ends that bear the body, without a step.
   *
   * @returns The act with the moments `begin`, `arrival` and `end`.
   */
  export function turn(props: ITurn): IAutoMovieStagingGroup {
    return act(props, ({ faces, pivots, balanced, arrives, approach }) => ({
      moments: [comes("arrival", at("begin"), arrives), after("end", at("arrival"), 0)],
      way: [
        ...pivots.map((
          { a, b, ...join }: IAutoMovieMotionJoin,
          index: number,
        ): StatementDraft =>
          joined(`pivot${index}`, during(at("begin"), at("end")), a, facing(b), join.hold === undefined ? join : { ...join, hold: { turnY: { type: "open" }, ...join.hold } })),
        ...balancing(balanced, during(at("begin"), at("end"))),
        { ...settled("faces", at("arrival"), faces), approach: { from: at("begin"), ...approach } },
      ],
    }));
  }

  /** A body on something that moves. */
  export interface IRide extends IAutoMovieMotionStart {
    /**
     * What joins the body to what carries it, such as seat, feet and hands. Both sites face
     * each other.
     *
     * @minItems 1
     */
    readonly seats: readonly [IAutoMovieMotionJoin, ...IAutoMovieMotionJoin[]];

    /** Bodies whose common weight stays over what bears them while it is ridden. Empty where it may be lost. */
    readonly balanced: readonly string[];

    /** When it is seated, counted from the begin. Absent, it is so already. */
    readonly arrives?: AutoMovieMotionWhen;

    /** The way of the carrier while it is ridden. `null`, it is stated elsewhere. */
    readonly carrier: IAutoMovieMotionCarrier | null;

    /** How long. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** How the body sits when it is seated. */
    readonly pose: IAutoMovieMotionPose;
  }

  /**
   * Go along with something that carries the body: a mount, a vehicle, a swing, a wave.
   *
   * @returns The act with the moments `begin`, `contact` and `end`.
   */
  export function ride(props: IRide): IAutoMovieStagingGroup {
    return act(props, (given) => supported(PASSAGE, "seat", given.seats, given, given.carrier));
  }

  /** Whole turns between two moments, as a wish on the attitude at the second one. */
  function turned(
    id: string,
    from: IAutoMovieInstantReference,
    to: IAutoMovieInstantReference,
    { frame, in: carrier, hold, axis, count }: IJump.ITurns,
  ): StatementDraft {
    return {
      type: "goal",
      id,
      when: { type: "moment", at: to },
      approach: { from },
      aim: {
        type: "frame",
        in: carrier,
        frame,
        hold: { ...OPEN_PLACE, ...OPEN_TURNS, ...hold },
        turns: { axis, count },
      },
    };
  }

  /** One part of a pass that repeats. */
  function taken(
    { id, positions, overlap: amount, contacts, balanced = [], joints }: Omit<IRepeat.IPart, "phase" | "symmetries">,
  ): readonly StatementDraft[] {
    const overlap: IAutoMovieStagingNumber = sharedNumber("@Passage/overlap", amount, true);
    const left = (index: number): string => `${id}Left${index}`;
    const shareIn = (
      value: IAutoMovieStagingNumber | IAutoMovieInstantReference,
      of?: IAutoMovieStagingNumber,
      passed?: true,
    ): IAutoMovieInstantReference => isMoment(value)
      ? value : shareOf("pass", value, passed, of);
    return [
      ...positions.flatMap((
        { name, share: arrives, until, of, root, named, ends = [], bends }: IRepeat.IPosition,
        index: number,
      ): readonly StatementDraft[] => {
        const key: string = `@Passage/position${index}`;
        const total = of === undefined ? undefined : sharedNumber(`${key}.of`, of, true);
        const arrival: IAutoMovieInstantReference = isMoment(arrives)
          ? sharedMoment(`${key}.arrival`, arrives, true)
          : shareOf("pass", sharedNumber(`${key}.share`, arrives, true), undefined, total);
        // Goals and the following approach refer to the same two clocks after retiming.
        const reached = at(name);
        const leaves: IAutoMovieInstantReference = until === undefined
          ? reached
          : shareOf("pass", sharedNumber(`${key}.until`, until, true), undefined, total);
        const when = until === undefined ? reached : goalInterval(reached, at(left(index)));
        // The overlap is within one pass. The first departure uses the preceding pass's end.
        const approach: IAutoMovieStagingApproach = index === 0
          ? { from: { ...at(left(positions.length - 1)), later: -1 } }
          : { from: at(left(index - 1)), overlap };
        return [
          after(name, arrival, 0), after(left(index), leaves, 0),
          ...(root === null ? [] : [{ ...settled(`root${name}`, when, root), approach }]),
          ...named.map((
            placing: IAutoMovieMotionPlacing,
            order: number,
          ): StatementDraft => ({ ...settled(`named${order}${name}`, when, placing), approach })),
          ...ends.map((
            target: AutoMovieMotionReach.ITarget,
            order: number,
          ): StatementDraft => wished(`end${order}${name}`, when, {
            ...target, approach: target.approach?.from === undefined ? { ...approach, ...target.approach } : target.approach,
          })),
          ...bends.map((
            bend: IAutoMovieMotionBend,
            order: number,
          ): StatementDraft => ({ ...valued(`bend${order}${name}`, when, bend), approach })),
        ];
      }),
      ...touchesOf(`${id}Touch`, contacts),
      ...balanced.map((
        { bodies, from, to, of }: IRepeat.IBalance,
        index: number,
      ): StatementDraft => {
        const name: string = `@Passage/balance${index}`;
        const total = of === undefined ? undefined : sharedNumber(`${name}.of`, of, true);
        return measured(
          `${id}Balance${index}`,
          during(
            sharedMoment(`${name}.from`, shareIn(from, total), true),
            sharedMoment(`${name}.to`, shareIn(to, total, true), true),
          ),
          { type: "support", bodies },
          { least: 0 },
        );
      }),
      ...joints.map((limb: ISteps.ILimb, index: number): StatementDraft => swung(`${id}${index}`, limb)),
    ];
  }

  function standing(
    end: string,
    index: number,
    { from, to, a, b, ...join }: ISteps.IStand,
    leaves: IAutoMovieInstantReference | null,
  ): StatementDraft {
    return joined(
      `${end}${index}`,
      during(
        shareOf("pass", clockNumber(`@Passage/stand${index}.from`, from, true), passedBy(end)),
        shareOf("pass", clockNumber(`@Passage/stand${index}.to`, to, true), passedBy(end)),
      ),
      a,
      facing(b),
      leaves === null
        ? join
        : { ...join, begin: approached(join.begin, leaves) },
    );
  }

  /** Id of the instant at which the present pass of an end is over. All ends share one scope. */
  function passedBy(end: string): string {
    return `${end}Passed`;
  }

  function swung(
    id: string,
    { body, keys, pace, ramp }: ISteps.ILimb,
  ): StatementDraft {
    const visits = keys.map(({ share, values }, index: number) => ({
      at: shareOf("pass", clockNumber(`@Passage/${id}Limb.key${index}`, share, true)),
      values,
    }));
    return stated({
      type: "base" as const,
      id: `${id}Limb`,
      body,
      pace,
      ramp,
      during: during(visits[0]!.at, visits.at(-1)!.at),
      keys: visits,
    });
  }
}
