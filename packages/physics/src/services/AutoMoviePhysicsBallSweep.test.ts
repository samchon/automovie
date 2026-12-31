import type { IAutoMovieRigLoose, IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsBallSweep } from "./AutoMoviePhysicsBallSweep";
import { AutoMoviePhysicsClearance } from "./AutoMoviePhysicsClearance";
import { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import { prepareLooseSweepObstacles } from "../internal/clearance/prepareLooseSweepObstacles";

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

test.each([-1, 1])("uses the original endpoint without masking an earlier crossing (%i)", (sign) => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: ["probe", "stop"].map((id) => ({
      parent: -1, line: null, solids: [sphereSolid(id, 0.125)],
    })),
  });
  assert.ok(prepared.success);
  const distances = AutoMoviePhysicsClearance.prepare({
    bodies: prepared.value, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
  });
  const centre = -0.25 * sign;
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, centre, 0, 0, 0, 0, 0, 1);
  const slack = 1 / 128;
  const probe = { link: 0, pairOffset: 0, radius: 0.125 };
  for (const rigid of [true, false]) {
    const sweep = AutoMoviePhysicsBallSweep.prepare({
      places, slack, distances,
      solids: rigid ? [{ id: "stop", body: 0, active: true }] : [],
      loose: rigid ? [] : [{
        id: "stop", corners: 2, radius: 0.125,
        points: Float32Array.of(centre, -1, 0, centre, 1, 0), cells: Uint32Array.of(0, 1),
      }],
    });
    const from = { x: sign, y: 0, z: 0 };
    // The displacement rounds to exactly one metre. The last coordinate
    // still lies one step inside the stop's inflated boundary.
    const to = { x: -sign * 2 ** -55, y: 0, z: 0 };
    const end = sweep({ from, to, probe });
    assert.equal(end.type, "hit");
    assert.equal(end.obstacle, "stop");
    assert.equal(end.unsafeFraction, 1);
    assert.deepEqual(sweep({ from, to, probe, ignoreEndTouch: true }), { type: "clear" });
    const beyond = { x: sign * (slack - 0.5), y: 0, z: 0 };
    const crossed = sweep({ from, to: beyond, probe, ignoreEndTouch: true });
    assert.equal(crossed.type, "hit");
    assert.equal(crossed.obstacle, "stop");
    assert.ok(crossed.safeFraction <= 1 / (1.5 - slack) && crossed.unsafeFraction < 1);
    assert.deepEqual(sweep({ from: { x: centre, y: 0, z: 0 }, to, probe, ignoreEndTouch: true }),
      { type: "initial-overlap", obstacle: "stop" });
    assert.deepEqual(sweep({ from, to, probe }), end);
  }
});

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

