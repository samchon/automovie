import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertMissed } from "../../internal/test/staging/assertMissed";
import { assertNear } from "../../internal/test/staging/assertNear";
import { drawActs } from "../../internal/test/staging/drawActs";
import { excavatorPose } from "../../internal/test/staging/excavatorPose";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { placeWalker } from "../../internal/test/staging/placeWalker";
import { playActs } from "../../internal/test/staging/playActs";
import { AutoMovieMotionPosture } from "./AutoMovieMotionPosture";
import { AutoMovieMotionSignal } from "./AutoMovieMotionSignal";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

/** Degrees by which a joint may miss its value: the tolerance of the staging. */
const ANGLE: number = 0.51;

/** The weaker act yields by the whole way between both values, and nothing else is wrong. */
const assertYields = ({ errors }: Pick<ReturnType<typeof drawActs>, "errors">, degrees: number): void => {
  assert.deepEqual(errors.map(({ kind }) => kind), ["missed"], JSON.stringify(errors.map(({ reason }) => reason)));
  const missed = /^The keys low\/way\/signal0 is missed by (\S+) deg\..*Against it stands the statement high\/way\/signal0\.$/.exec(errors[0]!.reason);
  assertNear(Number(missed?.[1]), degrees, errors[0]!.reason, ANGLE);
};

