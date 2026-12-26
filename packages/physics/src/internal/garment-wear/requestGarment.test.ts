import type { IAutoMovieRigLooseSheet, IAutoMovieRigSolidMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { prepareLoose } from "../loose-simulation/prepareLoose";
import { settleLoose } from "../loose-simulation/settleLoose";
import { settleLooseRest } from "../loose-simulation/settleLooseRest";
import { readGarmentNear } from "./readGarmentNear";
import { requestGarment } from "./requestGarment";

describe("requestGarment closing-ramp, thickness, and budget regression guard D", (): void => {
  const gravity = { x: 0, y: -9.81, z: 0 };

  function makeSheet(
    pointCount: number,
    triCount: number,
    thickness: number,
    withPanels: boolean = false,
  ): IAutoMovieRigLooseSheet {
    const rest: Float64Array = new Float64Array(3 * pointCount);
    for (let i: number = 0; i < pointCount; ++i) {
      rest[3 * i] = i * 0.1;
      rest[3 * i + 1] = 0;
      rest[3 * i + 2] = 0;
    }
    const triangles: Uint32Array = new Uint32Array(3 * triCount);
    for (let t: number = 0; t < triCount; ++t) {
      triangles[3 * t] = t % pointCount;
      triangles[3 * t + 1] = (t + 1) % pointCount;
      triangles[3 * t + 2] = (t + 2) % pointCount;
    }
    return {
      type: "sheet",
      id: "garment",
      triangles,
      thickness,
      density: 0.2,
      stretch: 1000,
      shear: 500,
      bend: 1e-5,
      material: "linen",
      damping: 0.1,
      rest,
      fixed: [],
      ...(withPanels && {
        panels: [
          { triangles: Uint32Array.of(0), thickness: 0.006 } as unknown as NonNullable<IAutoMovieRigLooseSheet["panels"]>[number],
          { triangles: Uint32Array.of(0) } as unknown as NonNullable<IAutoMovieRigLooseSheet["panels"]>[number],
        ],
      }),
    };
  }

  function makeSolid(): IAutoMovieRigSolidMesh {
    return {
      kind: "mesh",
      id: "skin",
      material: "skin",
      closed: true,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
      indices: Uint32Array.of(0, 1, 2),
    };
  }

  test("matches every settled place and finding of a zero field through four full windows", (): void => {
    const sweeps: number[] = [];
    const zero = { x: 0, y: 0, z: 0 };
    for (const size of [0.1, 0.2]) {
      const sheet: IAutoMovieRigLooseSheet = {
        ...makeSheet(6, 2, 0.002),
        rest: Float64Array.of(
          0, 0, 0, size, 0, 0, 0, 0, size,
          0, 0.02, 0, size, 0.02, 0, 0, 0.02, size,
        ),
        triangles: Uint32Array.of(0, 1, 2, 3, 4, 5),
        across: 400,
        shear: 50,
      };
      for (const draw of [true, false]) {
        // Two separated levels keep a stitch open. The free panels keep falling
        // during the weight pass. Neither request can finish at rest early.
        const props = requestGarment(
          sheet, sheet.thickness, [],
          draw ? [{ particle: 0, height: 0 }, { particle: 3, height: 0.02 }] : [],
          draw ? [[0, 3]] : [], draw ? zero : { ...zero, y: -0.2 }, draw ? 1 / 4 : 1 / 2,
        );
        // A zero field takes the general per-step force path on the same input.
        const reference = settleLooseRest({
          ...props,
          laws: [{
            type: "field", statement: 10, size: null, on: [0],
            during: { start: 0, end: Infinity }, even: zero, central: 0,
            in: { type: "link", body: 1, link: 0, at: {
              position: zero, rotation: { ...zero, w: 1 },
            } },
          }],
        });
        const settled = settleLooseRest(props);
        assert.deepEqual(settled, reference);
        assert.equal(settled.success, false);
        assert.ok(settled.errors.some(({ kind }) => kind === "undecided"));
        if (!draw) assert.ok(settled.value[1]! < 0);
        // Preparation copies the declaration. Count on the sheet the solver reads.
        const one = prepareLoose(createFindingReport("settling"), props);
        let yields: number = 0;
        let staticChecks: number = 0;
        // Static eligibility reads both properties. Each completed sweep checks yield.
        Object.defineProperties(one.meshes!.sheets[0]!.sheet.sheet, {
          weaker: { get(): undefined { ++staticChecks; return undefined; } },
          yields: { get(): undefined { ++yields; return undefined; } },
        });
        const measured = settleLoose(one, { left: props.most }, true);
        assert.deepEqual(measured.places, settled.value);
        sweeps.push(yields - staticChecks);
      }
    }
    assert.deepEqual(sweeps, [240, 480, 240, 480]);
  });

  test("omits closing ramp when no stitches and level errors <= near, and enables min(0.125, seconds/2) otherwise", (): void => {
    const thickness: number = 0.004;
    const near: number = readGarmentNear(thickness);
    assert.equal(near, 0.001);
    const sheet: IAutoMovieRigLooseSheet = makeSheet(3, 1, thickness, true);

    // 1. No stitches and level error <= near: no closes property on level hold, full settling time retained.
    const quiet = requestGarment(sheet, thickness, [], [{ particle: 0, height: near }], [], gravity, 0.5);
    assert.equal(quiet.settling, 0.5);
    assert.equal(quiet.holds.length, 1);
    assert.equal(quiet.holds[0]!.closes, undefined);

    // Verify panel override (0.006 + near) and inherited (thickness + near) each add near exactly once.
    const outSheet = quiet.bodies[0]!.rig.rig.loose![0]! as IAutoMovieRigLooseSheet;
    assert.ok(Math.abs(outSheet.thickness - (thickness + near)) < 1e-12);
    assert.ok(Math.abs(outSheet.panels![0]!.thickness! - (0.006 + near)) < 1e-12);
    assert.ok(Math.abs(outSheet.panels![1]!.thickness! - (thickness + near)) < 1e-12);

    // 2. Level error > near enables closing ramp = min(0.125, seconds / 2), subtracting closes from settling.
    const levelShort = requestGarment(sheet, thickness, [], [{ particle: 0, height: 2 * near }], [], gravity, 0.1);
    assert.ok(Math.abs(levelShort.holds[0]!.closes! - 0.05) < 1e-12);
    assert.ok(Math.abs(levelShort.settling! - 0.05) < 1e-12);

    const levelLong = requestGarment(sheet, thickness, [], [{ particle: 0, height: 2 * near }], [], gravity, 0.5);
    assert.ok(Math.abs(levelLong.holds[0]!.closes! - 0.125) < 1e-12);
    assert.ok(Math.abs(levelLong.settling! - 0.375) < 1e-12);

    // 3. Any stitch enables closing ramp even when level errors are zero.
    const stitched = requestGarment(sheet, thickness, [], [{ particle: 0, height: 0 }], [[0, 1]], gravity, 0.5);
    assert.ok(Math.abs(stitched.holds[0]!.closes! - 0.125) < 1e-12);
    assert.ok(Math.abs(stitched.holds[1]!.closes! - 0.125) < 1e-12);
    assert.ok(Math.abs(stitched.settling! - 0.375) < 1e-12);
  });

  test("scales finite garment budget to full bounded-step complexity without cutting off large meshes at 4e9", (): void => {
    const expectedMost = (C: number, P: number, S: number, seconds: number, hasHolds: boolean): number => {
      const Q: number = (P * C) / 3 + (C * (C - 1)) / 2;
      const steps: number = 16 * (Math.ceil(60 * seconds) + 1);
      const holdPasses: number = hasHolds ? 7 * (400 * C + 100 * P) : 0;
      const raw: number = steps * (400 * (C + P * S) + 100 * (P + 2 * Q) + holdPasses);
      return Math.max(1e7, raw);
    };

    // Lower clamp: tiny 1-triangle garment -> raw << 1e7 -> floored at 1e7.
    const tiny = requestGarment(makeSheet(3, 1, 0.004), 0.004, [], [], [], gravity, 0.25);
    assert.equal(tiny.most, 1e7);
    assert.equal(tiny.most, expectedMost(3, 3, 0, 0.25, false));

    // Mid-size garment without holds: finite exact step budget.
    const mid = requestGarment(makeSheet(60, 100, 0.004), 0.004, [makeSolid()], [], [], gravity, 0.25);
    const midExpected: number = expectedMost(300, 60, 1, 0.25, false);
    assert.ok(midExpected > 1e7 && Number.isFinite(midExpected));
    assert.equal(mid.most, midExpected);

    // Large 1000-triangle garment with active holds (like human underwear): remains finite
    // and covers all bounded sweeps + up to 7 coupled XPBD passes without artificial 4e9 truncation.
    const huge = requestGarment(makeSheet(600, 1000, 0.004), 0.004, [makeSolid()], [{ particle: 0, height: 0 }], [[0, 1]], gravity, 0.5);
    const hugeExpected: number = expectedMost(3000, 600, 1, 0.5, true);
    assert.ok(Number.isFinite(huge.most) && huge.most > 4e9);
    assert.equal(huge.most, hugeExpected);
  });
});
