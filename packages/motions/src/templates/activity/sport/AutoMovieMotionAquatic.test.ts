import type { IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieStagingBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { compileActs } from "../../../internal/test/staging/compileActs";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { rateAt } from "../../../internal/test/staging/rateAt";
import { AutoMovieMotionAquatic } from "./AutoMovieMotionAquatic";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const { KICK, SCULL } = AutoMovieMotionAquatic;
const LIMBS = [["left", KICK], ["right", KICK], ["leftArm", SCULL], ["rightArm", SCULL]] as const;
const LEVEL = { x: 0, y: 0, z: 0, w: 1 };

/** A held trunk of a stature on which every coordinate of the limbs is a hinge of its own. */
function placeSwimmer(stature: number): IAutoMovieStagingBody {
  const names: readonly string[] = LIMBS.flatMap(([limb, joints]) => Object.keys(joints).map((joint) => `${limb}-${joint}`));
  return {
    id: "swimmer", fixed: true,
    start: { in: { type: "world" }, place: { position: ORIGIN, rotation: LEVEL }, values: names.map((of) => ({ of, value: 0 })) },
    rig: {
      type: "rig", id: "swimmer",
      links: [
        { id: "trunk", mass: null, solids: [] },
        ...names.map((name): IAutoMovieRigLink => ({ id: `${name}Link`, solids: [], mass: { mass: 1, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN } })),
      ],
      joints: names.map((name): IAutoMovieRigJoint => ({
        id: name, parent: "trunk", child: `${name}Link`, frame: { position: ORIGIN, rotation: LEVEL },
        motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -170, most: 170 }, rest: 0 }] },
      })),
      sites: ([["soles", 0], ["crown", stature]] as const).map(([id, y]) => ({
        id, surface: { type: "point" as const }, on: { type: "link" as const, id: "trunk", frame: { position: { x: 0, y, z: 0 }, rotation: LEVEL } },
      })),
    },
  };
}

function tread(stature: number, period: number = 0.52, sign: 1 | -1 = 1) {
  const limb = (id: string, phase: number, curves: AutoMovieMotionAquatic.IKick | AutoMovieMotionAquatic.IScull): AutoMovieMotionAquatic.ITreadWater.ILimb => {
    const [first, ...others] = Object.entries(curves).map(([name, curve]: [string, AutoMovieMotionAquatic.ICurve]) => ({ of: `${id}-${name}`, sign, curve }));
    assert.ok(first);
    return { id, phase, joints: [first, ...others] };
  };
  return playActs({
    seconds: 4, bodies: [placeSwimmer(stature)],
    statements: [AutoMovieMotionAquatic.treadWater({
      id: "treads", from: STAGE_START, body: "swimmer", cycles: 5, ramp: 0.3,
      stays: { frame: onPart("swimmer", "crown"), in: { type: "world" }, place: { x: 0, y: stature, z: 0 }, spread: { distance: 0.01, angle: 5 } },
      period,
      limbs: [limb("left", 0, KICK), limb("right", 0.5, KICK), limb("leftArm", 0, SCULL), limb("rightArm", 0, SCULL)],
    })],
  });
}

