import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { sum } from "../../../internal/statement/sum";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { findStatement } from "../../../internal/test/staging/findStatement";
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
      face: { intensity: 1, times: [0.3, 0.8, 0.3], shows: { mouthSmileLeft: 0.8 }, turns: { "head.flexion": 6 } },
    });
    const smile = { type: "sum", terms: [{ value: 0.8, factor: 0.5 }] };
    assert.deepEqual(played(shown, "way/face/way/"), { mouthSmileLeft: [0, smile, smile, 0], head: [0, 6, 6, 0] });
  });

  test("a face comes, stays and goes, and what follows it lags behind it and lingers after it", (): void => {
    const shown = AutoMovieMotionExpression.show({
      ...START, ...TIMES, id: "smiles", intensity: 0.5,
      face: { intensity: 1, times: [0.3, 0.8, 0.3], shows: { mouthSmileLeft: 0.8 }, follow: { lag: 0.1, linger: 0.15, shows: { cheekSquintLeft: 0.6 } } },
    });
    assert.deepEqual(["shown", "leaves", "gone"].map((name) => bounds(shown, name)?.[0]?.prefers), [0.3, 0.8, 0.3]);
    assert.deepEqual(bounds(shown, "end"), [{ after: at("gone"), least: 0.15, most: 0.15 }]);
    // A moment that something else gives stands last among the bounds of the key.
    const keyed = (envelope: string) => [1, 2, 3].map((key) => bounds(shown, `way/${envelope}/key${key}`)?.at(-1)?.after);
    assert.deepEqual(keyed("face"), [at("../../shown"), at("../../leaves"), at("../../gone")]);
    assert.deepEqual(keyed("trail"), [at("../../shown", 0.1), at("../../leaves"), at("../../gone", 0.15)]);
    const cheek = sum({ value: 0.6, factor: 0.5 });
    assert.deepEqual(played(shown, "way/trail/way/"), { cheekSquintLeft: [0, cheek, cheek, 0] });
  });

  test("blinks start within the hold, and the eyes are on their target until the face leaves", (): void => {
    const target = worldAt({ x: 0.3, y: 1.5, z: 2 });
    const show = (more: Partial<AutoMovieMotionExpression.IShow>) => findStatement(AutoMovieMotionExpression.show({
      ...START, ...TIMES, id: "smiles", intensity: 0.5, face: { intensity: 1, times: [0.3, 0.8, 0.3], shows: { mouthSmileLeft: 0.8 } }, ...more,
    }), "way", "group");
    assert.deepEqual(show({}).statements.map(({ id }) => id), ["face"]);
    const way = show({ blinks: { at: 0.2, blinks: { count: 1, gap: 0.1, close: 0.08, dwell: 0.04, open: 0.1 } }, toward: target });
    assert.deepEqual(way.statements.map(({ id }) => id), ["face", "blinks", "eyes"]);
    assert.deepEqual(bounds(way, "blinks/begin")?.map(({ after }) => after), [at("../../shown", 0.2)]);
    assert.deepEqual(["arrival", "end"].map((name) => bounds(way, `eyes/${name}`)?.at(-1)?.after), [at("../../shown"), at("../../leaves")]);
  });

  test("both lids close and open as often as stated, with the gap between two blinks alone", (): void => {
    const blinks = AutoMovieMotionExpression.blink({ ...START, id: "blinks", blinks: { count: 2, gap: 0.2, close: 0.08, dwell: 0.04, open: 0.1 } });
    const lids = [0, 1, 1, 0, 0, 1, 1, 0];
    assert.deepEqual(played(blinks, "way/"), { eyeBlinkLeft: lids, eyeBlinkRight: lids });
    assert.deepEqual(lids.map((_, key) => bounds(blinks, `key${key}`)?.[0]?.prefers), [0, 0.08, 0.04, 0.1, 0.2, 0.08, 0.04, 0.1]);
  });
});
