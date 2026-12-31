import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { placeGesturer } from "../../../internal/test/staging/placeGesturer";
import { playActs } from "../../../internal/test/staging/playActs";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionVariation } from "../../../primitives/variation/AutoMovieMotionVariation";
import { AutoMovieMotionAttention } from "./AutoMovieMotionAttention";

const TOWARD = onPart("ball", "middle");
const START = { from: STAGE_START, body: "a", toward: TOWARD } as const;

test.each([16, 32])("Preserve seeded attention and occurrence order across seeks and cuts (%i looks)", (count) => {
  const ids = Array.from({ length: count }, (_, i) => "look" + i);
  const looks = ids.map((id, i) => AutoMovieMotionAttention.eyes({
    id, body: "a", from: at("start", i), ...(i === 0 ? { until: at("start", 0.2) } : {}),
    toward: i % 2 ? onPart("marker", "top") : worldAt({ x: -0.25, y: 1.7, z: 2 }),
    arrives: { type: "drawn", law: "normal", per: "occurrence", key: "arrive", mean: 0.4, deviation: 0.02, most: 0.05 },
    lasts: 0.4,
  }));
  const played = playActs({
    seconds: count, gravity: 0, bodies: [{ ...placeGesturer("a"), fixed: true }, GROUND,
      placeBox({ id: "marker", mass: 1, at: { x: 0.25, y: 0.85, z: 2 }, half: { x: 0.05, y: 0.85, z: 0.05 } })],
    statements: [{
      type: "relation", id: "planted", during: during(STAGE_START, null), meet: "frames",
      a: shifted(onPart("ground", "top"), { x: 0.25, z: 2 }), b: facing(onPart("marker", "bottom")),
    }, ...looks, AutoMovieMotionVariation.manner({
      id: "mood", body: "a", during: during(STAGE_START, null), of: ids, seed: 7,
    })],
  });
  const arrivals = ids.map((id) => played.second(id + "/arrival"));
  assert.ok(arrivals[0]! > 0.2);
  assert.ok(new Set(arrivals.map((t, i) => (t - i).toFixed(4))).size > 1);
  const timeline = [0.2, ...arrivals].flatMap((second) => (["left", "right"] as const).map((side) => ({ second, side, rates: true })));
  const events = structuredClone(played.motion.events);
  const forward = played.reader.batch(timeline);
  const planted = played.motion.relations.findIndex(({ statement }) => statement.path[0] === "planted");
  assert.ok(planted >= 0 && forward.every((sample) => sample.relations.includes(planted)));
  assert.ok(events.every(({ second }, i) => i === 0 || second >= events[i - 1]!.second));
  const reverse = played.reader.batch([...timeline].reverse());
  for (const [i, request] of timeline.entries()) {
    assert.deepEqual(reverse[timeline.length - 1 - i], forward[i]);
    assert.deepEqual(played.reader.read(request), forward[i]);
  }
  for (const [i, request] of [...timeline.entries()].reverse())
    assert.deepEqual(played.reader.read(request), forward[i]);
  assert.deepEqual(played.motion.events, events);
});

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
    for (const eye of ["leftEye", "rightEye"]) {
      assert.deepEqual(looks(glance, eye).goal.when, { ...during(at("@Reach/arrival"), at("@Reach/end")), atCoincidence: "moment" });
      assert.deepEqual(findStatement(glance, `way/${eye}/end`, "instant").bounds?.at(-1)?.after, at("@Attention/turned"));
    }
  });

  test("a simultaneous glance still points both eyes when there is no hold", (): void => {
    const glance = AutoMovieMotionAttention.attend({ ...START, id: "glances", arrives: 0.3, follows: 0, lasts: 0 });
    const held = AutoMovieMotionAttention.attend({ ...START, id: "held", arrives: 0.3, follows: 0, lasts: 0.2 });
    for (const part of ["leftEye", "rightEye", "head"]) {
      assert.deepEqual(looks(glance, part).goal.when, { type: "moment", at: at("@Reach/arrival") });
      assert.deepEqual(looks(held, part).goal.when, { ...during(at("@Reach/arrival"), at("@Reach/end")), atCoincidence: "moment" });
    }
  });
});
