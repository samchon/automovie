import type {
  AutoMovieHumanSide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { beat } from "../../../internal/whole-body/beat";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { sized } from "../../../internal/whole-body/sized";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

/**
 * A person who stands breaks into a run over stated footfalls, with a flight in every step.
 *
 * Step `n`, counted from 1, leaves the ground at `leaves<n>` and lands at `land<n>`, and the body
 * is over that foot at `mid<n>`. The parts of the run are open, so that a jump, a slide or a stop
 * can follow in the same course.
 */
export namespace AutoMovieMotionRun {
  /** One footfall. Places and degrees count from where the feet stood, to the left and ahead. */
  export interface IStep {
    readonly x?: number;
    readonly z: number;
    readonly turn?: number;

    /** Seconds for which the foot before it bears, and seconds in the air. */
    readonly stands: number;
    readonly flies: number;
  }

  /** A run. */
  export interface IRun {
    /** Who runs. */
    readonly body: string;
    readonly steps: readonly [IStep, ...IStep[]];

    readonly by: AutoMovieMotionWalk.IBy;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieHumanSide;

    /** Seconds until the first foot leaves. */
    readonly leans?: number;

    /** Legs by which the swinging foot is up as it passes the other one. */
    readonly lifts?: number;

    /** Whether a hand swings along with a step. Both do when absent. */
    readonly swings?: (side: AutoMovieHumanSide, step: number) => boolean;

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
    readonly last: AutoMovieHumanSide;
    readonly on: (to: string | null) => readonly AutoMovieMotionPassage.ICourse.IContact[];

    /** The foot behind closes up to the last one: `slows`, `closes` and `stands`, for a run whose last steps are slow. */
    readonly halt: Pick<AutoMovieMotionPassage.ICourse, "beats" | "contacts" | "balanced">;
  }

  /** The beats and the contacts of a run. */
  export function parts({ body: person, stood, steps, by, first = "right", leans = 0.35, lifts = 0.32, swings = () => true, heels = true }: IRun & AutoMovieMotionWalk.IStood): IParts {
    const limbs = limbsOf(person);
    /** A place of the way from where a frame was at the begin. */
    const wayFrom = (frame: IAutoMovieFrameReference, place: sized.IPlace): IAutoMovieFrameReference => shifted(frame, sized.place(by === "leg" ? limbs.legSpan : null, place));
    const footed = (index: number): AutoMovieHumanSide => ((index % 2 === 1) === (first === "left") ? "left" : "right");
    const placeOf = (index: number): Required<Pick<IStep, "x" | "z" | "turn">> => {
      const { x = 0, z, turn = 0 } = index <= 0 ? { z: 0 } : steps[index - 1]!;
      return { x, z, turn };
    };
    /** How far the hips go on from over a foot until it leaves, at the speed of the step. */
    const beyond = (index: number): number => {
      const { stands, flies } = steps[index - 1]!;
      const [from, to] = [placeOf(index - 1), placeOf(index)];
      return (Math.hypot(to.x - from.x, to.z - from.z) * stands) / 2 / (stands + flies);
    };
    const hips = (index: number, ahead: number, y: number): IAutoMovieMotionPlacing => {
      const [{ x, z, turn }, next] = [placeOf(index), placeOf(Math.min(index + 1, steps.length))];
      const far: number = Math.hypot(next.x - x, next.z - z) || 1;
      return { frame: onPart(person), in: wayFrom(held(onPart(person), stood), { x: x + (ahead * (next.x - x)) / far, z: z + (ahead * (next.z - z)) / far }), place: { x: 0, y: limbs.leg(y), z: 0 }, facing: turn, spread: { distance: 0.05, angle: 12 } };
    };
    /** The arm of the foot that pushes swings ahead, and the other one back. */
    const hands = (step: number): readonly IAutoMovieMotionPlacing[] => (["left", "right"] as const).filter((side) => swings(side, step)).map((side) => {
      const out: number = side === "left" ? 1 : -1;
      return { frame: onPart(person, `${side}Palm`), in: onPart(person, "chest"), place: limbs.arms(side === footed(step - 1) ? { x: 0.24 * out, y: 0.12, z: 0.55 } : { x: 0.47 * out, y: -0.36, z: -0.34 }), spread: { distance: 0.06, angle: 40 } };
    });
    const passes = (index: number): IAutoMovieMotionPlacing => {
      const sole = onPart(person, `${footed(index + 1)}Sole`);
      const { x, z } = placeOf(index);
      return { frame: sole, in: wayFrom(facing(held(sole, stood)), { x, z }), place: limbs.legs({ x: 0, y: lifts, z: -0.16 }), spread: { distance: 0.06, angle: 40 } };
    };
    const on = (index: number, side: AutoMovieHumanSide, from: string, to: string | null, middle: string | null): readonly AutoMovieMotionPassage.ICourse.IContact[] => {
      const { x, z, turn } = placeOf(index);
      return ["Heel", "ToePads"].filter((part) => heels || part !== "Heel").map((part) => {
        const place = held(onPart(person, `${side}${part}`), stood);
        // The outward normal of a sole looks down, so its axes run and turn the other way round.
        return { a: facing(shifted(wayFrom(place, { x: -x, z }), undefined, turnedBy("y", -turn))), b: onPart(person, `${side}${part}`), hold: part === "Heel" ? HEEL : TOES, from, to: part === "Heel" ? middle : to, sets: null };
      });
    };
    const each: readonly number[] = steps.map((_, index) => index + 1);
    return {
      beats: [
        beat("leans", leans, { root: hips(0, 0.1, -0.05), sets: "begin" }),
        ...each.flatMap((index) => {
          const { stands, flies } = steps[index - 1]!;
          return [
            beat(`leaves${index}`, index === 1 ? stands : stands / 2, { root: hips(index - 1, index === 1 ? 0.34 : beyond(index), -0.03), named: hands(index) }), beat(`land${index}`, flies),
            ...(index === each.length ? [] : [beat(`mid${index}`, steps[index]!.stands / 2, { root: hips(index, 0, -0.06), named: [passes(index)] })]),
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
          beat("slows", HALTS.slows, { root: hips(steps.length, 0, -0.06), named: [passes(steps.length)] }), beat("closes", HALTS.closes, { root: hips(steps.length, 0, -0.02) }),
          beat("stands", HALTS.stands, { root: hips(steps.length, 0, 0), named: hang(person) }),
        ],
        contacts: [...on(steps.length, footed(steps.length), `land${steps.length}`, null, null), ...on(steps.length, footed(steps.length + 1), "closes", null, null)],
        balanced: [{ bodies: [person], from: "stands", to: null }],
      },
    };
  }

  /** Run. The act ends in the last landing, on which the foot stays. */
  export function run({ id, location, from, until, stood = from, ...way }: IRun & IAutoMovieMotionStart & Partial<AutoMovieMotionWalk.IStood>): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts, on } = parts({ ...way, stood });
    return AutoMovieMotionPassage.course({
      id, location, from, ...(until === undefined ? {} : { until }), beats: [first!, ...others], contacts: [...contacts, ...on(null)], balanced: [{ bodies: [way.body], from: "begin", to: "leans" }],
    });
  }

  /** Run and stop, where the author makes the last steps slow. The body stands at `stands`. */
  export function runAndStop({ id, location, from, until, stood = from, ...way }: IRun & IAutoMovieMotionStart & Partial<AutoMovieMotionWalk.IStood>): IAutoMovieStagingGroup {
    const { beats: [first, ...others], contacts, halt } = parts({ ...way, stood });
    return AutoMovieMotionPassage.course({
      id, location, from, ...(until === undefined ? {} : { until }), beats: [first!, ...others, ...halt.beats], contacts: [...contacts, ...halt.contacts],
      balanced: [{ bodies: [way.body], from: "begin", to: "leans" }, ...halt.balanced],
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

/** Both hands beside the hips. */
function hang(person: string): readonly IAutoMovieMotionPlacing[] {
  return (["left", "right"] as const).map((side) => ({ frame: onPart(person, `${side}Palm`), in: onPart(person, "chest"), place: limbsOf(person).arms({ x: side === "left" ? 0.41 : -0.41, y: -0.67, z: 0.07 }), spread: { distance: 0.06, angle: 40 } }));
}

const ZERO = { type: "held", value: 0 } as const;
const bounded = (degrees: number) => ({ type: "bounded", least: -degrees, most: degrees }) as const;
const HEEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: { type: "open" }, turnY: bounded(15), turnZ: bounded(10) };
const TOES: IAutoMovieDirections = { ...HEEL, turnX: bounded(20) };
