import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { legShare } from "../../../internal/test/staging/legShare";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionJump } from "./AutoMovieMotionJump";

useStageCompiler();

test("a one-foot jump shifts mass over the bearing feet and bends the airborne leg against the hips", (): void => {
  const group = AutoMovieMotionJump.jump({
    id: "hop",
    from: STAGE_START,
    body: "a",
    still: 0.3,
    sinks: 0.14,
    pushes: 0.3,
    low: { hips: { y: -0.215, z: -0.054 }, chest: { z: 0.0455 } },
    absorbed: { hips: { y: -0.215, z: -0.15 }, chest: { z: 0.032 } },
    flight: 0.4,
    ahead: 0.5,
    step: { free: "left", z: 0.4 },
  });
  const way = group.statements.find((statement) => statement.type === "group" && statement.id === "way")!;
  assert.equal(way.type, "group");
  const goals = way.statements.filter((statement) => statement.type === "goal");
  const atMoment = (name: string) => goals.filter(({ when }) => when.type === "moment" && when.at.type === "instant" && when.at.id === `../${name}`);
  // Loads and plants place the body's mass frame over the bearing contacts, not hips.
  assert.ok(atMoment("loads").some(({ aim }) => aim.type === "frame" && aim.frame.type === "mass"));
  assert.ok(atMoment("plants").some(({ aim }) => aim.type === "frame" && aim.frame.type === "mass"));
  // At `air`, the free leg is declared by joint bends rather than a ground-frame height.
  const air = atMoment("air");
  assert.ok(air.some(({ aim }) => aim.type === "measure" && aim.measure.type === "coordinate" && aim.measure.coordinate.of === "leftUpperLeg"));
  assert.ok(air.some(({ aim }) => aim.type === "measure" && aim.measure.type === "coordinate" && aim.measure.coordinate.of === "leftLowerLeg"));
  assert.equal(air.some(({ aim }) => aim.type === "frame" && aim.frame.type === "body" && aim.frame.frame === "leftSole"), false);
});

test("a two-foot jump omits step moments and airborne free-leg bends, and applies non-zero turns at land", (): void => {
  const group = AutoMovieMotionJump.jump({
    id: "spinJump",
    from: STAGE_START,
    body: "a",
    still: 0.3,
    sinks: 0.45,
    pushes: 0.3,
    low: { hips: { y: -0.215, z: -0.172 }, chest: { z: 0.0455 } },
    absorbed: { hips: { y: -0.215, z: -0.15 }, chest: { z: 0.032 } },
    flight: 0.5,
    ahead: 0.4,
    turns: 1,
  });
  const moments = new Set(group.statements.filter((statement) => statement.type === "instant").map(({ id }) => id));
  for (const stepMoment of ["loads", "passes", "plants"]) assert.equal(moments.has(stepMoment), false);
  for (const jumpMoment of ["still", "low", "takeoff", "air", "land", "absorbed", "stood", "end"]) assert.equal(moments.has(jumpMoment), true);
  const way = group.statements.find((statement) => statement.type === "group" && statement.id === "way")!;
  assert.equal(way.type, "group");
  const goals = way.statements.filter((statement) => statement.type === "goal");
  // No free-leg bends at `air` when jumping off both feet.
  const air = goals.filter(({ when }) => when.type === "moment" && when.at.type === "instant" && when.at.id === "../air");
  assert.equal(air.length, 0);
  // Non-zero turns produce a frame goal at `land` approaching from `takeoff`.
  const turnGoal = goals.find(({ when, aim }) =>
    when.type === "moment" && when.at.type === "instant" && when.at.id === "../land" && aim.type === "frame" && aim.turns !== undefined);
  assert.notEqual(turnGoal, undefined);
  assert.deepEqual(turnGoal?.approach?.from, { type: "instant", id: "../takeoff" });
  if (turnGoal?.aim.type === "frame") {
    assert.deepEqual(turnGoal.aim.turns, { axis: { x: 0, y: 1, z: 0 }, count: 1 });
  }
});