test("ball sweep prunes non-grazing dynamic solids via 1-Lipschitz safeUntil bounds (C2)", (): void => {
  const slack: number = 0.01;
  const ballRadius: number = 0.1;
  const probeRadius: number = ballRadius + slack;
  const farCount: number = 8;
  // Link 0: probe; Link 1: long grazing wall along X at y = 0.25 + probeRadius + 0.004; Links 2..9: dynamic boxes at y = 2.5.
  const wall: IAutoMovieRigSolid = {
    id: "wall",
    kind: "box",
    material: "stone",
    halfExtents: { x: 4, y: 0.25, z: 0.5 },
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const links = [
    { parent: -1, line: null, solids: [sphereSolid("probe", probeRadius)] },
    { parent: -1, line: null, solids: [wall] },
    ...Array.from({ length: farCount }, (_, i) => ({
      parent: -1,
      line: null,
      solids: [boxSolid(`dyn${i}`, 0.25)],
    })),
  ];
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
  assert.equal(prepared.success, true);
  const pairs = Array.from({ length: farCount + 1 }, (_, i) => ({
    type: "apart" as const,
    a: 0,
    b: i + 1,
    gap: 0,
  }));
  const rawReader = AutoMoviePhysicsClearance.prepare({
    bodies: prepared.value,
    pairs,
  });
  const queryCounts: number[] = new Array<number>(farCount + 1).fill(0);
  const countedReader: AutoMoviePhysicsClearance.Reader = (places, near, selection) => {
    const active = selection ?? pairs.map((_, i) => i);
    for (const pairIdx of active) queryCounts[pairIdx] = (queryCounts[pairIdx] ?? 0) + 1;
    return rawReader(places, near, selection);
  };
  const places: Float64Array = new Float64Array(7 * (farCount + 2));
  places[6] = 1;
  // Wall at y = 0.25 + probeRadius + 0.004 -> gap = 0.004 < slack along entire sweep [0, 3].
  places[7 + 0] = 1.5;
  places[7 + 1] = 0.25 + probeRadius + 0.004;
  places[7 + 6] = 1;
  for (let i: number = 0; i < farCount; ++i) {
    const base: number = 7 * (i + 2);
    places[base] = 0.3 * i;
    places[base + 1] = 2.5;
    places[base + 6] = 1;
  }
  const solids: AutoMoviePhysicsBallSweep.ISolidObstacle[] = [
    { id: "wall", body: 0, active: true },
    ...Array.from({ length: farCount }, (_, i) => ({
      id: `dyn${i}`,
      body: i + 1,
      active: true,
    })),
  ];
  const sweep = AutoMoviePhysicsBallSweep.prepare({
    slack,
    distances: countedReader,
    places,
    solids,
    loose: [],
  });
  const probe: AutoMoviePhysicsBallSweep.IProbe = {
    link: 0,
    pairOffset: 0,
    radius: probeRadius,
  };
  const res = sweep({ from: { x: 0, y: 0, z: 0 }, to: { x: 3, y: 0, z: 0 }, probe });
  assert.deepEqual(res, { type: "clear" });
  // Grazing wall takes ~300 conservative steps; non-grazing dynamic solids at y=2.5 (dist >= 2.14 m)
  // are queried at most 2 times each instead of 300 times.
  assert.ok(queryCounts[0]! > 200, `expected grazing wall queries > 200, got ${queryCounts[0]}`);
  for (let i: number = 1; i <= farCount; ++i) {
    assert.ok(
      queryCounts[i]! <= 3,
      `expected far dynamic solid ${i} queries <= 3, got ${queryCounts[i]}`,
    );
  }

  // Positive control: placing dynamic solid 3 on the sweep axis at (1.5, 0, 0) must still detect the hit.
  const hitPlaces: Float64Array = places.slice();
  hitPlaces[7 * (3 + 2) + 0] = 1.5;
  hitPlaces[7 * (3 + 2) + 1] = 0;
  const hitSweep = AutoMoviePhysicsBallSweep.prepare({
    slack,
    distances: rawReader,
    places: hitPlaces,
    solids,
    loose: [],
  });
  const hitRes = hitSweep({ from: { x: 0, y: 0, z: 0 }, to: { x: 3, y: 0, z: 0 }, probe });
  assert.equal(hitRes.type, "hit");
  assert.equal(hitRes.obstacle, "dyn3");
});

test("a line inside the enclosing ball of a mesh is read by its gap and not by the slack", (): void => {
  const slack: number = 2 ** -8;
  const gap: number = 1;
  for (const solid of [floorSolid(1), floorSolid(8), roomSolid(), slabSolid(), groundSolid()]) {
    for (const length of [2, 4]) {
      const line = {
        from: { x: -length / 2, y: 0, z: 0.25 }, to: { x: length / 2, y: 0, z: 0.25 },
      };
      const read = sweepMesh(solid, slack, line, false);
      const control = sweepMesh(solid, slack, line, true);
      assert.deepEqual(read.result, { type: "clear" });
      assert.deepEqual(control.result, read.result);
      // Each reading past the slack clears the whole gap. The travel to the
      // end can round into one more pose, and each pose reads at most twice.
      const most: number = 2 * (length / gap + 2);
      assert.ok(read.near + read.wide <= most, `${read.near} + ${read.wide} readings over ${most}`);
      assert.ok(control.near > most, `${control.near} control readings within ${most}`);
    }
    // The straight fall meets the mesh after exactly the gap.
    const fall = { from: { x: 0, y: 0, z: 0.25 }, to: { x: 0, y: -2 * gap, z: 0.25 } };
    for (const steps of [false, true]) {
      const { result } = sweepMesh(solid, slack, fall, steps);
      assert.ok(result.type === "hit");
      assert.equal(result.obstacle, "mesh");
      assert.ok(result.safeFraction <= 0.5 + 1e-9 && result.unsafeFraction >= 0.5 - 1e-9);
      assert.ok(2 * gap * (result.unsafeFraction - result.safeFraction) <= 2 * slack + 1e-9);
    }
  }
});

test("a line that stays beside a mesh repeats few readings past the slack", (): void => {
  const slack: number = 2 ** -8;
  const solid: IAutoMovieRigSolid = floorSolid(8);
  // One and a half slacks above the floor, where a wider reading saves no pose.
  const y: number = 1.5 * slack - 1;
  for (const length of [1, 2]) {
    const line = { from: { x: 0, y, z: 0.25 }, to: { x: length, y, z: 0.25 } };
    const bounded = sweepMesh(solid, slack, line, false);
    assert.deepEqual(bounded.result, { type: "clear" });
    assert.equal(bounded.wide, 0);
    assert.ok(bounded.near <= length / (1.5 * slack) + 2);
    // Also exercise a reader that reports only the cutoff on its first search.
    const read = sweepMesh(solid, slack, line, "cutoff");
    assert.deepEqual(read.result, { type: "clear" });
    // One at the origin, then one whenever the travel has doubled since the last.
    const repeats: number = 2 + Math.log2(length / slack);
    assert.ok(read.wide > 0 && read.wide <= repeats, `${read.wide} wide readings over ${repeats}`);
    // Two readings at every pose would take four thirds of the slacks in the line.
    assert.ok(read.near + read.wide <= length / slack + 2 + repeats);
  }
  // Two slacks of travel leave nothing that a wider reading could save.
  const short = sweepMesh(solid, slack, { from: { x: 0, y: 0, z: 0.25 }, to: { x: 2 * slack, y: 0, z: 0.25 } }, false);
  assert.deepEqual(short.result, { type: "clear" });
  assert.equal(short.wide, 0);
  const cutoff = sweepMesh(solid, slack, { from: { x: 0, y: 0, z: 0.25 }, to: { x: 2 * slack, y: 0, z: 0.25 } }, "cutoff");
  assert.deepEqual(cutoff.result, short.result);
  assert.equal(cutoff.wide, 0);
});

/** A square floor of 16 m, whose top lies one metre below a ball of the probe's size at the origin. */
function floorSolid(cells: number): IAutoMovieRigSolid {
  const side: number = cells + 1;
  const positions: Float64Array = new Float64Array(3 * side * side);
  const indices: number[] = [];
  for (let row: number = 0; row < side; ++row)
    for (let column: number = 0; column < side; ++column) {
      const at: number = row * side + column;
      positions.set([(16 * column) / cells - 8, -1 - PROBE, (16 * row) / cells - 8], 3 * at);
      if (row < cells && column < cells)
        indices.push(at, at + side, at + 1, at + 1, at + side, at + side + 1);
    }
  return meshSolid(positions, indices);
}

/** Six walls declared as an open mesh. From a line at a depth of 0.25 the nearest three lie one metre from the probe. */
function roomSolid(): IAutoMovieRigSolid {
  const high: number = 1 + PROBE;
  const deep: number = high + 0.25;
  return meshSolid(
    Float64Array.of(
      -8, high, deep, 8, high, deep, 8, high, -deep, -8, high, -deep,
      -8, -high, deep, 8, -high, deep, 8, -high, -deep, -8, -high, -deep,
    ),
    [
      0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1,
      2, 6, 7, 2, 7, 3, 1, 5, 6, 1, 6, 2, 3, 7, 4, 3, 4, 0,
    ],
  );
}

function meshSolid(positions: Float64Array, indices: readonly number[]): IAutoMovieRigSolid {
  return {
    id: "mesh", kind: "mesh", material: "stone", closed: false,
    positions, indices: Uint32Array.from(indices),
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/** A closed slab two metres thick with the top of the floor. */
function slabSolid(): IAutoMovieRigSolid {
  const high: number = -1 - PROBE;
  const low: number = high - 2;
  return {
    ...meshSolid(
      Float64Array.of(
        -8, high, 8, 8, high, 8, 8, high, -8, -8, high, -8,
        -8, low, 8, 8, low, 8, 8, low, -8, -8, low, -8,
      ),
      [
        0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1,
        2, 6, 7, 2, 7, 3, 1, 5, 6, 1, 6, 2, 3, 7, 4, 3, 4, 0,
      ],
    ),
    closed: true,
  } as IAutoMovieRigSolid;
}

/** Level ground with the place and the size of the floor. */
function groundSolid(): IAutoMovieRigSolid {
  return {
    id: "mesh", kind: "terrain", material: "soil",
    ground: {
      kind: "ground", spaceId: "field", surfaceId: "floor", key: "floor",
      boundary: [{ x: -8, z: -8 }, { x: 8, z: -8 }, { x: 8, z: 8 }, { x: -8, z: 8 }],
      holes: [],
      rule: { kind: "plane", originHeight: -1 - PROBE, slopeX: 0, slopeZ: 0 },
    },
  };
}

/** Sweep the probe past one solid and count its readings within the slack and past it. */
function sweepMesh(
  solid: IAutoMovieRigSolid,
  slack: number,
  line: Omit<AutoMoviePhysicsBallSweep.ILine, "probe">,
  /** True limits both questions to slack. "cutoff" limits just the first. */
  steps: boolean | "cutoff",
  convex: boolean = false,
): { readonly result: AutoMoviePhysicsBallSweep.ISweep; readonly near: number; readonly wide: number } {
  const read = readProbe([solid]);
  let near: number = 0;
  let wide: number = 0;
  const sweep = AutoMoviePhysicsBallSweep.prepare({
    slack,
    distances: (places, within, selection) => {
      if (within === slack) ++near;
      else ++wide;
      const result = read(places, steps === true ? slack : within, selection);
      const row = result.value[0];
      if ((steps === true || (steps === "cutoff" && within === slack)) &&
        row && row.far === Infinity && row.near > slack)
        return { ...result, value: [{ ...row, near: slack, distance: slack }] };
      return result;
    },
    places: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
    solids: [{ id: solid.id, body: 0, active: true, convex }],
    loose: [],
  });
  const result = sweep({ ...line, probe: { link: 0, pairOffset: 0, radius: PROBE } });
  return { result, near, wide };
}

/** The gaps between the probe on link 0 and each solid on a link of its own. */
function readProbe(solids: readonly IAutoMovieRigSolid[]): AutoMoviePhysicsClearance.Reader {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [sphereSolid("probe", PROBE), ...solids].map((one) => ({ parent: -1, line: null, solids: [one] })),
  });
  assert.ok(prepared.success);
  return AutoMoviePhysicsClearance.prepare({
    bodies: prepared.value, pairs: solids.map((_, i) => ({ type: "apart", a: 0, b: i + 1, gap: 0 })),
  });
}

/** A box of the given half sizes at a place in its link. */
function placedBox(id: string, half: readonly number[], at: readonly number[]): IAutoMovieRigSolid {
  return {
    id, kind: "box", material: "stone",
    halfExtents: { x: half[0]!, y: half[1]!, z: half[2]! },
    transform: { position: { x: at[0]!, y: at[1]!, z: at[2]! }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

test("a declared convex wall grazed below the slack is read as often on a line of twice the length", (): void => {
  const slack: number = 2 ** -8;
  // The probe passes under the wall at half a slack.
  const wall: IAutoMovieRigSolid = placedBox("wall", [8, 0.5, 0.5], [0, 0.5 + PROBE + slack / 2, 0]);
  const readings: number[] = [];
  for (const length of [1, 2]) {
    const line = { from: { x: -length / 2, y: 0, z: 0 }, to: { x: length / 2, y: 0, z: 0 } };
    const read = sweepMesh(wall, slack, line, false, true);
    const control = sweepMesh(wall, slack, line, false);
    assert.deepEqual(read.result, { type: "clear" });
    assert.deepEqual(control.result, read.result);
    readings.push(read.near + read.wide);
    assert.ok(control.near + control.wide >= length / slack, `${control.near} control readings`);
  }
  // Two samples show that the gap does not fall.
  assert.deepEqual(readings, [2, 2]);
});

test("a line that meets a declared convex solid brackets the exact contact", (): void => {
  const slack: number = 2 ** -8;
  for (const [solid, line, length] of [
    // It falls evenly by the metre between the probe and the floor over half its length.
    [placedBox("floor", [8, 0.5, 8], [0, -1.5 - PROBE, 0]),
      { from: { x: 0, y: 0, z: 0 }, to: { x: 3, y: -2, z: 0 } }, Math.sqrt(13)],
    // At 0.6 metres beside a ball the centres are one metre apart 0.8 metres before the middle.
    [sphereSolid("ball", 1 - PROBE),
      { from: { x: -2.8, y: 0.6, z: 0 }, to: { x: 1.2, y: 0.6, z: 0 } }, 4],
  ] as const)
    for (const convex of [false, true]) {
      const { result } = sweepMesh(solid, slack, line, false, convex);
      assert.ok(result.type === "hit");
      assert.equal(result.obstacle, solid.id);
      assert.ok(result.safeFraction <= 0.5 + 1e-9 && result.unsafeFraction >= 0.5 - 1e-9);
      assert.ok(length * (result.unsafeFraction - result.safeFraction) <= 2 * slack + 1e-9);
    }
});

test("a line past a declared convex solid leaves no sample for the next one", (): void => {
  const slack: number = 2 ** -8;
  const build = (): AutoMoviePhysicsBallSweep.Reader => AutoMoviePhysicsBallSweep.prepare({
    slack, distances: readProbe([boxSolid("block", 0.5)]),
    places: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
    solids: [{ id: "block", body: 0, active: true, convex: true }], loose: [],
  });
  const probe = { link: 0, pairOffset: 0, radius: PROBE };
  // The first line passes at half a slack. The second starts farther away and goes into the block.
  const y: number = 0.5 + PROBE + slack / 2;
  const beside = { from: { x: -1, y, z: 0 }, to: { x: 1, y, z: 0 }, probe };
  const into = { from: { x: 0, y: 2, z: 0 }, to: { x: 0, y: 0, z: 0 }, probe };
  const sweep = build();
  assert.deepEqual(sweep(beside), { type: "clear" });
  const hit = sweep(into);
  assert.equal(hit.type, "hit");
  assert.deepEqual(hit, build()(into));
  assert.deepEqual(sweep(beside), { type: "clear" });
});

test("a slack finer than the spacing of the travel names the obstacle that ends the free part", (): void => {
  const slack: number = 2 ** -30;
  // At 2^30 metres the next number is 2^-22 away. The probe touches the wall there, halfway.
  const reach: number = 2 ** 30;
  const sweep = AutoMoviePhysicsBallSweep.prepare({
    slack,
    distances: readProbe([boxSolid("behind", 0.5), boxSolid("wall", 0.5)]),
    places: Float64Array.of(
      0, 0, 0, 0, 0, 0, 1,
      reach + PROBE + 1.5, 0, 0, 0, 0, 0, 1,
      reach + PROBE + 0.5, 0, 0, 0, 0, 0, 1,
    ),
    solids: [{ id: "behind", body: 0 }, { id: "wall", body: 1 }],
    loose: [],
  });
  const result = sweep({
    from: { x: 0, y: 0, z: 0 }, to: { x: 2 * reach, y: 0, z: 0 },
    probe: { link: 0, pairOffset: 0, radius: PROBE },
  });
  assert.ok(result.type === "hit");
  assert.equal(result.obstacle, "wall");
  assert.equal(result.undecided, true);
  assert.ok(result.safeFraction <= 0.5 && result.safeFraction > 0.5 - 1e-9, String(result.safeFraction));
  assert.equal(result.unsafeFraction, 1);
});

test("a touch excused at the end counts on a line without travel", (): void => {
  const slack: number = 2 ** -8;
  const block: IAutoMovieRigSolid = boxSolid("block", 0.5);
  // One slack inside the block's top.
  const to = { x: 0, y: 0.5 + PROBE - slack, z: 0 };
  assert.deepEqual(sweepMesh(block, slack, { from: { x: 0, y: 2, z: 0 }, to, ignoreEndTouch: true }, false).result,
    { type: "clear" });
  assert.deepEqual(sweepMesh(block, slack, { from: to, to, ignoreEndTouch: true }, false).result,
    { type: "initial-overlap", obstacle: "block" });
});

test("a certain overlap with a loose part comes before an unresolved solid", (): void => {
  const read = readProbe([boxSolid("block", 0.5)]);
  for (const cord of [false, true]) {
    const sweep = AutoMoviePhysicsBallSweep.prepare({
      slack: 2 ** -8,
      // The bounds of the gap leave open on which side of the contact the probe is.
      distances: (...args) => {
        const { value, ...rest } = read(...args);
        return { ...rest, value: value.map((one) => one && { ...one, near: -(2 ** -60), far: 2 ** -60 }) } as ReturnType<typeof read>;
      },
      places: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
      solids: [{ id: "block", body: 0 }],
      loose: cord ? [{
        id: "cord", corners: 2, radius: 0, points: Float32Array.of(0, -1, 0, 0, 1, 0), cells: Uint32Array.of(0, 1),
      }] : [],
    });
    assert.deepEqual(
      sweep({ from: { x: 0, y: 0, z: 0 }, to: { x: 1, y: 0, z: 0 }, probe: { link: 0, pairOffset: 0, radius: PROBE } }),
      cord ? { type: "initial-overlap", obstacle: "cord" }
        : { type: "hit", obstacle: "block", undecided: true, safeFraction: 0, unsafeFraction: 0 },
    );
  }
});

test("probes of two radii that take turns at one loose part each keep their own gap", (): void => {
  const part = {
    id: "sheet", corners: 3 as const, radius: 0, points: Float32Array.of(-1, 0, -1, 1, 0, -1, 0, 0, 1), cells: Uint32Array.of(0, 1, 2),
  };
  const prepared: Parameters<typeof prepareLooseSweepObstacles>[2] = new Map();
  const at = { x: 0, y: 1, z: 0 };
  const probe = (ball: number) =>
    prepareLooseSweepObstacles([part], { from: { x: 0, y: 0, z: 0 }, to: at, ball }, prepared)[0]!;
  const [small, large] = [probe(0.125), probe(0.25)];
  // Each stays one metre above the sheet less its own radius, whichever was prepared or read last.
  assert.deepEqual([small, large, small].map(({ distance }) => distance(at)), [0.875, 0.75, 0.875]);
});

test("the gap to a folded sheet is the least of the gaps to its triangles", (): void => {
  const side: number = 7;
  const points: number[] = [];
  const cells: number[] = [];
  for (let row: number = 0; row < side; ++row)
    for (let column: number = 0; column < side; ++column) {
      points.push(column, ((3 * row + 5 * column) % 4) / 2, row);
      const at: number = row * side + column;
      if (row + 1 < side && column + 1 < side) cells.push(at, at + 1, at + side, at + 1, at + side + 1, at + side);
    }
  const part = {
    id: "sheet", corners: 3 as const, radius: 0.0625, points: Float32Array.from(points), cells: Uint32Array.from(cells),
  };
  // The probe is wide enough that no line of the grid passes a triangle by its box alone.
  const line = { from: { x: 0, y: 0, z: 0 }, to: { x: 6, y: 3, z: 6 }, ball: 16 };
  const whole = prepareLooseSweepObstacles([part], line)[0]!;
  const alone = Array.from({ length: cells.length / 3 }, (_, i) =>
    prepareLooseSweepObstacles([{ ...part, cells: part.cells.slice(3 * i, 3 * i + 3) }], line)[0]!);
  for (const y of [-0.5, 0.75, 2.25])
    for (const [x, z] of [[0.25, 0.5], [2.625, 3.375], [5.5, 1.125]] as const) {
      const at = { x, y, z };
      assert.equal(whole.distance(at), Math.min(...alone.map((one) => one.distance(at))));
    }
});

/** Radius of the probe in metres. */
const PROBE: number = 0.125;

test("Detect enclosed ball starts and certify clear straight sweeps by segment distance", () => {
  const counts: number[][] = [];
  const starts: string[] = [];
  for (const n of [8, 16]) {
    let indices = 0;
    let poses = 0;
    let hits = 0;
    const parts = Array.from({ length: n }, (_, i) => {
      const x = i * 3;
      const points = Float32Array.of(x, 0, 0, x + 1, 0, 0, x, 1, 0, x, 0, 1, x, 0, -1);
      return {
        id: "foam" + i, body: i + 1, radius: 0, corners: 4 as const,
        get points() { ++poses; return points; },
        cells: new Proxy(Uint32Array.of(0, 1, 2, 3, 0, 1, 2, 4), {
          get(target, key) {
            if (typeof key === "string" && /^\d+$/.test(key)) ++indices;
            return Reflect.get(target, key, target);
          },
        }),
      };
    });
    const probe = { link: 0, radius: 0.05, pairOffset: 0 };
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [sphereSolid("ball", probe.radius), boxSolid("block", 0.5)].map((solid) =>
        ({ parent: -1, line: null, solids: [solid] })),
    });
    const distances = AutoMoviePhysicsClearance.prepare({
      bodies: prepared.value, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
    });
    const sweep = AutoMoviePhysicsBallSweep.prepare({
      distances: (...args) => { ++hits; return distances(...args); },
      places: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
      slack: 0.001, solids: [{ id: "block", body: 0, active: true }], loose: parts,
    });
    const at = (z: number) => ({ x: 0.2, y: 0.2, z });
    const line = { from: at(0.2), to: at(0.3), probe };
    const rigid = { type: "initial-overlap", obstacle: "block" };
    assert.deepEqual(sweep(line), rigid);
    counts.push([indices, poses, hits]);
    const excluded = new Set(parts.map(({ body }) => body));
    excluded.add(0);
    assert.deepEqual(sweep({ ...line, excluded }), { type: "clear" });
    counts.push([indices, poses, hits]);
    excluded.delete(1);
    const result = sweep({ ...line, excluded });
    starts.push(result.type);
    if (result.type !== "clear") assert.equal(result.obstacle, "foam0");
    counts.push([indices, poses, hits]);
    assert.equal(sweep({ ...line, from: at(0), excluded }).type, "initial-overlap");
    assert.equal(sweep({ ...line, from: at(2), excluded }).type, "hit");
    assert.equal(sweep({ ...line, from: at(2), to: at(3), excluded }).type, "clear");
    assert.deepEqual(sweep(line), rigid);
    counts.push([indices, poses, hits]);
  }
  assert.deepEqual({ starts, counts }, {
    starts: ["initial-overlap", "initial-overlap"],
    counts: [8, 16].flatMap(() => [[0, 0, 1], [0, 0, 1], [8, 1, 1], [8, 1, 2]]),
  });
});

test("a parallel diagonal sweep certifies the entire segment beyond a sloping sheet", () => {
  const work: number[] = [];
  for (const length of [4, 8]) {
    let reads = 0;
    const points = new Proxy(Float32Array.of(-1, -1, -2, 20, 20, -2, -1, -1, 2), {
      get(values, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(values, key, values);
      },
    });
    const sweep = AutoMoviePhysicsBallSweep.prepare({
      slack: 0.001,
      places: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
      distances: () => { throw new Error("no rigid pair"); },
      solids: [],
      loose: [{ id: "sheet", radius: 0, corners: 3, cells: Uint32Array.of(0, 1, 2), points }],
    });
    const probe = { link: 0, pairOffset: 0, radius: 0.05 };
    const from = { x: 0, y: 0.15, z: 0 };
    const to = { x: length, y: length + 0.15, z: 0 };
    assert.deepEqual(sweep({ probe, from, to }), { type: "clear" });
    work.push(reads);
    assert.equal(sweep({ probe, from, to: { ...to, y: length - 0.15 } }).type, "hit");
    assert.deepEqual(sweep({ probe, from: to, to: from }), { type: "clear" });
  }
  // Nine coordinates build the tree and nine certify the segment.
  assert.deepEqual(work, [18, 18]);
});

test("readLooseCells refuses partial vertices and restores cord topology with one index buffer", () => {
  for (const n of [8, 16]) {
    const cord = {
      type: "cord" as const, id: "cord", rest: new Float64Array(3 * n), closed: false,
      radius: 0.01, fixed: [], material: "rope", density: 1, stretch: null, bend: 0, twist: 0,
    };
    const first = AutoMoviePhysicsBallSweep.readLooseCells(cord);
    for (const closed of [true, false]) {
      cord.closed = closed;
      const original = Uint32Array;
      let entries = 0;
      globalThis.Uint32Array = new Proxy(original, {
        construct(target, args) {
          const buffer: Uint32Array = Reflect.construct(target, args);
          entries += buffer.length;
          return buffer;
        },
      });
      let result: ReturnType<typeof AutoMoviePhysicsBallSweep.readLooseCells>;
      try {
        result = AutoMoviePhysicsBallSweep.readLooseCells(cord);
      } finally {
        globalThis.Uint32Array = original;
      }
      assert.ok(result);
      assert.equal(entries, 2 * (closed ? n : n - 1));
      assert.equal(result.cells.at(-1), closed ? 0 : n - 1);
      assert.deepEqual(result, AutoMoviePhysicsBallSweep.readLooseCells(structuredClone(cord)));
      if (!closed) assert.deepEqual(result, first);
    }
    for (const extra of [1, 2])
      assert.throws(() => AutoMoviePhysicsBallSweep.readLooseCells({
        ...cord, rest: new Float64Array(3 * n + extra),
      }), RangeError);
  }
});

test("swept ball restores the hit after seeking to an unrelated line", () => {
  const build = () => {
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({
      links: [sphereSolid("probe", 0.1), boxSolid("block", 0.25)].map((solid) => ({
        parent: -1, line: null, solids: [solid],
      })),
    });
    assert.ok(bodies.success);
    return AutoMoviePhysicsBallSweep.prepare({
      distances: AutoMoviePhysicsClearance.prepare({
        bodies: bodies.value, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      }),
      places: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1),
      slack: 0.001, solids: [{ id: "block", body: 0, active: true }], loose: [],
    });
  };
  const sweep = build();
  const line = { from: { x: 0, y: 0, z: 0 }, to: { x: 2, y: 0, z: 0 },
    probe: { link: 0, pairOffset: 0, radius: 0.1 } };
  const first = sweep(line);
  for (const y of [2, 0]) {
    line.from.y = line.to.y = y;
    const found = sweep(line);
    assert.equal(found.type, y === 2 ? "clear" : "hit");
    assert.deepEqual(found, build()(structuredClone(line)));
    if (y === 0) assert.deepEqual(found, first);
  }
});

test("requires positive progress and never connects a lone cord vertex to itself", () => {
  for (const slack of [0, -1])
    assert.throws(() => AutoMoviePhysicsBallSweep.prepare({
      distances: () => ({ success: true, value: [] }),
      places: new Float64Array(7), slack, solids: [], loose: [],
    }), RangeError);
  const only = AutoMoviePhysicsBallSweep.readLooseCells({
    type: "cord", id: "only", rest: Float64Array.of(0, 0, 0),
    radius: 0.01, closed: true, fixed: [], material: "rope",
    density: 1, stretch: null, bend: 0, twist: 0,
  });
  assert.ok(only !== null);
  assert.equal(only.cells.length, 0);
});

test("a prepared sweep reads loose cells only on the first included line", (): void => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [{ parent: -1, line: null, solids: [sphereSolid("probe", 0.1)] }],
  });
  assert.ok(prepared.success);
  let visits: number = 0;
  const cells = new Proxy(Uint32Array.from({ length: 48 }, (_, i) => i), {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
      return Reflect.get(target, key, target);
    },
  });
  const sweep = AutoMoviePhysicsBallSweep.prepare({
    distances: AutoMoviePhysicsClearance.prepare({ bodies: prepared.value, pairs: [] }),
    places: Float64Array.of(0, 0, 0, 0, 0, 0, 1), slack: 0.001, solids: [],
    loose: [{ id: "cloth", corners: 3, cells, radius: 0, points: Float32Array.from(
      Array.from({ length: 16 }, (_, x) => [x, 0, 0, x, 1, 0, x, 0, 1]).flat(),
    ) }],
  });
  const line = (x: number) => ({
    from: { x: x - 0.5, y: 0.2, z: 0.2 }, to: { x: x + 0.5, y: 0.2, z: 0.2 },
    probe: { link: 0, pairOffset: 0, radius: 0.1 },
  });
  assert.equal(sweep({ ...line(0), allowed: new Set(["cloth"]) }).type, "clear");
  assert.equal(visits, 0);
  assert.equal(sweep(line(0)).type, "hit");
  const once: number = visits;
  assert.equal(sweep(line(15)).type, "hit");
  assert.equal(sweep(line(20)).type, "clear");
  assert.equal(visits, once);
});

