import type { IAutoMovieRigSolidMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceSurface } from "./IClearanceSurface";
import { createClearanceReadout } from "./createClearanceReadout";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { packTriangle } from "./packTriangle";
import { readSurfaceDistance } from "./readSurfaceDistance";

const TRIANGLE_SOLID = {
  kind: "sphere",
  id: "facet",
  material: "",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  radius: 0,
} as const;

function closedCylinder(radius: number, halfHeight: number, sides: number): IAutoMovieRigSolidMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row <= 1; ++row) {
    const y: number = row === 0 ? -halfHeight : halfHeight;
    for (let col: number = 0; col < sides; ++col) {
      const angle: number = (2 * Math.PI * col) / sides;
      positions.push(radius * Math.cos(angle), y, radius * Math.sin(angle));
    }
  }
  const bottomCenter: number = 2 * sides;
  const topCenter: number = bottomCenter + 1;
  positions.push(0, -halfHeight, 0, 0, halfHeight, 0);
  for (let col: number = 0; col < sides; ++col) {
    const next: number = (col + 1) % sides;
    const b0: number = col;
    const b1: number = next;
    const t0: number = sides + col;
    const t1: number = sides + next;
    indices.push(b0, t0, b1, b1, t0, t1);
    indices.push(bottomCenter, b0, b1);
    indices.push(topCenter, t1, t0);
  }
  return {
    kind: "mesh",
    id: "cylinder",
    material: "skin",
    closed: true,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    positions: Float64Array.from(positions),
    indices: Uint32Array.from(indices),
  };
}

