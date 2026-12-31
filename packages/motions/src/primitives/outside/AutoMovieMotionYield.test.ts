import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { during } from "../../internal/statement/during";
import { onPart } from "../../internal/statement/onPart";
import { sum } from "../../internal/statement/sum";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../pose/AutoMovieMotionPosture";
import { AutoMovieMotionStrike } from "../target/AutoMovieMotionStrike";
import { withStageCompiler } from "../../internal/test/staging/withStageCompiler";
import { AutoMovieMotionVariation } from "../variation/AutoMovieMotionVariation";
import { AutoMovieMotionYield } from "./AutoMovieMotionYield";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

const from = { ...STAGE_START, offset: 0.5 };

describe("A body that gives way", (): void => {
  test.each([8, 16])("Reuse equivalent delay groups and strike conditions without changing named visits, %i targets", (count) => {
    const targets = Array.from({ length: count }, (_, i) => ({
      type: "coordinate" as const, coordinate: { body: "arm", of: "turn" }, factor: i + 1,
    }));
    const drawn = { type: "drawn", law: "even", mean: 0.2, deviation: 0.01, per: "occurrence" } as const;
    const group = (on: AutoMovieMotionYield.IYield["on"]) => {
      const act = AutoMovieMotionYield.give({ id: "push", from, on, rises: 0.1, holds: 0.2, returns: 0.3 });
      const way = act.statements.find((one) => one.type === "group");
      assert.ok(way);
      return way.statements.map((addition) => {
        assert.ok(addition.type === "addition" && addition.law.type === "keys");
        return { id: addition.id, on: addition.on, keys: addition.law.curve.keys, during: addition.during };
      });
    };
    for (const delay of [0.2, 0.4, 0.2]) {
      const pair = group([...targets.slice(0, -1), { ...targets[count - 1]!, delay }]);
      assert.deepEqual(pair.map(({ id, keys }) => [id, keys.length]), [["gives", 4], [`gives${count - 1}`, 4]]);
      assert.deepEqual(pair.flatMap(({ on }) => on), targets);
      assert.deepEqual(pair[1]!.during, during(at("@Yield/begin", delay), at("@Yield/end", delay)));
      assert.deepEqual(pair[1]!.keys.map(({ at: when }) => when), ["begin", "given", "leaves", "end"].map((id) => at(`@Yield/${id}`, delay)));
      const mixed = group([delay, delay, 0, delay, drawn, drawn, delay, delay].map((offset, i) => ({ ...targets[i]!, delay: offset })));
      assert.deepEqual(mixed.map(({ id }) => id), ["gives", "gives2", "gives3", "gives4", "gives5", "gives6"]);
      assert.deepEqual(mixed.flatMap(({ on }) => on), targets.slice(0, 8));
      assert.equal(group(targets).length, 1);
    }
  });

  test.each([8, 16])("build each strike condition once for both the event and the ordered outcome, %i cases", (count) => {
    let reads = 0;
    const branch = (i: number): AutoMovieMotionStrike.IOutcomes.ICase => ({
      id: `choice${i}`, get a() { ++reads; return { bodies: [`part${i}`] }; }, b: { bodies: ["wall"] }, statements: [],
    });
    const branches = Array.from({ length: count - 1 }, (_, i) => branch(i + 1));
    const act = AutoMovieMotionStrike.outcomes({
      id: "hit", after: from, latest: at("end"), cases: [branch(0), ...branches], otherwise: [],
    });
    assert.equal(reads, count);
    const event = act.statements.find(({ id }) => id === "met");
    const choice = act.statements.find(({ id }) => id === "outcome");
    assert.ok(event?.type === "instant" && event.at?.type === "event" && event.at.that.type === "any");
    assert.ok(choice?.type === "choice");
    const declared = event.at.that.of;
    assert.equal(declared.length, count + 1);
    for (let i = 0; i < count; ++i) {
      assert.equal(choice.groups[i]!.id, `choice${i}`);
      assert.equal(choice.groups[i]!.when, declared[i]);
      assert.deepEqual(declared[i], { type: "within", measure: { type: "clearance", a: { bodies: [`part${i}`] }, b: { bodies: ["wall"] } }, within: { most: 0 } });
    }
    assert.deepEqual(declared[count], { type: "after", moment: at("end") });
    assert.deepEqual(choice.groups[count], { id: "otherwise", statements: [] });
  });

  test("a delayed frame carries its full interval and keys once, inside the cut", (): void => {
    const delay = sum(0.1, 0.2);
    const frame = { type: "frame", frame: onPart("arm", "tip"), in: { type: "world" }, move: { x: 0, y: 0, z: -0.04 } } as const;
    const act = AutoMovieMotionYield.give({
      id: "gives", from, until: at("stop"), on: [{ ...frame, delay }],
      rises: 0.1, holds: null, returns: 0.4,
    });
    const way = act.statements.find((s) => s.type === "group");
    assert.ok(way);
    assert.deepEqual(way.until, at("stop"));
    assert.equal(way.statements.length, 1);
    const addition = way.statements[0];
    assert.ok(addition?.type === "addition" && addition.law.type === "keys");
    assert.deepEqual(addition.on, [frame]);
    assert.deepEqual(addition.during, during(at("@Yield/begin", delay), at("@Yield/end", delay)));
    assert.deepEqual(addition.law.curve.keys, [
      { at: at("@Yield/begin", delay), value: 0 },
      { at: at("@Yield/given", delay), value: 1 },
      { at: at("@Yield/end", delay), value: 0 },
    ]);
  });

  test("a joint goes by the stated size, stays there and comes back to where it was held", (): void => {
    const played = playActs({
      seconds: 2.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionPosture.layOver({
          id: "rests", from: STAGE_START, lasts: null, ramp: 0, on: [{ type: "coordinate", coordinate: { body: "arm", of: "turn" }, factor: 10 }],
          law: { type: "keys", curve: { keys: [{ at: STAGE_START, value: 1 }] } },
        }),
        AutoMovieMotionYield.give({ id: "gives", from, on: [{ type: "coordinate", coordinate: { body: "arm", of: "turn" }, factor: -6 }], rises: 0.1, holds: 0.3, returns: 0.6 }),
      ],
    });
    for (const [name, second] of [["given", 0.6], ["leaves", 0.9], ["end", 1.5]] as const) assertNear(played.second(`gives/${name}`), second, name);
    for (const [second, value] of [[0.5, 10], [0.6, 4], [0.75, 4], [0.9, 4], [1.5, 10], [2.2, 10]] as const) assertNear(played.value("arm", "turn", second), value, `at ${second}`, 0.05);
  });

  test("a frame goes along its axis and is back without a hold", (): void => {
    const start = { x: 0, y: 0, z: 0 };
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: start })],
      statements: [AutoMovieMotionYield.give({ id: "gives", from, on: [{ type: "frame", frame: onPart("arm", "tip"), in: { type: "world" }, move: { x: 0, y: 0, z: -0.04 } }], rises: 0.1, holds: null, returns: 0.4 })],
    });
    const before: number = played.frame("arm", "tip", 0.4).position.z;
    assertNear(played.second("gives/leaves"), 0.6, "it leaves at once");
    assertNear(played.frame("arm", "tip", 0.6).position.z, before - 0.04, "farthest", 0.002);
    assertNear(played.frame("arm", "tip", 1.2).position.z, before, "back", 0.002);
  });

  test("several targets follow with a stated delay, respect an active contact, and report an impossible size", (): void => {
    const delayed = playActs({
      seconds: 2.2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionYield.give({
        id: "gives", from, rises: 0.1, holds: 0.2, returns: 0.4,
        on: [
          { type: "coordinate", coordinate: { body: "arm", of: "turn" }, factor: 10 },
          { type: "coordinate", coordinate: { body: "arm", of: "lift" }, factor: 8, delay: 0.2 },
        ],
      })],
    });
    assertNear(delayed.value("arm", "turn", 0.6), 10, "lead target peaks at given", 0.1);
    assertNear(delayed.value("arm", "lift", 0.6), 40, "delayed follower has not peaked yet", 0.1);
    assertNear(delayed.value("arm", "lift", 0.8), 48, "delayed follower peaks after delay", 0.1);
    const end = delayed.second("gives/end");
    assertNear(end, 1.2, "lead return");
    for (const side of ["left", "right"] as const) {
      assertNear(delayed.value("arm", "turn", end, "about", side), 0, `lead back on the ${side}`, 0.1);
      assertNear(delayed.value("arm", "lift", end, "about", side), 44, `follower halfway back on the ${side}`, 0.1);
      assertNear(delayed.value("arm", "lift", end + 0.2, "about", side), 40, `follower back on the ${side}`, 0.1);
    }

    const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
    const held = playActs({
      seconds: 2.2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), table],
      statements: [
        AutoMovieMotionContact.rest({
          id: "holds", from: STAGE_START, a: onPart("table", "top"), b: onPart("arm", "tip"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, arrives: 0.4, lasts: null, stance: UNSTATED,
        }),
        AutoMovieMotionYield.give({
          id: "gives", from: { ...STAGE_START, offset: 0.6 }, rises: 0.15, holds: 0.2, returns: 0.3,
          on: [{ type: "coordinate", coordinate: { body: "arm", of: "turn" }, factor: 15 }],
        }),
      ],
    });
    for (const second of [0.75, 0.85, 1.25]) {
      assertNear(distanceOf(held.frame("arm", "tip", second).position, { x: 0, y: 0.6, z: 0.65 }), 0, `contact holds at ${second}`);
    }

    // `bend` rests at -80 deg with upper limit -5 deg; asking for +120 deg clamps at the joint limit.
    const over = drawActs({
      seconds: 2, report: ["removed"], bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionYield.give({
        id: "tooFar", from, rises: 0.1, holds: 0.2, returns: 0.4,
        on: [{ type: "coordinate", coordinate: { body: "arm", of: "bend" }, factor: 120 }],
      })],
    });
    const peak = over.played.value("arm", "bend", 0.7);
    assertNear(peak, -5, "clamped at joint upper limit", 0.5);
    const clipped = over.played.report.statements.find(({ statement }) => statement.path.join("/") === "tooFar/way/gives");
    assert.ok(clipped && clipped.removed !== null);
    assertNear(clipped.removed, 1 - (peak + 80) / 120, "removed share of the bend", 0.005);

  });

  test("a frame yield past the reach of the arm reports the lost share of the addition", () => {
    const overFrame = drawActs({
      seconds: 2, report: ["removed"], bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionYield.give({
        id: "tooFarFrame", from, rises: 0.1, holds: 0.2, returns: 0.4,
        on: [{ type: "frame", frame: onPart("arm", "tip"), in: { type: "world" }, move: { x: 0, y: 0, z: 2 } }],
      })],
    });
    const removed = overFrame.played.report.statements.find(({ statement }) => statement.path.join("/") === "tooFarFrame/way/gives")?.removed;
    assert.ok(removed !== null && removed !== undefined && removed > 0, "excess frame yield size must report removed share");
    const firstZ = overFrame.played.frame("arm", "tip", 0).position.z;
    const lastZ = overFrame.played.frame("arm", "tip", 0.7).position.z;
    assert.ok(lastZ <= 1 && lastZ >= firstZ);
    assertNear(removed, 1 - (lastZ - firstZ) / 2, "removed share of the frame addition", 0.005);
  });
});