test("prepareLooseSweepObstacles prunes distant triangles via BVH and matches exact closest distance", (): void => {
  const cols: number = 20;
  const rows: number = 20;
  const rawPoints: number[] = [];
  for (let r: number = 0; r <= rows; ++r)
    for (let c: number = 0; c <= cols; ++c)
      rawPoints.push(c, 0, r);
  const cells: number[] = [];
  const stride: number = cols + 1;
  for (let r: number = 0; r < rows; ++r)
    for (let c: number = 0; c < cols; ++c) {
      const sw: number = r * stride + c;
      cells.push(sw, sw + 1, sw + stride, sw + 1, sw + stride + 1, sw + stride);
    }
  let pointReads: number = 0;
  const trackedPoints: Float32Array = new Proxy(Float32Array.from(rawPoints), {
    get(target, prop) {
      if (typeof prop === "string" && /^\d+$/.test(prop)) ++pointReads;
      const val: unknown = Reflect.get(target, prop, target);
      return typeof val === "function" ? val.bind(target) : val;
    },
  });
  const obstacles = prepareLooseSweepObstacles(
    [{
      id: "sheet",
      corners: 3,
      cells: Uint32Array.from(cells),
      radius: 0.05,
      points: trackedPoints,
    }],
    { from: { x: 0, y: 0.1, z: 0 }, to: { x: 20, y: 0.1, z: 20 }, ball: 0.1 },
  );
  assert.equal(obstacles.length, 1);
  pointReads = 0;
  const dist: number = obstacles[0]!.distance({ x: 10.25, y: 0.35, z: 10.25 });
  // Exact distance to y=0 plane minus (ball 0.1 + radius 0.05) = 0.20.
  assert.ok(Math.abs(dist - 0.2) < 1e-6, `expected 0.2, got ${dist}`);
  // 800 triangles would need 800 * 9 = 7,200 point reads under a linear scan; BVH prunes > 85%.
  assert.ok(pointReads < 800, `expected < 800 point reads with BVH, got ${pointReads}`);
});

