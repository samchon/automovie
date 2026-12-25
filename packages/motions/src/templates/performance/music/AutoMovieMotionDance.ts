import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { spreadsOf } from "../../../internal/whole-body/spreadsOf";
import { beat } from "../../../internal/whole-body/beat";
import { foothold } from "../../../internal/whole-body/foothold";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { roundOf as turnedPlace } from "../../../internal/whole-body/roundOf";
import type { sized } from "../../../internal/whole-body/sized";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * The feet and the hips of a dancer, with one footfall or one sway at each stated moment.
 *
 * Arms, head and a partner are further acts. The body declares the sites `leftSole`, `leftHeel` and
 * `leftToePads` with their right partners.
 */
export namespace AutoMovieMotionDance {
  /** To the left and ahead of where it was at the begin, and degrees to the left, in the axes that the dancer then had. */
  export interface IPlace {
    readonly x?: number;
    readonly z?: number;
    readonly turn?: number;
  }

  /** Who dances. */
  export interface IDancer {
    readonly body: IAutoMovieMotionBody;

    /** The moment at which the dancer stands where all places are counted from. That of the begin when absent. */
    readonly stood?: IAutoMovieInstantReference;
  }

  /** One footfall. */
  export interface IStep {
    /** Its name, which is the moment at which the foot comes down. The foot leaves at `off <name>`. */
    readonly name: string;

    /** Seconds from the begin of the act. */
    readonly at: number;
    readonly side: AutoMovieBodySide;

    /** Where the foot comes to. */
    readonly foot: IPlace;

    /** Where the hips are then. Open over the bearing foot when absent. */
    readonly hips?: IPlace;

    /** Legs by which the hips are higher than in a stand, negative when lower. Open when absent. */
    readonly rises?: number;

    /**
     * Seconds for which this foot is in the air before it comes down. That of the dance when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly air?: number;

    /** Whether only the ball of the foot comes down. */
    readonly ball?: boolean;
  }

  /** A dance of steps. */
  export interface ISteps extends IAutoMovieMotionStart, IDancer {
    /** What the places of the steps are counted in: legs of the dancer, or metres of the scene where a floor says where they are. */
    readonly by: "leg" | "scene";

    /**
     * The footfalls in order.
     *
     * @minItems 1
     */
    readonly steps: readonly [IStep, ...IStep[]];

    /** Legs by which a foot is lifted on its way. 0.03 when absent. */
    readonly lift?: number;

    /**
     * Seconds for which a foot is in the air before it comes down, where a step states none. 0.25
     * when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly air?: number;

    /** Seconds from the last footfall to a quiet stand, the moment `stood`. `null`, the body stays as the last step leaves it. */
    readonly closes?: number | null;
  }

