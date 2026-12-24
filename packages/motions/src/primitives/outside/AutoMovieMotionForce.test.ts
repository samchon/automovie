import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_LOCATION as location } from "../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { onPart } from "../../internal/test/staging/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { playActs } from "../../internal/test/staging/playActs";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionForce } from "./AutoMovieMotionForce";

const at: IAutoMovieVector3 = { x: 0, y: 5, z: 0 };
const world = { type: "world" } as const;
const box = (mass: number) => placeBox({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass, at });

/** The places follow from Newton's second law for one free body. */
describe("What acts on a body from outside", (): void => {
  test.each([1, 4])("a force gives %d kg its acceleration for as long as it lasts", (mass): void => {
    const played = playActs({
      seconds: 2, gravity: 0, bodies: [box(mass)],
      statements: [AutoMovieMotionForce.push({ id: "pushes", location, from: STAGE_START, at: onPart("box", "middle"), in: world, force: { x: 2, y: 0, z: 0 }, lasts: 1 })],
    });
    assertNear(played.frame("box", null, 1).position.x, 1 / mass, "after the push");
    assertNear(played.frame("box", null, 2).position.x, 3 / mass, "after it goes on evenly", 0.002);
  });

  test("a momentum arrives at once", (): void => {
    const played = playActs({
      seconds: 1, gravity: 0, bodies: [box(2)],
      statements: [AutoMovieMotionForce.jolt({ id: "hits", location, from: { ...STAGE_START, offset: 0.4 }, at: onPart("box", "middle"), in: world, impulse: { x: 0, y: 0, z: 3 } })],
    });
    assertNear(played.frame("box", null, 0.4).position.z, 0, "before");
    assertNear(played.frame("box", null, 1).position.z, 1.5 * 0.6, "after");
  });

  test("a line that cannot be stretched holds a falling body at its length", (): void => {
    const hook: IAutoMovieVector3 = { x: 0, y: 5.5, z: 0 };
    const played = playActs({
      seconds: 2, bodies: [box(1)],
      statements: [AutoMovieMotionForce.pull({ id: "ties", location, from: STAGE_START, a: worldAt(hook), b: onPart("box", "middle"), length: 1, stretch: null, lasts: null })],
    });
    // It falls freely by 0.5 m, which takes sqrt(2 * 0.5 / g) = 0.319 s.
    assertNear(played.frame("box", null, 0.3).position.y, 5 - (9.81 * 0.3 ** 2) / 2, "free fall");
    for (const second of [0.5, 1, 1.5, 2]) assert.ok(distanceOf(played.frame("box", null, second).position, hook) <= 1.0011, `it is longer at ${second}`);
  });

  test("a fluid of the same density bears a body", (): void => {
    // 8 litres of 1000 kg/m^3 weigh 8 kg.
    const played = playActs({
      seconds: 1, bodies: [box(8)],
      statements: [AutoMovieMotionForce.immerse({
        id: "floats", location, from: STAGE_START, lasts: null,
        fluid: { on: { bodies: ["box"] }, surface: worldAt({ x: 0, y: 8, z: 0 }), bounded: true, density: 1000, viscosity: 0.001, flow: { x: 0, y: 0, z: 0 } },
      })],
    });
    assertNear(distanceOf(played.frame("box", null, 1).position, at), 0, "it stays");
  });

  test("a field accelerates every mass alike", (): void => {
    const played = playActs({
      seconds: 1, gravity: 0, bodies: [box(1), placeBox({ id: "heavy", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 50, at: { x: 2, y: 5, z: 0 } })],
      statements: [AutoMovieMotionForce.draw({ id: "draws", location, from: STAGE_START, lasts: null, field: { on: { bodies: ["box", "heavy"] }, in: world, even: { x: 0, y: 0, z: 1.2 } } })],
    });
    for (const id of ["box", "heavy"]) assertNear(played.frame(id, null, 1).position.z, 0.6, id);
  });
});
