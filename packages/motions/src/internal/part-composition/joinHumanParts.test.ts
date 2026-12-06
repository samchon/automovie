import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { joinHumanParts } from "./joinHumanParts";

/** A part with nothing of its own, every list empty. */
const EMPTY: IAutoMovieMotionHumanPreparedPart = {
  tracks: [],
  inputs: [],
  events: [],
  contacts: [],
  claims: [],
  defaults: [],
  variations: [],
  holds: [],
  wears: [],
  mounts: [],
  drives: [],
  launches: [],
  cues: [],
  weapons: [],
  limits: [],
  forces: [],
  flights: 0,
};

/** An input of a name reading the world frame at the origin. */
function input(name: string, delay?: number): IAutoMovieMotionHumanPreparedInput {
  return {
    name,
    target: { type: "world", transform: ORIGIN },
    ...(delay === undefined ? {} : { delay }),
  };
}

describe("joinHumanParts", () => {
  test("concatenates every list in part order", () => {
    const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
      { ...EMPTY, events: [{ name: "a", time: 0.5 }], modifiers: ["x"] },
      { ...EMPTY, events: [{ name: "a", time: 0.25 }, { name: "b", time: 1 }] },
    ]);
    // Duplicate events stay, in order: the join owns no event semantics.
    assert.deepEqual(joined.events, [
      { name: "a", time: 0.5 },
      { name: "a", time: 0.25 },
      { name: "b", time: 1 },
    ]);
    assert.deepEqual(joined.modifiers, ["x"]);
  });

  test("keeps the first input of each name, by identity", () => {
    const first: IAutoMovieMotionHumanPreparedInput = input("b");
    const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
      { ...EMPTY, inputs: [input("a"), first] },
      { ...EMPTY, inputs: [input("b", 0.5), input("c")] },
    ]);
    assert.deepEqual(
      joined.inputs.map(({ name }: IAutoMovieMotionHumanPreparedInput): string => name),
      ["a", "b", "c"],
    );
    assert.equal(joined.inputs[1], first);
  });

  test("keeps the first wielded tool and the last end, and sums the flights", () => {
    const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
      { ...EMPTY, flights: 1 },
      { ...EMPTY, flights: 2, ends: { kind: "standing" } },
      { ...EMPTY, flights: 0 },
    ]);
    assert.equal(joined.flights, 3);
    assert.deepEqual(joined.ends, { kind: "standing" });
    assert.equal("wields" in joined, false);
  });

  test("keeps prototype-like input names apart", () => {
    const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
      { ...EMPTY, inputs: [input("__proto__"), input("constructor")] },
      { ...EMPTY, inputs: [input("__proto__"), input("toString")] },
    ]);
    assert.deepEqual(
      joined.inputs.map(({ name }: IAutoMovieMotionHumanPreparedInput): string => name),
      ["__proto__", "constructor", "toString"],
    );
  });

  test("reads each part's inputs once, however many names repeat", () => {
    // 32 parts each add one distinct input and repeat every earlier name: a
    // nested search would read the earlier inputs again for each part.
    let reads: number = 0;
    const parts: IAutoMovieMotionHumanPreparedPart[] = Array.from(
      { length: 32 },
      (_: unknown, i: number): IAutoMovieMotionHumanPreparedPart => {
        const own: readonly IAutoMovieMotionHumanPreparedInput[] = Array.from(
          { length: i + 1 },
          (__: unknown, j: number): IAutoMovieMotionHumanPreparedInput => input(`n${j}`),
        );
        return {
          ...EMPTY,
          get inputs(): readonly IAutoMovieMotionHumanPreparedInput[] {
            ++reads;
            return own;
          },
        };
      },
    );
    const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts(parts);
    assert.equal(joined.inputs.length, 32);
    assert.equal(reads, 32);
  });
});