test("a delayed yield keeps its planned keys when cut before or after the delayed interval", () => {
  const atDelay = (cut: number) => playActs({
    seconds: 2, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
    statements: [AutoMovieMotionYield.give({
      id: "give", from, until: at("start", cut), rises: 0.25, holds: 0.25, returns: 0.25,
      on: [{ type: "coordinate", coordinate: { body: "arm", of: "turn" }, factor: 12, delay: 0.25 }],
    })],
  });
  const before = atDelay(0.625);
  const after = atDelay(1.75);
  for (const played of [before, after]) {
    for (const [name, time] of [["begin", 0.5], ["given", 0.75], ["leaves", 1], ["end", 1.25]] as const)
      assertNear(played.second("give/" + name), time, name, 1e-9);
    for (const [second, value] of [[0.75, 0], [1, 12], [1.25, 12], [1.5, 0], [1.75, 0]] as const)
      for (const side of ["left", "right"] as const)
        assertNear(played.value("arm", "turn", second, undefined, side), played === before ? 0 : value, "delayed turn", 0.5);
  }
});

test("a shared drawn delay shifts all four yield keys up to cancellation", () => {
  const delay = { type: "drawn", law: "even", mean: 0.25, deviation: 0.05, per: "body", key: "lag" } as const;
  const measure = (seed: number) => {
    const played = playActs({
      seconds: 2, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        after("lag", STAGE_START, delay),
        AutoMovieMotionYield.give({
          id: "give", from, until: at("start", 1.75), rises: 0.25, holds: 0.25, returns: 0.25,
          on: [{ type: "coordinate", coordinate: { body: "arm", of: "turn" }, factor: 12, delay }],
        }),
        AutoMovieMotionVariation.manner({ id: "draw", body: "arm", of: ["give", "lag"], during: during(STAGE_START, null), seed }),
      ],
    });
    const lag = played.second("lag");
    assert.ok(lag >= 0.2 && lag <= 0.3 && lag !== 0.25);
    for (const [offset, angle] of [[0.5, 0], [0.75, 12], [1, 12], [1.25, 0]] as const)
      for (const side of ["left", "right"] as const) {
        const second = offset + lag;
        assertNear(played.value("arm", "turn", second, undefined, side), angle, "delayed turn", 0.001);
        const body = played.reader.read({ second, side, rates: true }).bodies[0];
        assert.ok(body?.type === "present" && body.rates);
        assert.ok(body.rates.every((rate) => Math.abs(rate) < 0.001));
      }
    return lag;
  };
  assert.notEqual(withStageCompiler.replay(7, measure), withStageCompiler.replay(19, measure));
});
