import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieFrameReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { after } from "../../../internal/statement/after";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { compileActs } from "../../../internal/test/staging/compileActs";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { readActs } from "../../../internal/test/staging/readActs";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionLegs } from "./AutoMovieMotionLegs";

useStageCompiler();

const ground = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 6 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });

/** Rear left, front left, rear right and front right, one by one. The two front feet beside each other would leave nothing ahead of the trunk. */
const CRAWLS = { foot2: 0, foot0: 0.25, foot3: 0.5, foot1: 0.75 } as const;

/** Two groups of three, each with the first and the last foot of one side and the middle one of the other. */
const TRIPODS = { foot0: 0, foot1: 0.5, foot2: 0.5, foot3: 0, foot4: 0, foot5: 0.5 } as const;

/** The site of a frame that faces it. */
const siteOf = (frame: IAutoMovieFrameReference): string | undefined =>
  frame.type === "offset" ? siteOf(frame.from) : frame.type === "body" ? frame.frame : assert.fail(frame.type);

/** Metres ahead by which a stand has gone from where the foot stood. */
const wayOf = (frame: IAutoMovieFrameReference): number => {
  assert.ok(frame.type === "carried" && frame.to.type === "aligned" && frame.to.place.type === "held" && frame.to.place.frame.type === "offset");
  return numberOf(frame.to.place.frame.shift?.z);
};

