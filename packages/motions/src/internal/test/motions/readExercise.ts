import type { IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";

import { here } from "../here";
import { humanPerformer, motionSession } from "./humanPerformance";

/**
 * Read a set of an exercise off its declaration: when each instant comes, which parts bear
 * in each second and which position is stated at each instant.
 *
 * The compiler must accept the program, every instant a window or a position names must
 * exist, and something must bear in every second that is not a flight.
 */
export function readExercise(play: IAutoMovieMotionHumanPlay): readExercise.IReading {
  const [action] = humanPerformer(here(), "a", [play]).actions;
  assert.ok(action?.program.type === "program");
  const compiled = motionSession().motion.author.program(action.program);
  if (!compiled.success) assert.fail(`${play.name}: ${JSON.stringify(compiled.errors)}`);

  const timing = play.binding?.timing;
  assert.ok(timing !== undefined && "phases" in timing);
  const at = new Map<string, number>([["start", 0]]);
  let second = 0;
  for (const { name, length } of timing.phases) {
    at.set(name, second);
    if (typeof length === "number") second += length;
    else if (length.type === "part" && typeof length.of === "number" && typeof length.share === "number") second += length.of * length.share;
    else assert.fail(`${play.name}: ${name} has no stated seconds`);
  }
  at.set("end", second);
  const time = (instant: string | undefined, otherwise: string): number => {
    const found = at.get(instant ?? otherwise);
    assert.ok(found !== undefined, `${play.name} names ${instant}, which is no instant of it`);
    return found;
  };

  const stance = play.binding?.operands?.stance;
  assert.ok(stance?.type === "support");
  const contacts = stance.props.contacts ?? [];
  const keys = stance.props.keys ?? [];
  const windows = contacts.map((contact) => ({
    contact, from: time(contact.start, "start"), to: time(contact.end, "end"),
  }));
  const flights = (stance.props.flights ?? []).map(({ start, end }) => [time(start, "start"), time(end, "end")] as const);
  const bearing = (at: number): readonly string[] =>
    windows.filter(({ from, to }) => from < at && at < to).map(({ contact: { effector } }) =>
      `${"side" in effector ? `${effector.side} ` : ""}${effector.type}`).sort();
  const instants = [...new Set(at.values())].sort((a, b) => a - b);
  instants.slice(1).forEach((to, i) => {
    const middle = (instants[i]! + to) / 2;
    const flying = flights.some(([from, until]) => from < middle && middle < until);
    assert.equal(bearing(middle).length === 0, flying, `${play.name} at ${middle} s bears on [${bearing(middle).join(", ")}]`);
  });
  keys.forEach(({ time: instant }) => time(instant, "start"));

  return {
    seconds: (instant) => time(instant, "start"),
    bears: (from, to) => bearing((time(from, "start") + time(to, "end")) / 2),
    key: (instant) => {
      const found = keys.filter(({ time: name }) => name === instant);
      assert.equal(found.length, 1, `${play.name} states one position at ${instant}`);
      return found[0]!;
    },
    contacts,
  };
}

/** Companion types of {@link readExercise}. */
export namespace readExercise {
  export interface IReading {
    /** The second an instant comes at. */
    seconds(instant: string): number;

    /** What bears halfway between two instants, such as `left foot`, in the order of the alphabet. */
    bears(from: string, to: string): readonly string[];

    /** The one position stated at an instant. */
    key(instant: string): IAutoMovieMotionHumanBase.ISupportKey<string>;

    readonly contacts: readonly IAutoMovieMotionHumanBase.ISupportContact<string>[];
  }
}