describe("readSurfaceDistance closed-surface face and edge cuts", (): void => {
  test("orients inward normal and witnesses depth when all triangle corners lie outside a closed cylinder", (): void => {
    const radius: number = 0.11;
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedCylinder(radius, 0.25, 20)] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    assert.equal(solids.length, 1);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    assert.equal(surface.type, "surface");
    assert.equal(surface.closed, true);

    const work = createClearanceWorkspace(solids);
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);

    // Sweep across 20 azimuthal angles and both winding orders so two-sided face separation
    // sees both normal signs while all 3 corners stay strictly outside the cylinder.
    for (let step: number = 0; step < 20; ++step) {
      const theta: number = (2 * Math.PI * (step + 0.35)) / 20;
      const nx: number = Math.cos(theta);
      const nz: number = Math.sin(theta);
      const tx: number = -nz;
      const tz: number = nx;
      // Place chord midpoint at r = radius - 0.002 (2 mm inside), while corners at +/-0.045 m
      // along the tangent sit at r = hypot(0.108, 0.045) = 0.117 m (7 mm outside).
      const rMid: number = radius - 0.002;
      const halfSpan: number = 0.045;
      const p0x: number = rMid * nx - halfSpan * tx;
      const p0z: number = rMid * nz - halfSpan * tz;
      const p1x: number = rMid * nx + halfSpan * tx;
      const p1z: number = rMid * nz + halfSpan * tz;
      const p2x: number = (radius + 0.008) * nx;
      const p2z: number = (radius + 0.008) * nz;

      for (const flip of [false, true] as const) {
        const vertices: Float64Array = flip
          ? Float64Array.of(p0x, -0.02, p0z, p2x, 0.04, p2z, p1x, -0.02, p1z)
          : Float64Array.of(p0x, -0.02, p0z, p1x, -0.02, p1z, p2x, 0.04, p2z);
        const tri: IClearanceConvex = {
          type: "convex",
          solid: TRIANGLE_SOLID,
          corners: packTriangle(vertices, 0),
          spread: 0,
        };
        const out = createClearanceReadout();
        const hit: boolean = readSurfaceDistance("apart", tri, 0, surface, 7, places, 0.05, work, out);
        assert.equal(hit, true, `step=${step} flip=${flip} must hit`);

        // Normal for "apart" must point INWARD into the closed cylinder (opposite radial outward).
        const radialDot: number = out.normal.x * nx + out.normal.z * nz;
        assert.ok(
          radialDot < -0.5,
          `step=${step} flip=${flip}: expected inward normal (dot < -0.5), got ${radialDot}`,
        );

        // Witnessed signed distance must match out.far and be strictly negative (edge midpoint is inside).
        const witnessed: number =
          (out.pointB.x - out.pointA.x) * out.normal.x +
          (out.pointB.y - out.pointA.y) * out.normal.y +
          (out.pointB.z - out.pointA.z) * out.normal.z;
        assert.ok(out.far < -0.0005, `step=${step} flip=${flip}: expected negative out.far, got ${out.far}`);
        assert.ok(Math.abs(witnessed - out.far) < 1e-12, `witnessed=${witnessed} vs far=${out.far}`);
        // Lower bound must stay sound (near <= far) and tight (not collapsed to -reach).
        assert.ok(out.near <= out.far + 1e-12, `near=${out.near} > far=${out.far}`);
        assert.ok(out.near > -0.015, `step=${step} flip=${flip}: moveOut failed, near=${out.near}`);
      }
    }
  });

  test("orients inward normal even when only an off-center edge grazes a closed surface", (): void => {
    const radius: number = 0.11;
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedCylinder(radius, 0.25, 20)] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    const work = createClearanceWorkspace(solids);
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);

    // Asymmetric chord whose corners, centroid, and all 3 edge midpoints lie strictly outside r=0.11,
    // while the chord grazes the cylinder ridge at t = 0.2.
    const rMin: number = radius - 0.0004;
    const p0x: number = rMin;
    const p0z: number = -0.02;
    const p1x: number = rMin;
    const p1z: number = 0.08;
    const p2x: number = radius + 0.025;
    const p2z: number = 0.03;

    // Verify our geometric setup: all 3 corners, centroid, and 3 edge midpoints lie outside the cylinder.
    const pts: readonly (readonly [number, number])[] = [
      [p0x, p0z],
      [p1x, p1z],
      [p2x, p2z],
      [(p0x + p1x + p2x) / 3, (p0z + p1z + p2z) / 3],
      [0.5 * (p0x + p1x), 0.5 * (p0z + p1z)],
      [0.5 * (p1x + p2x), 0.5 * (p1z + p2z)],
      [0.5 * (p2x + p0x), 0.5 * (p2z + p0z)],
    ];
    for (const [x, z] of pts) {
      const r: number = Math.hypot(x, z);
      assert.ok(r > radius, `setup check failed: r=${r} <= ${radius}`);
    }

    for (const flip of [false, true] as const) {
      const vertices: Float64Array = flip
        ? Float64Array.of(p0x, -0.01, p0z, p2x, 0.03, p2z, p1x, -0.01, p1z)
        : Float64Array.of(p0x, -0.01, p0z, p1x, -0.01, p1z, p2x, 0.03, p2z);
      const tri: IClearanceConvex = {
        type: "convex",
        solid: TRIANGLE_SOLID,
        corners: packTriangle(vertices, 0),
        spread: 0,
      };
      const out = createClearanceReadout();
      const hit: boolean = readSurfaceDistance("apart", tri, 0, surface, 7, places, 0.05, work, out);
      assert.equal(hit, true, `flip=${flip} must detect grazing cut`);
      // Outward direction at (rMin, 0) is +X, so inward normal must have normal.x < -0.5.
      assert.ok(out.normal.x < -0.5, `flip=${flip}: expected inward normal.x < -0.5, got ${out.normal.x}`);
      const witnessed: number =
        (out.pointB.x - out.pointA.x) * out.normal.x +
        (out.pointB.y - out.pointA.y) * out.normal.y +
        (out.pointB.z - out.pointA.z) * out.normal.z;
      assert.ok(witnessed <= 1e-12, `flip=${flip}: witnessed=${witnessed} must be <= 0`);
      assert.ok(out.near <= out.far + 1e-12, `flip=${flip}: near=${out.near} > far=${out.far}`);
    }
  });
});
