import type { IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightCase } from "./IFlightCase";
import { PICTURE } from "./PICTURE";
import { SHORTEST } from "./SHORTEST";
import { prepareFlightCase } from "./prepareFlightCase";
import { rollBall } from "./rollBall";
import { slowFlight } from "./slowFlight";
import { stepFreely } from "./stepFreely";

const RADIUS: number = 0.05;
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };
const fixed = (kind: "place" | "attitude", value: readonly number[]): IAutoMovieStagedCurve => ({
  kind, width: value.length as 3 | 4, times: Float64Array.of(0, 10),
  coefficients: Float64Array.from(value.flatMap((one) => [one, 0, 0, 0])),
});

/**
 * A ball of 1 kg on a smooth plate, under a force along Z that grows by `rate` newtons for each metre along X.
 *
 * At the speed `v` such a force changes by `rate v h` over a step `h`. That leaves `rate v h³`, and a 16th of the way
 * `v h` is admitted. So the least step of 1/960 s is too long from `960² / 16 = 57,600` N/m on.
 */
const prepare = (rate: number): IFlightCase => {
  const inertia: number = 0.4 * RADIUS * RADIUS;
  const outside: NonNullable<IFlightCase["outside"]> = {
    jumps: [], pushes: [], limits: [], even: false, release: () => outside,
    read: (_second, state, out): void => out.set([0, 0, rate * state[0]!, 0, 0, 0]),
  };
  return {
    ...prepareFlightCase(createFindingReport("stiff"), {
      body: {
        body: 0, mass: 1,
        solids: [{ kind: "sphere", id: "ball", material: "rubber", radius: RADIUS, transform: { position: ZERO, rotation: STILL } }],
        shape: [{ second: 0, centre: ZERO, inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0), inner: ZERO }],
      },
      gravity: { x: 0, y: -9.81, z: 0 }, outside: null, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      solids: [{
        body: 1, link: 0, keeps: true, rolling: 0, resists: 1,
        solid: {
          kind: "box", id: "plate", material: "stone", halfExtents: { x: 1, y: 0.5, z: 1 },
          transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: STILL },
        },
        response: { friction: 0, restitution: 0, stated: true, compliance: null },
        place: fixed("place", [0, 0, 0]), attitude: fixed("attitude", [0, 0, 0, 1]),
      }],
    }, 0, 1),
    outside,
  };
};
const STATE: Float64Array = Float64Array.of(0, RADIUS, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0);

describe("tellStiff", (): void => {
  const steps: readonly (readonly [string, (given: IFlightCase) => number])[] = [
    ["in the air", (given) => stepFreely(given, STATE, 0, 1).end],
    ["on a surface", (given) => rollBall(given, 0, STATE, 0, 1, 1e-6, new Map(), { normal: [0, 1, 0], gap: 0 })!.way.end],
    ["through a solid", (given) => {
      const way = slowFlight(given, new Set([0]), STATE, 0, 1, 1e-6);
      assert.ok(typeof way !== "number");
      return way.end;
    }],
  ];
  test.each(steps)("a step %s that the least length leaves too long is told once", (_name, take): void => {
    const given = prepare(1_000_000);
    const known: number = given.report.findings.length;
    for (let count: number = 0; count < 2; ++count)
      assert.ok(Math.abs(take(given) - SHORTEST * PICTURE) <= 1e-9 * PICTURE);
    assert.deepEqual(given.report.findings.slice(known).map(({ kind, severity }) => `${kind} ${severity}`), ["undecided error"]);
  });

  test.each(steps)("a step %s that gets short enough tells nothing", (_name, take): void => {
    const given = prepare(1_000);
    const known: number = given.report.findings.length;
    const end: number = take(given);
    assert.ok(end < PICTURE && end > SHORTEST * PICTURE, `${end}`);
    assert.equal(given.report.findings.length, known);
  });

  test.each(steps)("a step %s must try the floor before reporting stiffness", (_name, take): void => {
    // 40,000 exceeds the 25,600 N/m limit at 1/640 s, but lies
    // below the 57,600 N/m limit at 1/960 s.
    const given = { ...prepare(40_000), fineness: 1.5 * SHORTEST };
    const known = given.report.findings.length;
    assert.equal(take(given), 1 / 960);
    assert.deepEqual(given.report.findings.slice(known), []);
  });
});
