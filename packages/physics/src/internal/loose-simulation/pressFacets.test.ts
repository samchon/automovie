import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolidMesh,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseRun } from "./ILooseRun";
import { createState } from "./createState";
import { createUpright } from "./createUpright";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { pressFacets } from "./pressFacets";

function stillCurve(
  kind: IAutoMovieStagedCurve["kind"],
  values: readonly number[],
): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 3 | 4,
    times: Float64Array.of(0, 10),
    coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
  };
}

function closedCylinder(radius: number, halfHeight: number, sides: number): IAutoMovieRigSolidMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row <= 1; ++row) {
    const y: number = row === 0 ? -halfHeight : halfHeight;
    for (let col: number = 0; col < sides; ++col) {
      const angle: number = (2 * Math.PI * col) / sides;
      positions.push(radius * AutoMovieGeometryMath.cos(angle), y, radius * AutoMovieGeometryMath.sin(angle));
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

function closedUnitBoxTopAtZero(): IAutoMovieRigSolidMesh {
  return {
    kind: "mesh",
    id: "unitBox",
    material: "stone",
    closed: true,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    positions: Float64Array.of(
      -0.5, -0.5, -1,
      0.5, -0.5, -1,
      0.5, 0.5, -1,
      -0.5, 0.5, -1,
      -0.5, -0.5, 0,
      0.5, -0.5, 0,
      0.5, 0.5, 0,
      -0.5, 0.5, 0,
    ),
    indices: Uint32Array.of(
      4, 5, 6, 4, 6, 7,
      0, 2, 1, 0, 3, 2,
      1, 2, 6, 1, 6, 5,
      0, 4, 7, 0, 7, 3,
      3, 7, 6, 3, 6, 2,
      0, 1, 5, 0, 5, 4,
    ),
  };
}

describe("pressFacets bridging and grazing closed-surface triangles", (): void => {
  test("pushes a grazing cloth triangle strictly outward by bounded witnessed depth", (): void => {
    const cylRadius: number = 0.11;
    const thickness: number = 0.001;
    const cylinder: IAutoMovieRigSolidMesh = closedCylinder(cylRadius, 0.25, 20);
    const stands = {
      place: stillCurve("place", [0, 0, 0]),
      attitude: stillCurve("attitude", [0, 0, 0, 1]),
    };

    for (const flip of [false, true] as const) {
      for (let step: number = 0; step < 8; ++step) {
        const theta: number = (2 * Math.PI * (step + 0.2)) / 8;
        const nx: number = AutoMovieGeometryMath.cos(theta);
        const nz: number = AutoMovieGeometryMath.sin(theta);
        const tx: number = -nz;
        const tz: number = nx;
        const apothem: number = cylRadius * AutoMovieGeometryMath.cos(Math.PI / 20);
        const rCut: number = apothem - 0.001;
        const halfSpan: number = 0.045;
        const p0x: number = rCut * nx - halfSpan * tx;
        const p0z: number = rCut * nz - halfSpan * tz;
        const p1x: number = rCut * nx + halfSpan * tx;
        const p1z: number = rCut * nz + halfSpan * tz;
        const p2x: number = (cylRadius + 0.015) * nx;
        const p2z: number = (cylRadius + 0.015) * nz;
        const rest: Float64Array = flip
          ? Float64Array.of(p0x, -0.02, p0z, p2x, 0.04, p2z, p1x, -0.02, p1z)
          : Float64Array.of(p0x, -0.02, p0z, p1x, -0.02, p1z, p2x, 0.04, p2z);

        const clothRig: IAutoMovieResolvedRig = {
          rig: {
            type: "rig",
            id: "cloth",
            links: [{ id: "root", mass: null, solids: [] }],
            materials: [{ id: "knit" }],
            loose: [
              {
                type: "sheet",
                id: "patch",
                triangles: Uint32Array.of(0, 1, 2),
                thickness,
                density: 0.2,
                stretch: 100,
                shear: 10,
                bend: 1e-4,
                material: "knit",
                damping: 0,
                rest,
                fixed: [],
              },
            ],
          },
          digest: "cloth",
          links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
          coordinates: [],
          sites: [],
          shares: [],
          couplings: [],
          ends: [],
          carriers: [],
          symmetries: [],
          mass: null,
        };

        const one = prepareLoose(createFindingReport("pressFacets-grazing"), {
          bodies: [
            {
              body: 0,
              rig: clothRig,
              loose: [0],
              shape: [],
              pieces: {
                body: 0,
                interval: { start: 0, end: 1 },
                holder: -1,
                ...stands,
                coordinates: [],
                still: new Float64Array(0),
              },
            },
          ],
          led: [
            {
              body: 1,
              link: 0,
              solid: cylinder,
              material: null,
              move: stands,
            },
          ],
          holds: [],
          contacts: [],
          changes: [],
          laws: [],
          gravity: { x: 0, y: 0, z: 0 },
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          interval: { start: 0, end: 1 / 60 },
          start: [],
          most: 1e9,
        });

        const state = createState(one, layStart(one, 0), 0, one.rest);
        const span = prepareSpan(one, 0, 1, state);
        const before: Float64Array = state.places.slice();
        const places: Float64Array = state.places.slice();
        const stillFrame: Float64Array = createUpright();
        const lightness: Float64Array = Float64Array.from(one.masses, (m) =>
          m > 0 ? 1 / m : 0,
        );
        const gaps: Float64Array = new Float64Array(3 * one.solids.length);
        gaps.fill(-Infinity);
        const run: ILooseRun = {
          one,
          meshes: span.meshes!,
          sweep: {
            length: 1 / 960,
            places,
            before,
            lightness,
            forces: new Float64Array(places.length),
            states: state.rigids,
            inerts: new Float64Array(7 * one.rigids.length),
            thrusts: new Float64Array(6 * one.rigids.length),
            moved: new Float64Array(6 * one.rigids.length),
          },
          from: state,
          kept: state,
          frames: [[stillFrame, stillFrame]],
          radii: Float64Array.of(thickness / 2, thickness / 2, thickness / 2),
          room: {
            gaps,
            spots: new Float64Array(9 * one.solids.length),
            facets: new Map(),
          },
          left: new Map(),
          glues: [],
          touches: new Map(),
          laps: new Map(),
          bounces: [],
          loosened: [],
          unlapped: [],
          end: 1 / 960,
        };

        assert.equal(one.solids.length, 1, "expected 1 solid");
        assert.equal(span.meshes!.walls.size, 1, "expected 1 wall");
        assert.ok(span.meshes!.solids[0] !== null, "expected prepared clearance solid");
        pressFacets(run);
        assert.ok(run.touches.size > 0, `expected touch, room.facets=${run.room.facets.size}`);

        let maxRadialMove: number = -Infinity;
        for (let i: number = 0; i < 3; ++i) {
          const dx: number = places[3 * i]! - before[3 * i]!;
          const dy: number = places[3 * i + 1]! - before[3 * i + 1]!;
          const dz: number = places[3 * i + 2]! - before[3 * i + 2]!;
          const radialDelta: number = dx * nx + dz * nz;
          const totalMove: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
          assert.ok(
            radialDelta >= -1e-12,
            `flip=${flip} step=${step} v${i}: pulled inward by ${radialDelta}`,
          );
          assert.ok(
            totalMove < 0.005,
            `flip=${flip} step=${step} v${i}: over-pushed by ${totalMove} m`,
          );
          maxRadialMove = Math.max(maxRadialMove, radialDelta);
        }
        assert.ok(
          maxRadialMove > 0.0002,
          `flip=${flip} step=${step}: expected outward facet push, got maxRadialMove=${maxRadialMove}`,
        );
      }
    }
  });

  function parallel(gap: number, radius: number, count: number): ILooseRun {
    const box: IAutoMovieRigSolidMesh = closedUnitBoxTopAtZero();
    const stands = {
      place: stillCurve("place", [0, 0, 0]),
      attitude: stillCurve("attitude", [0, 0, 0, 1]),
    };
    const rest: Float64Array = Float64Array.of(-0.1, -0.1, gap, 0.1, -0.1, gap, -0.1, 0.1, gap);
    const clothRig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "cloth",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "knit" }],
        loose: [
          {
            type: "sheet",
            id: "patch",
            triangles: Uint32Array.of(0, 1, 2),
            thickness: 0.001,
            density: 0.2,
            stretch: 100,
            shear: 10,
            bend: 1e-4,
            material: "knit",
            damping: 0,
            rest,
            fixed: [],
          },
        ],
      },
      digest: "cloth-touch-band",
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: null,
    };
    const one = prepareLoose(createFindingReport("pressFacets-touch-band"), {
      bodies: [
        {
          body: 0,
          rig: clothRig,
          loose: [0],
          shape: [],
          pieces: {
            body: 0,
            interval: { start: 0, end: 1 },
            holder: -1,
            ...stands,
            coordinates: [],
            still: new Float64Array(0),
          },
        },
      ],
      led: Array.from({ length: count }, (_, link) => ({
        body: 1, link, solid: link === 0 ? box : { ...box, id: `box${link}` }, material: null, move: stands,
      })),
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: 0, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 / 60 },
      start: [],
      most: 1e9,
    });

    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1, state);
    const before: Float64Array = state.places.slice();
    const places: Float64Array = state.places.slice();
    const stillFrame: Float64Array = createUpright();
    const lightness: Float64Array = Float64Array.from(one.masses, (m) => (m > 0 ? 1 / m : 0));
    const gaps: Float64Array = new Float64Array(3 * one.solids.length);
    gaps.fill(-Infinity);
    const run: ILooseRun = {
      one,
      meshes: span.meshes!,
      sweep: {
        length: 1 / 960,
        places,
        before,
        lightness,
        forces: new Float64Array(places.length),
        states: state.rigids,
        inerts: new Float64Array(7 * one.rigids.length),
        thrusts: new Float64Array(6 * one.rigids.length),
        moved: new Float64Array(6 * one.rigids.length),
      },
      from: state,
      kept: state,
      frames: Array.from({ length: count }, () => [stillFrame, stillFrame] as const),
      radii: Float64Array.of(radius, radius, radius),
      room: {
        gaps,
        spots: new Float64Array(9 * one.solids.length),
        facets: new Map(),
      },
      left: new Map(),
      glues: [],
      touches: new Map(),
      laps: new Map(),
      bounces: [],
      loosened: [],
      unlapped: [],
      end: 1 / 960,
    };

    return run;
  }

  test("a sweep past a distant sheet reads its indices without per-facet views", (): void => {
    for (const count of [32, 64]) {
      const run: ILooseRun = parallel(1, 0, 1);
      let views: number = 0;
      class Facets extends Uint32Array {
        public override subarray(begin?: number, end?: number) {
          ++views;
          return super.subarray(begin, end);
        }
      }
      const facets = new Facets(3 * count);
      for (let i: number = 0; i < facets.length; ++i) facets[i] = i % 3;
      const one = { ...run.one, meshes: { ...run.one.meshes!, facets } };
      pressFacets({ ...run, one });
      assert.deepEqual(run.sweep.places, run.sweep.before);
      assert.equal(run.touches.size, 0);
      assert.equal(views, 0, `${views} views for ${count} facets`);
    }
  });

  test("applies no false push to a parallel triangle at z = 2^-31 in the touch band above a closed unit box", (): void => {
    // Zero facet radius tests that witnessed = +2^-31 > 0 yields depth <= 0 (no fabricated push).
    const run: ILooseRun = parallel(1 / 2_147_483_648, 0, 1);
    const { places, before } = run.sweep;
    pressFacets(run);
    assert.equal(run.touches.size, 0, "touch-band parallel triangle with positive gap must not register a contact push");
    for (let i: number = 0; i < places.length; ++i)
      assert.equal(places[i], before[i], `coordinate ${i} must remain untouched`);
  });

  test("a triangle above a support is told as near only within the stated way, and is not pushed", (): void => {
    const [gap, radius]: [number, number] = [0.002, 0.0005];
    for (const within of [0.001, 0.003]) {
      const run: ILooseRun = parallel(gap, radius, 1);
      const list: ILooseRun.ILean[] = [];
      pressFacets({ ...run, leans: { within, list } });
      // Its middle lacks the gap without its radius to the support.
      assert.equal(list.length, within > gap - radius ? 1 : 0);
      assert.deepEqual(run.sweep.places, run.sweep.before);
      for (const { up, need, shares, gap: lacks } of list) {
        assert.ok(Math.abs(up[2] - 1) < 1e-9 && Math.abs(need - radius) < 1e-9 && Math.abs(lacks - gap + radius) < 1e-9, JSON.stringify({ up, need, lacks }));
        assert.ok(Math.abs(shares.reduce((sum, share) => sum + share, 0) - 1) < 1e-9, String(shares));
      }
    }
  });

  test("a place that was kept is told behind the nearest one with the plane that lies below it now", (): void => {
    const [gap, radius]: [number, number] = [0.002, 0.0005];
    const run: ILooseRun = parallel(gap, radius, 1);
    const old: ILooseRun.ILean = {
      pair: 0, points: [0, 1, 2], shares: [0.25, 0.25, 0.5], up: [1, 0, 0], need: 5, gap: 0, friction: 0, push: 3, pull: Float64Array.of(0, 1, 0),
    };
    const list: ILooseRun.ILean[] = [];
    pressFacets({ ...run, leans: { within: 0.003, list, kept: new Map([[0, [old]], [1, [old]]]) } });
    assert.equal(list.length, 2);
    const { up, need, gap: lacks, shares, push, pull }: ILooseRun.ILean = list[1]!;
    assert.ok(Math.abs(up[2] - 1) < 1e-9 && Math.abs(need - radius) < 1e-9 && Math.abs(lacks - gap + radius) < 1e-9, JSON.stringify({ up, need, lacks }));
    assert.deepEqual({ shares, push, pull }, { shares: old.shares, push: old.push, pull: old.pull });
  });

  test("a second support reads the triangle moved by the first in the same sweep", (): void => {
    for (const gap of [-0.0002, 0.0002, 0.00049]) {
      const together: ILooseRun = parallel(gap, 0.0005, 2);
      const apart: ILooseRun = parallel(gap, 0.0005, 2);
      pressFacets(together);
      // Splitting only the traversal forces a fresh packing for each wall.
      assert.deepEqual([...together.room.facets.keys()], [0, 1]);
      for (const [key, wall] of apart.meshes.walls)
        pressFacets({ ...apart, meshes: { ...apart.meshes, walls: new Map([[key, wall]]) } });
      assert.equal(apart.touches.size, 2);
      assert.deepEqual(together.sweep.places, apart.sweep.places);
      assert.deepEqual(together.sweep.forces, apart.sweep.forces);
      assert.deepEqual([...together.touches.values()], [...apart.touches.values()]);
    }
  });
});
