import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseClose } from "./ILooseClose";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseStep } from "./ILooseStep";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { meetMeshes } from "./meetMeshes";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { sweepMeshes } from "./sweepMeshes";

describe("meetMeshes and pressFacets kinetic friction and interior penetration depth", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };
  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  test("meetMeshes applies sliding (0.2) friction during sustained fast tangent slip, zero tangential work on common translation, and N=0 when separated", (): void => {
    const H: number = 1 / 960;
    const rule = {
      statement: 1,
      kind: "meets" as const,
      still: 1 as const,
      friction: 0.8,
      sliding: 0.2,
      restitution: 0,
      resists: 0,
      breaks: null,
      give: null,
      layers: [],
    };
    const cross: ILooseCross = {
      first: 0,
      second: 1,
      near: 0.02,
      kinds: [0, 0],
      rule: rule as unknown as ILooseCross["rule"],
    };

    const runMeet = (
      ptY: number,
      slipVx: number,
      commonVx: number,
    ) => {
      const before = Float64Array.of(
        0, 0.02, 0,
        -1, 0, -1,
        1, 0, -1,
        0, 0, 1,
      );
      const places = before.slice();
      // Point 0 moves by (slipVx + commonVx) * H in X and drops to ptY in Y; triangle moves by commonVx * H in X.
      places[0]! += (slipVx + commonVx) * H;
      places[1] = ptY;
      for (let k: number = 1; k < 4; ++k) places[3 * k]! += commonVx * H;
      const speeds = Float64Array.of(
        slipVx + commonVx, 0, 0,
        commonVx, 0, 0,
        commonVx, 0, 0,
        commonVx, 0, 0,
      );
      const laps = new Map();
      const sweep = {
        length: H,
        places,
        before,
        lightness: Float64Array.of(1, 0, 0, 0),
        forces: new Float64Array(12),
        states: new Float64Array(0),
        inerts: new Float64Array(0),
        thrusts: new Float64Array(0),
        moved: new Float64Array(0),
      };
      const run = {
        one: {
          owners: [0, 1, 1, 1],
          meshes: { areas: Float64Array.of(1, 1, 1, 1), kinds: new Uint32Array(4) },
          distance: 1e-4,
          props: { gravity: { x: 0, y: -9.81, z: 0 } },
        },
        sweep,
        from: { speeds, give: 0 },
        glues: [],
        laps,
        bounces: [],
      } as unknown as ILooseRun;
      const close: readonly ILooseClose[] = [{
        points: [0, 1, 2, 3],
        shares: [1, -1 / 3, -1 / 3, -1 / 3],
        own: 1,
        up: [0, 1, 0],
        gap: 0.02,
        need: 0.02,
        still: 1,
        cross,
      }];
      meetMeshes(run, close);
      return { fx: sweep.forces[0]!, fy: sweep.forces[1]!, fz: sweep.forces[2]!, lapsSize: laps.size };
    };

    // 1. Sustained fast tangent slip (vx = 5 m/s, penetration depth = 0.005 m): N > 0, |Ft| = 0.2 * N, Ft * vrel <= 0.
    const sliding = runMeet(0.015, 5, 0);
    assert.ok(sliding.fy > 0, `expected N > 0, got ${sliding.fy}`);
    assert.ok(sliding.fx < 0, `expected friction opposing +x slip, got ${sliding.fx}`);
    assert.ok(
      Math.abs(Math.abs(sliding.fx) - 0.2 * sliding.fy) < 1e-9,
      `expected kinetic |Ft| = 0.2 * N (${0.2 * sliding.fy}), got ${Math.abs(sliding.fx)}`,
    );

    // 2. Common translation (slipVx = 0, commonVx = 5 m/s): zero tangential force relative to normal load.
    const common = runMeet(0.015, 0, 5);
    assert.ok(common.fy > 0);
    assert.ok(Math.abs(common.fx) <= 1e-12 * common.fy, `common translation must give zero tangential force, got ${common.fx} (N=${common.fy})`);

    // 3. Separated (ptY = 0.05 > need = 0.02): N = 0, Ft = 0.
    const sep = runMeet(0.05, 5, 0);
    assert.equal(sep.fy, 0);
    assert.equal(sep.fx, 0);
    assert.equal(sep.lapsSize, 0);
  });

  test("pressFacets records unresolved interior penetration depth and witness when all 3 corners are pinned around a sphere", (): void => {
    const H: number = 1 / 960;
    // Large equilateral-ish triangle on y = 0 with all 3 corners pinned (radius 0.001) at distance ~1 m from origin;
    // sphere of radius 0.15 centered at (0, 0.05, 0) intersects ONLY the face interior (depth ~0.10 m) and misses all 3 corners!
    const clothRig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "cloth",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "linen", friction: 0.8, sliding: 0.2, restitution: 0 }],
        loose: [{
          type: "sheet",
          id: "sheet",
          triangles: Uint32Array.of(0, 1, 2),
          thickness: 0.002,
          density: 0.2,
          stretch: 1000,
          shear: 500,
          bend: 0,
          material: "linen",
          damping: 0,
          rest: Float64Array.of(-1, 0, -1, 1, 0, -1, 0, 0, 1),
          fixed: [{ link: "root", points: Uint32Array.of(0, 1, 2) }],
        }],
      },
      digest: "cloth-pinned",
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
    const one = prepareLoose(createFindingReport("pressFacets-interior"), {
      bodies: [{
        body: 0,
        rig: clothRig,
        loose: [0],
        shape: [],
        pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
      }],
      led: [{
        body: 9,
        link: 0,
        solid: { kind: "sphere", id: "ball", material: "steel", radius: 0.15, transform: { position: zero, rotation: still } },
        material: { id: "steel", friction: 0.8, sliding: 0.2, restitution: 0 },
        move: { place: stillCurve("place", [0, 0.05, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) },
      }],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: [],
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1, state);
    const dummy: ILooseStep = {
      second: H, length: H, state,
      touches: [], laps: [], unlapped: [], hits: [], strikes: [], loads: [], pushes: [],
      left: 0, way: 0, missed: 0, depth: 0, parted: [], dropped: [], snapped: [], loosened: [], freed: [],
    };
    const swept = sweepMeshes(one, span, state, dummy, 0, null, { left: 1e9 }, false);
    assert.ok(swept.step.depth > 0.05, `expected unresolved interior depth > 0.05 m, got ${swept.step.depth}`);
    assert.ok(swept.step.touches.length > 0, "expected touch pair and witness for interior penetration");
    const touch = swept.step.touches[0]!;
    assert.ok(touch.depth > 0.05, `expected touch.depth > 0.05, got ${touch.depth}`);
    assert.ok(Math.hypot(touch.load.point[0]!, touch.load.point[2]!) < 0.2, `witness near face interior: ${touch.load.point}`);
  });
});