test("compacts permanently cleared obstacles out of expiry scans at N and 2N while preserving exact cutoffs and ties (#8131)", (): void => {
  const slack: number = 0.01;
  const probeRadius: number = 0.1 + slack;
  const wall: IAutoMovieRigSolid = {
    id: "wall",
    kind: "box",
    material: "stone",
    halfExtents: { x: 4, y: 0.25, z: 0.5 },
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const probe: AutoMoviePhysicsBallSweep.IProbe = { link: 0, pairOffset: 0, radius: probeRadius };

  for (const farCount of [8, 16]) {
    const links = [
      { parent: -1, line: null, solids: [sphereSolid("probe", probeRadius)] },
      { parent: -1, line: null, solids: [wall] },
      ...Array.from({ length: farCount }, (_, i) => ({
        parent: -1,
        line: null,
        solids: [boxSolid(`far${i}`, 0.25)],
      })),
    ];
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(prepared.success);
    const pairs = Array.from({ length: farCount + 1 }, (_, i) => ({
      type: "apart" as const,
      a: 0,
      b: i + 1,
      gap: 0,
    }));
    const rawReader = AutoMoviePhysicsClearance.prepare({ bodies: prepared.value, pairs });
    const queryCounts: number[] = new Array<number>(farCount + 1).fill(0);
    const counted: AutoMoviePhysicsClearance.Reader = (p, near, sel) => {
      const list = sel ?? pairs.map((_, i) => i);
      for (const idx of list) queryCounts[idx] = (queryCounts[idx] ?? 0) + 1;
      return rawReader(p, near, sel);
    };
    const places: Float64Array = new Float64Array(7 * (farCount + 2));
    places[6] = 1;
    // Grazing wall forces > 200 advancement steps along [0, 3].
    places[7 + 0] = 1.5;
    places[7 + 1] = 0.25 + probeRadius + 0.004;
    places[7 + 6] = 1;
    // Far dynamic obstacles sit at y = 5 (> length 3 -> permanently cleared on the very first read at metres = 0!).
    for (let i: number = 0; i < farCount; ++i) {
      const base: number = 7 * (i + 2);
      places[base] = 0.2 * i;
      places[base + 1] = 5;
      places[base + 6] = 1;
    }
    const solids: AutoMoviePhysicsBallSweep.ISolidObstacle[] = [
      { id: "wall", body: 0, active: true },
      ...Array.from({ length: farCount }, (_, i) => ({ id: `far${i}`, body: i + 1, active: true })),
    ];
    const sweep = AutoMoviePhysicsBallSweep.prepare({ slack, distances: counted, places, solids, loose: [] });
    assert.deepEqual(sweep({ from: { x: 0, y: 0, z: 0 }, to: { x: 3, y: 0, z: 0 }, probe }), { type: "clear" });
    assert.ok(queryCounts[0]! > 200);
    // Every permanently cleared far obstacle is read ONCE at metres=0 and compacted out with 0 later reads.
    for (let i: number = 1; i <= farCount; ++i)
      assert.equal(queryCounts[i], 1, `N=${farCount} far[${i}] should be queried once and compacted`);
    // Reversed sweep preserves identical clearance.
    assert.deepEqual(sweep({ from: { x: 3, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 }, probe }), { type: "clear" });
    // Empty obstacle list clears immediately.
    const emptySweep = AutoMoviePhysicsBallSweep.prepare({ slack, distances: counted, places, solids: [], loose: [] });
    assert.deepEqual(emptySweep({ from: { x: 0, y: 0, z: 0 }, to: { x: 3, y: 0, z: 0 }, probe }), { type: "clear" });
  }

  // Exact cutoff & equal-distance tie order: two boxes placed symmetrically at x = 1.5 hit at the exact
  // same distance; stable compaction preserves original declaration order ("firstTie" before "secondTie").
  const tiePrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      { parent: -1, line: null, solids: [sphereSolid("probe", probeRadius)] },
      { parent: -1, line: null, solids: [boxSolid("far0", 0.25)] },
      { parent: -1, line: null, solids: [boxSolid("firstTie", 0.25)] },
      { parent: -1, line: null, solids: [boxSolid("secondTie", 0.25)] },
    ],
  });
  assert.ok(tiePrep.success);
  const tieReader = AutoMoviePhysicsClearance.prepare({
    bodies: tiePrep.value,
    pairs: [
      { type: "apart", a: 0, b: 1, gap: 0 },
      { type: "apart", a: 0, b: 2, gap: 0 },
      { type: "apart", a: 0, b: 3, gap: 0 },
    ],
  });
  const tiePlaces: Float64Array = Float64Array.of(
    0, 0, 0, 0, 0, 0, 1,
    0, 10, 0, 0, 0, 0, 1, // far0 permanently cleared at metres=0, compacted before tie boxes
    1.5, 0, 0, 0, 0, 0, 1,
    1.5, 0, 0, 0, 0, 0, 1,
  );
  const tieSweep = AutoMoviePhysicsBallSweep.prepare({
    slack,
    distances: tieReader,
    places: tiePlaces,
    solids: [
      { id: "far0", body: 0, active: true },
      { id: "firstTie", body: 1, active: true },
      { id: "secondTie", body: 2, active: true },
    ],
    loose: [],
  });
  const tieHit = tieSweep({ from: { x: 0, y: 0, z: 0 }, to: { x: 3, y: 0, z: 0 }, probe });
  assert.equal(tieHit.type, "hit");
  assert.equal(tieHit.obstacle, "firstTie");
});

