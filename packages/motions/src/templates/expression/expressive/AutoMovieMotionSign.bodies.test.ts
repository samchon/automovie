import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SIGNS } from "../../../internal/sign/SIGNS";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { gazeMiss } from "../../../internal/test/staging/gazeMiss";
import { placeGesturer } from "../../../internal/test/staging/placeGesturer";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionSign } from "./AutoMovieMotionSign";

useStageCompiler();

const BODIES = [{ ...placeGesturer("a"), fixed: true }];
const START = { from: STAGE_START, body: "a" } as const;

describe("Signs that a body with hands and a head gives", (): void => {
  test.each(["give", "phrase"] as const)("a %s keeps the same head and neck curves together and apart until the shared return", (kind) => {
    const times = { arrives: 0.25, passes: 2, cycle: 0.5, keep: 1, overlap: 0, lasts: 0.25, back: { ...STAGE_START, offset: 2 } } as const;
    const play = (joint: "head" | "neck" | "both") => {
      const near: Record<string, number> = {};
      const far: Record<string, number> = {};
      if (joint !== "head") near["neck.flexion"] = 4;
      if (joint !== "neck") {
        near["head.flexion"] = 3;
        far["head.flexion"] = 9;
      }
      const sign = {
        near: { bends: near }, far: { bends: far },
        times: { arrives: times.arrives, lasts: times.lasts },
      };
      const start = { ...START, id: "nods", side: "right" } as const;
      const statement = kind === "give"
        ? AutoMovieMotionSign.give({ ...start, sign, times })
        : AutoMovieMotionSign.phrase({ ...start, signs: [{ sign, times }] });
      return playActs({ seconds: 2.25, bodies: BODIES, statements: [statement] });
    };
    const both = play("both");
    const suffix = kind === "give" ? "" : "0";
    const beats = ["nods/shown" + suffix, "nods/leaves" + suffix, "nods/end"];
    assertActJoins(both, "a", [null, "head"], beats);
    assert.deepEqual(beats.map((name) => both.second(name)), [0.25, 1.5, 2]);
    for (const joint of ["head", "neck"] as const) {
      const separate = play(joint);
      for (let tick = 1; tick <= 16; tick++) {
        const second = tick / 8;
        for (const side of ["left", "right"] as const) {
          const read = (played: typeof both, at: number) => played.value("a", joint, at, "flexion", side);
          const angle = read(both, second);
          assertNear(angle, read(separate, second), joint + " at " + second, 1e-6);
          if (tick >= 2 && tick <= 10 && tick % 2 === 0) {
            assertNear(angle, joint === "neck" ? 4 : tick % 4 === 0 ? 9 : 3, joint + " at the reversal", 0.5);
            const dt = side === "left" ? -1e-6 : 1e-6;
            assertNear((read(both, second + dt) - angle) / dt, 0, joint + " rests at " + second + " from the " + side, 0.5);
          }
          if (tick === 16) assertNear(angle, 0, joint + " returns on the cue", 0.5);
        }
      }
    }
  });

  test.each([8, 16])("a counted phrase holds the first hand and decays the second nod after its own returns, %i passes", (passes) => {
    const times = { arrives: 0.25, passes, cycle: 0.5, ends: "far", lasts: 0.25, back: 0.25, keep: 1, overlap: 0.2 } as const;
    const second = 1 + passes * 0.5;
    const end = 1.75 + passes;
    const neck = passes === 8 ? 3 : 5;
    const played = playActs({
      seconds: end, bodies: BODIES,
      statements: [AutoMovieMotionSign.phrase({
        ...START, id: "counts", side: "right",
        signs: [
          { sign: {
            near: { bends: { "neck.flexion": neck }, lead: { fingers: { Index: [10, 20, 30] } } },
            far: { bends: { "head.flexion": 7 } }, times,
          }, times },
          { sign: {
            near: { bends: { "head.flexion": 6 } },
            far: { bends: { "head.flexion": -4 }, other: { fingers: { Middle: [40, 50, 60] } } }, times,
          }, times: { ...times, keep: 0.75 } },
        ],
      })],
    });
    assertNear(played.second("counts/shown1"), second, "second arrival");
    assertNear(played.second("counts/end"), end, "last return");
    const check = (joint: string, at: number, degrees: number) => {
      for (const side of ["left", "right"] as const)
        assertNear(played.value("a", joint, at, "flexion", side), degrees, `${joint} on the ${side} of ${at}`, 0.5);
    };
    for (let visit = 0; visit <= 2 * passes + 1; visit++) {
      const offset = visit / 4;
      check("neck", 0.25 + offset, neck);
      check("rightIndexProximal", 0.25 + offset, 10);
      check("head", 0.25 + offset, visit % 2 === 0 ? 0 : 7);
      if (visit < 2 * passes + 1) check("head", 0.375 + offset, 3.5);
      check("neck", second + offset, 0);
      check("head", second + offset, (visit % 2 === 0 ? 6 : -4) * AutoMovieGeometryMath.pow(0.75, Math.floor(visit / 2)));
      if (visit > 0) check("leftMiddleProximal", second + offset, 40);
    }
    check("head", second - 0.25, 7);
    check("head", end - 0.25, -4 * AutoMovieGeometryMath.pow(0.75, passes));
    check("head", end, 0);
  });

  test("both thumbs come up at the seconds that are asked for", (): void => {
    const began = { ...STAGE_START, offset: 0.1 };
    const target = { x: 0.5, y: 1.5, z: 2 };
    const played = playActs({
      seconds: 1.5, bodies: BODIES,
      statements: [AutoMovieMotionSign.give({
        ...START, id: "thumbs", from: began, stood: began, side: "right", both: true, sign: "thumbUp", toward: worldAt(target), face: { mouthSmileLeft: 0.4 },
        times: { passes: 0, cycle: 0.5, keep: 1, overlap: 0, ...SIGNS.thumbUp.times, arrives: 0.4, lasts: 0.5, back: 0.4 },
      })],
    });
    for (const [moment, second] of Object.entries({ shown: 0.5, leaves: 1, end: 1.4 })) assertNear(played.second(`thumbs/${moment}`), second, moment);
    for (const side of ["left", "right"] as const) {
      const [stood, shown] = [0, 0.75].map((second) => played.frame("a", `${side}Palm`, second).position.y) as [number, number];
      assert.ok(shown > stood + 0.15, `the ${side} hand rises from ${stood} to ${shown}`);
      assertNear(distanceOf(played.frame("a", `${side}Palm`, 1.4).position, played.frame("a", `${side}Palm`, 0).position), 0, `the ${side} hand is home`, 0.003);
    }
    assertActJoins(played, "a", ["leftPalm", "rightPalm"], ["begin", "shown", "leaves", "end"].map((name) => `thumbs/${name}`));
    for (const eye of ["leftEye", "rightEye"]) {
      assert.ok(gazeMiss(played, "a", eye, target, 0) > 10, `${eye} looks elsewhere at first`);
      for (const second of [0.5, 0.75, 1]) assert.ok(gazeMiss(played, "a", eye, target, second) <= 1.5, `${eye} is on the one it is for at ${second} s`);
    }
    // The face that is asked for replaces the one of the sign, and goes with it.
    for (const [second, weight] of [[0.1, 0], [0.5, 0.4], [1, 0.4], [1.4, 0]] as const) assertNear(played.value("a", "mouthSmileLeft", second), weight, `the mouth at ${second} s`, 1e-6);
    assertNear(played.value("a", "mouthSmileRight", 0.75), 0, "nobody asked for the other corner", 1e-6);
  });

  test("the signs of a phrase come one after the other, a nod among them moves no hand, and the hand goes home", (): void => {
    const lifted = (up: number) => ({
      near: { lead: { at: { from: "chest", surface: "Palm" as const, out: 0.3, up, ahead: 0.5, fingers: { x: 0, y: 1, z: 0.2 }, palm: { x: 0, y: 0, z: 1 } } } }, times: { arrives: 0, lasts: 0 },
    });
    const nod = { near: { bends: { "head.flexion": 0 } }, far: { bends: { "head.flexion": 15 } }, times: { arrives: 0, lasts: 0 } };
    const once = { passes: 0, cycle: 0.4, keep: 1, overlap: 0, lasts: 0.3 } as const;
    const played = playActs({
      seconds: 3, bodies: BODIES,
      statements: [AutoMovieMotionSign.phrase({
        ...START, id: "says", side: "right",
        signs: [
          { sign: lifted(0), times: { ...once, arrives: 0.5, back: null } },
          { sign: nod, times: { ...once, passes: 1, arrives: 0.3, lasts: 0.1, back: null } },
          { sign: lifted(0.4), times: { ...once, arrives: 0.5, back: 0.5 } },
        ],
      })],
    });
    const moments = { shown0: 0.5, leaves0: 0.8, shown1: 1.1, leaves1: 1.6, shown2: 2.1, leaves2: 2.4, end: 2.9 };
    for (const [moment, second] of Object.entries(moments)) assertNear(played.second(`says/${moment}`), second, moment);
    assertActJoins(played, "a", [null, "head", "rightPalm"], Object.keys(moments).map((name) => `says/${name}`));
    for (const [second, degrees] of [[0.8, 0], [1.1, 0], [1.3, 15], [1.5, 0], [2.4, 0]] as const) assertNear(played.value("a", "head", second, "flexion"), degrees, `the head at ${second} s`, 0.5);
    const palm = (second: number) => played.frame("a", "rightPalm", second).position;
    const [stood, low, stays, high, home] = [0, 0.5, 0.8, 2.1, 2.9].map(palm) as [ReturnType<typeof palm>, ReturnType<typeof palm>, ReturnType<typeof palm>, ReturnType<typeof palm>, ReturnType<typeof palm>];
    assert.ok(low.y > stood.y + 0.1 && low.z > stood.z + 0.1, `the hand comes up from ${JSON.stringify(stood)} to ${JSON.stringify(low)}`);
    assertNear(distanceOf(low, stays), 0, "the hand rests through the first sign", 0.003);
    assert.ok(high.y > low.y + 0.1, `the last sign is higher than ${low.y}: ${high.y}`);
    assertNear(distanceOf(home, stood), 0, "the hand is home", 0.003);
    // A hand that starts and stops at rest goes at most 15/8 of its mean speed, and an arc about the shoulder is at most half a circle over its chord. A leap between two signs is faster.
    for (const [from, to] of [[0, 0.5], [0.8, 1.6], [1.6, 2.1], [2.4, 2.9]] as const) {
      const count = Math.round((to - from) * 100);
      const way = Array.from({ length: count + 1 }, (_, index) => palm(from + index / 100));
      const steps = way.slice(1).map((place, index) => distanceOf(place, way[index]!));
      const most = (15 / 8) * (Math.PI / 2) * distanceOf(way[0]!, way.at(-1)!) / count + 0.001;
      assert.ok(Math.max(...steps) < most, `from ${from} s to ${to} s a step is at most ${most} m: ${steps.map((step) => step.toFixed(4)).join(" ")}`);
    }
  });

  test.each(["index", "palm", "gun", "thumb"] as const)("the hand comes up to point with the %s and goes back", (by): void => {
    const mark = { x: 0.4, y: 1.4, z: 2 };
    const point = AutoMovieMotionSign.point({
      ...START, id: "points", side: "right", toward: worldAt(mark), arrives: 0.4, lasts: 0.4, back: 0.4,
      within: { aim: 4 }, ...(by === "palm" ? { with: by, palmUp: { shift: { x: 0, y: 1, z: 0 }, within: 45 } } : { with: by }),
    });
    // The declaration bounds the requested angle. Each measured goal inherits
    // the staging's separate half-degree error in the played pose.
    for (const [i, most] of (by === "palm" ? [4, 45] : [4]).entries()) {
      const { aim } = findStatement(point, `way/aims${i}/way/points`, "goal");
      assert.ok(aim.type === "measure" && aim.measure.type === "angle");
      assert.deepEqual(aim.within, { least: 0, most });
      assert.equal(aim.tolerance, undefined);
    }
    const error = 0.5;
    const played = playActs({
      seconds: 1.3, bodies: BODIES, statements: [point],
      onStaging: ({ tolerance }) => assert.equal(tolerance.angle, error),
    });
    for (const [moment, second] of Object.entries({ stroke0: 0.4, left0: 0.8, end: 1.2 })) assertNear(played.second(`points/${moment}`), second, moment);
    for (const second of [0.4, 0.6, 0.8]) {
      const aim = by === "palm"
        ? gazeMiss(played, "a", "rightPalm", mark, second)
        : gazeMiss(played, "a", by === "thumb" ? "rightThumbTip" : "rightIndexTip", mark, second, "y");
      assert.ok(aim <= 4 + error, `${by} misses by ${aim} degrees at ${second}`);
      if (by === "palm") {
        const palm = played.frame("a", "rightPalm", second).position;
        const tilt = gazeMiss(played, "a", "rightPalm", { ...palm, y: palm.y + 1 }, second, "y");
        assert.ok(tilt <= 45 + error, `palm tilts ${tilt} degrees at ${second}`);
      }
    }
    const [stood, pointed] = [0, 0.6].map((second) => played.frame("a", "rightPalm", second).position.y) as [number, number];
    if (!(pointed > stood + 0.1)) {
      const rig = played.motion.bodies.find(({ id }) => id === "a")!.rig;
      const joints = rig.coordinates.filter(({ of }) => of.startsWith("right")).flatMap(({ of, axis }) => {
        const values = [0, 0.4, 0.6, 0.8].map((second) => played.value("a", of, second, axis));
        return values.every((value) => value === values[0]) ? [] : [{ of, axis, values }];
      });
      assert.fail(JSON.stringify({ by, stood, pointed, joints }));
    }
    assertNear(distanceOf(played.frame("a", "rightPalm", 1.2).position, played.frame("a", "rightPalm", 0).position), 0, "the hand is home", 0.003);
    assertActJoins(played, "a", ["rightPalm"], ["stroke0", "left0", "end"].map((name) => `points/${name}`));
  });

  test("the palms stand as far apart as the size that is shown, and then as the next one", (): void => {
    const played = playActs({
      seconds: 1.9, bodies: BODIES,
      statements: [AutoMovieMotionSign.size({
        ...START, id: "measures", metres: 0.25, to: { metres: 0.45, arrives: 0.5 }, fingers: "flat", place: { up: 0.1, ahead: 0.45 }, arrives: 0.5, lasts: 0.4, back: 0.4,
      })],
    });
    for (const [moment, second] of Object.entries({ stroke0: 0.5, left0: 0.5, stroke1: 1, left1: 1.4, end: 1.8 })) assertNear(played.second(`measures/${moment}`), second, moment);
    for (const [second, metres] of [[0.5, 0.25], [1.2, 0.45]] as const) {
      const [left, right] = ["leftPalm", "rightPalm"].map((palm) => played.frame("a", palm, second).position) as [ReturnType<typeof worldAt>["by"]["position"], ReturnType<typeof worldAt>["by"]["position"]];
      assertNear(distanceOf(left, right), metres, `metres between the palms at ${second} s`, 0.03);
    }
    for (const palm of ["leftPalm", "rightPalm"]) assertNear(distanceOf(played.frame("a", palm, 1.8).position, played.frame("a", palm, 0).position), 0, `${palm} is home`, 0.003);
    assertActJoins(played, "a", ["leftPalm", "rightPalm"], ["left0", "stroke0", "stroke1", "left1", "end"].map((name) => `measures/${name}`));
  });
});
