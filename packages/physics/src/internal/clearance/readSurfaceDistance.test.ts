import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";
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
      positions.push(radius * Math3.cos(angle), y, radius * Math3.sin(angle));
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

/** Closed unit box spanning x in [-0.5, 0.5], y in [-0.5, 0.5], z in [-1, 0] with outward winding. */
function closedUnitBoxTopAtZero(): IAutoMovieRigSolidMesh {
  const positions: Float64Array = Float64Array.of(
    -0.5, -0.5, -1,
    0.5, -0.5, -1,
    0.5, 0.5, -1,
    -0.5, 0.5, -1,
    -0.5, -0.5, 0,
    0.5, -0.5, 0,
    0.5, 0.5, 0,
    -0.5, 0.5, 0,
  );
  const indices: Uint32Array = Uint32Array.of(
    // z = 0 (+Z)
    4, 5, 6, 4, 6, 7,
    // z = -1 (-Z)
    0, 2, 1, 0, 3, 2,
    // x = 0.5 (+X)
    1, 2, 6, 1, 6, 5,
    // x = -0.5 (-X)
    0, 4, 7, 0, 7, 3,
    // y = 0.5 (+Y)
    3, 7, 6, 3, 6, 2,
    // y = -0.5 (-Y)
    0, 1, 5, 0, 5, 4,
  );
  return {
    kind: "mesh",
    id: "unitBox",
    material: "stone",
    closed: true,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    positions,
    indices,
  };
}

