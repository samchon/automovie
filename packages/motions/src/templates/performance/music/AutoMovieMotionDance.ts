import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { bodyOf } from "../../../internal/statement/bodyOf";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { SPREADS } from "../../../internal/whole-body/SPREADS";
import { beat } from "../../../internal/whole-body/beat";
import { foothold } from "../../../internal/whole-body/foothold";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import type { sized } from "../../../internal/whole-body/sized";
import type { IAutoMovieMotionBody } from "../../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";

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

    /** Where the hips are then. Between both feet when absent. */
    readonly hips?: IPlace;

    /** Legs by which the hips are higher than in a stand, negative when lower. A little lower when absent. */
    readonly rises?: number;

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
     * How long a foot is in the air before it comes down. A sharp dance leaves the floor late and
     * comes down at once, and a smooth one takes the whole beat.
     */
    readonly air?: {
      /**
       * Share of the time since the footfall before. 0.85 when absent.
       *
       * @exclusiveMinimum 0
       * @maximum 1
       */
      readonly share?: number;

      /**
       * The most seconds of it. 0.35 when absent.
       *
       * @exclusiveMinimum 0
       */
      readonly most?: number;
    };

    /** Seconds from the last footfall to a quiet stand, the moment `stood`. `null`, the body stays as the last step leaves it. */
    readonly closes?: number | null;
  }

  /** Step by step. Each foot stays where it came down until its next step. */
  export function steps({ body, by, stood: stoodAt, steps: falls, lift = 0.03, air: { share = SHARE, most = LONGEST } = {}, closes = 0.4, ...start }: ISteps): IAutoMovieStagingGroup {
    const { leg, over, touches, wayFrom } = floorOf(body, by, stoodAt ?? start.from);
    const hips = (count: number): IPlace & { readonly rises: number } => {
      const [left, right] = [footAfter(falls, "left", count), footAfter(falls, "right", count)];
      const { hips: stated, rises = -0.02 } = falls[count - 1] ?? {};
      return { ...(stated ?? { x: between(left.x, right.x), z: between(left.z, right.z), turn: between(left.turn, right.turn) }), rises };
    };
    /** Seconds in the air before a footfall. */
    const airs = (index: number): number => Math.min(most, share * (falls[index]!.at - (falls[index - 1]?.at ?? 0)));
    const [first, ...others] = falls.flatMap(({ name, at: comes, side, foot: to }, index) => {
      const [before, last]: readonly [IPlace, number] = [footAfter(falls, side, index), falls[index - 1]?.at ?? 0];
      const half: number = airs(index) / 2;
      const sole = onPart(body, `${side}Sole`);
      return [
        beat(`off ${name}`, comes - 2 * half - last, index === 0 ? { root: over(otherOf(side), { ...hips(0), rises: -0.02 }), sets: "begin" } : {}),
        beat(`mid ${name}`, half, {
          sets: `off ${name}`,
          named: [{ frame: sole, in: wayFrom(facing(held(sole, stoodAt ?? start.from)), { x: between(before.x, to.x), z: between(before.z, to.z) }), place: { x: 0, y: leg(lift), z: 0 }, spread: SPREADS.sole }],
        }),
        beat(name, half, { root: over(side, hips(index + 1)) }),
      ];
    });
    return AutoMovieMotionPassage.course({
      ...start,
      beats: [first!, ...others, ...(closes === null ? [] : [beat("stood", closes, { root: over(null, { ...hips(falls.length), rises: 0 }) })])],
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
  export function sway({ body, stood: stoodAt, opens, seconds, count, aside = 0, sinks = 0, free = [], ...start }: ISway): IAutoMovieStagingGroup {
    const { over, touches } = floorOf(body, "leg", stoodAt ?? start.from);
    const hips = (x: number, rises: number) => ({ root: over(null, { x, rises }) });
    return AutoMovieMotionPassage.course({
      ...start, balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: null }],
      beats: [
        beat("still", opens / 2, { ...hips(0, 0), sets: "begin" }),
        ...Array.from({ length: count }, (_, index) => {
          const x: number = index % 2 === 0 ? aside : -aside;
          return [beat(`beat${index + 1}`, index === 0 ? opens / 2 : seconds / 2, hips(x, -sinks)), beat(`up${index + 1}`, seconds / 2, hips(aside === 0 || index === count - 1 ? 0 : 0.2 * x, 0))];
        }).flat(),
        beat("stood", 0.4, hips(0, 0)),
      ],
      contacts: SIDES.flatMap((side) => FOOT_PARTS.filter((part) => !free.includes(`${side}${part}`)).map((part) => touches(side, part, {}, { from: "begin", to: null, sets: null }))),
    });
  }

  /** A place turned to the left about the upright through the origin. */
  export function roundOf({ x = 0, z = 0 }: Omit<IPlace, "turn">, degrees: number): { readonly x: number; readonly z: number } {
    const [cosine, sine] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
    return { x: x * cosine + z * sine, z: z * cosine - x * sine };
  }
}

/** Places of the hips and the feet of a dancer. */
function floorOf(body: IAutoMovieMotionBody, by: AutoMovieMotionDance.ISteps["by"], stood: IAutoMovieInstantReference) {
  const { leg, ways } = limbsOf(body);
  const wayFrom = (frame: IAutoMovieFrameReference, place: sized.IPlace): IAutoMovieFrameReference => shifted(frame, ways(by, place));
  return {
    leg, wayFrom,

    /** The hips a little over one foot, or over neither. */
    over: (side: AutoMovieBodySide | null, { x = 0, z = 0, turn = 0, rises }: AutoMovieMotionDance.IPlace & { readonly rises: number }): IAutoMovieMotionPlacing => {
      const beside = AutoMovieMotionDance.roundOf({ x: side === null ? 0 : side === "left" ? 0.054 : -0.054 }, turn);
      return { frame: onPart(body), in: wayFrom(held(onPart(body), stood), { x, z }), place: { x: leg(beside.x), y: leg(rises), z: leg(beside.z) }, facing: turn, spread: SPREADS.going };
    },

    /** A part of a sole on the ground where it is when the whole sole has gone to a place. */
    touches: (side: AutoMovieBodySide, part: foothold.End, { turn, ...place }: AutoMovieMotionDance.IPlace, span: foothold.IFoothold["span"]): IContact =>
      foothold({ body, stood, part: `${side}${part}`, goes: { ...ways(by, place), turn }, span }),
  };
}

function between(a: number = 0, b: number = 0): number {
  return (a + b) / 2;
}

/** Share of the time between two footfalls for which the foot is in the air, and the most seconds of it, where the author states none. */
const SHARE: number = 0.85;
const LONGEST: number = 0.35;
