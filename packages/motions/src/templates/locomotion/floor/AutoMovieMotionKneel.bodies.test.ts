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
