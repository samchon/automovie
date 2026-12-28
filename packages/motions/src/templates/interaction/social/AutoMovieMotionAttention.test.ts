import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { AutoMovieMotionAttention } from "./AutoMovieMotionAttention";

const TOWARD = onPart("ball", "middle");
const START = { from: STAGE_START, body: "a", toward: TOWARD } as const;

/** The seconds that the moments of an act want after the ones before them. */
const wanted = (group: IAutoMovieStagingGroup): Readonly<Record<string, unknown>> =>
  Object.fromEntries(group.statements.flatMap((one) => one.type === "instant" ? [[one.id, one.bounds?.[0]?.prefers]] : []));

/** What points in a look, how near it has to come, and when the look is there. */
const looks = (group: IAutoMovieStagingGroup, part: string) => {
  const goal = findStatement(group, `way/${part}/way/points`, "goal");
  assert.ok(goal.aim.type === "measure" && goal.aim.measure.type === "angle" && goal.aim.measure.b.type === "aimed");
  assert.deepEqual([goal.aim.measure.a, goal.aim.measure.b.toward], [onPart("a", part), TOWARD]);
  const arrival = findStatement(group, `way/${part}/arrival`, "instant");
  return { goal, within: goal.aim.within, there: arrival.bounds?.at(-1)?.after };
};

describe("Eyes and head attention", (): void => {
  test("both eyes point at the target within a degree, by their own joints, while the head stays", (): void => {
    const approach = { pace: { type: "eased", peak: 0.4 } } as const;
    const eyes = AutoMovieMotionAttention.eyes({ ...START, id: "eyes", arrives: 0.3, lasts: 1, approach, rank: 900 });
    assert.deepEqual(wanted(eyes), { begin: undefined, arrival: 0.3, end: 1 });
    assert.deepEqual(findStatement(eyes, "way", "group").statements.map(({ id }) => id), ["leftEye", "rightEye"]);
    for (const eye of ["leftEye", "rightEye"]) {
      const { goal, within, there } = looks(eyes, eye);
      assert.deepEqual(within, { least: 0, most: 1 });
      assert.deepEqual(there, at("@Attention/arrival"));
      assert.deepEqual(goal.by, ["twist", "flexion"].map((axis) => ({ body: "a", of: eye, axis })));
      assert.equal(goal.rank, 900);
      assert.deepEqual(goal.approach, { from: at("@Reach/begin"), ...approach });
    }
  });

  test("the head follows the eyes, and a carrier trails the head about both axes", (): void => {
    const attends = AutoMovieMotionAttention.attend({
      ...START, id: "attends", arrives: 0.25, follows: 0.3, lasts: 0.5, carrier: { delay: 0.1, factor: 0.4, ramp: 0.05, part: "chest" },
    });
    assert.deepEqual(wanted(attends), { begin: undefined, arrival: 0.25, turned: 0.3, end: 0.5 });
    assert.deepEqual(looks(attends, "rightEye").there, at("@Attention/arrival"));
    const head = looks(attends, "head");
    assert.deepEqual(head.there, at("@Attention/turned"));
    assert.deepEqual(head.within, { least: 0, most: 15 });
    for (const axis of ["twist", "flexion"]) {
      const lag = JSON.stringify(findStatement(attends, `way/carrier_${axis}`, "group"));
      for (const law of [{ type: "lag", of: { body: "a", of: "head", axis }, delay: 0.1 }, { type: "coordinate", coordinate: { body: "a", of: "chest", axis }, factor: 0.4 }])
        assert.ok(lag.includes(JSON.stringify(law)), lag);
    }
  });

  test("a glance ends as the head has followed", (): void => {
    const glance = AutoMovieMotionAttention.attend({ ...START, id: "glances", arrives: 0.2, follows: 0.2, lasts: 0 });
    assert.deepEqual(findStatement(glance, "end", "instant").bounds, [{ after: at("@Attention/turned"), least: 0, most: 0 }]);
    assert.deepEqual(findStatement(glance, "way", "group").statements.map(({ id }) => id), ["leftEye", "rightEye", "head"]);
  });
});