describe("A body that swims", (): void => {
  test("its strokes come in every pass while it goes its way", (): void => {
    const turn = (share: number, value: number) => ({ share, values: [{ of: "turn", value }] as const });
    const played = playActs({
      seconds: 2.5,
      bodies: [placeReacher({ id: "arm", length: 0.3, at: { x: 2, y: 0, z: 0 } }), placeBox({ id: "trunk", half: { x: 0.2, y: 0.1, z: 0.5 }, mass: 30, at: { x: 0, y: 1, z: 0 } })],
      statements: [AutoMovieMotionAquatic.swim({
        id: "swims", from: STAGE_START,
        strokes: { period: { least: 1, most: 1 }, count: 2, parts: [{ id: "arm", phase: 0, overlap: 0, positions: [], contacts: [], joints: [{ body: "arm", pace: { type: "keyed" }, keys: [turn(0, 0), turn(0.5, 40), turn(1, 0)] }] }] },
        carrier: {
          pace: { type: "even", ramp: 0.2 },
          course: { type: "points", frame: onPart("trunk"), in: { type: "world" }, points: [{ place: { x: 0, y: 1, z: 2 } }], attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } } },
        },
      })],
    });
    assertNear(played.second("swims/end"), 2, "end");
    for (const pass of [0, 1]) assertNear(played.value("arm", "turn", pass + 0.5), 40, `stroke of pass ${pass}`, 0.1);
    assertNear(played.frame("trunk", null, 2).position.z, 2, "way");
  });

  test("swim plays parts with positions and contacts and observes their moments", (): void => {
    const place = { x: 0, y: 0.6, z: 0.65 };
    const table = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { ...place, y: 0.3 } });
    const played = playActs({
      seconds: 2.5,
      bodies: [
        table,
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeReacher({ id: "other", length: 0.3, at: { x: 3, y: 0, z: 0 } }),
        placeBox({ id: "trunk", half: { x: 0.2, y: 0.1, z: 0.5 }, mass: 30, at: { x: -2, y: 1, z: 0 } }),
      ],
      statements: [AutoMovieMotionAquatic.swim({
        id: "swims", from: STAGE_START,
        strokes: {
          period: { least: 1, most: 1 }, count: 2,
          parts: [
            {
              id: "catch", phase: 0, overlap: 0, positions: [], joints: [],
              contacts: [{
                a: onPart("table", "top"), b: onPart("arm", "tip"), from: 0.4, to: 0.6, sets: 1,
                begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 },
                hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
              }],
            },
            {
              id: "reach", phase: 0, overlap: 0, contacts: [], joints: [],
              positions: [{ name: "pull", share: 0.5, root: null, named: [], bends: [{ coordinate: { body: "other", of: "bend" }, value: -35 }] }],
            },
          ],
        },
        carrier: {
          pace: { type: "even", ramp: 0.2 },
          course: { type: "points", frame: onPart("trunk"), in: { type: "world" }, points: [{ place: { x: -2, y: 1, z: 1.5 } }], attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } } },
        },
      })],
    });
    assertNear(played.second("swims/way/strokes/way/pull0"), 0.5, "pull0 moment");
    assertNear(played.second("swims/way/strokes/way/pull1"), 1.5, "pull1 moment");
    for (const pass of [0, 1]) {
      assertNear(distanceOf(played.frame("arm", "tip", pass + 0.5).position, place), 0, `contact in pass ${pass}`);
      assertNear(played.value("other", "bend", pass + 0.5), -35, `position bend in pass ${pass}`, 0.6);
    }
  });
});

