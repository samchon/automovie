import type {
  AutoMovieBodySide,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { standingAt } from "../../../internal/locomotion/standingAt";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import * as atModule from "../../../internal/statement/at";
import { after } from "../../../internal/statement/after";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { labelled } from "../../../internal/statement/labelled";
import { onPart } from "../../../internal/statement/onPart";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { sum } from "../../../internal/statement/sum";
import { FEET } from "../../../internal/whole-body/FEET";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { HANGING } from "../../../internal/whole-body/HANGING";
import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { foothold } from "../../../internal/whole-body/foothold";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { sized } from "../../../internal/whole-body/sized";
import { stanceWays } from "../../../internal/whole-body/stanceWays";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import type { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

const { act, at } = labelled("Stance");

/**
 * A body stands: on the spot, in a stance that it steps into, or over a foot that it has put
 * somewhere.
 */
export namespace AutoMovieMotionStance {
  /** Somebody who stays where they are. */
  export interface IStill extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** How long, counted from the begin, or a moment such as that at which a walk begins. `null`, to the end of the staging. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** When both feet came where they are. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;

    /** Whether the weight stays over the feet. State `false` where something else bears the body too. */
    readonly balanced: boolean;
  }

  /** Stand still. Both feet stay where they are, and hands, head and trunk are free for further acts. */
  export function still(
    { body, lasts, stood, balanced, ...start }: IStill,
  ): IAutoMovieStagingGroup {
    const origin = stood === undefined
      ? atModule.at("@Contact/begin")
      : sharedMoment("@Contact/stood", stood);
    const bears = (part: string): IAutoMovieMotionJoin => {
      const { a, b, hold } = foothold({
        body,
        stood: origin,
        part,
        span: { from: "begin", to: null, sets: null },
      });
      return { a, b, hold };
    };
    const [first, ...others] = FEET.map(bears);
    return AutoMovieMotionContact.bear({
      ...start,
      lasts,
      balanced: balanced ? [bodyOf.id(body)] : [],
      pose: UNSTATED,
      ends: [first!, ...others],
    });
  }

  /** A stance. Places are lengths of the body, or metres where they are plain numbers, counted from where each part stood. */
  export interface IInto
    extends
      IAutoMovieMotionStart,
      Pick<stanceWays.IStance<AutoMovieMotionWhen>, "left" | "right" | "first" | "lift" | "seconds">,
      Partial<AutoMovieMotionWalk.IStood> {
    readonly body: IAutoMovieMotionBody;

    /** Duration of standing before stepping into the stance, counted from the begin. */
    readonly still: AutoMovieMotionWhen;

    /** Where the hips are in the stance, to the left, up and ahead. Where they were when absent. */
    readonly hips?: NonNullable<stanceWays.IPose["hips"]>;

    /** Where the chest is. Over the hips when absent. */
    readonly chest?: NonNullable<stanceWays.IPose["chest"]>;
  }

  /**
   * Step into a stance, one foot after the other, and stay in it. Arms and hands are free for further
   * acts, such as a guard or a load.
   *
   * @returns The act with the moments `begin`, `still`, `loads`, at which the first foot leaves, `lift0`
   *   and `set0`, at which it lands, for a second foot also `loads1`, `lift1` and `set1`, then
   *   `stance`, where the weight has come between both feet, and `end`.
   */
  export function into(
    { body, still: waits, left, right, first, lift, seconds, hips = {}, chest, stood, ...start }: IInto,
  ): IAutoMovieStagingGroup {
    const who = { body, stood: standingAt(start.from, stood) };
    const { x, z, ...height } = hips;
    const { positions, contacts, on, balanced } = stanceWays(who).into({
      ...(left === undefined ? {} : { left: landing("left", left) }),
      ...(right === undefined ? {} : { right: landing("right", right) }),
      first,
      lift: sharedNumber("@Passage/lift", lift),
      seconds,
      pose: {
        hips: {
          ...height,
          ...(x === undefined ? {} : { x: chest === undefined && x !== null ? sharedNumber("@Passage/hips.x", x) : x }),
          ...(z === undefined ? {} : { z: chest === undefined && z !== null ? sharedNumber("@Passage/hips.z", z) : z }),
        },
        ...(chest === undefined ? {} : { chest }),
        // A pose has to name arms. `beatsOf` leaves them to whoever leads the hands.
        arms: HANGING,
      },
    });
    return AutoMovieMotionPassage.course({
      ...start,
      beats: [beat("still", waits), ...beatsOf(who, positions)],
      contacts: [...contacts, ...on(null)],
      balanced: [
        ...balanced,
        { bodies: [bodyOf.id(body)], from: "stance", to: null },
      ],
    });
  }

  /** One step. */
  export interface IStep
    extends
      IAutoMovieMotionStart,
      stanceWays.IStep,
      Partial<AutoMovieMotionWalk.IStood> {
    readonly body: IAutoMovieMotionBody;
  }

  /**
   * Take one step with a throw, a blow or a lean, and stay over that foot.
   *
   * @returns The act with the moments `begin`, `still`, `loads`, at which the foot leaves, `passes`,
   *   `plants`, `over` and `end`.
   */
  export function step(
    { id, location, from, until, body, stood: origin, to, sinks, share, landingShare, ...goes }: IStep,
  ): IAutoMovieStagingGroup {
    const stood = standingAt(from, origin);
    const { still: waits, positions, contacts, balanced } = stanceWays({ body, stood }).step({
      ...goes,
      to: landing(goes.side, to),
      sinks: sharedNumber("@Passage/sinks", sinks),
      // The shares of both feet come from one value at each beat.
      share: sharedNumber("@Passage/share", share),
      landingShare: sharedNumber("@Passage/landingShare", landingShare),
    });
    return AutoMovieMotionPassage.course({
      id,
      location,
      from,
      ...(until === undefined ? {} : { until }),
      beats: [beat("still", waits), ...beatsOf({ body, stood }, positions)],
      contacts,
      balanced,
    });
  }

  /** Shared fields of a foot that beats the ground where it stands. */
  export interface ITapBase
    extends IAutoMovieMotionStart, Partial<AutoMovieMotionWalk.IStood> {
    readonly body: IAutoMovieMotionBody;

    /** The foot that beats. The weight goes over to the other one. */
    readonly side: AutoMovieBodySide;

    /** How often the foot beats. */
    readonly count: number;

    /** Preferred seconds of one beat up and down, excluding the rest on a whole sole. */
    readonly cycle: IAutoMovieStagingNumber;

    /** Share of a movement by which the foot sets out before each beat arrives, from 0 to 0.5. 0, it comes to rest at each. */
    readonly overlap: IAutoMovieStagingNumber;

    /** Emit each numbered tap and lift. Defaults to true. With false, refer to `way/beats/way/tap` and its zero-based pass. */
    readonly numbered?: boolean;

    /** Durations of standing, until the weight is over, and until it is back, each counted from the beat before. */
    readonly still: AutoMovieMotionWhen;
    readonly loads: AutoMovieMotionWhen;
    readonly settles: AutoMovieMotionWhen;

    /** Legs by which it is lifted. */
    readonly lifts: IAutoMovieStagingNumber;
  }

  /** A foot tapping with the toes over a grounded heel. */
  export interface ITapToes extends ITapBase {
    readonly with: "toes";

    /** Share of the weight that the heel of this foot keeps while the toes tap, between 0 and 1. The other foot bears the rest. */
    readonly heelShare: IAutoMovieStagingNumber;
  }

  /** A whole foot stamping or tapping the ground, resting between beats. */
  export interface ITapSole extends ITapBase {
    readonly with: "sole";

    /** Preferred seconds for which the sole stays down after each beat, scaled with the cycle. */
    readonly rests: IAutoMovieStagingNumber;
  }

  /** A foot that beats the ground where it stands. */
  export type ITap = ITapToes | ITapSole;

  /**
   * Beat the ground with one foot.
   *
   * @returns The act with the moments `begin`, `still`, `over`, `up0` and `tap0` and so on for each
   *   beat, `rested0` and so on for those of a sole, `home` and `end`.
   */
  export function tap(props: ITap): IAutoMovieStagingGroup {
    const { location } = props;
    const heelShare = props.with === "toes" ? sharedNumber("@Stance/heelShare", props.heelShare) : null;
    const cycle = sharedNumber("@Stance/tapCycle", props.cycle);
    const whole = props.with === "sole"
      ? sum(cycle, sharedNumber("@Stance/soleRest", props.rests))
      : sum(cycle);
    return act(props, (
      { body, side, with: by, count, overlap, numbered = true, still: waits, loads, settles, lifts, stood: origin = at("begin") },
    ) => {
      const stood = sharedMoment("@Stance/stood", origin);
      const { hipsAt, massOver, footRaised, footing } = standsOn({ body, stood });
      const { leg, legSpan } = limbsOf(body);
      const toes: boolean = by === "toes";
      const other: AutoMovieBodySide = otherOf(side);
      const supported = massOver({ [`${other}Sole`]: 1 });
      const over = {
        root: hipsAt({ x: null, y: null, z: null }),
        named: [heelShare === null ? supported : {
          ...supported,
          in: {
            type: "between" as const,
            members: [
              { frame: supported.in, weight: sum(1, { value: heelShare, factor: -1 }) },
              { frame: facing(onPart(body, `${side}Heel`)), weight: heelShare },
            ],
          },
        }],
      };
      const half = sum({ value: cycle, factor: 0.5 });
      // The joint between foot and toes rises with the whole foot. The toes alone cannot lift it.
      const ball = onPart(body, `${side}Toes`);
      const raised = (y: IAutoMovieStagingNumber) => ({ frame: ball, in: held(ball, stood), place: sized.place(legSpan, { y }), spread: { distance: leg(0.011), angle: 10 } });
      const stays: readonly string[] = [...FOOT_PARTS.map((part) => `${other}${part}`), ...(toes ? [`${side}Heel`] : [])];
      const beats: readonly string[] = toes ? [`${side}ToePads`] : FOOT_PARTS.map((
        part,
      ) => `${side}${part}`);
      const pass: readonly AutoMovieMotionPassage.IRepeat.IPosition[] = toes
        ? [{ name: "up", share: half, of: whole, root: null, named: [raised(lifts)], bends: [] }, { name: "tap", share: 1, root: null, named: [raised(0)], bends: [] }]
        : [
            { name: "up", share: half, of: whole, root: null, named: [footRaised(side, sized.place(legSpan, { x: 0, y: lifts, z: 0 }))], bends: [] },
            { name: "tap", share: sum(cycle), of: whole, root: null, named: [], bends: [] },
            { name: "rested", share: 1, ...over, bends: [] },
          ];
      return {
        moments: [
          after("still", at("way/goes/still"), 0), after("over", at("way/goes/over"), 0),
          ...(numbered ? Array.from({ length: count }, (_, index) => pass.map(({ name }) =>
            after(`${name}${index}`, { ...at(`way/beats/way/${name}`), pass: index }, 0))).flat() : []),
          after("home", at("way/comes/home"), 0), after("end", at("home"), 0),
        ],
        way: [
          AutoMovieMotionPassage.course({
            id: "goes", location, from: at("begin"), balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: null }],
            beats: [beat("still", waits), beat("over", loads, { ...over, sets: "still" })],
            contacts: [...stays.map((part) => footing(part, {}, { from: "begin", to: null, sets: null })), ...beats.map((
              part,
            ) => footing(part, {}, { from: "begin", to: "over", sets: null }))],
          }),
          AutoMovieMotionPassage.repeat({
            id: "beats", location, from: at("goes/over"), period: { prefers: whole }, count, numbered: false,
            parts: [{
              id: "foot", phase: 0, overlap, positions: pass, joints: [],
              contacts: toes ? [] : beats.map((part) => {
                const { a, b, hold } = footing(part, {}, { from: "begin", to: null, sets: null });
                return { a, b, hold, from: sum(cycle), to: whole, of: whole, sets: null };
              }),
            }],
          }),
          AutoMovieMotionPassage.course({
            id: "comes", location, from: at("beats/end"), balanced: [],
            beats: [beat("home", settles, { root: hipsAt({}), sets: "begin" })],
            contacts: beats.map((part) => footing(part, {}, { from: "begin", to: null, sets: null })),
          }),
        ],
      };
    });
  }
}

/** The lifted sole and its landing refer to one horizontal displacement. */
function landing(
  side: AutoMovieBodySide,
  { x, z, ...place }: foothold.IGoes,
): foothold.IGoes {
  return {
    ...place,
    ...(x === undefined ? {} : { x: sharedNumber(`@Passage/${side}.x`, x) }),
    ...(z === undefined ? {} : { z: sharedNumber(`@Passage/${side}.z`, z) }),
  };
}
