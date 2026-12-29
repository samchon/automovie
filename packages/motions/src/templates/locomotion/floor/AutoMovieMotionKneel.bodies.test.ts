import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { readPlayed } from "../../../internal/test/staging/readPlayed";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionTravel } from "../../../primitives/passage/AutoMovieMotionTravel";
import { AutoMovieMotionKneel } from "./AutoMovieMotionKneel";

useStageCompiler();

describe("Crouching and kneeling of a person", (): void => {
  test.each([0.9, 0.3 + 0.6])("both heels and toe pads ride the lifting deck throughout a half crouch ending at %s", (stop) => {
    const played = playActs({
      seconds: 1.2, bodies: [GROUND, placeAthlete("rider", "f-average", "floor")],
      statements: [
        AutoMovieMotionTravel.go({
          id: "lift", body: "ground", frame: onPart("ground"), from: STAGE_START, faces: "keyed", lasts: null,
          marks: [{ at: 0 }, { at: 0.3 }, { at: stop, y: 0.025 }, { at: 1.2, y: 0.025 }],
        }),
        AutoMovieMotionKneel.crouch({
          id: "dip", from: STAGE_START, body: "rider", ground: onPart("ground", "top"), low: "half", braced: false,
          seconds: { lowers: 0.6, holds: 0.3, rises: null },
        }),
      ],
    });
    const reads: number[] = [];
    const grouped = readPlayed({
      motion: played.motion, report: played.report,
      reader: {
        read(at) {
          reads.push(at.second);
          return played.reader.read(at);
        },
        batch: (at) => played.reader.batch(at),
      },
    });
    const rest = grouped.pose("rider", 0);
    const rises = [0.3, 0.6, 0.9, 1.1].map((second) => ({
      y: grouped.frame("ground", "top", second).position.y,
      rider: grouped.pose("rider", second),
    }));
    assert.deepEqual(reads, [0, 0.3, 0.6, 0.9, 1.1]);
    assertNear(rises[2]!.y, 0.025, "deck rises");
    for (const site of ["leftHeel", "rightHeel", "leftToePads", "rightToePads"]) {
      const start = rest(site).position;
      for (const { y, rider } of rises)
        assertNear(distanceOf(rider(site).position, { ...start, y }), 0, site, 0.001);
    }
  });

  test("a crouch ends low or rises again, and brings the palms to the thighs where it is braced", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const stayDown = playActs({
      bodies: [GROUND, body],
      statements: [AutoMovieMotionKneel.crouch({
        id: "crouches", from: STAGE_START, body: "a", ground: onPart("ground", "top"), low: "half", braced: true,
        seconds: { lowers: 0.6, holds: 0, rises: null },
      })],
    });
    assertNear(stayDown.second("crouches/still"), 0.3, "still");
    // It stands for that time, and sets out only then.
    for (const second of [0.1, 0.2, 0.3])
      assertNear(distanceOf(stayDown.frame("a", null, second, "left").position, stayDown.frame("a", null, 0).position), 0, `still at ${second} s`, 0.001);
    assertNear(stayDown.second("crouches/lowest"), 0.9, "lowest");
    assertNear(stayDown.second("crouches/end"), 0.9, "holds: 0 and rises: null ends at lowest");
    const bracedPalm = stayDown.frame("a", "rightPalm", 0.9).position;
    const bracedThigh = stayDown.frame("a", "rightThighFront", 0.9).position;

    const unbraced = playActs({
      bodies: [GROUND, body],
      statements: [AutoMovieMotionKneel.crouch({
        id: "crouches", from: STAGE_START, body: "a", ground: onPart("ground", "top"), low: "half", braced: false,
        seconds: { lowers: 0.6, holds: 0.3, rises: 0.6 },
      })],
    });
    assertNear(unbraced.second("crouches/kept"), 1.2, "kept");
    assertNear(unbraced.second("crouches/stood"), 1.8, "stood");
    const unbracedPalm = unbraced.frame("a", "rightPalm", 0.9).position;
    const unbracedThigh = unbraced.frame("a", "rightThighFront", 0.9).position;
    assert.ok(distanceOf(bracedPalm, bracedThigh) < distanceOf(unbracedPalm, unbracedThigh) + 0.05, "braced places palm closer to thigh than unbraced");
    assertNear(distanceOf(unbraced.frame("a", null, 0.9, "left").position, unbraced.frame("a", null, 0.9).position), 0, "it goes on where it is lowest", 0.005);
  });

  test("a person kneels on one knee and then the other, leans where it is asked to, and rises to its stand", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const playKneel = (leans: number, braced: boolean) => playActs({
      bodies: [GROUND, body],
      statements: [AutoMovieMotionKneel.kneel({
        id: "kneels", from: STAGE_START, body: "a", ground: onPart("ground", "top"), side: "right", on: "both", leans, braced, rises: true,
        seconds: { step: 0.4, lower: 0.5, settle: 0.3, hold: 0.3 },
      })],
    });
    const upright = playKneel(0, true);
    const leaning = playKneel(25, false);
    const down: number = upright.second("kneels/down");
    const second: number = upright.second("kneels/second");
    const settled: number = upright.second("kneels/settled");
    const kept: number = upright.second("kneels/kept");
    const rest: number = upright.second("kneels/rest");
    assert.ok(down < second && second < settled && settled < kept && kept < rest, "first knee -> second knee -> settled -> kept -> rest order");
    assertNear(upright.frame("a", "rightKnee", down).position.y, 0, "first knee bears at down", 0.04);
    assertNear(upright.frame("a", "leftKnee", second).position.y, 0, "second knee bears at second", 0.04);
    assert.ok(leaning.frame("a", "chest", settled).position.z > upright.frame("a", "chest", settled).position.z + 0.03, "leans brings chest forward on both knees");
    assertNear(upright.frame("a", null, rest).position.y, upright.frame("a", null, 0).position.y, "rises returns to standing height", 0.04);
    assertNear(distanceOf(upright.frame("a", null, settled, "left").position, upright.frame("a", null, settled).position), 0, "it goes on where it settled", 0.005);
  });
});