  /** Step by step. Each foot stays where it came down until its next step. */
  export function steps({ body, by, stood: stoodAt, steps: falls, lift = 0.03, air = AIR, closes = 0.4, ...start }: ISteps): IAutoMovieStagingGroup {
    const stood: IAutoMovieInstantReference = stoodAt ?? start.from;
    const { leg, placed, touches, wayFrom } = floorOf(body, by, stood);
    const { massOver } = standsOn({ body, stood });
    const spreads = spreadsOf(body);
    const turnAfter = (count: number): number => between(footAfter(falls, "left", count).turn, footAfter(falls, "right", count).turn);
    const [first, ...others] = falls.flatMap(({ name, at: comes, side, foot: to, hips: stated, rises, air: stepAir }, index) => {
      const [before, last]: readonly [IPlace, number] = [footAfter(falls, side, index), falls[index - 1]?.at ?? 0];
      const half: number = (stepAir ?? air) / 2;
      const sole = onPart(body, `${side}Sole`);
      return [
        beat(`off ${name}`, comes - 2 * half - last, index === 0 ? { root: placed({}, undefined, true), named: [massOver({ [`${otherOf(side)}Sole`]: 1 })], sets: "begin" } : {}),
        beat(`mid ${name}`, half, {
          sets: `off ${name}`,
          named: [{ frame: sole, in: wayFrom(facing(held(sole, stood)), { x: between(before.x, to.x), z: between(before.z, to.z) }), place: { x: 0, y: leg(lift), z: 0 }, spread: spreads.sole }],
        }),
        beat(name, half, stated === undefined
          ? { root: placed({ turn: turnAfter(index + 1) }, rises, true), named: [massOver({ [`${side}Sole`]: 1 })] }
          : { root: placed(stated, rises) }),
      ];
    });
    return AutoMovieMotionPassage.course({
      ...start,
      beats: [first!, ...others, ...(closes === null ? [] : [beat("stood", closes, { root: placed({ turn: turnAfter(falls.length) }, undefined, true), named: [massOver({ leftSole: 0.5, rightSole: 0.5 })] })])],
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: `off ${falls[0].name}` }, ...(closes === null ? [] : [{ bodies: [bodyOf.id(body)] as const, from: "stood", to: null }])],
      contacts: SIDES.flatMap((side): readonly IContact[] => {
        const own = falls.flatMap(({ side: foot, name, ball = false }, index) => (foot === side ? [{ name, ball, index }] : []));
        const leaves = (order: number): string | null => (own[order] === undefined ? null : `off ${own[order]!.name}`);
        return [
          ...FOOT_PARTS.map((part) => touches(side, part, {}, { from: "begin", to: leaves(0), sets: null })),
          ...own.flatMap(({ name, ball, index }, order): readonly IContact[] => {
            const foot: IPlace = footAfter(falls, side, index + 1);
            return [
              touches(side, ball ? "ToePads" : "Sole", foot, { from: name, to: leaves(order + 1), sets: null }),
              // A heel that was up comes down at the end.
              ...(ball && leaves(order + 1) === null && closes !== null ? [touches(side, "Heel", foot, { from: "stood", to: null, sets: name })] : []),
            ];
          }),
        ];
      }),
    });
  }

  /** Where a foot is after so many footfalls. */
  export function footAfter(steps: readonly IStep[], side: AutoMovieBodySide, count: number): IPlace {
    return steps.slice(0, count).filter((step) => step.side === side).at(-1)?.foot ?? {};
  }

  /** Both feet stay and the hips go somewhere on each beat. */
  export interface ISway extends IAutoMovieMotionStart, IDancer {
    /** Seconds until the first beat, and from one beat to the next. */
    readonly opens: number;
    readonly seconds: number;
    readonly count: number;

    /** Legs by which the hips go to the left on the beats with odd numbers, and to the right on the others. */
    readonly aside?: number;

    /** Legs by which the hips are lower on a beat. */
    readonly sinks?: number;

    /** Parts of the feet that do not touch, such as `leftToePads` of toes that tap. */
    readonly free?: readonly string[];
  }

  /**
   * Dance on both feet.
   *
   * @returns The act with the moments `beat1` and so on, `up1` and so on half a beat later, and `stood`.
   */
  export function sway(props: ISway): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ body, stood: stoodAt, opens, seconds, count, aside = 0, sinks = 0, free = [] }) => {
      const stood: IAutoMovieInstantReference = stoodAt ?? at("begin");
      const { placed, touches } = floorOf(body, "leg", stood);
      const ends = SIDES.flatMap((side) => FOOT_PARTS.filter((part) => !free.includes(`${side}${part}`)).map((part) => {
        const { from: _from, to: _to, sets: _sets, ...join } = touches(side, part, {}, { from: "begin", to: null, sets: null });
        return join;
      }));
      const [firstEnd, ...otherEnds] = ends;
      const moments: readonly StatementDraft[] = [
        after("still", at("begin"), opens / 2),
        ...Array.from({ length: count }, (_, index) => [
          after(`beat${index + 1}`, at("begin"), opens + index * seconds),
          after(`up${index + 1}`, at("begin"), opens + (index + 0.5) * seconds),
        ]).flat(),
        after("stood", at(`up${count}`), 0.4),
        after("end", at("stood"), 0),
      ];
      const stillPose = { root: placed({}, 0), named: [], joints: [], free: [] };
      const bearing: readonly StatementDraft[] = firstEnd === undefined ? [] : [
        AutoMovieMotionContact.bear({
          id: "stands",
          location,
          from: at("begin"),
          lasts: null,
          balanced: [bodyOf.id(body)],
          pose: aside === 0 && sinks === 0 ? stillPose : UNSTATED,
          ends: [firstEnd, ...otherEnds],
        }),
      ];
      if (aside === 0 && sinks === 0) return { moments, way: bearing };
      const fullCycles: number = aside === 0 ? Math.max(0, count - 1) : Math.floor((count - 1) / 2);
      const period: number = aside === 0 ? seconds : 2 * seconds;
      const cyclePositions: readonly AutoMovieMotionPassage.IRepeat.IPosition[] = aside === 0
        ? [
          { name: "rise", share: 0.5, root: placed({}, 0), named: [], bends: [] },
          { name: "dip", share: 1, root: placed({}, -sinks), named: [], bends: [] },
        ]
        : [
          { name: "riseOdd", share: 0.25, root: placed({ x: 0.2 * aside }, 0), named: [], bends: [] },
          { name: "dipEven", share: 0.5, root: placed({ x: -aside }, -sinks), named: [], bends: [] },
          { name: "riseEven", share: 0.75, root: placed({ x: -0.2 * aside }, 0), named: [], bends: [] },
          { name: "dipOdd", share: 1, root: placed({ x: aside }, -sinks), named: [], bends: [] },
        ];
      const tailBeats: readonly [AutoMovieMotionPassage.ICourse.IBeat, ...AutoMovieMotionPassage.ICourse.IBeat[]] = aside !== 0 && count % 2 === 0
        ? [
          beat("riseTail", seconds / 2, { root: placed({ x: 0.2 * aside }, 0), sets: "begin" }),
          beat("dipTail", seconds / 2, { root: placed({ x: -aside }, -sinks) }),
          beat("upTail", seconds / 2, { root: placed({}, 0) }),
          beat("stood", 0.4, { root: placed({}, 0) }),
        ]
        : [
          beat("upTail", seconds / 2, { root: placed({}, 0), sets: "begin" }),
          beat("stood", 0.4, { root: placed({}, 0) }),
        ];
      return {
        moments,
        way: [
          ...bearing,
          AutoMovieMotionPassage.course({
            id: "enters",
            location,
            from: at("begin"),
            balanced: [],
            contacts: [],
            beats: [beat("still", opens / 2, { root: placed({}, 0), sets: "begin" }), beat("beat1", opens / 2, { root: placed({ x: aside }, -sinks) })],
          }),
          ...(fullCycles === 0 ? [] : [AutoMovieMotionPassage.repeat({
            id: "sways",
            location,
            from: at("enters/beat1"),
            period: { least: period, most: period },
            count: fullCycles,
            parts: [{ id: "hips", phase: 0, contacts: [], joints: [], positions: cyclePositions }],
          })]),
          AutoMovieMotionPassage.course({
            id: "closes",
            location,
            from: at(fullCycles === 0 ? "enters/beat1" : "sways/end"),
            balanced: [],
            contacts: [],
            beats: tailBeats,
          }),
        ],
      };
    });
  }

  /** A place turned to the left about the upright through the origin. */
  export function roundOf(place: Omit<IPlace, "turn">, degrees: number): { readonly x: number; readonly z: number } {
    return turnedPlace(place, degrees);
  }
}

