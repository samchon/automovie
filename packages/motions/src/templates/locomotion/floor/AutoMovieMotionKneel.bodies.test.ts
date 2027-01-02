import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { readPlayed } from "../../../internal/test/staging/readPlayed";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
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
          id: "dip", from: STAGE_START, body: "rider", ground: onPart("ground", "top"), still: 0.3, low: "half", braced: false,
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

  test("the original ground control keeps the half crouch timing and support", () => {
    const original = playActs({
      seconds: 1.2, bodies: [GROUND, placeAthlete("rider", "f-average", "floor")],
      statements: [
        AutoMovieMotionTravel.go({
          id: "lift", body: "ground", frame: onPart("ground"), from: STAGE_START, faces: "keyed", lasts: null,
          marks: [{ at: 0 }, { at: 0.3 }, { at: 0.9, y: 0 }, { at: 1.2, y: 0 }],
        }),
        AutoMovieMotionKneel.crouch({
          id: "dip", from: STAGE_START, body: "rider", ground: onPart("ground", "top"), still: 0.3, low: "half", braced: false,
          seconds: { lowers: 0.6, holds: 0.3, rises: null },
        }),
      ],
    });
    for (const [name, second] of [["dip/still", 0.3], ["dip/lowest", 0.9], ["dip/kept", 1.2], ["dip/end", 1.2]] as const)
      assertNear(original.second(name), second, `original ground ${name}`, 1e-9);
    for (const second of [0.3, 0.6, 0.9, 1.1])
      for (const site of ["leftHeel", "rightHeel", "leftToePads", "rightToePads"])
        assertNear(original.frame("rider", site, second).position.y, 0, `${site} on the original ground at ${second}`, 0.001);
  });

  test("a crouch ends low or rises again, and brings the palms to the thighs where it is braced", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const stayDown = playActs({
      bodies: [GROUND, body],
      statements: [AutoMovieMotionKneel.crouch({
        id: "crouches", from: STAGE_START, body: "a", ground: onPart("ground", "top"), still: 0.3, low: "half", braced: true,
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
        id: "crouches", from: STAGE_START, body: "a", ground: onPart("ground", "top"), still: 0.3, low: "half", braced: false,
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

  test("the same holds and recovery bring the braced palms to the thighs within the declared spread", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    // The same holds and recovery in both plays: the brace alone brings the palms to the thighs.
    const matched = (braced: boolean) => playActs({
      bodies: [GROUND, body],
      statements: [AutoMovieMotionKneel.crouch({
        id: "crouches", from: STAGE_START, body: "a", ground: onPart("ground", "top"), still: 0.3, low: "half", braced,
        seconds: { lowers: 0.6, holds: 0.3, rises: 0.6 },
      })],
    });
    const bracedMatch = matched(true);
    const unbracedMatch = matched(false);
    for (const side of ["left", "right"] as const) {
      const palm = (play: typeof bracedMatch) => play.frame("a", `${side}Palm`, 0.9).position;
      const thigh = (play: typeof bracedMatch) => play.frame("a", `${side}ThighFront`, 0.9).position;
      const [bracedDistance, unbracedDistance] = [
        distanceOf(palm(bracedMatch), thigh(bracedMatch)),
        distanceOf(palm(unbracedMatch), thigh(unbracedMatch)),
      ];
      assert.ok(bracedDistance < unbracedDistance,
        `${side} braced palm-to-thigh ${bracedDistance} m is not smaller than unbraced ${unbracedDistance} m`);
      // The palm is laid on the front of the thigh: the constrained residual in the facing
      // thigh frame, the x-y distance, stays within the declared 0.022 leg-length spread;
      // the along-thigh coordinate is free.
      const leg = distanceOf(bracedMatch.frame("a", null, 0).position, bracedMatch.frame("a", "leftSole", 0).position);
      const spread = 0.022 * leg;
      const { position, rotation } = bracedMatch.frame("a", `${side}ThighFront`, 0.9);
      const facing = AutoMovieGeometryQuaternion.multiply(rotation, { x: 0, y: 0, z: 1, w: 0 });
      const placed = palm(bracedMatch);
      const local = AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(facing),
        { x: placed.x - position.x, y: placed.y - position.y, z: placed.z - position.z },
      );
      const residual = Math.hypot(local.x, local.y);
      assert.ok(residual <= spread,
        `${side} braced palm constrained residual ${residual} m (x ${local.x}, y ${local.y}) beyond the ${spread} m spread`);
    }
  });

  test("a person kneels on one knee and then the other, leans where it is asked to, and rises to its stand", (): void => {
    const body = placeAthlete("a", "f-average", "floor");
    const playKneel = (leans: number, braced: boolean) => playActs({
      bodies: [GROUND, body],
      statements: [AutoMovieMotionKneel.kneel({
        id: "kneels", from: STAGE_START, body: "a", ground: onPart("ground", "top"), still: 0.3, side: "right", on: "both", leans, form: AutoMovieMotionKneel.FORM, braced, rises: true,
        seconds: { ...AutoMovieMotionKneel.SHIFTS, step: 0.4, lower: 0.5, settle: 0.3, hold: 0.3 },
      })],
    });
    const upright = playKneel(0, true);
    const leaning = playKneel(25, false);
    const down: number = upright.second("kneels/down");
    const second: number = upright.second("kneels/second");
    const settled: number = upright.second("kneels/settled");
    const kept: number = upright.second("kneels/kept");
    const rest: number = upright.second("kneels/rest");
    // Each beat comes by the stated seconds: 0.3 of standing, the shifts of `SHIFTS` and the beats above.
    for (const [moment, stated] of [[down, 1.5], [second, 2.1], [settled, 2.4], [kept, 2.7], [rest, 4.6]] as const) assertNear(moment, stated, "a stated beat");
    assertNear(upright.frame("a", "rightKnee", down).position.y, 0, "first knee bears at down", 0.04);
    assertNear(upright.frame("a", "leftKnee", second).position.y, 0, "second knee bears at second", 0.04);
    assert.ok(leaning.frame("a", "chest", settled).position.z > upright.frame("a", "chest", settled).position.z + 0.03, "leans brings chest forward on both knees");
    assertNear(upright.frame("a", null, rest).position.y, upright.frame("a", null, 0).position.y, "rises returns to standing height", 0.04);
    assertJoined(upright, "a", [null, "chest", "leftSole", "rightSole"], ["still", "load", "out", "back", "down", "shifts", "second", "settled", "kept", "rest"].map((name) => "kneels/" + name));
    assertActJoins(upright, "a", [null, "leftKnee", "rightKnee", "leftToePads", "rightToePads"],
      ["still", "load", "out", "back", "down", "shifts", "passes", "second", "settled", "kept", "shiftsUp", "passesUp", "plants", "up", "returns", "home"].map((name) => "kneels/" + name));
  });

  test("the changed load, follows and rest times carry both knee transfers through the return", () => {
    const played = playActs({
      bodies: [GROUND, placeAthlete("a", "f-average", "floor")],
      statements: [AutoMovieMotionKneel.kneel({
        id: "kneels", from: STAGE_START, body: "a", ground: onPart("ground", "top"), still: 0.21,
        side: "right", on: "both", leans: 0, form: AutoMovieMotionKneel.FORM, braced: false, rises: true,
        seconds: { step: 0.4, lower: 0.5, settle: 0.3, hold: 0.6, load: 0.4, follows: 0.12, rest: 0.42 },
      })],
    });
    const times = {
      still: 0.21, load: 0.61, out: 0.81, back: 1.01, down: 1.51, shifts: 1.63, passes: 1.75,
      second: 1.87, settled: 2.17, kept: 2.77, shiftsUp: 2.89, passesUp: 3.01, plants: 3.13,
      up: 3.63, returns: 3.83, home: 4.03, rest: 4.45,
    };
    for (const [name, second] of Object.entries(times))
      assertNear(played.second("kneels/" + name), second, name);
    assertActJoins(played, "a", [null, "leftKnee", "rightKnee", "leftSole", "rightSole"],
      Object.keys(times).slice(0, -1).map((name) => "kneels/" + name));
    for (const at of [times.second, times.kept])
      for (const part of ["leftKnee", "rightKnee"])
        assertNear(played.frame("a", part, at).position.y, 0, part);
  });

  test("a crouch at angles of its own goes on through each of its beats", (): void => {
    const played = playActs({
      bodies: [GROUND, placeAthlete("a", "f-average", "floor")],
      statements: [AutoMovieMotionKneel.crouch({
        id: "dips", from: STAGE_START, body: "a", ground: onPart("ground", "top"), still: 0.2, low: { flat: true, knee: 60, leans: 30 }, braced: false,
        seconds: { lowers: 0.5, holds: 0.3, rises: 0.5 },
      })],
    });
    for (const [name, second] of [["still", 0.2], ["lowest", 0.7], ["kept", 1], ["stood", 1.5]] as const) assertNear(played.second("dips/" + name), second, name);
    for (const second of [0.7, 1]) {
      const chest = played.frame("a", "chest", second);
      assertNear(AutoMovieGeometryQuaternion.angle(chest.rotation, rotatedBy("x", 30)), 0, "custom forward lean", Math.PI / 360);
      for (const side of ["left", "right"] as const)
        assertNear(played.value("a", side + "LowerLeg", second, "flexion"), 60, `${side} knee at ${second}`, 0.5);
    }
    assertActJoins(played, "a", [null, "chest", "leftSole", "rightSole"], ["dips/still", "dips/lowest", "dips/kept"]);
    assertJoined(played, "a", [null, "chest", "leftSole", "rightSole"], ["still", "lowest", "kept", "stood"].map((name) => "dips/" + name));
  });
});