describe("Coordinates that follow a signal", (): void => {
  test("a spoken shape ramps its addition without retiming its owned coordinate", () => {
    const cue = {
      id: "speaks", from: STAGE_START, body: "arm", change: 0.25,
      shapes: { open: [{ of: "turn", value: 20 }, { of: "lift", value: 10 }] },
      owns: [{ of: "turn", value: 0 }],
      cues: [{ shape: "open", begin: 0.25, end: 2.75 }],
    } as const;
    for (const ramp of [0, 1, 0]) {
      const spoken = AutoMovieMotionSignal.speak({ ...cue, ramp });
      const played = playActs({
        seconds: 3.5, bodies: [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
        statements: [spoken],
      });
      const end = played.second("speaks/end");
      for (const second of [0.5, end - 0.5]) {
        assertNear(played.value("arm", "turn", second), 20, "owned shape", ANGLE);
        assertNear(played.value("arm", "lift", second), ramp === 0 ? 50 : 45, "addition at either end", ANGLE);
      }
      assertNear(played.value("arm", "lift", 1.5), 50, "full addition", ANGLE);
      assert.equal(spoken.tracks?.ramp, ramp);
    }
  });

  test("a cue and a measured signal drive separate axes of one joint", () => {
    const played = playActs({
      seconds: 2, gravity: 0,
      bodies: [{ ...placeWalker({ id: "walker", legs: 1, height: 0.52, speed: 0 }), fixed: true }],
      statements: [
        AutoMovieMotionSignal.speak({
          id: "opens", body: "walker", from: STAGE_START, change: 0.2, ramp: 0,
          owns: [{ of: "hip0", axis: "spread", value: 4 }],
          shapes: { open: [{ of: "hip0", axis: "spread", value: 12 }] },
          cues: [{ shape: "open", begin: 0.4, end: 1.2 }],
        }),
        AutoMovieMotionSignal.measure({
          id: "swings", body: "walker", from: STAGE_START, ramp: 0,
          samples: [{ second: 0, number: 0 }, { second: 1.6, number: 2 }],
          reads: [{ of: "hip0", axis: "swing", owned: true,
            rows: [{ number: 0, value: -30 }, { number: 1, value: -10 }, { number: 2, value: 5 }] }],
        }),
      ],
    });
    assertNear(played.value("walker", "hip0", 0.8, "spread"), 16, "owned axis with the cue", 0.5);
    assertNear(played.value("walker", "hip0", 0.8, "swing"), -10, "middle table row", 0.5);
    assertNear(played.value("walker", "hip0", 1.6, "spread"), 4, "owned axis after the cue", 0.5);
    assertNear(played.value("walker", "hip0", 1.6, "swing"), 5, "last table row", 0.5);
  });

  test("declaring the tracks leaves table crossings and interval values to the compiler", (): void => {
    let samples: number = 0;
    let changes: number = 0;
    const measured: IAutoMovieStagingGroup = AutoMovieMotionSignal.measure({
      id: "level", from: STAGE_START, body: "meter", ramp: 0,
      samples: [{ second: 0, get number(): number { ++samples; return 0; } }, { second: 1, number: 2 }],
      reads: [{ of: "needle", owned: true, rows: [{ number: 0, value: 10 }, { number: 1, value: 20 }] }],
    });
    const shown: IAutoMovieStagingGroup = AutoMovieMotionSignal.speak({
      id: "state", from: STAGE_START, body: "hinge", change: 0.2, ramp: 0,
      shapes: { high: [{ of: "angle", get value(): number { ++changes; return 20; } }] },
      owns: [], cues: [{ shape: "high", begin: 0.1, end: 0.6 }],
    });
    assert.deepEqual([samples, changes], [0, 0]);
    JSON.stringify([measured, shown]);
    assert.deepEqual([samples, changes], [1, 1]);
  });

  test("shapes come at their times, are held, shared and left for a pause", (): void => {
    const played = playActs({
      seconds: 3,
      bodies: [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionSignal.speak({
          id: "speaks",
          from: STAGE_START,
          body: "arm",
          shapes: {
            open: [{ of: "bend", value: 30 }, { of: "lift", value: 10 }],
            shut: [{ of: "bend", value: -10 }],
          },
          owns: [{ of: "bend", value: -80 }],
          cues: [
            { shape: "open", begin: 0.5, end: 0.7 },
            { shape: "shut", begin: 0.7, end: 1.5 },
            { shape: "open", begin: 2, end: 2.1, share: 0.5 },
          ],
          change: 0.2, ramp: 0,
        }),
      ],
    });
    assertNear(played.second("speaks/end"), 2.2, "end");
    for (const [second, bend, lift] of [
      [0.4, -80, 40], // still at rest
      [0.6, -50, 50], // the middle of a short cue
      [0.8, -90, 40],
      [1.1, -90, 40], // a long cue is held
      [1.4, -90, 40],
      [1.75, -80, 40], // a pause
      [2.05, -65, 45], // half of a shape
      [2.2, -80, 40],
      [3, -80, 40],
    ] as const) {
      assertNear(played.value("arm", "bend", second), bend, `bend at ${second}`, ANGLE);
      assertNear(played.value("arm", "lift", second), lift, `lift at ${second}`, ANGLE);
    }
    for (let frame: number = 0; frame <= 60; ++frame) {
      const bend: number = played.value("arm", "bend", frame / 20);
      assert.ok(bend >= -90 - ANGLE && bend <= -50 + ANGLE, `no shape is passed: ${bend}`);
    }
  });

  test("table crossings follow reversals, exact rows and holds without repeated keys", (): void => {
    const played: Required<IPlayedActs> = playActs({
      bodies: [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionSignal.measure({
        id: "turns", from: STAGE_START, body: "arm", ramp: 0,
        samples: [
          { second: 0, number: -1 }, { second: 4, number: 3 },
          { second: 6, number: 1 }, { second: 7, number: 1 },
          { second: 8, number: 0.5 }, { second: 11, number: 2 },
        ],
        reads: [{ of: "turn", owned: true, rows: [{ number: 0, value: 5 }, { number: 1, value: 15 }, { number: 2, value: 12 }] }],
      })],
    });
    for (const [second, expected] of [
      [0, 5], [1, 5], [2, 15], [3, 12], [4, 12],
      [5, 12], [6, 15], [7, 15], [8, 10], [9, 15], [11, 12],
    ] as const) assertNear(played.value("arm", "turn", second), expected, `turn at ${second}`, ANGLE);
  });

  test("numbers move each coordinate through its own table", (): void => {
    const start = [6, 1, -60] as const;
    const { stick } = excavatorPose(...start);
    const played = playActs({
      seconds: 7,
      bodies: [placeExcavator({ id: "machine", at: { x: 0, y: 0, z: 0 }, start })],
      statements: [
        AutoMovieMotionSignal.measure({
          id: "follows",
          from: STAGE_START,
          body: "machine",
          ramp: 0,
          samples: [
            { second: 0, number: 600 },
            { second: 3, number: 1400 },
            { second: 6, number: 2400 },
          ],
          reads: [
            { of: "stick", owned: true, rows: [{ number: 800, value: stick }, { number: 2000, value: stick - 8 }] },
            { of: "swing", owned: false, rows: [{ number: 800, value: 0 }, { number: 2000, value: 12 }] },
          ],
        }),
      ],
    });
    assertNear(played.second("follows/end"), 6, "end");
    for (const [second, share] of [[0, 0], [3, 0.5], [6, 1]] as const) {
      assertNear(played.value("machine", "stick", second), stick - 8 * share, `stick at ${second}`, ANGLE);
    }
    for (const [second, share] of [[0, 0], [3, 0.5]] as const) {
      assertNear(played.value("machine", "swing", second), 12 * share, `swing at ${second}`, ANGLE);
    }
    // An unowned addition with `ramp: 0` ends at `follows/end` (6 s of a 7 s staging), so its value is 12 from the left and 0 from the right.
    assertNear(played.value("machine", "swing", 6, undefined, "left"), 12, "swing at 6 (left)", ANGLE);
    assertNear(played.value("machine", "swing", 6, undefined, "right"), 0, "swing at 6 (right)", ANGLE);
  });

  test("speak obeys rank, runs on a second body kind and handles early cues", (): void => {
    const ranked = drawActs({
      seconds: 1.5,
      bodies: [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionSignal.speak({
          id: "low", from: STAGE_START, body: "arm", rank: 1200,
          shapes: { a: [{ of: "turn", value: 40 }] }, owns: [{ of: "turn", value: 0 }],
          cues: [{ shape: "a", begin: 0.3, end: 1 }], change: 0.2, ramp: 0,
        }),
        AutoMovieMotionSignal.speak({
          id: "high", from: STAGE_START, body: "arm", rank: 900,
          shapes: { b: [{ of: "turn", value: -25 }] }, owns: [{ of: "turn", value: 0 }],
          cues: [{ shape: "b", begin: 0.3, end: 1 }], change: 0.2, ramp: 0,
        }),
      ],
    });
    assertNear(ranked.played.value("arm", "turn", 0.65), -25, "stronger rank wins", ANGLE);
    assertYields(ranked, 40 + 25);

    const start = [6, 1, -60] as const;
    const { stick } = excavatorPose(...start);
    const secondBody = playActs({
      seconds: 5,
      bodies: [placeExcavator({ id: "machine", at: { x: 0, y: 0, z: 0 }, start })],
      statements: [AutoMovieMotionSignal.speak({
        id: "early", from: STAGE_START, body: "machine",
        shapes: { open: [{ of: "stick", value: -6 }, { of: "swing", value: 10 }] },
        owns: [{ of: "stick", value: stick }],
        // It begins earlier than half of its change, which has the 1.9 s that this machine needs: 6 degrees
        // of its stick take 6 * 6 / 1.9^2 = 10 degrees per second squared of the 11.5 it has.
        cues: [{ shape: "open", begin: 0.9, end: 4 }],
        change: 2, ramp: 0,
      })],
    });
    assertNear(secondBody.value("machine", "stick", 2.5), stick - 6, "early cue on excavator stick", ANGLE);
    assertNear(secondBody.value("machine", "swing", 2.5), 10, "early cue on excavator swing", ANGLE);
  });

  test("speak reports the out-of-range bend", (): void => {
    const outOfRange = drawActs({
      seconds: 1.2,
      bodies: [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionSignal.speak({
        id: "tooHigh", from: STAGE_START, body: "arm",
        shapes: { bad: [{ of: "bend", value: 120 }] }, owns: [{ of: "bend", value: -80 }],
        cues: [{ shape: "bad", begin: 0.3, end: 0.8 }], change: 0.2, ramp: 0,
      })],
    });
    // The change of 120 degrees is relative to the owned rest of -80.
    assertSignalLimit(outOfRange, -80 + 120, 0.55);
    assertNear(outOfRange.played.value("arm", "bend", 0.55), -5, "bend clamps at limit", ANGLE);
  });

  test("measure hits table rows between samples, obeys rank and nonzero ramp", (): void => {
    // Between samples (0 -> 100 over 0..2 s), row 50 is crossed at t = 1 s where value plateaus at 20.
    const crossed = playActs({
      seconds: 2.5,
      bodies: [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionSignal.measure({
        id: "knee", from: STAGE_START, body: "arm", ramp: 0.4,
        samples: [{ second: 0, number: 0 }, { second: 2, number: 100 }],
        reads: [
          { of: "turn", owned: true, rows: [{ number: 0, value: 0 }, { number: 50, value: 20 }, { number: 100, value: 20 }] },
          { of: "lift", owned: false, rows: [{ number: 0, value: 10 }, { number: 100, value: 10 }] },
        ],
      })],
    });
    assertNear(crossed.value("arm", "turn", 1), 20, "table row crossing at mid-sample second", ANGLE);
    assertNear(crossed.value("arm", "turn", 1.5), 20, "stays on plateau after crossing", ANGLE);
    assertNear(crossed.value("arm", "lift", 0), 40, "nonzero ramp starts at 0 addition", ANGLE);
    assertNear(crossed.value("arm", "lift", 1), 50, "nonzero ramp reaches full addition inside interval", ANGLE);
    assertNear(crossed.value("arm", "lift", 2), 40, "nonzero ramp fades to 0 at end", ANGLE);

    const ranked = drawActs({
      seconds: 1.5,
      bodies: [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionSignal.measure({
          id: "low", from: STAGE_START, body: "arm", rank: 1200, ramp: 0,
          samples: [{ second: 0, number: 0 }, { second: 1, number: 10 }],
          reads: [{ of: "turn", owned: true, rows: [{ number: 0, value: 30 }, { number: 10, value: 30 }] }],
        }),
        AutoMovieMotionSignal.measure({
          id: "high", from: STAGE_START, body: "arm", rank: 900, ramp: 0,
          samples: [{ second: 0, number: 0 }, { second: 1, number: 10 }],
          reads: [{ of: "turn", owned: true, rows: [{ number: 0, value: -15 }, { number: 10, value: -15 }] }],
        }),
      ],
    });
    assertNear(ranked.played.value("arm", "turn", 0.5), -15, "stronger rank measure wins", ANGLE);
    assertYields(ranked, 30 + 15);
  });

  test("measure reports the out-of-range bend", (): void => {
    const outOfRange = drawActs({
      seconds: 1.2,
      bodies: [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionSignal.measure({
        id: "tooHigh", from: STAGE_START, body: "arm", ramp: 0,
        samples: [{ second: 0, number: 0 }, { second: 1, number: 10 }],
        reads: [{ of: "bend", owned: true, rows: [{ number: 0, value: -80 }, { number: 10, value: 40 }] }],
      })],
    });
    assertSignalLimit(outOfRange, 40, 1);
    assertNear(outOfRange.played.value("arm", "bend", 1), -5, "bend clamps at limit", ANGLE);
  });
});

test("a spoken shape yields while another act holds its owned axis off rest", () => {
  const spoken = AutoMovieMotionSignal.speak({
    id: "speaks", body: "arm", from: { ...STAGE_START, offset: 0.5 }, change: 0.2, ramp: 0,
    owns: [{ of: "turn", value: 0 }], shapes: { open: [{ of: "turn", value: 20 }] },
    cues: [{ shape: "open", begin: 0.3, end: 1.5 }],
  });
  const { played, errors } = drawActs({
    seconds: 2.5, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } })],
    statements: [
      AutoMovieMotionPosture.show({
        id: "hold", from: STAGE_START, arrives: 0.4, lasts: 0.6,
        bends: [{ coordinate: { body: "arm", of: "turn" }, value: -10 }],
      }),
      spoken,
    ],
  });
  for (const second of [0.4, 0.5, 0.9, 1])
    assertNear(played.value("arm", "turn", second, undefined, "left"), -10, "the hold wins", 0.5);
  // At release the stronger goal has kept -10 degrees. The next owned key is
  // half a change before the cue ends, at 1.9 s. Its cubic joins two rests.
  assertNear(played.value("arm", "turn", 1.45), 5, "halfway from release to the next key", 0.5);
  assertNear(played.value("arm", "turn", 1.9), 20, "the cue resumes", 0.5);
  assert.deepEqual(errors.map(({ kind }) => kind), ["missed"], JSON.stringify(errors.map(({ reason }) => reason)));
  assert.match(errors[0]!.reason, /speaks\/way\/signal0.*hold\/way/);
});