test.each([false, true])("jump plays through the SDK covering sinks, pushes, low/absorbed, kicks, until, order, and continuity (ground %s)", (ground): void => {
  const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
  const low = { hips: { y: -0.2, z: -0.1 }, chest: { z: 0.04 } } as const;
  const absorbed = { hips: { y: -0.18, z: -0.12 }, chest: { z: 0.03 } } as const;
  const played = playActs({
    bodies: ground ? [GROUND, body] : [body], declarations: [declaration],
    statements: [
      AutoMovieMotionJump.jump({
        id: "jumps", from: STAGE_START, body: "a", still: 0.2, sinks: 0.3, pushes: 0.25,
        low, absorbed, flight: 0.36, ahead: 0.4, kicks: "right",
      }),
      AutoMovieMotionReach.bring({
        id: "kicks", from: { type: "instant", id: "jumps/takeoff" }, end: onPart("a", "rightSole"),
        target: worldAt({ x: -0.1, y: 0.55, z: 0.45 }), arrives: { type: "instant", id: "jumps/air" }, stance: UNSTATED,
      }),
    ],
  });
  for (const [name, second] of [["still", 0.2], ["low", 0.5], ["takeoff", 0.75], ["air", 0.93], ["land", 1.11], ["absorbed", 1.41], ["stood", 1.91], ["end", 1.91]] as const) {
    assertNear(played.second(`jumps/${name}`), second, name);
  }
  const restY: number = played.frame("a", null, 0).position.y;
  assertNear(played.frame("a", null, played.second("jumps/still")).position.y, restY, "waits before sinking");
  assert.ok(played.frame("a", null, 0.5).position.y < restY - 0.1, "sinks into crouch at low");
  assert.ok(played.frame("a", null, 0.93).position.y > restY + 0.05, "rises in flight at air");
  assert.ok(played.frame("a", "rightSole", 0.93).position.y > 0.35, "kicks foot is free for another act until air");
  for (const join of [0.5, 0.75, 1.11, 1.41]) {
    const l = played.frame("a", null, join, "left").position;
    const r = played.frame("a", null, join).position;
    assertNear(distanceOf(l, r), 0, `continuity at ${join}`, 0.005);
  }

  // The short horizon can bring takeoff ahead of the cut. It still cancels travel.
  const cut = playActs({
    seconds: 1.4, bodies: ground ? [GROUND, body] : [body], declarations: [declaration],
    statements: [AutoMovieMotionJump.jump({
      id: "cut", from: STAGE_START, until: { ...STAGE_START, offset: 0.6 }, body: "a",
      still: 0.2, sinks: 0.3, pushes: 0.25, low, absorbed, flight: 0.36, ahead: 0.4,
    })],
  });
  assert.ok(cut.frame("a", null, 1.1).position.z < 0.2, "cut jump does not travel to landing");
});

test("a one-foot jump launches from the bearing contact and lands after the free knee rises", (): void => {
  const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
  const played = playActs({
    bodies: [GROUND, body], declarations: [declaration],
    statements: [AutoMovieMotionJump.jump({
      id: "hop", from: STAGE_START, body: "a", still: 0.3, sinks: 0.14, pushes: 0.3,
      low: { hips: { y: -0.215, z: -0.054 }, chest: { z: 0.0455 } },
      absorbed: { hips: { y: -0.215, z: -0.15 }, chest: { z: 0.032 } },
      flight: 0.4, ahead: 0.5, step: { free: "left", z: 0.4 },
    })],
  });
  const takeoff = played.second("hop/takeoff");
  const air = played.second("hop/air");
  const land = played.second("hop/land");
  assertNear(land - takeoff, 0.4, "duration off the ground");
  const posture = (["low", "takeoff"] as const).map((name) => {
    const pose = played.pose("a", played.second(`hop/${name}`), "left");
    return { name, hips: pose(null).position, legs: (["left", "right"] as const).map((side) => ({ side, share: legShare(pose, side), heel: pose(`${side}Heel`).position, pads: pose(`${side}ToePads`).position })) };
  });
  assertNear(played.frame("a", "rightToePads", takeoff).position.y, 0, `the right foot pushes off ${JSON.stringify(posture)}`);
  assert.ok(played.frame("a", "leftSole", takeoff).position.y > 0, "the other leg has already lifted");
  assert.ok(played.frame("a", "leftSole", air).position.y > played.frame("a", "rightSole", air).position.y);
  assert.ok(played.frame("a", null, air).position.y > played.frame("a", null, takeoff).position.y);
  for (const side of ["left", "right"] as const)
    assertNear(played.frame("a", `${side}Sole`, played.second("hop/stood")).position.y, 0, `${side} foot finishes planted`);
});

test("a jump cut before takeoff preserves the two sides of the cut on repeated playback", (): void => {
  const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
  const played = playActs({
    seconds: 2.1, bodies: [GROUND, body], declarations: [declaration],
    statements: [AutoMovieMotionJump.jump({
      id: "cut", from: STAGE_START, until: { ...STAGE_START, offset: 0.6 }, body: "a",
      still: 0.2, sinks: 0.3, pushes: 0.25, flight: 0.36, ahead: 0.4,
      low: { hips: { y: -0.2, z: -0.1 }, chest: { z: 0.04 } },
      absorbed: { hips: { y: -0.18, z: -0.12 }, chest: { z: 0.03 } },
    })],
  });
  assert.ok(played.second("cut/takeoff") > 0.6);
  const left = played.frame("a", null, 0.6, "left");
  const right = played.frame("a", null, 0.6);
  assertNear(distanceOf(left.position, right.position), 0, "continuous cut", 0.005);
  assert.ok(played.frame("a", null, 1.1).position.z < 0.2, "no travel to the canceled landing");
  const way = [0.5, 0.55, 0.6, 0.65, 0.7, 0.8, 0.9, 1.1, 2].map((second) => ({ second, hips: played.frame("a", null, second).position, heel: played.frame("a", "leftHeel", second).position.y, pads: played.frame("a", "leftToePads", second).position.y }));
  assert.ok(played.frame("a", null, 1.1).position.y < right.position.y, `no launch after the cut ${JSON.stringify(way)}`);
  assert.deepEqual(played.frame("a", null, 0.6), right);
  assert.deepEqual(played.frame("a", null, 0.6, "left"), left);
});
