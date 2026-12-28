import type { IAutoMovieNumberTable, IAutoMovieStagingBody, IAutoMovieStagingGroup, IAutoMovieStagingNumber, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieMotionVariation } from "../../../primitives/variation/AutoMovieMotionVariation";
import { after } from "../../statement/after";
import { during } from "../../statement/during";
import type { IPlayedActs } from "./IPlayedActs";
import { STAGE_START } from "./STAGE_START";
import { assertNear } from "./assertNear";
import { checkManner } from "./checkManner";
import { playActs } from "./playActs";

/**
 * Two bodies perform one template, and a manner names the act of the first one alone.
 *
 * First its numbers are drawn, as {@link checkManner} says. Then a table reads each of them by a
 * value of the manner: 0 gives the least, 1 the greatest, and the act that the manner does not name
 * has the mean. The second body's own manner changes a separate cue alone. What the act must
 * do holds every time.
 */
export function checkVaried<Name extends string>({ seconds, gravity, props = [], body, act, numbers, holds }: checkVaried.IProps<Name>): void {
  const names: Name[] = [];
  for (const name in numbers) names.push(name);
  const read = (played: Required<IPlayedActs>, who: checkManner.Who) =>
    Object.fromEntries(names.map((name) => [name, numbers[name].read(played, who)])) as Readonly<Record<Name, number>>;
  const staged = { seconds, ...(gravity === undefined ? {} : { gravity }), props };
  // Only the manner changes. Keep the pair of declarations across the
  // independent seed sessions and both table rows.
  const pair = { named: body("named"), beside: body("beside") };
  checkManner({ ...staged, body: (who) => pair[who], act, drawn: numbers, read, holds });
  const tables = Object.fromEntries(names.map((name): readonly [Name, IAutoMovieNumberTable] => {
    const { mean, spread } = numbers[name];
    return [name, { type: "table", by: "skill", rows: [{ at: 0, value: mean - spread }, { at: 1, value: mean + spread }], otherwise: mean }];
  })) as Readonly<Record<Name, IAutoMovieNumberTable>>;
  const named = act("named", tables);
  const beside = act("beside", tables);
  const bodies = [...props, pair.named, pair.beside];
  const cue = after("beside cue", STAGE_START, {
    type: "table", by: "skill", rows: [{ at: 0, value: 0 }, { at: 1, value: seconds / 2 }], otherwise: 0,
  });
  const scope = during(STAGE_START, null);
  for (const [value, side] of [[0, -1], [1, 1]] as const) {
    const played = playActs({
      seconds, ...(gravity === undefined ? {} : { gravity }), bodies,
      statements: [
        ...named, ...beside, cue,
        AutoMovieMotionVariation.manner({ id: "mood", body: "named", during: scope, of: [named[0].id], values: [{ name: "skill", value }] }),
        AutoMovieMotionVariation.manner({ id: "beside mood", body: "beside", during: scope, of: [cue.id], values: [{ name: "skill", value: 1 - value }] }),
      ],
    });
    assertNear(played.second(cue.id), value === 0 ? seconds / 2 : 0, "only the cue takes the second body's skill", 0.001);
    for (const who of PAIR) {
      holds(played, who);
      const found = read(played, who);
      for (const name of names) {
        const { mean, spread, error } = numbers[name];
        assertNear(found[name], who === "named" ? mean + side * spread : mean, `${name} of the ${who} one with the skill ${value}`, error);
      }
    }
  }
}
export namespace checkVaried {
  export type Who = checkManner.Who;

  /** A number of the act that varies, and how to read it in what is played. */
  export interface INumber extends checkManner.IDrawn {
    readonly read: (played: Required<IPlayedActs>, who: checkManner.Who) => number;
  }

  export interface IProps<Name extends string> extends Pick<checkManner.IProps<Name>, "seconds" | "gravity" | "props" | "body" | "holds"> {
    /** The act of one of them, with ids of its own, and then what else it needs. */
    readonly act: (who: checkManner.Who, numbers: Readonly<Record<Name, IAutoMovieStagingNumber>>) => readonly [IAutoMovieStagingGroup, ...IAutoMovieStagingStatement[]];

    readonly numbers: Readonly<Record<Name, INumber>>;
  }

  /** Greatest error of a second, that of every stated one. */
  const SECOND: number = 0.001001;

  /** The id of the act of a body, by which {@link span} finds its moments. */
  export const actOf = (who: checkManner.Who): string => `${who} acts`;

  /** The second of a moment of the act of a body. */
  export const secondOf = (played: Required<IPlayedActs>, who: checkManner.Who, moment: string): number => played.second(`${actOf(who)}/${moment}`);

  /** Seconds between two moments of the act, such as from `begin` to `contact`, over the passes between them. */
  export function span(mean: number, from: string, to: string, passes: number = 1): INumber {
    return {
      mean, spread: mean / 8, error: SECOND,
      read: (played, who) => (secondOf(played, who, to) - secondOf(played, who, from)) / passes,
    };
  }

  /** The place of the named one, and the same place 4 m aside for the one beside it. */
  export const placed = (who: checkManner.Who, { x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: who === "named" ? x : x + 4, y, z });

  /** A body that stands in the world, at its own place for the named one and 4 m aside for the one beside it. */
  export function aside(who: checkManner.Who, body: IAutoMovieStagingBody): IAutoMovieStagingBody {
    const { start } = body;
    assert.ok(start?.in.type === "world", "the body stands in the world");
    return { ...body, start: { ...start, place: { ...start.place, position: placed(who, start.place.position) } } };
  }
}

const PAIR = ["named", "beside"] as const;