test("changing either the sample clock or the reading changes the measured crossing", () => {
  for (const [seconds, high, crossing] of [[2, 100, 1], [3, 100, 1.5], [2, 200, 0.5]] as const) {
    const played = playActs({
      seconds: 3.5, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [AutoMovieMotionSignal.measure({
        id: "read", from: STAGE_START, body: "arm", ramp: 0,
        samples: [{ second: 0, number: 0 }, { second: seconds, number: high }],
        reads: [{ of: "turn", owned: true, rows: [{ number: 0, value: 0 }, { number: 50, value: 20 }, { number: 100, value: 20 }] }],
      })],
    });
    assertNear(played.second("read/end"), seconds, "authored end", 1e-9);
    assert.ok(played.value("arm", "turn", crossing / 2) < 19.5);
    for (const side of ["left", "right"] as const) for (const second of [crossing, seconds])
      assertNear(played.value("arm", "turn", second, undefined, side), 20, "on the plateau", 0.5);
  }
});

function assertSignalLimit(result: ReturnType<typeof drawActs>, requested: number, second: number): void {
  assertMissed(result, "deg", "tooHigh/way/signal0");
  const angle = result.played.value("arm", "bend", second);
  const misses = result.errors.filter(({ kind, reason }) => kind === "missed" && reason.includes("tooHigh/way/signal0"));
  assert.equal(misses.length, 1, JSON.stringify(result.errors.map(({ reason }) => reason)));
  assert.match(misses[0]!.reason, /outside of the ranges.*limit `range` of bend of arm/);
  const gap = /(\S+) deg are missing/.exec(misses[0]!.reason);
  assertNear(Number(gap?.[1]), requested - angle, misses[0]!.reason, 0.5);
}