describe("readSurfaceDistance closed-surface face and edge cuts", (): void => {
  test("a deepest corner excludes shallower probes before winding without hiding a deeper cut", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    const poses: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    for (const x of [0, 0.49]) {
      let rays: number = 0;
      const counted: IClearanceSurface = {
        ...surface,
        holds: (tree, px, py, pz): boolean => {
          ++rays;
          return surface.holds(tree, px, py, pz);
        },
      };
      const a: IClearanceConvex = {
        type: "convex", solid: TRIANGLE_SOLID, spread: 0,
        corners: packTriangle(Float64Array.of(x, 0, -0.5, -1, -0.2, -0.5, -1, 0.2, -0.5), 0),
      };
      const out = createClearanceReadout();
      assert.ok(readSurfaceDistance("apart", a, 0, counted, 7, poses, 0.01, createClearanceWorkspace(solids), out, { refineNear: false }));
      if (x === 0) {
        assert.ok(Math.abs(out.far + 0.5) < 1e-12);
        assert.equal(rays, 2);
      } else {
        assert.ok(out.far < -0.24);
        assert.ok(rays > 2);
      }
    }
  });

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
      const nx: number = Math3.cos(theta);
      const nz: number = Math3.sin(theta);
      const tx: number = -nz;
      const tz: number = nx;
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

        const radialDot: number = out.normal.x * nx + out.normal.z * nz;
        assert.ok(
          radialDot < -0.5,
          `step=${step} flip=${flip}: expected inward normal (dot < -0.5), got ${radialDot}`,
        );

        const witnessed: number =
          (out.pointB.x - out.pointA.x) * out.normal.x +
          (out.pointB.y - out.pointA.y) * out.normal.y +
          (out.pointB.z - out.pointA.z) * out.normal.z;
        assert.ok(out.far < -0.0005, `step=${step} flip=${flip}: expected negative out.far, got ${out.far}`);
        assert.ok(Math.abs(witnessed - out.far) < 1e-12, `witnessed=${witnessed} vs far=${out.far}`);
        assert.ok(out.near <= out.far + 1e-12, `near=${out.near} > far=${out.far}`);
        assert.ok(out.near > -0.015, `step=${step} flip=${flip}: moveOut failed, near=${out.near}`);
      }
    }
  });

  test("preserves exact positive gap for a parallel triangle at z = 2^-31 in the touch band above a closed unit box", (): void => {
    const gap: number = 1 / 2_147_483_648; // 2^-31 (~4.6566e-10 m), strictly inside TOUCH * (reachA + reachB)
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    const work = createClearanceWorkspace(solids);
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);

    for (const flip of [false, true] as const) {
      const vertices: Float64Array = flip
        ? Float64Array.of(-0.1, -0.1, gap, -0.1, 0.1, gap, 0.1, -0.1, gap)
        : Float64Array.of(-0.1, -0.1, gap, 0.1, -0.1, gap, -0.1, 0.1, gap);
      const tri: IClearanceConvex = {
        type: "convex",
        solid: TRIANGLE_SOLID,
        corners: packTriangle(vertices, 0),
        spread: 0,
      };
      const out = createClearanceReadout();
      const hit: boolean = readSurfaceDistance("apart", tri, 0, surface, 7, places, 0.05, work, out);
      assert.equal(hit, true, `flip=${flip}: must hit within 0.05`);

      // Must NOT fabricate far = 0 or overwrite pointA with B's surface point (z = 0).
      assert.ok(out.far > 0, `flip=${flip}: far must remain strictly positive, got ${out.far}`);
      assert.ok(Math.abs(out.far - gap) <= 1e-15, `flip=${flip}: far=${out.far} expected ${gap}`);
      assert.ok(Math.abs(out.near - gap) <= 1e-15, `flip=${flip}: near=${out.near} expected ${gap}`);
      assert.ok(Math.abs(out.pointA.z - gap) <= 1e-15, `flip=${flip}: pointA.z=${out.pointA.z} must stay on A (${gap})`);
      assert.ok(Math.abs(out.pointB.z) <= 1e-15, `flip=${flip}: pointB.z=${out.pointB.z} must stay on B (0)`);
      assert.ok(out.normal.z < -0.999999, `flip=${flip}: expected inward -Z normal, got ${out.normal.z}`);
      const witnessed: number =
        (out.pointB.x - out.pointA.x) * out.normal.x +
        (out.pointB.y - out.pointA.y) * out.normal.y +
        (out.pointB.z - out.pointA.z) * out.normal.z;
      assert.ok(Math.abs(witnessed - gap) <= 1e-15, `flip=${flip}: witnessed=${witnessed} expected ${gap}`);
    }
  });

  test("refines an off-centre through-cut that misses corners, centroid, and all edge midpoints on a closed box", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    const work = createClearanceWorkspace(solids);
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);

    // Slice edge v0-v1 obliquely across the top-right box edge (x = 0.5, z = 0) near t = 0.2:
    // v0 = (0.48, 0, +0.02) (outside: z > 0)
    // v1 = (0.58, 0, -0.08) (outside: x > 0.5)
    // Along edge v0-v1: x(t) = 0.48 + 0.10*t, z(t) = 0.02 - 0.10*t -> x + z = 0.50!
    // Shift slightly inward to x + z = 0.494:
    //   v0 = (0.474, 0, +0.02) (outside: z = +0.02)
    //   v1 = (0.574, 0, -0.08) (outside: x = 0.574 > 0.5)
    //   v2 = (0.56, 0.06, +0.04) (outside: x > 0.5, z > 0)
    // At t = 0.23 along v0-v1: x = 0.497 (< 0.5), z = -0.003 (< 0) -> 3 mm inside the box!
    // Check corners, centroid, and all 3 edge midpoints:
    //   midpoint(v0,v1) = (0.524, 0, -0.03) -> x > 0.5 (OUTSIDE!)
    //   midpoint(v1,v2) = (0.567, 0.03, -0.02) -> x > 0.5 (OUTSIDE!)
    //   midpoint(v2,v0) = (0.517, 0.03, +0.03) -> x > 0.5, z > 0 (OUTSIDE!)
    //   centroid = (0.536, 0.02, -0.0067) -> x > 0.5 (OUTSIDE!)
    const v0: readonly [number, number, number] = [0.474, 0, 0.02];
    const v1: readonly [number, number, number] = [0.574, 0, -0.08];
    const v2: readonly [number, number, number] = [0.56, 0.06, 0.04];

    const outsideProbes: readonly (readonly [number, number, number])[] = [
      v0,
      v1,
      v2,
      [(v0[0] + v1[0] + v2[0]) / 3, (v0[1] + v1[1] + v2[1]) / 3, (v0[2] + v1[2] + v2[2]) / 3],
      [0.5 * (v0[0] + v1[0]), 0.5 * (v0[1] + v1[1]), 0.5 * (v0[2] + v1[2])],
      [0.5 * (v1[0] + v2[0]), 0.5 * (v1[1] + v2[1]), 0.5 * (v1[2] + v2[2])],
      [0.5 * (v2[0] + v0[0]), 0.5 * (v2[1] + v0[1]), 0.5 * (v2[2] + v0[2])],
    ];
    for (const [x, y, z] of outsideProbes) {
      const outside: boolean = x > 0.5 || x < -0.5 || y > 0.5 || y < -0.5 || z > 0 || z < -1;
      assert.equal(outside, true, `setup probe (${x},${y},${z}) must lie outside box`);
    }

    const bary: Float64Array = new Float64Array(3);
    for (const flip of [false, true] as const) {
      const vertices: Float64Array = flip
        ? Float64Array.of(v0[0], v0[1], v0[2], v2[0], v2[1], v2[2], v1[0], v1[1], v1[2])
        : Float64Array.of(v0[0], v0[1], v0[2], v1[0], v1[1], v1[2], v2[0], v2[1], v2[2]);
      const tri: IClearanceConvex = {
        type: "convex",
        solid: TRIANGLE_SOLID,
        corners: packTriangle(vertices, 0),
        spread: 0,
      };
      const out = createClearanceReadout();
      const hit: boolean = readSurfaceDistance("apart", tri, 0, surface, 7, places, 0.05, work, out);
      assert.equal(hit, true, `flip=${flip}: must detect off-centre through-cut`);

      // Must recover a genuine negative interior depth (true deepest is -3 mm; refinement must find < -1 mm).
      assert.ok(out.far < -0.001, `flip=${flip}: expected refined negative out.far < -1 mm, got ${out.far}`);
      assert.ok(out.near <= out.far + 1e-12, `flip=${flip}: near=${out.near} > far=${out.far}`);

      // Verify out.pointA genuinely lies on triangle A.
      AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
        out.pointA.x,
        out.pointA.y,
        out.pointA.z,
        v0[0],
        v0[1],
        v0[2],
        v1[0],
        v1[1],
        v1[2],
        v2[0],
        v2[1],
        v2[2],
        bary,
      );
      const px: number = bary[0]! * v0[0] + bary[1]! * v1[0] + bary[2]! * v2[0];
      const py: number = bary[0]! * v0[1] + bary[1]! * v1[1] + bary[2]! * v2[1];
      const pz: number = bary[0]! * v0[2] + bary[1]! * v1[2] + bary[2]! * v2[2];
      const distToA: number = Math.sqrt(
        (out.pointA.x - px) ** 2 + (out.pointA.y - py) ** 2 + (out.pointA.z - pz) ** 2,
      );
      assert.ok(distToA <= 1e-12, `flip=${flip}: pointA must lie on triangle A, off by ${distToA}`);

      // Normal must point inward into the box (negative X or negative Z component at edge x=0.5, z=0).
      assert.ok(
        out.normal.x < -0.5 || out.normal.z < -0.5,
        `flip=${flip}: expected inward normal into box, got (${out.normal.x}, ${out.normal.y}, ${out.normal.z})`,
      );
      const witnessed: number =
        (out.pointB.x - out.pointA.x) * out.normal.x +
        (out.pointB.y - out.pointA.y) * out.normal.y +
        (out.pointB.z - out.pointA.z) * out.normal.z;
      assert.ok(Math.abs(witnessed - out.far) < 1e-12, `flip=${flip}: witnessed=${witnessed} vs far=${out.far}`);
    }
  });

  test("brackets a 5 um thin through-cut (d = 1e-5, chord = sqrt(2)*d) without stepping over the crossing", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    const work = createClearanceWorkspace(solids);
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);

    // Slicing edge x + z = 0.5 - 1e-5: deepest interior point is 5 um inside, interior chord sqrt(2)*1e-5 m.
    const v0: readonly [number, number, number] = [0.47999, 0, 0.02];
    const v1: readonly [number, number, number] = [0.57999, 0, -0.08];
    const v2: readonly [number, number, number] = [0.56, 0.06, 0.04];

    const bary: Float64Array = new Float64Array(3);
    for (const flip of [false, true] as const) {
      const vertices: Float64Array = flip
        ? Float64Array.of(v0[0], v0[1], v0[2], v2[0], v2[1], v2[2], v1[0], v1[1], v1[2])
        : Float64Array.of(v0[0], v0[1], v0[2], v1[0], v1[1], v1[2], v2[0], v2[1], v2[2]);
      const tri: IClearanceConvex = {
        type: "convex",
        solid: TRIANGLE_SOLID,
        corners: packTriangle(vertices, 0),
        spread: 0,
      };
      const out = createClearanceReadout();
      const hit: boolean = readSurfaceDistance("apart", tri, 0, surface, 7, places, 0.05, work, out);
      assert.equal(hit, true, `flip=${flip}: thin cut must hit`);
      assert.ok(out.far < -4.5e-6, `flip=${flip}: expected deepest witness near -5e-6, got ${out.far}`);
      assert.ok(out.far >= -5.0001e-6, `flip=${flip}: depth ${out.far} cannot exceed true -5e-6`);

      AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
        out.pointA.x,
        out.pointA.y,
        out.pointA.z,
        v0[0],
        v0[1],
        v0[2],
        v1[0],
        v1[1],
        v1[2],
        v2[0],
        v2[1],
        v2[2],
        bary,
      );
      const px: number = bary[0]! * v0[0] + bary[1]! * v1[0] + bary[2]! * v2[0];
      const py: number = bary[0]! * v0[1] + bary[1]! * v1[1] + bary[2]! * v2[1];
      const pz: number = bary[0]! * v0[2] + bary[1]! * v1[2] + bary[2]! * v2[2];
      assert.ok(
        Math.hypot(out.pointA.x - px, out.pointA.y - py, out.pointA.z - pz) < 1e-12,
        `flip=${flip}: pointA must lie on triangle A`,
      );
      const witnessed: number =
        (out.pointB.x - out.pointA.x) * out.normal.x +
        (out.pointB.y - out.pointA.y) * out.normal.y +
        (out.pointB.z - out.pointA.z) * out.normal.z;
      assert.ok(Math.abs(witnessed - out.far) < 1e-12, `flip=${flip}: witnessed=${witnessed} vs far=${out.far}`);
      assert.ok(out.near <= out.far + 1e-12, `flip=${flip}: near=${out.near} > far=${out.far}`);
    }
  });

  test("does not let a shallow corner (0.01 m) mask deeper interior facet penetration (>= 0.245 m) on a closed box", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    const work = createClearanceWorkspace(solids);
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);

    // Corner 0 is 0.01 m inside the box, other two corners and centroid are outside,
    // edge midpoints are 0.245 m inside, and the triangle contains the box centre at depth 0.5 m.
    const v0: readonly [number, number, number] = [0.49, 0, -0.5];
    const v1: readonly [number, number, number] = [-1, -0.2, -0.5];
    const v2: readonly [number, number, number] = [-1, 0.2, -0.5];
    const cornerDepth: number = 0.01;
    const bary: Float64Array = new Float64Array(3);

    for (const flip of [false, true] as const) {
      const vertices: Float64Array = flip
        ? Float64Array.of(v0[0], v0[1], v0[2], v2[0], v2[1], v2[2], v1[0], v1[1], v1[2])
        : Float64Array.of(v0[0], v0[1], v0[2], v1[0], v1[1], v1[2], v2[0], v2[1], v2[2]);
      const tri: IClearanceConvex = {
        type: "convex",
        solid: TRIANGLE_SOLID,
        corners: packTriangle(vertices, 0),
        spread: 0,
      };
      const out = createClearanceReadout();
      const hit: boolean = readSurfaceDistance("apart", tri, 0, surface, 7, places, 0.05, work, out);
      assert.equal(hit, true, `flip=${flip}: must hit`);
      assert.ok(out.far <= -0.245 + 1e-12, `flip=${flip}: expected depth >= 0.245 m, got ${-out.far}`);
      const witnessed: number =
        (out.pointB.x - out.pointA.x) * out.normal.x +
        (out.pointB.y - out.pointA.y) * out.normal.y +
        (out.pointB.z - out.pointA.z) * out.normal.z;
      assert.ok(Math.abs(witnessed - out.far) < 1e-12, `flip=${flip}: witnessed=${witnessed} vs far=${out.far}`);
      // With a stationary wall and the 0.01 m corner residual already in `left`, extra facet
      // correction `radius - witnessed - cornerDepth` must remain strictly positive (>= 0.235 m).
      assert.ok(-witnessed - cornerDepth >= 0.235 - 1e-12, `flip=${flip}: extra facet depth=${-witnessed - cornerDepth}`);

      AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
        out.pointA.x,
        out.pointA.y,
        out.pointA.z,
        v0[0],
        v0[1],
        v0[2],
        v1[0],
        v1[1],
        v1[2],
        v2[0],
        v2[1],
        v2[2],
        bary,
      );
      const px: number = bary[0]! * v0[0] + bary[1]! * v1[0] + bary[2]! * v2[0];
      const py: number = bary[0]! * v0[1] + bary[1]! * v1[1] + bary[2]! * v2[1];
      const pz: number = bary[0]! * v0[2] + bary[1]! * v1[2] + bary[2]! * v2[2];
      assert.ok(
        Math.hypot(out.pointA.x - px, out.pointA.y - py, out.pointA.z - pz) < 1e-12,
        `flip=${flip}: pointA must lie on triangle A`,
      );
    }
  });

  test("detects an embedded triangle in a disconnected open mesh in both triangle orders and query directions", (): void => {
    const buildDisconnected = (embeddedFirst: boolean): IAutoMovieRigSolidMesh => {
      const outside = [2, 0, -0.5, 2, 0.1, -0.5, 2, 0, -0.4];
      const inside = [0, 0, -0.5, 0, 0.1, -0.5, 0, 0, -0.4];
      const positions: number[] = embeddedFirst ? [...inside, ...outside] : [...outside, ...inside];
      return {
        kind: "mesh",
        id: embeddedFirst ? "inside-first" : "outside-first",
        material: "cloth",
        closed: false,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        positions: Float64Array.from(positions),
        indices: Uint32Array.of(0, 1, 2, 3, 4, 5),
      };
    };

    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const depthsAtoB: number[] = [];
    const depthsBtoA: number[] = [];
    for (const embeddedFirst of [false, true] as const) {
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({
        links: [
          { parent: -1, line: null, solids: [buildDisconnected(embeddedFirst)] },
          { parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] },
        ],
      });
      assert.ok(prepared.success);
      const openSolids = gatherClearanceSolids(prepared.value, 0, 1e-4);
      const boxSolids = gatherClearanceSolids(prepared.value, 1, 1e-4);
      const openSurface: IClearanceSurface = openSolids[0] as IClearanceSurface;
      const boxSurface: IClearanceSurface = boxSolids[0] as IClearanceSurface;
      const work = createClearanceWorkspace([...openSolids, ...boxSolids]);

      const outAB = createClearanceReadout();
      const hitAB: boolean = readSurfaceDistance("apart", openSurface, 0, boxSurface, 7, places, 0.01, work, outAB);
      assert.equal(hitAB, true, `embeddedFirst=${embeddedFirst} A->B must detect embedded triangle`);
      assert.ok(outAB.far <= -0.4 + 1e-9, `embeddedFirst=${embeddedFirst} A->B far=${outAB.far}`);
      depthsAtoB.push(outAB.far);

      const outBA = createClearanceReadout();
      const hitBA: boolean = readSurfaceDistance("apart", boxSurface, 7, openSurface, 0, places, 0.01, work, outBA);
      assert.equal(hitBA, true, `embeddedFirst=${embeddedFirst} B->A must detect embedded triangle`);
      assert.ok(outBA.far <= -0.4 + 1e-9, `embeddedFirst=${embeddedFirst} B->A far=${outBA.far}`);
      depthsBtoA.push(outBA.far);
    }
    assert.ok(Math.abs(depthsAtoB[0]! - depthsAtoB[1]!) < 1e-12, `order mismatch A->B: ${depthsAtoB}`);
    assert.ok(Math.abs(depthsBtoA[0]! - depthsBtoA[1]!) < 1e-12, `order mismatch B->A: ${depthsBtoA}`);
  });

  test.each([32, 64, 128])("asks for the side of a surface once for each part that hangs together: %i sides", (sides): void => {
    const stick = (id: string, radius: number, x: number, z: number): IAutoMovieRigSolidMesh => {
      const { positions, ...rest } = closedCylinder(radius, 0.05, sides);
      return { ...rest, id, positions: Float64Array.from(positions, (value, at) => value + [x, 0, z][at % 3]!) };
    };
    const place = (solid: IAutoMovieRigSolidMesh): IClearanceSurface => {
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: [{ parent: -1, line: null, solids: [solid] }] });
      assert.ok(prepared.success);
      return gatherClearanceSolids(prepared.value, 0, 1e-4)[0] as IClearanceSurface;
    };
    let rays: number = 0;
    const wall: IClearanceSurface = place(stick("wall", 0.2, 0, 0));
    const counted: IClearanceSurface = {
      ...wall,
      holds: (...given): boolean => {
        ++rays;
        return wall.holds(...given);
      },
    };
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const read = (x: number, z: number): number => {
      rays = 0;
      const thin: IClearanceSurface = place(stick("thin", 0.01, x, z));
      const out = createClearanceReadout();
      const isNear: boolean = readSurfaceDistance("apart", thin, 0, counted, 7, places, 0.1, createClearanceWorkspace([thin, counted]), out);
      assert.equal(isNear, true);
      return out.far;
    };
    // The stick stands 0.03 m beside the wall, where the box of the wall holds none of its corners.
    const beside: number = read(0.24, 0);
    assert.ok(Math.abs(beside - 0.03) < 0.002, `${beside}`);
    assert.equal(rays, 0);
    // On the diagonal the box of the wall holds the whole stick, so only a ray tells on which side it stands.
    const diagonal: number = read(0.165, 0.165);
    assert.ok(Math.abs(diagonal - (0.165 * Math.SQRT2 - 0.21)) < 0.002, `${diagonal}`);
    assert.ok(rays >= 1 && rays <= 2, `${rays} rays for one part`);
  });

  test("the depth of a cut is refined no further than it is asked", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedUnitBoxTopAtZero()] }],
    });
    assert.ok(prepared.success);
    const solids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const surface: IClearanceSurface = solids[0] as IClearanceSurface;
    let rays: number = 0;
    const counted: IClearanceSurface = {
      ...surface,
      holds: (...given): boolean => {
        ++rays;
        return surface.holds(...given);
      },
    };
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    // Cuts over an edge as above, 3 mm and 5 um deep.
    const [deepCut, thinCut] = [0.474, 0.47999].map((x): IClearanceConvex => ({
      type: "convex",
      solid: TRIANGLE_SOLID,
      corners: packTriangle(Float64Array.of(x, 0, 0.02, x + 0.1, 0, -0.08, 0.56, 0.06, 0.04), 0),
      spread: 0,
    })) as [IClearanceConvex, IClearanceConvex];
    const read = (tri: IClearanceConvex, tolerance?: number): readonly [number, number] => {
      rays = 0;
      const out = createClearanceReadout();
      assert.ok(readSurfaceDistance("apart", tri, 0, counted, 7, places, 0.05, createClearanceWorkspace(solids), out, {
        refineNear: false, ...(tolerance !== undefined && { tolerance }),
      }));
      return [out.far, rays];
    };
    for (const tri of [deepCut, thinCut]) {
      const [deep, all] = read(tri);
      let least: number = all;
      for (const tolerance of [1e-5, 1e-4, 1e-3]) {
        const [far, some] = read(tri, tolerance);
        assert.ok(far >= deep && far <= deep + tolerance, `${far} instead of ${deep} within ${tolerance}`);
        assert.ok(some <= least, `${some} rays at ${tolerance} m and ${least} at a finer one`);
        least = some;
      }
      // A cut thinner than what is asked is not bracketed down to its own width.
      if (tri === thinCut) assert.ok(least <= all - 5, `${least} rays of ${all}`);
    }
  });

  test("outsideProven skips ray-parity holds on non-cutting triangles and refineNear=false skips moveOut with bit-exact witness parity", (): void => {
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [closedCylinder(0.1, 0.2, 24)] }],
    });
    assert.ok(prepared.success);
    const baseSolids = gatherClearanceSolids(prepared.value, 0, 1e-4);
    const baseSurface: IClearanceSurface = baseSolids[0] as IClearanceSurface;

    let fullHoldsCalls: number = 0;
    let fastHoldsCalls: number = 0;
    const countedFull: IClearanceSurface = {
      ...baseSurface,
      holds: (tree, x, y, z): boolean => {
        ++fullHoldsCalls;
        return baseSurface.holds(tree, x, y, z);
      },
    };
    const countedFast: IClearanceSurface = {
      ...baseSurface,
      holds: (tree, x, y, z): boolean => {
        ++fastHoldsCalls;
        return baseSurface.holds(tree, x, y, z);
      },
    };

    // 1. Non-cutting triangle strictly outside the cylinder: outsideProven skips holds() completely with bit-exact parity.
    const outsideTri: IClearanceConvex = {
      type: "convex",
      solid: TRIANGLE_SOLID,
      corners: packTriangle(Float64Array.of(0.105, -0.02, -0.02, 0.105, 0.02, -0.02, 0.105, 0, 0.02), 0),
      spread: 0,
    };
    const workFull = createClearanceWorkspace([countedFull]);
    const workFast = createClearanceWorkspace([countedFast]);
    const outFull = createClearanceReadout();
    const outFast = createClearanceReadout();
    const hitFull: boolean = readSurfaceDistance("apart", outsideTri, 0, countedFull, 7, places, 0.02, workFull, outFull);
    const hitFast: boolean = readSurfaceDistance("apart", outsideTri, 0, countedFast, 7, places, 0.02, workFast, outFast, {
      outsideProven: true,
      refineNear: false,
    });
    assert.equal(hitFast, hitFull);
    assert.ok(fullHoldsCalls > 0);
    assert.equal(fastHoldsCalls, 0, "outsideProven must skip ray-parity holds() on non-cutting outside triangles");
    assert.equal(Object.is(outFast.near, outFull.near), true);
    assert.equal(Object.is(outFast.far, outFull.far), true);
    assert.equal(Object.is(outFast.pointA.x, outFull.pointA.x), true);
    assert.equal(Object.is(outFast.pointB.x, outFull.pointB.x), true);
    assert.equal(Object.is(outFast.normal.x, outFull.normal.x), true);
    assert.deepEqual(outFast.pointA, outFull.pointA);
    assert.deepEqual(outFast.pointB, outFull.pointB);
    assert.deepEqual(outFast.normal, outFull.normal);

    // 2. Cutting triangle bridging across the cylinder: refineNear=false skips moveOut while keeping bit-exact witness.
    fullHoldsCalls = 0;
    fastHoldsCalls = 0;
    const cuttingTri: IClearanceConvex = {
      type: "convex",
      solid: TRIANGLE_SOLID,
      corners: packTriangle(Float64Array.of(0.095, -0.02, -0.06, 0.095, 0.02, -0.06, 0.095, 0, 0.06), 0),
      spread: 0,
    };
    const cutFull: boolean = readSurfaceDistance("apart", cuttingTri, 0, countedFull, 7, places, 0.02, workFull, outFull);
    const cutFast: boolean = readSurfaceDistance("apart", cuttingTri, 0, countedFast, 7, places, 0.02, workFast, outFast, {
      outsideProven: true,
      refineNear: false,
    });
    assert.equal(cutFast, cutFull);
    assert.ok(cutFast);
    assert.ok(fastHoldsCalls < fullHoldsCalls, `refineNear=false must skip moveOut holds (${fastHoldsCalls} < ${fullHoldsCalls})`);
    assert.ok(outFast.near <= outFast.far, "refineNear=false must preserve conservative lower bound");
    assert.equal(outFast.exhausted, true, "refineNear=false must mark unrefined lower bound as exhausted");
    assert.equal(Object.is(outFast.far, outFull.far), true);
    assert.equal(Object.is(outFast.pointA.x, outFull.pointA.x), true);
    assert.equal(Object.is(outFast.pointA.y, outFull.pointA.y), true);
    assert.equal(Object.is(outFast.pointA.z, outFull.pointA.z), true);
    assert.equal(Object.is(outFast.pointB.x, outFull.pointB.x), true);
    assert.equal(Object.is(outFast.pointB.y, outFull.pointB.y), true);
    assert.equal(Object.is(outFast.pointB.z, outFull.pointB.z), true);
    assert.equal(Object.is(outFast.normal.x, outFull.normal.x), true);
    assert.equal(Object.is(outFast.normal.y, outFull.normal.y), true);
    assert.equal(Object.is(outFast.normal.z, outFull.normal.z), true);
  });
});
