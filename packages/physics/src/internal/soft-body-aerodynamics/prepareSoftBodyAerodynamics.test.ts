import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieSoftAerodynamics } from "@automovie/interface";

import { softBodyTriangleIndices } from "../soft-body-lattice/softBodyTriangleIndices";
import { softPanel } from "../test/engine/softPanel";
import { prepareSoftBodyAerodynamics } from "./prepareSoftBodyAerodynamics";

// A 1 m square of two triangles at y = 2 whose corners all weigh 1 kg.
const PANEL = softPanel({ columns: 2, rows: 2, origin: { x: 0, y: 2, z: 0 }, spacing: { u: 1, v: 1 } });
const INDICES: readonly number[] = softBodyTriangleIndices(2, 2);
const DT: number = PANEL.solver.fixedStepDuration;
const RHO: number = 1.225;
const STILL: readonly number[] = [0, 0, 0, 0];
// At 2 m/s the dynamic pressure on one half-square-metre triangle is RHO
// newtons, shared by its three corners; corners 1 and 2 touch both faces.
const PUSH: readonly number[] = [1, 2, 2, 1].map((faces: number): number => (faces * RHO * DT) / 3);
const FRONT: IAutoMovieSoftAerodynamics = {
  wind: { mean: { x: 0, y: 0, z: -2 } },
  drag: 1,
  lift: 0,
  twoSided: false,
};

/** Load the still sheet for one step and return each corner's velocity. */
function load(aerodynamics: IAutoMovieSoftAerodynamics): Float64Array {
  const velocity: Float64Array = new Float64Array(12);
  prepareSoftBodyAerodynamics(INDICES, 4, aerodynamics, DT)()(0, Float64Array.from(PANEL.rest), velocity, new Float64Array([1, 1, 1, 1]), null, new Float64Array(12));
  return velocity;
}

/** Assert each corner gained its x and z velocity only. */
function gained(velocity: Float64Array, x: readonly number[], z: readonly number[]): void {
  velocity.forEach((value: number, i: number): void => {
    const particle: number = Math.floor(i / 3);
    const axis: number = i % 3;
    const expected: number = axis === 0 ? x[particle]! : axis === 2 ? z[particle]! : 0;
    assert.ok(nclose(value, expected, 1e-12), `velocity ${i}: ${value} against ${expected}`);
  });
}

test("shares front drag by incidence, leaves a one-sided back still and pushes a two-sided back", (): void => {
  gained(load(FRONT), STILL, PUSH.map((d: number): number => -d));
  const back: IAutoMovieSoftAerodynamics = { ...FRONT, wind: { mean: { x: 0, y: 0, z: 2 } } };
  gained(load(back), STILL, STILL);
  gained(load({ ...back, twoSided: true }), STILL, PUSH);
});

test("lifts perpendicular to a 45 degree flow", (): void => {
  // Flow (2, 0, -2) at lift one: (-RHO/sqrt 2, 0, -RHO/sqrt 2) per face.
  const lifted: number[] = PUSH.map((d: number): number => -d / Math.SQRT2);
  gained(load({ ...FRONT, drag: 0, lift: 1, wind: { mean: { x: 2, y: 0, z: -2 } } }), lifted, lifted);
});

test("loads each face with the sheared air speed at its centroid", (): void => {
  // Linear shear over 2 m: centroids at 5/3 and 4/3 m see those speeds.
  const top: number = (-RHO * (5 / 3) ** 2 * DT) / 12;
  const bottom: number = (-RHO * (4 / 3) ** 2 * DT) / 12;
  gained(load({ ...FRONT, wind: { ...FRONT.wind, shear: { height: 2, exponent: 1 } } }), STILL, [top, top + bottom, top + bottom, bottom]);
});