describe("Legged gaits through the SDK", (): void => {
  test.each([false, true])("successive plants advance in the starting trunk frame (turned %s)", (turned): void => {
    const walker = placeWalker({ id: "carrier", legs: 6, height: 0.52, speed: 0.08 });
    const start = walker.start!;
    const { played, errors } = drawActs({
      bodies: [ground, turned ? {
        ...walker,
        start: {
          ...start,
          place: { ...start.place, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
          velocity: { linear: { x: 0.08, y: 0, z: 0 } },
        },
      } : walker],
      statements: [AutoMovieMotionLegs.go({
        id: "crossing", from: STAGE_START, body: "carrier", trunk: onPart("carrier"),
        feet: TRIPODS, passes: 2, stride: { x: 0, z: 0.16 }, period: 2, duty: 0.75, lift: 0.02, sinks: 0.03, near: 0.015,
      })],
    });
    // Foot zero bears from 0.5 to 2 s, then from 2.5 to 4 s.
    const first = played.frame("carrier", "foot0", 1.25).position;
    const next = played.frame("carrier", "foot0", 3.25).position;
    assertNear(next.x - first.x, turned ? 0.16 : 0, "stride along world X");
    assertNear(next.z - first.z, turned ? 0 : 0.16, "stride along world Z");
    for (const [at, planted] of [[0.5, first], [2.5, next]] as const)
      assertNear(distanceOf(played.frame("carrier", "foot0", at).position, planted), 0, "no slide after landing");
    assert.deepEqual(errors, []);
  });

  /** The declaration of a crawl of two passes. */
  const crawl = (more: Partial<AutoMovieMotionLegs.IGo> = {}) => AutoMovieMotionLegs.go({
    id: "walks", from: STAGE_START, body: "walker", trunk: onPart("walker"),
    feet: CRAWLS, passes: 2, stride: { x: 0, z: 0.16 }, period: 2, duty: 0.8, lift: 0.02, sinks: 0.03, near: 0.015, ...more,
  });

  test.each([4, 8, 16])("Build leg departure moments directly from phase and period, %i feet", (count) => {
    const feet = Object.fromEntries(Array.from({ length: count }, (_, i) => [`foot${i}`, ((i * 3) % count) / count]));
    for (const [period, duration] of [[0.7, 0.7], [2, 2], [{ type: "sum", terms: [{ value: 0.3 }, { value: 0.4 }] }, 0.7], [0.7, 0.7]] as const) {
      for (const leaves of [0.125, 0.5, 1]) {
        const act = crawl({ feet, period, leaves });
        const { members } = findStatement(act, "way/steps/way/pass", "cycle");
        const { course } = findStatement(act, "way/steps/way/carries", "path");
        assert.ok(course.type === "points");
        const distance = course.points.at(-1)?.shift?.z;
        assert.ok(typeof distance === "object" && distance.type === "sum");
        const latest = distance.by?.[0]?.terms.at(-1)?.value;
        assert.ok(typeof latest === "object" && latest.type === "greatest");
        let reads = 0;
        for (const term of latest.terms) {
          const { value } = term;
          Object.defineProperty(term, "value", { enumerable: true, get() { ++reads; return value; } });
        }
        const second = secondsOf(act);
        for (const member of members) {
          const stand = member.before?.find((one) => one.type === "relation");
          assert.ok(stand?.type === "relation" && stand.during.to !== null);
          const expected = Math.min(leaves, numberOf(member.phase)) * duration;
          assertNear(second(stand.during.to), expected, "first departure", 1e-12);
        }
        const departures = reads;
        for (const [i, point] of course.points.slice(1, -1).entries())
          assertNear(second(point.at ?? assert.fail("no moment")), duration * (i + 1) / 4, "trunk", 1e-12);
        const trunk = reads - departures;
        const end = 2 + (count - 1) / count;
        assertNear(second("end"), end * duration, "last stand", 1e-12);
        assertNear(numberOf(distance), end * 0.16, "last displacement", 1e-12);
        assert.deepEqual([departures, trunk, reads - departures - trunk], [0, 0, count]);
      }
    }
  });

  test("the engine asks each candidate of the shared maximum as often whatever the feet and their positive phases", () => {
    const readings = new Set<number>();
    const walker = placeWalker({ id: "walker", legs: 22, height: 0.52, speed: 0.08 });
    // Zero-phase feet first, then the positive ones over a quarter, a half and three quarters, so that several tie.
    // An edit moves the last foot later than every other one.
    for (const [count, positive] of [[8, 0], [8, 4], [22, 19]] as const) for (const [edited, leaves] of [[false, undefined], [false, 0.125], [false, 1], [true, 0.125], [false, 0.125]] as const) {
      const phases = Array.from({ length: count }, (_, i) => (i < count - positive ? 0 : ((i % 3) + 1) / 4));
      const stated = edited ? phases.map((phase, i) => (i === count - 1 ? 0.875 : phase)) : phases;
      const last = Math.max(...stated);
      const act = crawl({ feet: Object.fromEntries(stated.map((phase, i) => [`foot${i}`, phase])), ...(leaves === undefined ? {} : { leaves }) });
      const { members } = findStatement(act, "way/steps/way/pass", "cycle");
      const { course } = findStatement(act, "way/steps/way/carries", "path");
      assert.ok(course.type === "points");
      const distance = course.points.at(-1)?.shift?.z;
      assert.ok(typeof distance === "object" && distance.type === "sum");
      const latest = distance.by?.[0]?.terms.at(-1)?.value;
      assert.ok(typeof latest === "object" && latest.type === "greatest");
      assert.equal(latest.terms.length, count);
      const visits = latest.terms.map(() => 0);
      for (const [index, term] of latest.terms.entries()) {
        const { value } = term;
        Object.defineProperty(term, "value", { enumerable: true, get() { ++visits[index]!; return value; } });
      }
      const moments = (): number[] => {
        const second = secondsOf(act);
        const departures = members.map((member) => {
          const stand = member.before?.find((one) => one.type === "relation");
          assert.ok(stand?.type === "relation" && stand.during.to !== null);
          // Without a stated limit the stand lasts to the end of the first pass of its own foot.
          if (leaves !== undefined) return second(stand.during.to);
          assert.ok(stand.during.to.type === "edge" && stand.during.to.side === "end");
          return 0;
        });
        const trunk = course.points.slice(1, -1).map((point) => second(point.at ?? assert.fail("no moment")));
        return [...departures, ...trunk, second("end")];
      };
      const first = moments();
      const expected = [...stated.map((phase) => (leaves === undefined ? 0 : Math.min(leaves, phase) * 2)), 0.5, 1, (2 + last) * 2];
      assert.equal(first.length, expected.length);
      for (const [index, second] of first.entries()) assertNear(second, expected[index]!, `moment ${index}`, 1e-12);
      assert.deepEqual(moments(), first, "a replay gives the same seconds");
      assert.ok(visits.every((n) => n === 0), "no departure, trunk or end moment reads the maximum");
      assertNear(numberOf(distance), (2 + last) * 0.16, "last displacement", 1e-12);

      // The engine resolves every number of the act. Each candidate is asked for the point that states the maximum, not once a foot.
      const resolved = (more: Parameters<typeof readActs>[1]) => {
        visits.fill(0);
        readActs([ground, walker], [act, ...more]);
        return [...visits];
      };
      const asked = resolved([]);
      assert.equal(new Set(asked).size, 1, `${asked}`);
      assert.ok(asked[0]! > 0, "the reading did not resolve the maximum");
      readings.add(asked[0]!);
      assert.deepEqual(resolved([]), asked, "a replay asks as often");
      // Control: a moment that states the maximum for each foot that departs on its own costs the product.
      const departing = stated.filter((phase) => phase > 0).length;
      const restated = Array.from({ length: departing }, (_, i) => after(`maximum${i}`, STAGE_START, { type: "sum", terms: [distance.by![0]!.terms.at(-1)!] }));
      for (const [index, n] of resolved(restated).entries()) assert.ok(n >= asked[index]! + departing, `candidate ${index}: ${n}`);
    }
    assert.equal(readings.size, 1, `asked ${[...readings].join(" and ")} times`);
  });

  test.each([8, 16])("a varied period is one shared quantity of the cycle and of every moment counted in passes, with %i feet", (count) => {
    const feet = Object.fromEntries(Array.from({ length: count }, (_, i) => [`foot${i}`, ((i * 3 + 1) % count) / count]));
    for (const period of [
      { type: "drawn", per: "occurrence", law: "even", mean: 2, deviation: 0.1 },
      { type: "drawn", per: "body", law: "even", mean: 2, deviation: 0.1 },
      { type: "table", by: "skill", rows: [{ at: 0, value: 2 }, { at: 1, value: 1.8 }] },
    ] as const) {
      const act = crawl({ feet, period, leaves: 0.25 });
      const cycle = findStatement(act, "way/steps/way/pass", "cycle");
      assert.deepEqual(act.statements.filter(({ type }) => type === "instant").map(({ id }) => id), ["begin", "end"]);
      const { least: bound, most } = cycle.period;
      assert.deepEqual(bound, { type: "shared", id: "@Legs/period", number: period });
      assert.equal(most, bound);
      assert.ok(typeof bound === "object");
      // Resolve the shared quantity once. No trunk moment and no departure may state the table or the draw again.
      Object.defineProperty(bound, "number", { value: 2 });
      const replay = secondsOf(act);
      const { course } = findStatement(act, "way/steps/way/carries", "path");
      assert.ok(course.type === "points");
      for (const [index, point] of course.points.slice(1, -1).entries())
        assertNear(replay(point.at ?? assert.fail("no trunk moment")), (index + 1) / 2, "cycle quarter", 1e-12);
      for (const member of cycle.members) {
        const stand = member.before?.find((one) => one.type === "relation");
        assert.ok(stand?.type === "relation" && stand.during.to !== null);
        assertNear(replay(stand.during.to), 2 * Math.min(numberOf(member.phase), 0.25), "first departure", 1e-12);
      }
    }
  });

  test("a drawn gait reads each quantity under one name, and a foot reads no phase but its own", () => {
    const act = crawl({
      feet: { foot2: drawnAbout(0.05), foot0: drawnAbout(0.25), foot3: drawnAbout(0.5), foot1: drawnAbout(0.75) },
      stride: { x: drawnAbout(0.04), z: drawnAbout(0.16) }, duty: drawnAbout(0.8), leaves: drawnAbout(0.4), lift: drawnAbout(0.02), sinks: drawnAbout(0.03),
    });
    assert.deepEqual(sharedDraws(act), new Map([
      [0.05, "@Legs/phase-foot2"], [0.25, "@Legs/phase-foot0"], [0.5, "@Legs/phase-foot3"], [0.75, "@Legs/phase-foot1"],
      [0.04, "@Legs/strideX"], [0.16, "@Legs/strideZ"], [0.8, "@Legs/duty"], [0.4, "@Legs/leaves"], [0.02, "@Passage/lift"], [0.03, "@Legs/sinks"],
    ]));
    const { members } = findStatement(act, "way/steps/way/pass", "cycle");
    const feet = members.map((member) => {
      const stand = member.statements.find((one) => one.type === "relation");
      assert.ok(stand?.type === "relation");
      const foot = siteOf(stand.b);
      const phases = new Set(JSON.stringify(member).match(/@Legs\/phase-\w+/g));
      assert.deepEqual([...phases], [`@Legs/phase-${foot}`]);
      return foot;
    });
    assert.deepEqual(feet, ["foot2", "foot0", "foot3", "foot1"]);
  });

  test("the first stand uses a varied cycle even when the first member starts late", () => {
    const played = playActs({
      bodies: [ground, placeWalker({ id: "walker", legs: 6, height: 0.52, speed: 0.08 })],
      statements: [crawl({
        feet: { foot1: 0.5, foot0: 0, foot2: 0.5, foot3: 0, foot4: 0, foot5: 0.5 }, passes: 1, duty: 0.75, leaves: 0.5,
        period: { type: "drawn", per: "occurrence", law: "even", mean: 2, deviation: 0.1 },
      })],
    });
    assertNear(played.second("walks/end"), 3, "the last half pass", 1e-12);
    assertNear(played.frame("walker", null, 3).position.z, 0.24, "trunk at the end", 0.02);
  });

  test("an empty gait reports an empty cycle without inventing a foot", () => {
    const result = compileActs({
      bodies: [ground, placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0 })],
      statements: [crawl({ feet: {} })],
    });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ path, reason }) => path.endsWith(".members") && reason.includes("The cycle repeats nothing.")), JSON.stringify(result.errors));
  });

  test("equal phases share their last stand without rereading the feet for each leg", (): void => {
    for (const count of [2, 32, 64, 128]) {
      for (const staggered of [false, true]) {
        let reads = 0;
        const feet: Record<string, number> = {};
        for (let i = 0; i < count; ++i)
          Object.defineProperty(feet, `foot${i}`, {
            enumerable: true,
            get() {
              ++reads;
              return staggered && i % 2 === 0 ? 0.5 : 0;
            },
          });
        const act = crawl({ feet });
        // One traversal to bring the names into scope, one to declare the feet.
        assert.ok(reads >= count && reads <= 2 * count, `${reads} reads for ${count} feet`);
        const end = secondsOf(act)("end");
        assert.equal(end, staggered ? 5 : 4);
        const { members } = findStatement(act, "way/steps/way/pass", "cycle");
        // Every member declares its own `before`/`after` without reducing over phases; no outer `beside` relations remain.
        assert.equal(findStatement(act, "way/steps/way", "group").statements.some((one) => one.type === "relation"), false);
        assert.equal(members.length, count);
        for (const member of members) {
          assert.equal(member.before?.length, 1);
          assert.equal(member.after?.length, 1);
        }
      }
    }
  });

  test("every foot stands on its last place until the last one has done its pass", (): void => {
    const act = crawl();
    const end: number = secondsOf(act)("end");
    assertNear(end, 5.5, "two passes and the phase of the last foot");
    const { members } = findStatement(act, "way/steps/way/pass", "cycle");
    // Every member declares its `after` stand at its own pass-local place (the cycle shifts it by (passes - 1) * stride and skips max-phase members).
    for (const { phase, statements, after } of members) {
      const stand = statements.find((one) => one.type === "relation");
      const post = after?.find((one) => one.type === "relation");
      assert.ok(stand?.type === "relation" && post?.type === "relation");
      assert.equal(siteOf(post.b), siteOf(stand.b));
      assertNear(wayOf(post.a), 0.16 * (numberOf(phase) + 1 - 0.4), `${siteOf(post.b)} pass-local after place`, 1e-9);
    }
  });

  test("compiled cycle before and after honor ties at max phase, nonzero shift and reordered feet under gravity", (): void => {
    // Normal-gravity 6-leg tripod gait with tied phases (0 and 0.5), 2 passes, nonzero stride shift, and reordered feet.
    const sixOrders = [
      { foot0: 0, foot1: 0.5, foot2: 0.5, foot3: 0, foot4: 0, foot5: 0.5 },
      { foot5: 0.5, foot4: 0, foot2: 0.5, foot1: 0.5, foot3: 0, foot0: 0 },
    ] as const;
    for (const feet of sixOrders) {
      const { played, errors } = drawActs({
        bodies: [ground, placeWalker({ id: "walker", legs: 6, height: 0.52, speed: 0.08 })],
        statements: [AutoMovieMotionLegs.go({
          id: "walks", from: STAGE_START, body: "walker", trunk: onPart("walker"),
          feet, passes: 2, stride: { x: 0, z: 0.12 }, period: 2, duty: 0.75, lift: 0.02, sinks: 0.03, near: 0.015,
        })],
      });
      assert.deepEqual(errors, []);
      assertNear(played.second("walks/end"), 5, "end with tied max phase 0.5");
      const byFoot = (foot: string) => played.motion.relations.filter(({ statement }) =>
        statement.path.at(-1)?.startsWith(`${foot}Before`) || statement.path.at(-1)?.startsWith(`${foot}After`));
      // phase 0 feet (foot0, foot3, foot4): no before, after spans 4..5 s at Z = 0.12 * (2 + 0 - 0.375) = 0.195 m (shifted once by passes - 1 = 1).
      for (const foot of ["foot0", "foot3", "foot4"]) {
        assert.deepEqual(byFoot(foot).map(({ interval: { start, end } }) => [start, end]), [[4, 5]]);
        assertNear(played.frame("walker", foot, 4.5).position.z - played.frame("walker", foot, 0).position.z, 0.195, `${foot} after shift under gravity`, 0.01);
      }
      // Tied max phase 0.5 feet (foot1, foot2, foot5): before spans 0..1 s, no after stand.
      for (const foot of ["foot1", "foot2", "foot5"]) {
        assert.deepEqual(byFoot(foot).map(({ interval: { start, end } }) => [start, end]), [[0, 1]]);
      }
    }
  });

  test("compiled cycle before and after honor leaves shorter than phase and preserve support loss under gravity", (): void => {
    // Counterexample under normal gravity: phases {0, 0.25, 0.75, 0.75} with leaves=0.125 lifts 3 of 4 legs at t=0.25 s.
    // Compiled before/after intervals and shifts still match the cycle contract, while normal gravity flags the 1-foot support loss.
    const fourOrders = [
      { foot0: 0, foot1: 0.25, foot2: 0.75, foot3: 0.75 },
      { foot3: 0.75, foot1: 0.25, foot2: 0.75, foot0: 0 },
    ] as const;
    for (const feet of fourOrders) {
      const { played, errors } = drawActs({
        bodies: [ground, placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0.08 })],
        statements: [AutoMovieMotionLegs.go({
          id: "walks", from: STAGE_START, body: "walker", trunk: onPart("walker"),
          feet, passes: 2, stride: { x: 0, z: 0.16 }, period: 2, duty: 0.8, leaves: 0.125, lift: 0.02, sinks: 0.03, near: 0.015,
        })],
      });
      assert.ok(errors.length > 0, "the trunk cannot stay over a single supporting foot");
      assert.ok(played.report.limits.some(({ limit, answer }) =>
        limit.body === "walker" && limit.part === "trunk" && limit.field === "support" && answer.outcome.type !== "met",
      ), JSON.stringify(errors));
      assertNear(played.second("walks/end"), 5.5, "end with tied max phase 0.75");
      const byFoot = (foot: string) => played.motion.relations.filter(({ statement }) =>
        statement.path.at(-1)?.startsWith(`${foot}Before`) || statement.path.at(-1)?.startsWith(`${foot}After`));
      assert.deepEqual(byFoot("foot0").map(({ interval: { start, end } }) => [start, end]), [[4, 5.5]]);
      assert.deepEqual(byFoot("foot1").map(({ interval: { start, end } }) => [start, end]), [[0, 0.25], [4.5, 5.5]]);
      for (const foot of ["foot2", "foot3"]) {
        assert.deepEqual(byFoot(foot).map(({ interval: { start, end } }) => [start, end]), [[0, 0.25]]);
      }
    }
  });

  test("the trunk goes evenly as low as it is stated to, and a slower pass brings every moment later", (): void => {
    const points = (more?: Partial<AutoMovieMotionLegs.IGo>) => {
      const act = crawl(more);
      const { course } = findStatement(act, "way/steps/way/carries", "path");
      assert.ok(course.type === "points");
      return course.points.map(({ at, shift }) => [secondsOf(act, "way")(at ?? assert.fail("no moment")), numberOf(shift?.z), numberOf(shift?.y)] as const);
    };
    const [even, slow] = [points(), points({ period: 3 })];
    assert.equal(even[0]?.[2], 0);
    for (const [index, [second, way, height]] of even.entries()) {
      assertNear(way, 0.08 * second, `way at ${second}`, 1e-9);
      if (index > 0) assertNear(height, -0.03, `height at ${second}`, 1e-9);
      assertNear(slow[index]![0], 1.5 * second, `moment ${index}`, 1e-9);
      assertNear(slow[index]![1], way, `way ${index}`, 1e-9);
    }
    assertNear(even.at(-1)![0], 5.5, "the end", 1e-9);
    // Feet that all begin with the pass end with the last whole one, whose border is the end.
    const together = points({ feet: { foot0: 0, foot1: 0, foot2: 0, foot3: 0 } }).map(([second]) => second);
    assert.deepEqual([new Set(together).size, together.at(-1)], [together.length, 4]);
    // Longer walks keep O(1) waypoints instead of emitting collinear points per pass.
    const many = points({ passes: 10 });
    assert.equal(many.length, 4);
    assertNear(many.at(-1)![0], 21.5, "10 passes end", 1e-9);
  });

  test("a foot stays on its first place until it swings, or as long as it is told to", (): void => {
    const first = (more?: Partial<AutoMovieMotionLegs.IGo>) => {
      const act = crawl(more);
      const { members } = findStatement(act, "way/steps/way/pass", "cycle");
      const entries: [string, number][] = [];
      for (const { phase, before } of members) {
        const stand = before?.find((one) => one.type === "relation");
        assert.ok(stand?.type === "relation" && stand.during.to !== null);
        const share: number = numberOf(phase);
        const until: number = stand.during.to.type === "edge" ? 2 * share : secondsOf(act)(stand.during.to);
        if (share === 0) {
          assert.equal(until, 0, "the cycle skips the empty initial stand");
          continue;
        }
        entries.push([siteOf(stand.b)!, until]);
      }
      return Object.fromEntries(entries);
    };
    // Passes of 2 s. The foot that goes first swings at once.
    for (const [declared, expected] of [[first(), { foot0: 0.5, foot3: 1, foot1: 1.5 }], [first({ leaves: 0.4 }), { foot0: 0.5, foot3: 0.8, foot1: 0.8 }]] as const) {
      assert.deepEqual(Object.keys(declared).sort(), Object.keys(expected).sort());
      for (const [foot, until] of Object.entries(expected)) assertNear(declared[foot]!, until, foot, 1e-9);
    }
  });

  // Three feet of six stand around the trunk from the first step on. A crawl on four that begins square has the trunk ahead of them in its second step.
  test.each([0.55, 0.75])("go covers duty=%d, sinks, near, lift, step order, and continuity", (duty): void => {
    const height: number = 0.52;
    const stride: number = 0.16;
    const period: number = 2;
    const played = playActs({
      bodies: [ground, placeWalker({ id: "walker", legs: 6, height, speed: stride / period })],
      statements: [AutoMovieMotionLegs.go({
        id: "walks", from: STAGE_START, body: "walker", trunk: onPart("walker"),
        feet: TRIPODS, passes: 2, stride: { x: 0, z: stride }, period, duty, lift: 0.02, sinks: 0.03, near: 0.015,
      })],
    });
    // 2 passes plus last foot phase 0.5 = 2.5 passes = 5 s.
    assertNear(played.second("walks/end"), 2.5 * period, "end");
    assertNear(played.frame("walker", null, period).position.y, height - 0.03, "sinks lowers trunk", 0.02);
    assertNear(played.frame("walker", null, 2.5 * period).position.z, stride * 2.5, "trunk advances by stride * passes", 0.02);
    // Foot0 swings in [0..1-duty] of pass 1; midpoint clears ground by lift.
    const swingMid: number = period * (1 + (1 - duty) / 2);
    const first: number = played.frame("walker", "foot0", swingMid).position.y;
    const later: number = played.frame("walker", "foot1", swingMid + 0.5 * period).position.y;
    assert.ok(first > 0.008, `foot0 lifts during swing at ${swingMid} (y=${first})`);
    // Foot1 (phase 0.5) swings half a pass later than foot0.
    assert.ok(later > 0.008, `foot1 swings in phase order (y=${later})`);
    // Each tripod hands over at its own pass boundary. The first tripod leaves
    // again at 2 s and the other one at 3 s, regardless of the stance fraction.
    for (const [foot, phase] of Object.entries(TRIPODS)) {
      const departure = period * (1 + phase);
      const passes = played.motion.instants.filter(({ statement }) => statement.path.at(-1) === `${foot}Passed`);
      assert.equal(passes.length, 2, `passes of ${foot}`);
      const firstPass = passes.find(({ statement }) => statement.passes[0] === 0);
      assert.ok(firstPass && firstPass.second !== null);
      assertNear(firstPass.second, departure, `${foot} leaves on its phase`);
      const contact = played.motion.relations.findIndex(({ statement }) => statement.path.at(-1) === `${foot}0` && statement.passes[0] === 0);
      assert.ok(contact >= 0, `first stand of ${foot}`);
      const { start, end } = played.motion.relations[contact]!.interval;
      assertNear(start, departure - duty * period, `${foot} lands`);
      assert.equal(end, firstPass.second);
        const walker = played.motion.bodies.findIndex(({ id }) => id === "walker");
        const shank = foot.replace("foot", "shank");
        const link = played.motion.bodies[walker]!.rig.links.findIndex(({ id }) => id === shank);
        assert.ok(link >= 0, shank);
        for (const side of ["left", "right"] as const) {
          const sample = played.reader.read({ second: end, side, rates: true });
          assert.equal(sample.relations.includes(contact), side === "left", `${foot} at ${end} from the ${side}`);
          const body = sample.bodies[walker];
          assert.ok(body?.type === "present" && body.velocities);
          const pose = played.pose("walker", sample);
          const here = pose(foot).position;
          const offset = AutoMovieGeometryVector3.subtract(here, pose(shank).position);
          const i = 6 * link;
          const v = body.velocities;
          const spin = AutoMovieGeometryVector3.cross({ x: v[i + 3]!, y: v[i + 4]!, z: v[i + 5]! }, offset);
          // Compare the shank's rigid velocity at its tip with the one-sided slope of the foot path.
          const dt = side === "left" ? -1e-6 : 1e-6;
          const next = played.frame("walker", foot, end + dt, side).position;
          for (const [axis, key] of (["x", "y", "z"] as const).entries()) {
            const speed = v[i + axis]! + AutoMovieGeometryMath.radians(spin[key]);
            assertNear(speed, (next[key] - here[key]) / dt, `${foot} ${key} speed from the ${side}`, 0.001);
          }
        }
      assertJoined(played, "walker", [null, foot], [firstPass]);
    }
    // Continuity across pass boundary.
    for (const part of [null, ...Object.keys(TRIPODS)])
      assertNear(distanceOf(played.frame("walker", part, period, "left").position, played.frame("walker", part, period).position), 0, `${part ?? "trunk"} goes on across the pass border`);
  });
});