describe("A body that treads water", (): void => {
  test.each([8, 16])("a joint without sines has no wave and holds its mean through one pass over %i cycles", (cycles) => {
    for (const period of [0.5, 0.75, 0.5]) {
      const act = AutoMovieMotionAquatic.treadWater({
        id: "treads", from: STAGE_START, body: "swimmer", cycles, ramp: 0.3, period,
        stays: { frame: onPart("swimmer"), in: { type: "world" }, place: ORIGIN, spread: { distance: 0.01, angle: 5 } },
        limbs: [{ id: "leg", phase: 0, joints: [{ of: "left-kneeFlexion", sign: -1, curve: { mean: 22, sines: [] } }] }],
      });
      const second = secondsOf(act);
      for (const name of ["begin", "way/holds/begin"]) assert.equal(second(name), 0);
      for (const name of ["end", "way/holds/end"]) assert.equal(second(name), cycles * period);
      const holds = findStatement(act, "way/holds", "group");
      assert.deepEqual(holds.statements.map(({ id }) => id), ["begin", "end", "way"]);
      const pass = findStatement(act, "way/holds/way/pass", "cycle");
      assert.deepEqual(pass.until, { type: "passes", count: 1 });
      assert.deepEqual([pass.period.least, pass.period.most].map(numberOf), [cycles * period, cycles * period]);
      assert.equal(pass.members.length, 1);
      const [means, ...others] = pass.members[0]!.statements;
      assert.ok(means?.type === "base" && others.length === 0);
      assert.equal(means.body, "swimmer");
      assert.equal(means.ramp, 0.3);
      assert.deepEqual(means.keys.map(({ at, values }) => {
        assert.ok(at.type === "edge" && at.statement === "@Posture/pass");
        return [at.side, values.map(({ of, value }) => [of, numberOf(value)])];
      }), [["begin", [["left-kneeFlexion", -22]]], ["end", [["left-kneeFlexion", -22]]]]);
      assert.deepEqual(findStatement(act, "way", "group").statements.map(({ id }) => id), ["holds", "stays"]);
    }
  });

  test("a drawn mean is one value at both edges of the pass that holds it", () => {
    const mean = { type: "drawn", law: "even", per: "occurrence", mean: 22, deviation: 3 } as const;
    const act = AutoMovieMotionAquatic.treadWater({
      id: "treads", from: STAGE_START, body: "swimmer", cycles: 8, ramp: 0.3, period: 0.5,
      stays: { frame: onPart("swimmer"), in: { type: "world" }, place: ORIGIN, spread: { distance: 0.01, angle: 5 } },
      limbs: [{ id: "leg", phase: 0, joints: [
        { of: "left-kneeFlexion", sign: 1, curve: { mean, sines: [] } }, { of: "right-kneeFlexion", sign: -1, curve: { mean, sines: [] } },
      ] }],
    });
    const [means] = findStatement(act, "way/holds/way/pass", "cycle").members[0]!.statements;
    assert.ok(means?.type === "base");
    const [first, last] = means.keys.map(({ values }) => values);
    assert.deepEqual(first, last);
    // Each joint draws for itself, and its own name gives both keys the same draw.
    const names = first!.map(({ value }) => {
      const read = typeof value === "object" && value.type === "sum" ? value.terms[0]!.value : value;
      assert.ok(typeof read === "object" && read.type === "shared");
      assert.deepEqual(read.number, mean);
      return read.id;
    });
    assert.equal(new Set(names).size, 2);
  });

  test("a drawn tread clock holds one mean between both named edges", () => {
    const played = playActs({
      seconds: 5, bodies: [placeSwimmer(1.52)],
      statements: [AutoMovieMotionAquatic.treadWater({
        id: "treads", from: STAGE_START, body: "swimmer", cycles: 8, ramp: 0.25,
        period: { type: "drawn", law: "even", key: "kick", per: "body", seed: 17, mean: 0.5, deviation: 0.05 },
        stays: { frame: onPart("swimmer"), in: { type: "world" }, place: ORIGIN, spread: { distance: 0.01, angle: 5 } },
        limbs: [{ id: "leg", phase: 0, joints: [{ of: "left-kneeFlexion", sign: -1, curve: { mean: 22, sines: [] } }] }],
      })],
    });
    const end = played.second("treads/end");
    assert.ok(end >= 3.6 && end <= 4.4);
    assert.equal(played.second("treads/way/holds/begin"), played.second("treads/begin"));
    assert.equal(played.second("treads/way/holds/end"), end);
    for (const t of [0.25, end / 2, end - 0.25]) assertNear(played.value("swimmer", "left-kneeFlexion", t), -22, "held mean", 0.5);
  });

  test("the cycle retimes directly with authored periods and rejects gravity-derived pendulum timing", (): void => {
    assertNear(tread(1.52, 0.52).second("treads/end"), 5 * 0.52, "measured period", 0.002);
    assertNear(tread(0.38, 0.26).second("treads/end"), 5 * 0.26, "faster authored period", 0.002);
    assertNear(tread(1.95, 0.589).second("treads/end"), 5 * 0.589, "slower authored period", 0.003);
    const rejected = compileActs({
      seconds: 4, bodies: [placeSwimmer(1.52)],
      statements: [AutoMovieMotionAquatic.treadWater({
        id: "treads", from: STAGE_START, body: "swimmer", cycles: 5, ramp: 0.3,
        stays: { frame: onPart("swimmer", "crown"), in: { type: "world" }, place: { x: 0, y: 1.52, z: 0 }, spread: { distance: 0.01, angle: 5 } },
        period: { type: "pendulum", as: "time", length: { type: "length", from: onPart("swimmer", "soles"), to: onPart("swimmer", "crown"), share: 1 }, share: AutoMovieMotionAquatic.CYCLE },
        limbs: [{ id: "left", phase: 0, joints: [{ of: "left-kneeFlexion", sign: 1, curve: KICK.kneeFlexion }] }],
      })],
    });
    assert.equal(rejected.success, false);
    assert.ok(rejected.errors.some(({ kind, reason }) => kind === "unsupported" && reason.includes("pendulum")));
  });

  test("the knees bend in opposite phases and both hands scull together", (): void => {
    const played = tread(1.52);
    // Oliveira, Figure 5.1: a knee is straightest near 38 and most bent near 138 degrees.
    for (const [share, left, right] of [[0, 38.9, 137.8], [0.5, 137.8, 38.9]] as const) {
      const second: number = 0.52 * (2 + share);
      assertNear(played.value("swimmer", "left-kneeFlexion", second), left, `left knee at ${share}`, 1.5);
      assertNear(played.value("swimmer", "right-kneeFlexion", second), right, `right knee at ${share}`, 1.5);
      // Gomes et al.: 65 degrees at the outer turn, 103 at the inner one.
      for (const arm of ["leftArm", "rightArm"]) assertNear(played.value("swimmer", `${arm}-elbowFlexion`, second), share === 0 ? 65 : 103, `${arm} at ${share}`, 0.5);
    }
  });

  test("a rig whose coordinates grow the other way is mirrored in its values", (): void => {
    const [plain, turned] = [tread(1.52, 0.52, 1), tread(1.52, 0.52, -1)];
    for (const joint of ["left-kneeFlexion", "right-hipTwist", "leftArm-shoulderAbduction"])
      assertNear(turned.value("swimmer", joint, 1.17), -plain.value("swimmer", joint, 1.17), joint, 0.5);
  });

  test("treadWater keeps the stays frame in place and grows smoothly over ramp", (): void => {
    const played = tread(1.52);
    for (const second of [0, 0.5, 1.3, 2.2]) {
      assertNear(distanceOf(played.frame("swimmer", "crown", second).position, { x: 0, y: 1.52, z: 0 }), 0, `crown stays at ${second}`, 0.015);
    }
    // Over ramp (0..0.3 s), shoulderAbduction ramps smoothly from rest 0 toward its steady mean 25 deg.
    const start = played.value("swimmer", "leftArm-shoulderAbduction", 0);
    const mid = played.value("swimmer", "leftArm-shoulderAbduction", 0.15);
    const steady = played.value("swimmer", "leftArm-shoulderAbduction", 0.5);
    assertNear(start, 0, "starts at rest", 0.5);
    assert.ok(mid > start + 2 && mid < steady - 2, `ramp grows between start (${start}), mid (${mid}), steady (${steady})`);
    assertNear(steady, 25, "reaches steady mean after ramp", 1);
    // The waves are whole at 0.3 s, and no joint jumps or changes its speed at once there.
    for (const joint of ["left-kneeFlexion", "right-kneeFlexion", "left-hipTwist", "leftArm-shoulderAbduction", "rightArm-shoulderAbduction"]) {
      const [before, behind] = (["left", "right"] as const).map((side) => [played.value("swimmer", joint, 0.3, undefined, side), rateAt(played, "swimmer", joint, 0.3, side)]);
      assertNear(before![0]!, behind![0]!, `${joint} as the waves are whole`, 1e-6);
      assertNear(before![1]!, behind![1]!, `rate of ${joint} as the waves are whole`, 0.5);
    }
  });
});
