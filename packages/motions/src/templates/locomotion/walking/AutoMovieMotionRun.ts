import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { bodyOf } from "../../../internal/statement/bodyOf";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { HANGING } from "../../../internal/whole-body/HANGING";
import { spreadsOf } from "../../../internal/whole-body/spreadsOf";
import { armBends } from "../../../internal/whole-body/armBends";
import { beat } from "../../../internal/whole-body/beat";
import { foothold } from "../../../internal/whole-body/foothold";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import type { sized } from "../../../internal/whole-body/sized";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import type { IAutoMovieMotionBase } from "../../../primitives/act/IAutoMovieMotionBase";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { RUN_TRUNK } from "../../../internal/whole-body/RUN_TRUNK";
import { outOf } from "../../../internal/whole-body/outOf";
import type { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

/**
 * A person who stands breaks into a run over stated footfalls, with a flight in every step.
 *
 * Step `n`, counted from 1, leaves the ground at `leaves<n>` and lands at `land<n>`, and the body
 * is over that foot at `mid<n>`. The parts of the run are open, so that a jump, a slide or a stop
 * can follow in the same course.
 */
export namespace AutoMovieMotionRun {
  /**
   * Half of the ranges through which the pelvis and the upper trunk turn about the upright in a run:
   * 10.64 degrees of men and 13.21 of women for the pelvis at the slow speed, and to each side 15.3 to
   * 21.5 degrees for the trunk. Both are to the side of the foot that lands next as the other one
   * leaves, and the pelvis hardly turns in the flight, as the curves of one runner show.
   */
  export const TRUNK: AutoMovieMotionWalk.ITrunk = RUN_TRUNK;

  /** One footfall. Places and degrees count from where the feet stood, to the left and ahead. */
  export interface IStep {
    readonly x?: number;
    readonly z: number;
    readonly turn?: number;

    /** Seconds for which the foot before it bears, and seconds in the air. */
    readonly stands: number;
    readonly flies: number;

    /** Which sides swing an arm along with this step, where they differ from the run. */
    readonly swings?: readonly AutoMovieBodySide[];

    /** How far the trunk turns on this step, where it differs from the run. `null`, no turn. */
    readonly trunk?: AutoMovieMotionWalk.ITrunk | null;
  }

  /** A run. */
  export interface IRun {
    /** Who runs. */
    readonly body: IAutoMovieMotionBody;
    readonly steps: readonly [IStep, ...IStep[]];

    readonly by: AutoMovieMotionWalk.IBy;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;

    /** Seconds until the first foot leaves. */
    readonly leans?: number;

    /** Legs by which the swinging foot is up as it passes the other one. */
    readonly lifts?: number;

    /** Which sides swing an arm along with a step. Both do when absent. */
    readonly swings?: readonly AutoMovieBodySide[];

    /**
     * How far the trunk turns. As a foot leaves, the chest is ahead on its side, and the pelvis has
     * turned to the side of the other foot, which it keeps until that one lands. Not turned when
     * absent or `null`; pass {@link TRUNK} for the measured means. The head goes along, unless a
     * look holds it.
     */
    readonly trunk?: AutoMovieMotionWalk.ITrunk | null;

    /** Whether the heels come down too. They do when absent, and stay up in a sprint. */
    readonly heels?: boolean;
  }

  /** What a course takes of a run. */
  export interface IParts {
    /** The last one is the last landing. */
    readonly beats: readonly AutoMovieMotionPassage.ICourse.IBeat[];

    /** All feet but the last one. */
    readonly contacts: readonly AutoMovieMotionPassage.ICourse.IContact[];

    /** The foot that lands last, and its contact from then until a beat. */
    readonly last: AutoMovieBodySide;
    readonly on: (to: string | null) => readonly AutoMovieMotionPassage.ICourse.IContact[];

    /** The foot behind closes up to the last one: `slows`, `closes` and `stands`, for a run whose last steps are slow. */
    readonly halt: Pick<AutoMovieMotionPassage.ICourse, "beats" | "contacts" | "balanced">;
  }

  /** The beats and the contacts of a run. */
  export function parts({ body: person, stood, steps, by, first = "right", leans = 0.35, lifts = 0.32, swings = SIDES, trunk = null, heels = true }: IRun & AutoMovieMotionWalk.IStood): IParts {
    const limbs = limbsOf(person);
    const spreads = spreadsOf(person);
    const anyChest: boolean = (trunk?.chest ?? 0) !== 0 || steps.some((step) => (step.trunk?.chest ?? 0) !== 0);
    /** A place of the way from where a frame was at the begin. */
    const wayFrom = (frame: IAutoMovieFrameReference, place: sized.IPlace): IAutoMovieFrameReference => shifted(frame, limbs.ways(by, place));
    const footed = (index: number): AutoMovieBodySide => ((index % 2 === 1) === (first === "left") ? "left" : "right");
    const placeOf = (index: number): Required<Pick<IStep, "x" | "z" | "turn">> => {
      const { x = 0, z, turn = 0 } = index <= 0 ? { z: 0 } : steps[index - 1]!;
      return { x, z, turn };
    };
    const hipsOver = (index: number, y: number): IAutoMovieMotionPlacing => {
      const { x, z, turn } = placeOf(index);
      return { frame: onPart(person), in: wayFrom(held(onPart(person), stood), { x, z }), place: { x: 0, y: limbs.leg(y), z: 0 }, facing: turn, spread: spreads.going };
    };
    /** Turn of the hips as a foot leaves; its place is left open to the way between the feet. */
    const hipsTurn = (index: number, left: number): IAutoMovieMotionPlacing => ({
      frame: onPart(person), in: held(onPart(person), stood), facing: placeOf(index).turn + left, spread: spreads.going,
    });
    const firstStep = placeOf(1);
    const firstFar: number = Math.hypot(firstStep.x, firstStep.z) || 1;
    const firstLean: IAutoMovieMotionPlacing = {
      frame: onPart(person), in: held(onPart(person), stood),
      place: limbs.legs({ x: (0.1 * firstStep.x) / firstFar, y: -0.05, z: (0.1 * firstStep.z) / firstFar }),
      facing: 0, spread: spreads.going,
    };
    /** The chest over a foot, turned to the left. */
    const chest = (index: number, left: number, active: boolean): readonly IAutoMovieMotionPlacing[] =>
      (!active ? [] : [{ frame: onPart(person, "chest"), in: held(onPart(person, "chest"), stood), facing: placeOf(index).turn + left, spread: spreads.chest }]);
    /** The arm of the foot that pushes swings ahead, and the other one back, as joint values. */
    const armsAt = (step: number): readonly IAutoMovieMotionBend[] => {
      const arms: readonly AutoMovieBodySide[] = steps[step - 1]!.swings ?? swings;
      return SIDES.filter((side) => arms.includes(side)).flatMap((side) =>
        armBends({ body: person, side }, side === footed(step - 1) ? [40, 90, 5] : [-35, 85, 5]));
    };
    /** Isosceles two-link warm-start for the swinging leg, starting the solver off the straight-leg singularity. */
    const legBase = (side: AutoMovieBodySide, ramp: number): readonly IAutoMovieMotionBase[] => {
      const half: number = Math.acos(Math.max(0, Math.min(1, 1 - lifts))) / RADIANS;
      const knee: number = Math.max(HANGING[1], 2 * half);
      return [{
        body: bodyOf.id(person),
        pace: { type: "eased" },
        ramp,
        keys: [{ before: 0, values: [{ of: bodyOf.part(person, `${side}UpperLeg`), axis: "flexion", value: half }, { of: bodyOf.part(person, `${side}LowerLeg`), axis: "flexion", value: knee }] }],
      }];
    };
    const passes = (index: number): IAutoMovieMotionPlacing => {
      const sole = onPart(person, `${footed(index + 1)}Sole`);
      const { x, z } = placeOf(index);
      return { frame: sole, in: wayFrom(facing(held(sole, stood)), { x, z }), place: limbs.legs({ x: 0, y: lifts, z: -0.16 }), spread: spreads.swinging };
    };
    const on = (index: number, side: AutoMovieBodySide, from: string, to: string | null, middle: string | null): readonly AutoMovieMotionPassage.ICourse.IContact[] => {
      const { x, z, turn } = placeOf(index);
      return FOOT_PARTS.filter((part) => heels || part !== "Heel").map((part) =>
        foothold({ body: person, stood, part: `${side}${part}`, goes: { ...limbs.ways(by, { x, z }), turn }, about: "body", span: { from, to: part === "Heel" ? middle : to, sets: null } }));
    };
    const each: readonly number[] = steps.map((_, index) => index + 1);
    return {
      beats: [
        beat("leans", leans, { root: firstLean, sets: "begin" }),
        ...each.flatMap((index) => {
          const { stands, flies, trunk: own } = steps[index - 1]!;
          const { pelvis, chest: shoulders } = (own !== undefined ? own : trunk) ?? { pelvis: 0, chest: 0 };
          const sign: number = outOf(footed(index));
          const armBendsAt = armsAt(index);
          return [
            beat(`leaves${index}`, index === 1 ? stands : stands / 2, { root: hipsTurn(index - 1, sign * pelvis), named: chest(index - 1, sign * shoulders, shoulders !== 0), ...(armBendsAt.length === 0 ? {} : { bends: armBendsAt }) }), beat(`land${index}`, flies),
            ...(index === each.length ? [] : [beat(`mid${index}`, steps[index]!.stands / 2, { root: hipsOver(index, -0.06), named: [passes(index)], joints: legBase(footed(index + 1), steps[index]!.stands / 2) })]),
          ];
        }),
      ],
      contacts: [
        ...on(0, footed(1), "begin", "leans", "leans"), ...on(0, footed(0), "begin", "leaves1", "leans"),
        ...each.slice(0, -1).flatMap((index) => on(index, footed(index), `land${index}`, `leaves${index + 1}`, `mid${index}`)),
      ],
      last: footed(steps.length), on: (to) => on(steps.length, footed(steps.length), `land${steps.length}`, to, to),
      halt: {
        beats: [
          beat("slows", HALTS.slows, { root: hipsOver(steps.length, -0.06), named: [passes(steps.length)], joints: legBase(footed(steps.length + 1), HALTS.slows) }), beat("closes", HALTS.closes, { root: hipsOver(steps.length, -0.02) }),
          beat("stands", HALTS.stands, { root: hipsOver(steps.length, 0), named: chest(steps.length, 0, anyChest), bends: SIDES.flatMap((side) => armBends({ body: person, side }, HANGING)) }),
        ],
        contacts: [...on(steps.length, footed(steps.length), `land${steps.length}`, null, null), ...on(steps.length, footed(steps.length + 1), "closes", null, null)],
        balanced: [{ bodies: [bodyOf.id(person)], from: "stands", to: null }],
      },
    };
  }

  /** Run. The act ends in the last landing, on which the foot stays. */
  export function run({ id, location, from, until, stood = from, ...way }: IRun & IAutoMovieMotionStart & Partial<AutoMovieMotionWalk.IStood>): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts, on } = parts({ ...way, stood });
    return AutoMovieMotionPassage.course({
      id, location, from, ...(until === undefined ? {} : { until }), beats: [first!, ...others], contacts: [...contacts, ...on(null)], balanced: [{ bodies: [bodyOf.id(way.body)], from: "begin", to: "leans" }],
    });
  }

  /** Run and stop, where the author makes the last steps slow. The body stands at `stands`. */
  export function runAndStop({ id, location, from, until, stood = from, ...way }: IRun & IAutoMovieMotionStart & Partial<AutoMovieMotionWalk.IStood>): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts, halt } = parts({ ...way, stood });
    return AutoMovieMotionPassage.course({
      id, location, from, ...(until === undefined ? {} : { until }), beats: [first!, ...others, ...halt.beats], contacts: [...contacts, ...halt.contacts],
      balanced: [{ bodies: [bodyOf.id(way.body)], from: "begin", to: "leans" }, ...halt.balanced],
    });
  }

  /** Even footfalls after some that gain speed. Each entry is the length of the step, seconds on the ground and seconds in the air. */
  export function paced(rows: readonly (readonly [length: number, stands: number, flies: number])[]): readonly [IStep, ...IStep[]] {
    const [first, ...others] = rows.map(([, stands, flies], index): IStep => ({ z: rows.slice(0, index + 1).reduce((sum, [length]) => sum + length, 0), stands, flies }));
    return [first!, ...others];
  }

  /** Seconds from the begin to the last landing. */
  export function lasts({ steps, leans = 0.35 }: Pick<IRun, "steps" | "leans">): number {
    return steps.reduce((sum, { stands, flies }) => sum + stands + flies, leans);
  }

  /** Seconds of the stop after it. */
  export const HALT: number = 1;
}

const HALTS = { slows: 0.2, closes: 0.25, stands: 0.55 } as const;
const RADIANS: number = Math.PI / 180;
