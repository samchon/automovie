import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieInstantReference, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertMissed } from "../../internal/test/staging/assertMissed";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { gazeMiss } from "../../internal/test/staging/gazeMiss";
import { listMissed } from "../../internal/test/staging/listMissed";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { placeWalker } from "../../internal/test/staging/placeWalker";
import { playActs } from "../../internal/test/staging/playActs";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { walkerHips } from "../../internal/test/staging/walkerHips";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { IAutoMovieMotionStance } from "../act/IAutoMovieMotionStance";
import { AutoMovieMotionReach } from "./AutoMovieMotionReach";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

const tip = onPart("arm", "tip");

describe("An end that comes to targets", (): void => {
  // The targets are shares of the arm, so they lie in reach of both sizes.
  test.each([0.4, 0.55])("two uses follow each other, each at its place and second, with bars of %d m", (length): void => {
    const near: IAutoMovieVector3 = { x: 0.2 * length, y: 0.6 + 0.5 * length, z: 1.2 * length };
    const far: IAutoMovieVector3 = { x: -0.5 * length, y: 0.6 - 0.3 * length, z: 1.4 * length };
    const played = playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length, at: ORIGIN })],
      statements: [
        AutoMovieMotionReach.bring({ id: "first", from: STAGE_START, end: tip, target: worldAt(near), arrives: 0.8, stays: 0.4, stance: UNSTATED }),
        AutoMovieMotionReach.bring({ id: "second", from: { type: "instant", id: "first/end" }, end: tip, target: worldAt(far), arrives: 1, stance: UNSTATED }),
      ],
    });
    const seconds: readonly (readonly [string, number])[] = [["first/arrival", 0.8], ["first/end", 1.2], ["second/begin", 1.2], ["second/arrival", 2.2], ["second/end", 2.2]];
    for (const [name, second] of seconds) assertNear(played.second(name), second, name);
    for (const second of [0.8, 1, 1.2]) assertNear(distanceOf(played.frame("arm", "tip", second).position, near), 0, `near at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 2.2).position, far), 0, "far");
  });

  // The place across is open, so of all poses that meet the target only what is stated beside it tells which one is meant.
  test.each<[string, number, (turn: number) => Partial<IAutoMovieMotionStance>]>([20, -30].flatMap((turn): [string, number, (turn: number) => Partial<IAutoMovieMotionStance>][] => [
    ["the base", turn, (value) => ({ joints: [
      { body: "arm", ramp: 0.6, pace: { type: "eased" }, keys: [{ before: 0.4, values: [{ of: "turn", value }] }] },
      { body: "arm", ramp: 1, pace: { type: "eased" }, keys: [{ before: 0, values: [{ of: "lift", value: 50 }, { of: "bend", value: -90 }] }] },
    ] })],
    ["a wish", turn, (value) => ({ free: [{
      type: "goal", id: "aside", when: { type: "moment", at: { type: "instant", id: "goes/arrival" } },
      aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "arm", of: "turn" } }, within: { least: value, most: value }, tolerance: 0.5 },
    }] })],
  ]))("%s tells which pose is meant, at a turn of %d", (kind, turn, stance): void => {
    const meant: IAutoMovieVector3 = reacherTip(0.5, { turn, lift: 50, bend: -90 });
    const played = playActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionReach.bring({ id: "goes", from: STAGE_START, end: tip, target: worldAt(meant), hold: { x: { type: "open" } }, arrives: 1, stance: { ...UNSTATED, ...stance(turn) } })],
    });
    assertNear(played.value("arm", "turn", 1), turn, "turn", 0.51);
    // Its base has the joint there before the others.
    if (kind === "the base") assertNear(played.value("arm", "turn", 0.6), turn, "turn at its own moment", 0.51);
    const { y, z } = played.frame("arm", "tip", 1).position;
    assertNear(AutoMovieGeometryMath.hypot(y - meant.y, z - meant.z), 0, "target");
  });

  // The feet stand in a square whose front edge is 0.25 m ahead. All mass is in the trunk.
  // Under gravity the staged engine keeps every weighed mass-led body inside its support polygon
  // unconditionally; `stance.balanced` controls whether a declared `support` goal is emitted, while
  // under zero gravity the same leg geometry reaches past the 0.25 m foot edge to 0.28 m.
  test.each<[string, readonly string[], number | undefined, readonly [number, number]]>([
    ["goes past its feet without gravity load", [], 0, [0.275, 0.281]],
    ["stops over its feet under gravity even without a support goal", [], undefined, [0.1, 0.251]],
    ["stops over its feet and reports a met support goal when balanced", ["walker"], undefined, [0.1, 0.251]],
  ])("a trunk %s", (_, balanced, gravity, [least, most]): void => {
    const height: number = 0.52;
    const end: IAutoMovieInstantReference = { type: "instant", id: "leans/end" };
    const lean = AutoMovieMotionReach.bring({
      id: "leans", from: STAGE_START, end: onPart("walker"), target: worldAt({ x: 0, y: height, z: 0.28 }), arrives: 1, stays: 0.5,
      stance: {
        ...UNSTATED, balanced,
        bearings: walkerHips(4).map((hip, leg) => ({
          type: "on" as const, end: onPart("walker", `foot${leg}`), since: STAGE_START, until: end,
          on: { type: "offset" as const, from: onPart("ground", "top"), by: { position: { x: hip.x, y: 0, z: hip.z }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        })),
      },
    });
    const supportGoal = lean.statements.find(
      (one) => one.type === "goal" && one.aim.type === "measure" && one.aim.measure.type === "support",
    );
    if (balanced.length === 0) assert.equal(supportGoal, undefined);
    else {
      assert.ok(supportGoal !== undefined && supportGoal.type === "goal" && supportGoal.aim.type === "measure" && supportGoal.aim.measure.type === "support");
      assert.deepEqual(supportGoal.aim.measure.bodies, balanced);
      assert.deepEqual(supportGoal.aim.within, { least: 0 });
    }
    const played = playActs({
      seconds: 1.5, ...(gravity === undefined ? {} : { gravity }),
      bodies: [placeBox({ id: "ground", half: { x: 3, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } }), placeWalker({ id: "walker", legs: 4, height, speed: 0 })],
      statements: [lean],
    });
    const balanceReport = played.report.statements.find(
      ({ statement }) => statement.path.join("/") === "leans/balance",
    );
    if (balanced.length === 0) assert.equal(balanceReport, undefined);
    else assert.ok(
      balanceReport !== undefined
      && balanceReport.answers.some(({ interval, outcome }) => interval.start <= 1.2 && 1.2 <= interval.end && outcome.type === "met"),
      "balanced stance must report leans/balance met during the stay",
    );
    const { z } = played.frame("walker", null, 1.2).position;
    assert.ok(z >= least && z <= most, `the trunk is at ${z}`);
  });

  test("an end that stays follows a target that moves", (): void => {
    const played = playActs({
      seconds: 2, gravity: 0,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeBox({ id: "box", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, at: { x: -0.2, y: 0.8, z: 0.6 }, velocity: { x: 0.2, y: 0, z: 0 } }),
      ],
      statements: [AutoMovieMotionReach.bring({ id: "goes", from: STAGE_START, end: tip, target: onPart("box", "top"), arrives: 1, stays: null, stance: UNSTATED })],
    });
    // Nothing acts on the box, so it goes on evenly.
    for (const second of [1, 1.3, 1.6, 2]) {
      const box: IAutoMovieVector3 = { x: -0.2 + 0.2 * second, y: 0.85, z: 0.6 };
      assertNear(distanceOf(played.frame("arm", "tip", second).position, box), 0, `at ${second}`);
    }
  });

  test("an act that is called off comes to nothing afterwards", (): void => {
    const target: IAutoMovieVector3 = { x: 0.3, y: 0.7, z: 0.6 };
    const cut = { type: "instant" as const, id: "start", offset: 0.5 };
    const bodies = [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })];
    const whole = { id: "goes", from: STAGE_START, end: tip, target: worldAt(target), arrives: 1, stance: UNSTATED };
    const full = playActs({ seconds: 2, bodies, statements: [AutoMovieMotionReach.bring(whole)] });
    const off = playActs({ seconds: 2, bodies, statements: [AutoMovieMotionReach.bring({ ...whole, until: cut })] });
    for (const second of [0.1, 0.3, 0.49]) {
      assertNear(distanceOf(off.frame("arm", "tip", second).position, full.frame("arm", "tip", second).position), 0, `before the cut at ${second}`);
    }
    assertNear(distanceOf(full.frame("arm", "tip", 1).position, target), 0, "the whole act");
    assert.ok(distanceOf(off.frame("arm", "tip", 1).position, target) > 0.05);
  });

  test("three targets are passed without a stop", (): void => {
    const length: number = 0.5;
    // Every joint goes one way through all three, so none has to rest at the middle one.
    const poses = [{ turn: 10, lift: 50, bend: -100 }, { turn: 25, lift: 35, bend: -75 }, { turn: 40, lift: 20, bend: -50 }] as const;
    const target = (index: 0 | 1 | 2) => ({ end: tip, target: worldAt(reacherTip(length, poses[index])), arrives: 0.6, stance: UNSTATED });
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length, at: ORIGIN })],
      statements: [AutoMovieMotionReach.through({ id: "goes", from: STAGE_START, targets: [target(0), target(1), target(2)] })],
    });
    poses.forEach((pose, index): void => {
      const second: number = 0.6 * (index + 1);
      assertNear(played.second(`goes/arrival${index}`), second, `second ${index}`);
      assertNear(distanceOf(played.frame("arm", "tip", second).position, reacherTip(length, pose)), 0, `target ${index}`);
    });
    const step: number = distanceOf(played.frame("arm", "tip", 1.205).position, played.frame("arm", "tip", 1.195).position);
    assert.ok(step / 0.01 > 0.05, `it stands still at the middle target: ${step / 0.01} m/s`);
  });

  test.each([0, 0.6])("every pass goes through the same places and touches for the same share, and the first one sets out with the act, at %d s", (begin): void => {
    const [side, down]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ x: 0.2, y: 0.85, z: 0.55 }, { x: 0, y: 0.6, z: 0.65 }];
    const played = playActs({
      seconds: 4, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...down, y: 0.3 } })],
      statements: [AutoMovieMotionReach.repeat({
        id: "taps", from: { ...STAGE_START, offset: begin }, period: { least: 1, most: 1 }, count: 3, places: [{ end: tip, target: worldAt(side), share: 0.9, until: 1, sets: null }],
        touches: [{ a: onPart("table", "top"), b: tip, hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, from: 0.4, to: 0.6, sets: 1, begin: { over: 0, clear: 0.02 }, end: { over: 0, clear: 0.02 } }],
      })],
    });
    assertNear(played.second("taps/end"), begin + 3, "end");
    const first: IAutoMovieVector3 = played.frame("arm", "tip", 0).position;
    for (const share of [0.3, 0.7, 1]) assertNear(distanceOf(played.frame("arm", "tip", share * begin).position, first), 0, `it waits at ${share * begin}`);
    assert.ok(distanceOf(played.frame("arm", "tip", begin + 0.2).position, first) > 0.02, "it is on its way in the middle of the first one");
    for (const pass of [begin, begin + 1, begin + 2]) {
      for (const share of [0.4, 0.5, 0.6]) assertNear(distanceOf(played.frame("arm", "tip", pass + share, "left").position, down), 0, `touch at ${pass + share}`);
      for (const share of [0.9, 0.95, 1]) assertNear(distanceOf(played.frame("arm", "tip", pass + share, "left").position, side), 0, `place at ${pass + share}`);
    }
  });

  test("the next lift sets out from the previous release while a touch starts from this pass", () => {
    const down = { x: 0, y: 0.6, z: 0.65 };
    const up = { ...down, y: 0.7 };
    const played = playActs({
      seconds: 4,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...down, y: 0.3 } })],
      statements: [AutoMovieMotionReach.repeat({
        id: "dips", from: STAGE_START, period: { least: 2, most: 2 }, count: 2,
        places: [{ end: tip, target: worldAt(up), share: 0.5, sets: 0.9 }],
        touches: [{
          a: onPart("table", "top"), b: tip, from: 1.5, to: 1.8, of: 2, comes: 1, sets: null,
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        }],
      })],
    });
    const at = (second: number) => played.frame("arm", "tip", second, "left").position;
    for (const second of [1, 3]) assertNear(distanceOf(at(second), up), 0, "before its own touch");
    for (const second of [1.5, 1.8, 3.5, 3.8]) assertNear(distanceOf(at(second), down), 0, "on the table");
    assert.ok(at(2).y > down.y + 0.001, "the next lift already began before the pass boundary");
  });

  test("a planar look reports an unreachable sideways direction", () => {
    const target = { x: 2, y: 0.6, z: 0 };
    const result = drawActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN })],
      statements: [AutoMovieMotionReach.look({
        id: "sideways", from: STAGE_START, frame: tip, axis: { x: 0, y: 1, z: 0 }, toward: worldAt(target),
        within: 2, arrives: 0.6, lasts: 0.4, by: [{ body: "arm", of: "lift" }, { body: "arm", of: "bend" }],
      })],
    });
    assertMissed(result, "deg", "sideways/way/points");
    assertNear(result.played.value("arm", "turn", 0.8), 0, "turn excluded", 0.05);
    assert.ok(gazeMiss(result.played, "arm", "tip", target, 0.8, "y") > 60);
  });

  test("an impossible initial margin names its own clearance when neither side is preferred", () => {
    const boxes = ["a", "b"].map((id, i) => placeBox({
      id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, at: { ...ORIGIN, x: i * 0.3 }, velocity: { ...ORIGIN, z: 0.1 },
    }));
    const { played } = drawActs({
      seconds: 1, gravity: 0, bodies: boxes, report: ["near"],
      statements: [AutoMovieMotionReach.apart({ id: "room", from: STAGE_START, a: { bodies: ["a"] }, b: { bodies: ["b"] }, margin: 0.2, lasts: null })],
    });
    const pair = played.report.pairs.find(({ meeting }) => meeting?.path.join("/") === "room/way/clear");
    assert.ok(pair && pair.least?.unit === "m", JSON.stringify(played.report.pairs));
    assertNear(pair.least.value, 0.1, "initial surface gap");
    const { outcome } = pair.answer;
    assert.ok(outcome.type === "nearest" || outcome.type === "impossible", JSON.stringify(pair));
    assert.equal(outcome.remains.unit, "m");
    assertNear(outcome.remains.value, 0.1, "short of the stated margin");
  });

  test("an axis points at what moves", (): void => {
    const played = playActs({
      seconds: 2, gravity: 0,
      bodies: [
        placeReacher({ id: "arm", length: 0.4, at: ORIGIN }),
        placeBox({ id: "box", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, at: { x: -0.6, y: 1, z: 2 }, velocity: { x: 0.5, y: 0, z: 0 } }),
      ],
      statements: [AutoMovieMotionReach.look({
        id: "looks", from: STAGE_START, frame: tip, axis: { x: 0, y: 1, z: 0 }, toward: onPart("box", "middle"), within: 2, arrives: 0.7, lasts: null,
      })],
    });
    for (const second of [0.7, 1.1, 1.5, 2]) {
      const { position, rotation: { x, y, z, w } } = played.frame("arm", "tip", second);
      const { position: box } = played.frame("box", "middle", second);
      const axis = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)] as const;
      const way = [box.x - position.x, box.y - position.y, box.z - position.z] as const;
      const angle: number = (AutoMovieGeometryMath.acos((axis[0] * way[0] + axis[1] * way[1] + axis[2] * way[2]) / AutoMovieGeometryMath.hypot(...way)) * 180) / Math.PI;
      assert.ok(angle <= 2.5, `${angle} degrees at ${second}`);
    }
  });

  test("a way leads around what it keeps apart from", (): void => {
    const played = playActs({
      seconds: 2.5,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN, values: { turn: -40, lift: 20, bend: -40 } }),
        placeBox({ id: "wall", half: { x: 0.02, y: 0.7, z: 0.15 }, mass: null, at: { x: 0, y: 0.2, z: 0.8 } }),
      ],
      statements: [
        AutoMovieMotionReach.apart({
          id: "clear", from: STAGE_START, a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["wall"] }, margin: 0.03, yields: "a", lasts: null,
        }),
        AutoMovieMotionReach.bring({ id: "goes", from: STAGE_START, end: tip, target: worldAt(reacherTip(0.5, { turn: 40, lift: 20, bend: -40 })), arrives: 2, stance: UNSTATED }),
      ],
    });
    assertNear(distanceOf(played.frame("arm", "tip", 2).position, reacherTip(0.5, { turn: 40, lift: 20, bend: -40 })), 0, "target");
    // The tip is the end of a bar of 2 cm radius, so its centre line keeps 3 + 2 cm less what the round end adds.
    for (let step = 0; step <= 200; step++) {
      const { x, y, z } = played.frame("arm", "tip", step / 100).position;
      const gap: number = AutoMovieGeometryMath.hypot(Math.max(0, Math.abs(x) - 0.02), Math.max(0, y - 0.9), Math.max(0, Math.abs(z - 0.8) - 0.15));
      assert.ok(gap >= 0.029, `${gap} m at ${step / 100}`);
    }
  });

  test("only the joints that are named bring an end to its target", (): void => {
    const inPlane = reacherTip(0.5, { turn: 0, lift: 55, bend: -90 });
    const byPlayed = playActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionReach.bring({
        id: "planar", from: STAGE_START, end: tip, target: worldAt(inPlane), arrives: 0.8, stance: UNSTATED,
        by: [{ body: "arm", of: "lift" }, { body: "arm", of: "bend" }], approach: { pace: { type: "eased" } },
      })],
    });
    assertNear(byPlayed.value("arm", "turn", 0.8), 0, "excluded turn stays at rest", 0.05);
    assertNear(distanceOf(byPlayed.frame("arm", "tip", 0.8).position, inPlane), 0, "reaches with listed joints");
  });

  test("of two targets that exclude each other the one of the stronger rank is met", (): void => {
    const leftTarget = reacherTip(0.5, { turn: 25, lift: 50, bend: -90 });
    const rightTarget = reacherTip(0.5, { turn: -25, lift: 50, bend: -90 });
    const ranked = drawActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionReach.bring({ id: "weak", from: STAGE_START, end: tip, target: worldAt(leftTarget), arrives: 0.8, stays: 0.3, rank: 1200, stance: UNSTATED }),
        AutoMovieMotionReach.bring({ id: "strong", from: STAGE_START, end: tip, target: worldAt(rightTarget), arrives: 0.8, stays: 0.3, rank: 900, stance: UNSTATED }),
      ],
    });
    assertNear(distanceOf(ranked.played.frame("arm", "tip", 0.95).position, rightTarget), 0, "stronger rank wins");
  });

  test("only the joints that are named go through several targets", (): void => {
    const p1 = reacherTip(0.5, { turn: 0, lift: 55, bend: -90 });
    const p2 = reacherTip(0.5, { turn: 0, lift: 35, bend: -60 });
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionReach.through({
        id: "via", from: STAGE_START,
        targets: [
          {
            end: tip, target: worldAt(p1), arrives: 0.6, hold: { x: { type: "open" } },
            by: [{ body: "arm", of: "lift" }, { body: "arm", of: "bend" }], approach: { pace: { type: "eased" } }, rank: 950,
            stance: { ...UNSTATED, joints: [{ body: "arm", ramp: 0.5, pace: { type: "eased" }, keys: [{ before: 0, values: [{ of: "turn", value: 0 }] }] }] },
          },
          { end: tip, target: worldAt(p2), arrives: 0.6, by: [{ body: "arm", of: "lift" }, { body: "arm", of: "bend" }], stance: UNSTATED },
        ],
      })],
    });
    assertNear(played.value("arm", "turn", 1.2), 0, "by keeps turn at rest", 0.05);
    assertNear(distanceOf(played.frame("arm", "tip", 1.2).position, p2), 0, "arrives at second target");
  });

  test("a target of several that lies out of reach is told as missed", (): void => {
    const unreachable = drawActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionReach.through({
        id: "tooFar", from: STAGE_START,
        targets: [{ end: tip, target: worldAt({ x: 0, y: 0.8, z: 3 }), arrives: 0.8, stance: UNSTATED }],
      })],
    });
    assert.deepEqual(listMissed(unreachable.played), ["tooFar/way/arrives0"]);
  });

  test("only the joints that are named go to the place of every pass", (): void => {
    const p = reacherTip(0.5, { turn: 0, lift: 55, bend: -90 });
    const played = playActs({
      seconds: 2.2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionReach.repeat({
        id: "cycles", from: STAGE_START, period: { least: 1, most: 1 }, count: 2, touches: [],
        places: [{
          end: tip, target: worldAt(p), share: 0.5, until: 0.7, sets: null,
          hold: { x: { type: "open" } }, by: [{ body: "arm", of: "lift" }, { body: "arm", of: "bend" }],
          approach: { pace: { type: "eased" } }, rank: 950,
        }],
      })],
    });
    assertNear(played.value("arm", "turn", 0.6), 0, "repeat by keeps turn fixed", 0.05);
    assertNear(played.frame("arm", "tip", 0.6).position.z, p.z, "repeat meets place");
  });

  test("a place of a pass that lies out of reach is told as missed", (): void => {
    const bad = drawActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [AutoMovieMotionReach.repeat({
        id: "farCycle", from: STAGE_START, period: { least: 1, most: 1 }, count: 1, touches: [],
        places: [{ end: tip, target: worldAt({ x: 0, y: 0.8, z: 3 }), share: 0.5, sets: null }],
      })],
    });
    assert.deepEqual(listMissed(bad.played), ["farCycle/way/pass/place0"]);
  });

  test("only the joints that are named point an axis", (): void => {
    const played = playActs({
      seconds: 1.5, bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN }), placeBox({ id: "high", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: { x: 0, y: 1.8, z: 2 } })],
      statements: [AutoMovieMotionReach.look({
        id: "planarLook", from: STAGE_START, frame: tip, axis: { x: 0, y: 1, z: 0 }, toward: onPart("high", "middle"),
        within: 2, arrives: 0.6, lasts: 0.4, approach: { pace: { type: "eased" } }, by: [{ body: "arm", of: "lift" }, { body: "arm", of: "bend" }],
      })],
    });
    assertNear(played.value("arm", "turn", 0.8), 0, "look by excludes turn", 0.05);
  });

  test("of two marks that lie apart an axis points at the one of the stronger rank", (): void => {
    const ranked = drawActs({
      seconds: 1.5,
      bodies: [
        placeReacher({ id: "arm", length: 0.4, at: ORIGIN }),
        placeBox({ id: "leftBox", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: { x: 1.5, y: 1, z: 2 } }),
        placeBox({ id: "rightBox", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: { x: -1.5, y: 1, z: 2 } }),
      ],
      statements: [
        AutoMovieMotionReach.look({ id: "weak", from: STAGE_START, frame: tip, axis: { x: 0, y: 1, z: 0 }, toward: onPart("leftBox", "middle"), within: 2, arrives: 0.6, lasts: 0.4, rank: 1200 }),
        AutoMovieMotionReach.look({ id: "strong", from: STAGE_START, frame: tip, axis: { x: 0, y: 1, z: 0 }, toward: onPart("rightBox", "middle"), within: 2, arrives: 0.6, lasts: 0.4, rank: 900 }),
      ],
    });
    assert.ok(ranked.played.value("arm", "turn", 0.8) < -10, "stronger look rank turned toward rightBox");
  });

  test("what is named second goes around the first where it is the one that yields", (): void => {
    const played = playActs({
      seconds: 2.5,
      bodies: [
        placeBox({ id: "wall", half: { x: 0.02, y: 0.7, z: 0.15 }, mass: null, at: { x: 0, y: 0.2, z: 0.8 } }),
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN, values: { turn: -40, lift: 20, bend: -40 } }),
      ],
      statements: [
        AutoMovieMotionReach.apart({
          id: "clearB", from: STAGE_START, a: { bodies: ["wall"] }, b: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, margin: 0.03, yields: "b", lasts: null,
        }),
        AutoMovieMotionReach.bring({ id: "goes", from: STAGE_START, end: tip, target: worldAt(reacherTip(0.5, { turn: 40, lift: 20, bend: -40 })), arrives: 2, stance: UNSTATED }),
      ],
    });
    assertNear(distanceOf(played.frame("arm", "tip", 2).position, reacherTip(0.5, { turn: 40, lift: 20, bend: -40 })), 0, "yields: b reaches target");
  });

  test("a target inside of a body from which the arm keeps apart is told as missed", (): void => {
    const impossible = drawActs({
      seconds: 1.5,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeBox({ id: "wall", half: { x: 0.15, y: 0.3, z: 0.15 }, mass: null, at: { x: 0, y: 0.7, z: 0.65 } }),
      ],
      statements: [
        AutoMovieMotionReach.apart({ id: "stuck", from: STAGE_START, a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["wall"] }, margin: 0.05, yields: "a", lasts: null }),
        AutoMovieMotionReach.bring({ id: "inWall", from: STAGE_START, end: tip, target: worldAt({ x: 0, y: 0.7, z: 0.65 }), arrives: 0.8, stance: UNSTATED }),
      ],
    });
    // The margin is kept, so the target is what is given up.
    assert.deepEqual(listMissed(impossible.played), ["inWall/way/arrives"]);
  });
});