/** Places of the hips and the feet of a dancer. */
function floorOf(body: IAutoMovieMotionBody, by: AutoMovieMotionDance.ISteps["by"], stood: IAutoMovieInstantReference) {
  const { leg, ways } = limbsOf(body);
  const spreads = spreadsOf(body);
  const wayFrom = (frame: IAutoMovieFrameReference, place: sized.IPlace): IAutoMovieFrameReference => shifted(frame, ways(by, place));
  return {
    leg, wayFrom,

    /** The hips at a place or facing a direction, with their height open when none is stated. */
    placed: ({ x = 0, z = 0, turn = 0 }: AutoMovieMotionDance.IPlace, rises?: number, open: boolean = false): IAutoMovieMotionPlacing => ({
      frame: onPart(body), in: open ? held(onPart(body), stood) : wayFrom(held(onPart(body), stood), { x, z }),
      place: { ...(open ? {} : { x: 0, z: 0 }), ...(rises === undefined ? {} : { y: leg(rises) }) }, facing: turn, spread: spreads.going,
    }),

    /** A part of a sole on the ground where it is when the whole sole has gone to a place. */
    touches: (side: AutoMovieBodySide, part: foothold.End, { turn, ...place }: AutoMovieMotionDance.IPlace, span: foothold.IFoothold["span"]): IContact =>
      foothold({ body, stood, part: `${side}${part}`, goes: { ...ways(by, place), turn }, span }),
  };
}

function between(a: number = 0, b: number = 0): number {
  return (a + b) / 2;
}

/** Seconds for which a foot is in the air before a footfall, where the author states none. */
const AIR: number = 0.25;