test("readLooseCells shares sheet/volume buffers, handles closed cords and returns null for joints", () => {
  assert.equal(
    AutoMoviePhysicsBallSweep.readLooseCells({
      type: "joints",
      id: "j0",
      body: 0,
      joints: [],
    } as never),
    null,
  );
  const triangles = Uint32Array.of(0, 1, 2, 0, 2, 3);
  const sheet = AutoMoviePhysicsBallSweep.readLooseCells({
    type: "sheet",
    id: "s0",
    body: 0,
    rest: Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0),
    triangles,
    thickness: 0.02,
  } as never);
  assert.ok(sheet !== null);
  assert.equal(sheet.corners, 3);
  assert.equal(sheet.radius, 0.01);
  assert.equal(sheet.cells, triangles);
  // Half of the least thickness is no number, and rounding it down would lose the sheet's thickness.
  assert.equal(AutoMoviePhysicsBallSweep.readLooseCells({
    type: "sheet", id: "s1", body: 0, rest: new Float32Array(9), triangles, thickness: Number.MIN_VALUE,
  } as never)?.radius, Number.MIN_VALUE);

  const tetrahedra = Uint32Array.of(0, 1, 2, 3);
  const volume = AutoMoviePhysicsBallSweep.readLooseCells({
    type: "volume",
    id: "v0",
    body: 0,
    rest: Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
    tetrahedra,
  } as never);
  assert.ok(volume !== null);
  assert.equal(volume.corners, 4);
  assert.equal(volume.radius, 0);
  assert.equal(volume.cells, tetrahedra);

  const closedCord = AutoMoviePhysicsBallSweep.readLooseCells({
    type: "cord",
    id: "c0",
    body: 0,
    rest: Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0),
    closed: true,
    radius: 0.03,
  } as never);
  assert.ok(closedCord !== null);
  assert.equal(closedCord.corners, 2);
  assert.equal(closedCord.radius, 0.03);
  assert.deepEqual(Array.from(closedCord.cells), [0, 1, 1, 2, 2, 0]);
});

