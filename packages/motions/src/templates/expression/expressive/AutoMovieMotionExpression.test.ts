import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { sum } from "../../../internal/statement/sum";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionExpression } from "./AutoMovieMotionExpression";

const START = { from: STAGE_START, body: "a" } as const;
const TIMES = { rises: 0.3, holds: 0.8, falls: 0.3 } as const;

/** The channels of a played course with their value at each key. */
const played = (group: IAutoMovieStagingGroup, path: string): Readonly<Record<string, readonly unknown[]>> => {
  const { keys } = findStatement(group, `${path}plays`, "keys");
  return Object.fromEntries(keys[0]!.values.map(({ of }) => [of, keys.map(({ values }) => values.find((one) => one.of === of)?.value)]));
};
const bounds = (group: IAutoMovieStagingGroup, path: string) => findStatement(group, path, "instant").bounds;

describe("Faces and blinks", (): void => {
  test("the share of a face that shows stays a declared factor, and joints are not scaled", (): void => {
    const shown = AutoMovieMotionExpression.show({
      ...START, ...TIMES, id: "smiles", intensity: 0.5,
      face: { shows: { mouthSmileLeft: 0.8 }, turns: { "head.flexion": 6 } },
    });
    const smile = { type: "sum", terms: [{ value: 0.8, factor: 0.5 }] };
    assert.deepEqual(played(shown, "way/face/way/"), { mouthSmileLeft: [0, smile, smile, 0], head: [0, 6, 6, 0] });
  });

  test("a face comes, stays and goes, and what follows it lags behind it and lingers after it", (): void => {
    const shown = AutoMovieMotionExpression.show({
      ...START, ...TIMES, id: "smiles", intensity: 0.5,
      face: { shows: { mouthSmileLeft: 0.8 }, follow: { lag: 0.1, linger: 0.15, shows: { cheekSquintLeft: 0.6 } } },
    });
    assert.deepEqual(["shown", "leaves", "gone"].map((name) => bounds(shown, name)?.[0]?.prefers), [0.3, 0.8, 0.3]);
    assert.deepEqual(bounds(shown, "end"), [{ after: at("@Expression/gone"), least: 0.15, most: 0.15 }]);
    // A moment that something else gives stands last among the bounds of the key.
    const keyed = (envelope: string) => [1, 2, 3].map((key) => bounds(shown, `way/${envelope}/key${key}`)?.at(-1)?.after);
    assert.deepEqual(keyed("face"), [at("@Expression/shown"), at("@Expression/leaves"), at("@Expression/gone")]);
    assert.deepEqual(keyed("trail"), [at("@Expression/shown", 0.1), at("@Expression/leaves"), at("@Expression/gone", 0.15)]);
    const cheek = sum({ value: 0.6, factor: 0.5 });
    assert.deepEqual(played(shown, "way/trail/way/"), { cheekSquintLeft: [0, cheek, cheek, 0] });
  });

  test("blinks start within the hold, and the eyes are on their target until the face leaves", (): void => {
    const target = worldAt({ x: 0.3, y: 1.5, z: 2 });
    const show = (more: Partial<AutoMovieMotionExpression.IShow>) => findStatement(AutoMovieMotionExpression.show({
      ...START, ...TIMES, id: "smiles", intensity: 0.5, face: { shows: { mouthSmileLeft: 0.8 } }, ...more,
    }), "way", "group");
    assert.deepEqual(show({}).statements.map(({ id }) => id), ["face"]);
    const way = show({ blinks: { at: 0.2, blinks: { count: 1, gap: 0.1, close: 0.08, dwell: 0.04, open: 0.1 } }, toward: target });
    assert.deepEqual(way.statements.map(({ id }) => id), ["face", "blinks", "eyes"]);
    assert.deepEqual(bounds(way, "blinks/begin")?.map(({ after }) => after), [at("@Expression/shown", 0.2)]);
    assert.deepEqual(["arrival", "end"].map((name) => bounds(way, `eyes/${name}`)?.at(-1)?.after), [at("@Expression/shown"), at("@Expression/leaves")]);
  });

  test("stated postures come in order on the channels and joints of the rig, and nothing is added to them", (): void => {
    const robot = { id: "r", names: { head: "dome" } };
    const smile = { type: "sum", terms: [{ value: 0.8, factor: 0.5 }] } as const;
    const run = AutoMovieMotionExpression.play({
      ...START, body: robot, id: "nods", pace: { type: "keyed" },
      keys: [
        { when: 0, shows: { mouthSmileLeft: 0, "head.flexion": 0 } },
        { when: 0.4, shows: { "head.flexion": 12 } },
        { when: at("turns/end"), shows: { mouthSmileLeft: smile, "head.flexion": 0 } },
      ],
    });
    const { body, keys } = findStatement(run, "way/plays", "keys");
    assert.equal(body, "r");
    assert.deepEqual(keys.map(({ values }) => values), [
      [{ of: "mouthSmileLeft", value: 0 }, { of: "dome", axis: "flexion", value: 0 }],
      // The mouth is joined across the second posture, which does not name it.
      [{ of: "dome", axis: "flexion", value: 12 }],
      [{ of: "mouthSmileLeft", value: smile }, { of: "dome", axis: "flexion", value: 0 }],
    ]);
    assert.equal(bounds(run, "key1")?.[0]?.prefers, 0.4);
    assert.deepEqual(bounds(run, "key2")?.at(-1)?.after, at("turns/end"));
  });

  test("posture symmetry, rank and joint tolerance belong to the played keys only when stated", (): void => {
    const given = { symmetry: "mirror", rank: 1200, tolerance: { angle: 0.25 } };
    const keys = (options: Partial<typeof given>) => findStatement(AutoMovieMotionExpression.play({
      ...START, id: "turns", body: "dancer", ...options, pace: { type: "keyed" },
      keys: [{ when: 0.4, shows: { "head.flexion": 12 } }],
    }), "way/plays", "keys");
    const { symmetry, rank, tolerance } = keys(given);
    assert.deepEqual({ symmetry, rank, tolerance }, given);
    const plain = keys({});
    for (const property of Object.keys(given)) assert.equal(Object.hasOwn(plain, property), false, property);
  });

  test("the blink clock takes one draw and leaves the lid proportions unchanged", () => {
    const period = { type: "drawn", law: "even", per: "occurrence", mean: 0.5, deviation: 0.05 } as const;
    const clock = (tempo?: typeof period) => findStatement(AutoMovieMotionExpression.blink({
      ...START, id: "blinks", blinks: { count: 3, close: 0.08, dwell: 0.04, open: 0.1, gap: 0.2, ...(tempo ? { period: tempo } : {}) },
    }), "way/pass", "cycle");
    const drawn = clock(period);
    assert.equal(drawn.period.prefers, period);
    assert.deepEqual(drawn, { ...clock(), period: { prefers: period } });
  });

  test("both lids close, stay shut and open once in a pass, whose rest is the gap to the next blink", (): void => {
    const blinks = AutoMovieMotionExpression.blink({ ...START, id: "blinks", blinks: { count: 2, gap: 0.2, close: 0.08, dwell: 0.04, open: 0.1 } });
    const cycle = findStatement(blinks, "way/pass", "cycle");
    assert.deepEqual(cycle.until, { type: "passes", count: 2 });
    assertNear(numberOf(cycle.period.prefers), 0.42, "a pass");
    const [lids, ...others] = cycle.members.flatMap(({ statements }) => statements);
    assert.ok(lids?.type === "base" && others.length === 0);
    // The begin of the pass is an edge of it and the later keys are seconds of the whole pass.
    const keys = lids.keys.map(({ at: when, values }) => {
      assert.ok(when.type === "edge" || (when.type === "between" && when.of !== undefined));
      if (when.type === "between") assertNear(numberOf(when.of), 0.42, "the whole");
      return { second: when.type === "edge" ? 0 : numberOf(when.share), values: Object.fromEntries(values.map(({ of, value }) => [of, value])) };
    });
    assert.deepEqual(keys.map(({ values }) => values), [0, 1, 1, 0].map((shut) => ({ eyeBlinkLeft: shut, eyeBlinkRight: shut })));
    for (const [index, second] of [0, 0.08, 0.12, 0.22].entries()) assertNear(keys[index]!.second, second, `key ${index}`);
  });
});
