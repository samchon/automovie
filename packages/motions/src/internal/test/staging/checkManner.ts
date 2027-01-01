import type { IAutoMovieNumberDrawn, IAutoMovieStagingBody, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieMotionVariation } from "../../../primitives/variation/AutoMovieMotionVariation";
import { during } from "../../statement/during";
import type { IPlayedActs } from "./IPlayedActs";
import { STAGE_START } from "./STAGE_START";
import { assertJoined } from "./assertJoined";
import { assertNear } from "./assertNear";
import { playActs } from "./playActs";
import { stageWork } from "./stageWork";
import { withStageCompiler } from "./withStageCompiler";

/**
 * Two bodies do the same act with drawn numbers, and a manner names the act of the first one alone.
 *
 * Both seeds repeat their distinct draws in fresh sessions, each within its spread. The act
 * that the manner does not name has the means, and what both must do holds under every seed.
 */
export function checkManner<Name extends string>({ seconds, gravity, props = [], body, act, drawn, read, holds, drawDetails }: checkManner.IProps<Name>): void {
  const names: Name[] = [];
  for (const name in drawn) names.push(name);
  const drawnNumber = (name: Name): IAutoMovieNumberDrawn => {
    const { mean, spread, per = "occurrence" } = drawn[name];
    return { type: "drawn", law: "even", mean, deviation: spread, per, key: name };
  };
  const numbers = Object.fromEntries(names.map((name) => [name, drawnNumber(name)])) as Readonly<Record<Name, IAutoMovieNumberDrawn>>;
  const bodies = [...props, ...PAIR.map(body)];
  const named = act("named", numbers);
  const beside = act("beside", numbers);
  const measure = (seed: number) => {
    const statements = [
      ...named, ...beside,
      AutoMovieMotionVariation.manner({ id: "mood", body: "named", during: during(STAGE_START, null), of: [named[0].id], seed }),
    ];
    const played = playActs({
      seconds, ...(gravity === undefined ? {} : { gravity }), bodies, statements,
    }, ({ motion, report }) => JSON.stringify({
      seed,
      rounds: report.rounds,
      beats: motion.instants.flatMap(({ statement: { path }, second }) =>
        path.length === 2 && (path[0] === named[0].id || path[0] === beside[0].id) ? [[path.join("/"), second]] : []),
    }));
    const readings = PAIR.map((id) => {
      holds(played, id);
      return read(played, id);
    }) as [Readonly<Record<Name, number>>, Readonly<Record<Name, number>>];
    return { played, readings, statements };
  };
  const details: unknown[] = [];
  const replay = (seed: number) => {
    const original = measure(seed);
    if (drawDetails) details.push(drawDetails(seed, bodies, original.statements, original.readings[0]));
    withStageCompiler.fresh(() => {
      const next = measure(seed);
      stageWork.current()?.mark("compare replay", { seed });
      assert.deepEqual(next.readings, original.readings, `seed ${seed} must repeat in a fresh session`);
      assertJoined.replay(original.played, next.played);
    });
    return original.readings;
  };
  const first = replay(7);
  const other = replay(19);
  for (const name of names) {
    const { mean, spread, error } = drawn[name];
    for (const [named, beside] of [first, other]) {
      assertNear(beside[name], mean, `${name} of an act that the manner does not name`, error);
      assert.ok(Math.abs(named[name] - mean) <= spread + error, `${name} is ${named[name]}, beyond its spread`);
    }
    assert.ok(Math.abs(first[0][name] - other[0][name]) > 2 * error,
      `both seeds draw ${first[0][name]} and ${other[0][name]} for ${name}${details.length ? " " + JSON.stringify(details) : ""}`);
  }
}
export namespace checkManner {
  /** Who does it: the one whose act the manner names, or the one beside it. */
  export type Who = (typeof PAIR)[number];

  /** A number that is drawn evenly about its mean. */
  export interface IDrawn {
    readonly mean: number;

    /** Greatest distance from the mean. */
    readonly spread: number;

    /** Greatest error of its reading. */
    readonly error: number;

    /** Whether the number is drawn once per body or once per statement. `"occurrence"` when absent. */
    readonly per?: "body" | "occurrence";
  }

  export interface IProps<Name extends string> {
    readonly seconds: number;
    readonly gravity?: number;

    /** What both have about them. */
    readonly props?: readonly IAutoMovieStagingBody[];

    /** The body with this id, apart from the other one. */
    readonly body: (id: Who) => IAutoMovieStagingBody;

    /** The act of one of them, with ids of its own, and then what else it needs. */
    readonly act: (who: Who, numbers: Readonly<Record<Name, IAutoMovieNumberDrawn>>) => readonly [IAutoMovieStagingGroup, ...IAutoMovieStagingStatement[]];

    /** The numbers that are drawn. */
    readonly drawn: Readonly<Record<Name, IDrawn>>;

    /** Reads each of them in what is played. */
    readonly read: (played: Required<IPlayedActs>, who: Who) => Readonly<Record<Name, number>>;

    /** Checks what the act must do whatever is drawn. */
    readonly holds: (played: Required<IPlayedActs>, who: Who) => void;

    /** Compare the named body's original declaration with its reading for each seed. */
    readonly drawDetails?: (seed: number, bodies: readonly IAutoMovieStagingBody[], statements: readonly IAutoMovieStagingStatement[], readings: Readonly<Record<Name, number>>) => unknown;
  }
}

const PAIR = ["named", "beside"] as const;
