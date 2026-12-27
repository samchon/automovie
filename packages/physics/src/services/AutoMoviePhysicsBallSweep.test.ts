import type { IAutoMovieRigLoose, IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsBallSweep } from "./AutoMoviePhysicsBallSweep";
import { AutoMoviePhysicsClearance } from "./AutoMoviePhysicsClearance";
import { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";

function boxSolid(id: string, half: number): IAutoMovieRigSolid {
  return {
    id,
    kind: "box",
    material: "stone",
    halfExtents: { x: half, y: half, z: half },
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

function sphereSolid(id: string, radius: number): IAutoMovieRigSolid {
  return {
    id,
    kind: "sphere",
    material: "probe",
    radius,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

test("swept ball reports clear, initial-overlap, and hit against rigid solids, respects exclusions, and preserves caller places", (): void => {
  const slack: number = 0.005;
  const ballRadius: number = 0.1;
  const probeRadius: number = ballRadius + slack;
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      { parent: -1, line: null, solids: [sphereSolid("probe", probeRadius)] },
      { parent: -1, line: null, solids: [boxSolid("block", 0.25)] },
      { parent: -1, line: null, solids: [boxSolid("distant", 0.25)] },
    ],
  });
  assert.equal(prepared.success, true);

  let queriedPairs: number[][] = [];
  const rawReader = AutoMoviePhysicsClearance.prepare({
    bodies: prepared.value,
    pairs: [
      { type: "apart", a: 0, b: 1, gap: 0 },
      { type: "apart", a: 0, b: 2, gap: 0 },
    ],
  });
  const countedReader: AutoMoviePhysicsClearance.Reader = (places, near, selection) => {
    queriedPairs.push(selection ? [...selection] : [0, 1]);
    return rawReader(places, near, selection);
  };

  // Link 0: probe at origin; Link 1: dynamic body 0 at x=1; Link 2: static obstacle at x=50.
  const places: Float64Array = Float64Array.of(
    0, 0, 0, 0, 0, 0, 1,
    1, 0, 0, 0, 0, 0, 1,
    50, 0, 0, 0, 0, 0, 1,
  );
  const originalPlaces: Float64Array = places.slice();

  const sweep = AutoMoviePhysicsBallSweep.prepare({
    slack,
    distances: countedReader,
    places,
    solids: [
      { id: "body0/block", body: 0, active: true },
      {
        id: "env/distant",
        bounds: {
          min: { x: 49.75, y: -0.25, z: -0.25 },
          max: { x: 50.25, y: 0.25, z: 0.25 },
        },
      },
    ],
    loose: [],
  });
  const probe: AutoMoviePhysicsBallSweep.IProbe = {
    link: 0,
    pairOffset: 0,
    radius: probeRadius,
  };

  // 1. Mid-sweep hit against block at x=1 (surface at x=0.75; inflated probe hits at x=0.75 - 0.105 = 0.645).
  queriedPairs = [];
  const hit = sweep({
    from: { x: 0, y: 0, z: 0 },
    to: { x: 2, y: 0, z: 0 },
    probe,
  });
  assert.equal(hit.type, "hit");
  assert.equal(hit.obstacle, "body0/block");
  assert.ok(hit.safeFraction > 0 && hit.safeFraction < hit.unsafeFraction);
  assert.ok(Math.abs(hit.unsafeFraction * 2 - (0.75 - probeRadius)) <= slack + 1e-6);
  // Deterministic work-count guard: distant static obstacle pruned by AABB is never queried.
  assert.ok(queriedPairs.length > 0);
  assert.ok(queriedPairs.every((sel) => sel.length === 1 && sel[0] === 0));

  // 2. Positive control: sweeping into the static obstacle at x=50 queries pair 1 and hits it.
  queriedPairs = [];
  const staticHit = sweep({
    from: { x: 48, y: 0, z: 0 },
    to: { x: 52, y: 0, z: 0 },
    probe,
    excluded: new Set([0]),
  });
  assert.equal(staticHit.type, "hit");
  assert.equal(staticHit.obstacle, "env/distant");
  assert.ok(queriedPairs.some((sel) => sel.includes(1)));

  // 3. Initial overlap at from = (1, 0, 0).
  const overlap = sweep({
    from: { x: 1, y: 0, z: 0 },
    to: { x: 2, y: 0, z: 0 },
    probe,
  });
  assert.deepEqual(overlap, { type: "initial-overlap", obstacle: "body0/block" });

  // 4. Clear when body 0 is excluded or obstacle id is allowed.
  assert.deepEqual(
    sweep({
      from: { x: 0, y: 0, z: 0 },
      to: { x: 2, y: 0, z: 0 },
      probe,
      excluded: new Set([0]),
    }),
    { type: "clear" },
  );
  assert.deepEqual(
    sweep({
      from: { x: 0, y: 0, z: 0 },
      to: { x: 2, y: 0, z: 0 },
      probe,
      allowed: new Set(["body0/block"]),
    }),
    { type: "clear" },
  );

  // 5. Caller's places buffer must not be mutated by any sweep.
  assert.deepEqual(places, originalPlaces);
});

test("swept ball detects cord, sheet, and volume loose parts, ignores endpoint support touch, and rescales across length units", (): void => {
  const cordDecl: IAutoMovieRigLoose = {
    type: "cord",
    id: "rope",
    material: "fiber",
    radius: 0.02,
    closed: false,
    rest: Float64Array.of(0, 0, 0, 0, 1, 0),
    fixed: [],
    density: 1,
    stretch: 1e4,
    bend: 1,
    twist: 1,
  };
  const sheetDecl: IAutoMovieRigLoose = {
    type: "sheet",
    id: "panel",
    material: "cloth",
    thickness: 0.02,
    rest: Float64Array.of(0, 0, 0, 0, 1, 0, 0, 0, 1),
    fixed: [],
    triangles: Uint32Array.of(0, 1, 2),
    density: 1,
    stretch: 1e4,
    shear: 1e3,
    bend: 1,
  };
  const volumeDecl: IAutoMovieRigLoose = {
    type: "volume",
    id: "pad",
    material: "foam",
    rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
    fixed: [],
    tetrahedra: Uint32Array.of(0, 1, 2, 3),
    density: 1,
    stiffness: 1e4,
    contraction: 0.3,
  };
  const cordCells = AutoMoviePhysicsBallSweep.readLooseCells(cordDecl);
  const sheetCells = AutoMoviePhysicsBallSweep.readLooseCells(sheetDecl);
  const volumeCells = AutoMoviePhysicsBallSweep.readLooseCells(volumeDecl);
  assert.ok(cordCells !== null && cordCells.corners === 2 && cordCells.radius === 0.02);
  assert.ok(sheetCells !== null && sheetCells.corners === 3 && sheetCells.radius === 0.01);
  assert.ok(volumeCells !== null && volumeCells.corners === 4 && volumeCells.radius === 0);

  // Check dimensional length-unit rescaling across 1/16, 1, and 16.
  const fractions: [number, number][] = [];
  for (const scale of [1 / 16, 1, 16]) {
    const slack: number = 0.005 * scale;
    const probeRadius: number = 0.05 * scale + slack;
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [{ parent: -1, line: null, solids: [sphereSolid("probe", probeRadius)] }],
    });
    assert.equal(prepared.success, true);
    const reader = AutoMoviePhysicsClearance.prepare({
      bodies: prepared.value,
      pairs: [],
    });
    const sweep = AutoMoviePhysicsBallSweep.prepare({
      slack,
      distances: reader,
      places: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
      solids: [],
      loose: [
        {
          id: "body0/rope",
          body: 0,
          corners: cordCells.corners,
          cells: cordCells.cells,
          radius: cordCells.radius * scale,
          points: Float32Array.of(
            1 * scale, -1 * scale, 0,
            1 * scale, 1 * scale, 0,
          ),
        },
        {
          id: "body1/panel",
          body: 1,
          corners: sheetCells.corners,
          cells: sheetCells.cells,
          radius: sheetCells.radius * scale,
          points: Float32Array.of(
            2 * scale, -1 * scale, -1 * scale,
            2 * scale, 2 * scale, -1 * scale,
            2 * scale, -1 * scale, 2 * scale,
          ),
        },
        {
          id: "body2/pad",
          body: 2,
          corners: volumeCells.corners,
          cells: volumeCells.cells,
          radius: 0,
          points: Float32Array.of(
            3 * scale, -1 * scale, -1 * scale,
            4 * scale, -1 * scale, -1 * scale,
            3 * scale, 2 * scale, -1 * scale,
            3 * scale, -1 * scale, 2 * scale,
          ),
        },
      ],
    });
    const probe: AutoMoviePhysicsBallSweep.IProbe = {
      link: 0,
      pairOffset: 0,
      radius: probeRadius,
    };

    // Hits cord at x = 1 * scale.
    const ropeHit = sweep({
      from: { x: 0, y: 0, z: 0 },
      to: { x: 4 * scale, y: 0, z: 0 },
      probe,
    });
    assert.equal(ropeHit.type, "hit");
    assert.equal(ropeHit.obstacle, "body0/rope");
    fractions.push([ropeHit.safeFraction, ropeHit.unsafeFraction]);

    // Excluding body 0 hits sheet at x = 2 * scale.
    const sheetHit = sweep({
      from: { x: 0, y: 0, z: 0 },
      to: { x: 4 * scale, y: 0, z: 0 },
      probe,
      excluded: new Set([0]),
    });
    assert.equal(sheetHit.type, "hit");
    assert.equal(sheetHit.obstacle, "body1/panel");

    // Excluding bodies 0 and 1 hits volume at x = 3 * scale.
    const volHit = sweep({
      from: { x: 0, y: 0, z: 0 },
      to: { x: 4 * scale, y: 0, z: 0 },
      probe,
      excluded: new Set([0, 1]),
    });
    assert.equal(volHit.type, "hit");
    assert.equal(volHit.obstacle, "body2/pad");

    // Sight-style ignoreEndTouch: sweeping to a point on the sheet surface (x = 2*scale - 0.01*scale)
    // with radius = slack touches within (-2*slack, 0) at `to`, so ignoreEndTouch clears it.
    const endTouchLine: AutoMoviePhysicsBallSweep.ILine = {
      from: { x: 0, y: 0, z: 0 },
      to: { x: (2 - 0.01) * scale, y: 0, z: 0 },
      probe: { link: 0, pairOffset: 0, radius: slack },
      excluded: new Set([0, 2]),
    };
    assert.equal(sweep(endTouchLine).type, "hit");
    assert.deepEqual(sweep({ ...endTouchLine, ignoreEndTouch: true }), {
      type: "clear",
    });
  }
  // Dimensionless hit fractions must rescale invariantly across 1/16, 1, and 16.
  for (let i: number = 1; i < fractions.length; ++i) {
    assert.ok(Math.abs(fractions[i]![0] - fractions[0]![0]) <= 1e-6);
    assert.ok(Math.abs(fractions[i]![1] - fractions[0]![1]) <= 1e-6);
  }
});