test("prepareBallSweep reuses scratch buffers and keeps distances on the selection fast path at N=8 and 2N=16", () => {
  const probeRadius: number = 0.1;
  const slack: number = 0.01;
  const probe: AutoMoviePhysicsBallSweep.IProbe = { link: 0, pairOffset: 0, radius: probeRadius };
  const OrigFloat64 = globalThis.Float64Array;
  const OrigInt32 = globalThis.Int32Array;
  const OrigSet = globalThis.Set;
  for (const count of [8, 16]) {
    const prep = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [sphereSolid("probe", probeRadius)] },
        ...Array.from({ length: count }, (_, i) => ({
          parent: -1,
          line: null,
          solids: [boxSolid(`obs${i}`, 0.2)],
        })),
      ],
    });
    assert.ok(prep.success);
    let linkReads: number = 0;
    const trackedBodies: AutoMoviePhysicsClearancePreparing.IPrepared = {
      ...prep.value,
      get links() {
        ++linkReads;
        return prep.value.links;
      },
    };
    const distances = AutoMoviePhysicsClearance.prepare({
      bodies: trackedBodies,
      pairs: Array.from({ length: count }, (_, i) => ({
        type: "apart" as const,
        a: 0,
        b: i + 1,
        gap: 0,
      })),
    });
    const places = new Float64Array(7 * (count + 1));
    places[6] = 1;
    // Obstacle 0 grazes the path; obstacles 1..count-1 sit far away.
    places[7] = 1.0;
    places[8] = 0.2 + probeRadius + 0.015;
    places[13] = 1;
    for (let i: number = 1; i < count; ++i) {
      const base: number = 7 * (i + 1);
      places[base] = 0.3 * i;
      places[base + 1] = 6;
      places[base + 6] = 1;
    }
    const solids: AutoMoviePhysicsBallSweep.ISolidObstacle[] = Array.from(
      { length: count },
      (_, i) => ({ id: `obs${i}`, body: i, active: true }),
    );
    const sweep = AutoMoviePhysicsBallSweep.prepare({
      slack,
      distances,
      places,
      solids,
      loose: [],
    });
    const afterSetupLinks: number = linkReads;
    let firstBuffer: string | undefined;
    let f64Allocs: number = 0;
    let i32Allocs: number = 0;
    let setAllocs: number = 0;
    (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigFloat64, {
      construct(target, argArray, newTarget) {
        firstBuffer ??= new Error("First sweep buffer").stack;
        ++f64Allocs;
        return Reflect.construct(target, argArray, newTarget);
      },
    });
    (globalThis as { Int32Array: typeof Int32Array }).Int32Array = new Proxy(OrigInt32, {
      construct(target, argArray, newTarget) {
        ++i32Allocs;
        return Reflect.construct(target, argArray, newTarget);
      },
    });
    (globalThis as { Set: typeof Set }).Set = new Proxy(OrigSet, {
      construct(target, argArray, newTarget) {
        ++setAllocs;
        return Reflect.construct(target, argArray, newTarget);
      },
    });
    try {
      for (let rep: number = 0; rep < 3; ++rep) {
        assert.deepEqual(
          sweep({ from: { x: 0, y: 0, z: 0 }, to: { x: 2, y: 0, z: 0 }, probe }),
          { type: "clear" },
        );
      }
    } finally {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
      (globalThis as { Int32Array: typeof Int32Array }).Int32Array = OrigInt32;
      (globalThis as { Set: typeof Set }).Set = OrigSet;
    }
    assert.equal(linkReads, afterSetupLinks, `N=${count}: sweep must stay on selection fast path`);
    assert.equal(f64Allocs, 0, `N=${count}: sweep must reuse Float64Array scratch\n${firstBuffer}`);
    assert.equal(i32Allocs, 0, `N=${count}: sweep must reuse Int32Array scratch`);
    assert.equal(setAllocs, 0, `N=${count}: sweep must allocate 0 Sets via selection fast path`);
  }
});
