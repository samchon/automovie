import { AutoMovieGeometryGroundImprint } from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IAutoMovieMotionGround } from "@automovie/interface";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderGroundImprintObject } from "../../scene/mesh/IAutoMovieRenderGroundImprintObject";
import { AutoMovieRenderGroundImprint } from "../../index";
import { listDrawFaults } from "../draw-faults/listDrawFaults";

describe("AutoMovieRenderGroundImprint", (): void => {
  /** Level ground one metre up, as the core's own imprint test stands it. */
  const GROUND: IAutoMovieMotionGround = { height: (): number => 1 };

  /** A metre grid over 0..6 in both plan directions: 7 by 7 vertices. */
  const BOUNDS = { minX: 0, maxX: 6, minZ: 0, maxZ: 6 };

  /** A flat plate at the ground over the grid points from (x0, z0) to (x1, z1). */
  const plate = (x0: number, z0: number, x1: number, z1: number) => (): AutoMovieGeometryGroundImprint.ISurface => ({
    positions: [x0 - 0.25, 1, z0 - 0.25, x1 + 0.25, 1, z0 - 0.25, x1 + 0.25, 1, z1 + 0.25, x0 - 0.25, 1, z1 + 0.25],
    indices: [0, 1, 2, 0, 2, 3],
  });

  /**
   * A plate over four points loaded at 80 N from 1 s, sinking 0.2 m, then one over
   * four others at 40 N from 2 s, sinking 0.1 m.
   */
  function prepared(compliance: number): AutoMovieGeometryGroundImprint.IPrepared {
    const result = AutoMovieGeometryGroundImprint.prepare({
      ground: GROUND,
      material: { compliance, compression: 1, depth: 0.5, repose: 45, spacing: 1, deviation: 0.001 },
      contacts: [
        { start: 1, end: 2, load: 80, surface: plate(1, 1, 4, 1) },
        { start: 2, end: 3, load: 40, surface: plate(4, 4, 5, 5) },
      ],
    });
    if (!result.success || result.value === null) throw new Error("imprint refused");
    return result.value;
  }

  function draw(imprint: AutoMovieGeometryGroundImprint.IPrepared): IAutoMovieRenderGroundImprintObject {
    return AutoMovieRenderGroundImprint.prepare({
      imprint, spacing: 1, bounds: BOUNDS, material: new THREE.MeshStandardMaterial(),
    });
  }

  /** The drawn height at grid point (x, z). */
  function height(ground: IAutoMovieRenderGroundImprintObject, x: number, z: number): number {
    return (ground.mesh.geometry.attributes.position as THREE.BufferAttribute).getY(z * 7 + x);
  }

  test("matches a full grid on every seek and limits reads to the prints crossed", (): void => {
    const source = prepared(0.01);
    let reads: number = 0;
    const local = draw({
      ...source,
      at: (time) => {
        const ground = source.at(time);
        return {
          height: (x, z) => {
            ++reads;
            return ground.height(x, z);
          },
        };
      },
    });
    const full = draw({ prints: source.prints, at: source.at, sunk: source.sunk });
    try {
      for (const [time, expected] of [[0, 49], [1, 18], [2, 16], [2, 0], [1, 16], [0, 18], [2, 34]] as const) {
        reads = 0;
        assert.equal(local.apply(time), full.apply(time));
        assert.equal(reads, expected);
        const a = local.mesh.geometry, b = full.mesh.geometry;
        for (const name of ["position", "normal"])
          assert.deepEqual(a.getAttribute(name).array, b.getAttribute(name).array);
        assert.deepEqual(a.boundingBox, b.boundingBox);
        assert.deepEqual(a.boundingSphere, b.boundingSphere);
      }
    } finally {
      local.dispose();
      full.dispose();
    }
  });

  test("draws each print from the second it starts, at the depth the feet stand in", (): void => {
    const ground: IAutoMovieRenderGroundImprintObject = draw(prepared(0.01));
    const position = ground.mesh.geometry.attributes.position as THREE.BufferAttribute;
    assert.equal(position.count, 49);
    assert.equal(ground.mesh.geometry.index?.count, 36 * 6);

    // Before the first press the ground is level.
    assert.equal(ground.apply(0.5), 0);
    for (let at: number = 0; at < 49; ++at) assert.equal(position.getY(at), 1);

    // At 1 s the points under the first plate are 0.2 m down, the others at rest.
    assert.equal(ground.apply(1), 1);
    for (const [x, z] of [[1, 1], [2, 1], [4, 1]] as const)
      assert.equal(height(ground, x, z), Math.fround(0.8));
    for (const [x, z] of [[2, 2], [0, 1], [5, 1], [4, 4]] as const)
      assert.equal(height(ground, x, z), 1);

    // No new print: nothing is written or uploaded.
    const version: number = position.version;
    assert.equal(ground.apply(1.5), 1);
    assert.equal(position.version, version);

    // At 2 s the second plate is pressed too, and the first print stays.
    assert.equal(ground.apply(2), 2);
    assert.equal(height(ground, 4, 4), Math.fround(0.9));
    assert.equal(height(ground, 2, 1), Math.fround(0.8));

    // A level cell away from the prints faces straight up.
    const normal = ground.mesh.geometry.attributes.normal as THREE.BufferAttribute;
    assert.deepEqual([normal.getX(6 * 7 + 6), normal.getY(6 * 7 + 6), normal.getZ(6 * 7 + 6)], [0, 1, 0]);
  });

  test("draws the same ground for a seek as for playback, and none on rigid ground", (): void => {
    const played: IAutoMovieRenderGroundImprintObject = draw(prepared(0.01));
    for (const seconds of [0, 1, 2, 3, 0.5]) played.apply(seconds);
    const sought: IAutoMovieRenderGroundImprintObject = draw(prepared(0.01));
    sought.apply(0.5);
    const array = (ground: IAutoMovieRenderGroundImprintObject): number[] => [
      ...(ground.mesh.geometry.attributes.position as THREE.BufferAttribute).array,
    ];
    assert.deepEqual(array(played), array(sought));
    played.apply(3);
    sought.apply(3);
    assert.deepEqual(array(played), array(sought));

    const rigid: IAutoMovieRenderGroundImprintObject = draw(prepared(0));
    rigid.apply(3);
    for (let at: number = 0; at < 49; ++at)
      assert.equal((rigid.mesh.geometry.attributes.position as THREE.BufferAttribute).getY(at), 1);
  });

  test("draws a rectangle off the grid out to the next samples, and names the sides", (): void => {
    const material: THREE.Material = new THREE.MeshStandardMaterial();
    const { mesh } = AutoMovieRenderGroundImprint.prepare({
      imprint: prepared(0.01), spacing: 1, bounds: { ...BOUNDS, minX: 0.5, maxZ: 5.5 }, material,
    });
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox!;
    assert.deepEqual([min.x, max.x, min.z, max.z], [0, 6, 0, 6]);
    const [fault, ...others] = listDrawFaults(mesh).findings;
    assert.deepEqual([fault?.code, others.length], ["ground-imprint-bounds", 0]);
    assert.match(fault!.message, /minX 0\.5 to 0, maxZ 5\.5 to 6/u);

    // Three spacings of 0.1 are not 0.3 in doubles, and are the same place as drawn.
    const fine: IAutoMovieRenderGroundImprintObject = AutoMovieRenderGroundImprint.prepare({
      imprint: prepared(0.01), spacing: 0.1, bounds: { minX: 0, maxX: 0.3, minZ: 0, maxZ: 0.3 }, material,
    });
    assert.equal(fine.mesh.geometry.getAttribute("position").count, 16);
    assert.deepEqual(listDrawFaults(fine.mesh).findings, []);
  });

  test("refuses a rectangle without a cell or a spacing, and detaches on dispose", (): void => {
    const imprint: AutoMovieGeometryGroundImprint.IPrepared = prepared(0.01);
    const material: THREE.Material = new THREE.MeshStandardMaterial();
    assert.throws(
      () => AutoMovieRenderGroundImprint.prepare({ imprint, spacing: 1, bounds: { ...BOUNDS, maxZ: 0 }, material }),
      /span no cell/u,
    );
    assert.throws(
      () => AutoMovieRenderGroundImprint.prepare({ imprint, spacing: 0, bounds: BOUNDS, material }),
      /not a positive length/u,
    );

    const ground: IAutoMovieRenderGroundImprintObject = draw(imprint);
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(ground.mesh);
    ground.dispose();
    ground.dispose();
    assert.equal(ground.mesh.parent, null);
    assert.throws(() => ground.apply(1), /disposed/u);
  });
});

test("the reads for a diagonal trail grow with its length", () => {
  for (const count of [8, 16]) {
    let reads = 0;
    const material = new THREE.MeshBasicMaterial();
    const trail = Array.from({ length: count }, (_, i) => 3 * i + 1);
    const last = count * 3 - 1;
    const mesh = AutoMovieRenderGroundImprint.prepare({
      spacing: 1, material, bounds: { minX: 0, maxX: last, minZ: 0, maxZ: last },
      imprint: {
        prints: trail.map((_, contact) => ({ contact, time: 1, depth: 0.5 })),
        affected: { spacing: 1, bounds: trail.map((x) => ({ minX: x, maxX: x, minZ: x, maxZ: x })) },
        sunk: () => () => 0,
        at: (time) => ({
          height: (x, z) => {
            ++reads;
            return time >= 1 && x === z && x % 3 === 1 ? -0.5 : 0;
          },
        }),
      },
    });
    try {
      mesh.apply(0);
      for (const [time, expected] of [[1, 9 * count], [1, 0], [0, 9 * count]] as const) {
        reads = 0;
        mesh.apply(time);
        assert.equal(reads, expected);
        const geometry = mesh.mesh.geometry;
        const reference = geometry.clone();
        reference.computeVertexNormals();
        assert.deepEqual(geometry.getAttribute("normal").array, reference.getAttribute("normal").array);
        reference.dispose();
      }
    } finally {
      mesh.dispose();
      material.dispose();
    }
  }
});

test("separate prints skip the ground between them on both seeks", () => {
  for (const distance of [4, 8]) {
    const material = new THREE.MeshBasicMaterial();
    const radius = (distance + 2) / 4;
    const bounds = { minX: -radius, maxX: radius, minZ: -0.75, maxZ: 0.25 };
    const calls: number[] = [];
    const centres = [-distance, distance];
    const imprint: AutoMovieGeometryGroundImprint.IPrepared = {
      prints: centres.map((_, contact) => ({ contact, time: 1, depth: 0.25 })),
      affected: { spacing: 0.25, bounds: centres.map((x) => ({ minX: x, maxX: x, minZ: -1, maxZ: -1 })) },
      sunk: () => () => 0,
      at: (time) => ({
        height: (x, z) => {
          calls.push(x);
          return time >= 1 && centres.includes(4 * x) && z === -0.25 ? -0.25 : 0;
        },
      }),
    };
    const mesh = AutoMovieRenderGroundImprint.prepare({ imprint, material, spacing: 0.25, bounds });
    try {
      mesh.apply(0);
      for (const [time, reads] of [[1, 18], [2, 0], [0, 18]] as const) {
        calls.length = 0;
        mesh.apply(time);
        assert.equal(calls.length, reads);
        assert.ok(calls.every((x) => Math.abs(4 * x) >= distance - 1));
        const geometry = mesh.mesh.geometry;
        const positions = geometry.getAttribute("position");
        for (let i = 0; i < positions.count; ++i)
          assert.equal(positions.getY(i), time >= 1 && centres.includes(4 * positions.getX(i)) &&
            positions.getZ(i) === -0.25 ? -0.25 : 0);
        const reference = geometry.clone();
        reference.computeVertexNormals();
        assert.deepEqual(geometry.getAttribute("normal").array, reference.getAttribute("normal").array);
        reference.dispose();
      }
    } finally {
      mesh.dispose();
      material.dispose();
    }
  }
});

test("queues partial GPU update ranges for dirty ground imprint cells instead of full-grid uploads", () => {
  const material = new THREE.MeshBasicMaterial();
  const bounds = { minX: 0, maxX: 16, minZ: 0, maxZ: 16 };
  const imprint: AutoMovieGeometryGroundImprint.IPrepared = {
    prints: [{ contact: 0, time: 1, depth: 0.25 }],
    affected: { spacing: 1, bounds: [{ minX: 8, maxX: 8, minZ: 8, maxZ: 8 }] },
    sunk: () => () => 0,
    at: (time) => ({
      height: (x, z) => (time >= 1 && x === 8 && z === 8 ? -0.25 : 0),
    }),
  };
  const mesh = AutoMovieRenderGroundImprint.prepare({ imprint, material, spacing: 1, bounds });
  try {
    mesh.apply(0);
    const position = mesh.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    const normal = mesh.mesh.geometry.getAttribute("normal") as THREE.BufferAttribute;
    // Simulate initial GPU upload completing.
    position.onUploadCallback();
    normal.onUploadCallback();
    const beforePos: Float32Array = Float32Array.from(position.array);
    const beforeNorm: Float32Array = Float32Array.from(normal.array);

    mesh.apply(1);
    assert.ok(position.updateRanges.length > 0);
    assert.ok(normal.updateRanges.length > 0);
    const posFloats: number = position.updateRanges.reduce((sum, r) => sum + r.count, 0);
    const normFloats: number = normal.updateRanges.reduce((sum, r) => sum + r.count, 0);
    assert.ok(posFloats < position.array.length / 4, `position floats ${posFloats} of ${position.array.length}`);
    assert.ok(normFloats < normal.array.length / 2, `normal floats ${normFloats} of ${normal.array.length}`);
    for (let i: number = 0; i < position.array.length; ++i) {
      if (position.array[i] !== beforePos[i])
        assert.ok(position.updateRanges.some((r) => i >= r.start && i < r.start + r.count));
      if (normal.array[i] !== beforeNorm[i])
        assert.ok(normal.updateRanges.some((r) => i >= r.start && i < r.start + r.count));
    }
    position.onUploadCallback();
    normal.onUploadCallback();
    assert.deepEqual(position.updateRanges, []);
    assert.deepEqual(normal.updateRanges, []);

    // Alternating un-uploaded edits on the same patch coalesce into constant range count.
    for (const rounds of [8, 16]) {
      for (let r: number = 0; r < rounds; ++r) mesh.apply(r % 2);
      assert.equal(position.updateRanges.length, 3);
      assert.equal(normal.updateRanges.length, 5);
      position.onUploadCallback();
      normal.onUploadCallback();
    }
  } finally {
    mesh.dispose();
    material.dispose();
  }
});

test("coalesces overlapping normal halos of adjacent ground prints in the first pending batch", () => {
  const material = new THREE.MeshBasicMaterial();
  const bounds = { minX: 0, maxX: 16, minZ: 0, maxZ: 16 };
  // Two prints on adjacent rows (z=7 and z=8 at x=6) whose +/-1 normal halos overlap on rows z=7 and z=8
  // in the very first batch: overlapping halo rows must coalesce immediately into strictly disjoint rows.
  const imprint: AutoMovieGeometryGroundImprint.IPrepared = {
    prints: [
      { contact: 0, time: 1, depth: 0.25 },
      { contact: 1, time: 1, depth: 0.25 },
    ],
    affected: {
      spacing: 1,
      bounds: [
        { minX: 6, maxX: 6, minZ: 7, maxZ: 7 },
        { minX: 6, maxX: 6, minZ: 8, maxZ: 8 },
      ],
    },
    sunk: () => () => 0,
    at: (time) => ({
      height: (x, z) => (time >= 1 && x === 6 && (z === 7 || z === 8) ? -0.25 : 0),
    }),
  };
  const mesh = AutoMovieRenderGroundImprint.prepare({ imprint, material, spacing: 1, bounds });
  try {
    mesh.apply(0);
    const position = mesh.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    const normal = mesh.mesh.geometry.getAttribute("normal") as THREE.BufferAttribute;
    position.onUploadCallback();
    normal.onUploadCallback();
    const beforePos = Float32Array.from(position.array);
    const beforeNorm = Float32Array.from(normal.array);

    mesh.apply(1);
    // Ranges must be strictly disjoint and sorted even on the very first batch (no unmerged overlap).
    for (const attr of [position, normal]) {
      assert.ok(attr.updateRanges.length > 0);
      for (let i: number = 1; i < attr.updateRanges.length; ++i) {
        const prev = attr.updateRanges[i - 1]!;
        const curr = attr.updateRanges[i]!;
        assert.ok(prev.start + prev.count < curr.start, `unmerged or overlapping range ${i}`);
      }
    }
    // 2 dirty position rows (z=7..8) and 6 raw halo rows coalesce into 4 disjoint normal rows (z=6..9).
    assert.equal(position.updateRanges.length, 2);
    assert.equal(normal.updateRanges.length, 4);
    for (let i: number = 0; i < position.array.length; ++i) {
      if (!Object.is(position.array[i], beforePos[i]))
        assert.ok(position.updateRanges.some((r) => i >= r.start && i < r.start + r.count));
      if (!Object.is(normal.array[i], beforeNorm[i]))
        assert.ok(normal.updateRanges.some((r) => i >= r.start && i < r.start + r.count));
    }
    const reference = mesh.mesh.geometry.clone();
    reference.computeVertexNormals();
    assert.deepEqual(normal.array, reference.getAttribute("normal").array);
    reference.dispose();
  } finally {
    mesh.dispose();
    material.dispose();
  }
});

test("skips full-grid bounding recomputation on interior ground prints and falls back when extrema change", () => {
  const material = new THREE.MeshBasicMaterial();
  const bounds = { minX: 0, maxX: 16, minZ: 0, maxZ: 16 };
  // Contact 0 at t=1 sinks (4,4) by 0.5 (establishes minY=-0.5);
  // Contact 1 at t=2 sinks (10,10) by 0.2 (strictly within [-0.5, 0] -> 0 full scans);
  // Contact 2 at t=3 sinks (12,12) by 0.8 (new minY=-0.8 -> fallback recompute).
  const imprint: AutoMovieGeometryGroundImprint.IPrepared = {
    prints: [
      { contact: 0, time: 1, depth: 0.5 },
      { contact: 1, time: 2, depth: 0.2 },
      { contact: 2, time: 3, depth: 0.8 },
    ],
    affected: {
      spacing: 1,
      bounds: [
        { minX: 4, maxX: 4, minZ: 4, maxZ: 4 },
        { minX: 10, maxX: 10, minZ: 10, maxZ: 10 },
        { minX: 12, maxX: 12, minZ: 12, maxZ: 12 },
      ],
    },
    sunk: () => () => 0,
    at: (time) => ({
      height: (x, z) => {
        if (time >= 3 && x === 12 && z === 12) return -0.8;
        if (time >= 2 && x === 10 && z === 10) return -0.2;
        if (time >= 1 && x === 4 && z === 4) return -0.5;
        return 0;
      },
    }),
  };
  const mesh = AutoMovieRenderGroundImprint.prepare({ imprint, material, spacing: 1, bounds });
  try {
    const geo = mesh.mesh.geometry;
    let boxCalls: number = 0;
    let sphereCalls: number = 0;
    const origBox = geo.computeBoundingBox.bind(geo);
    const origSphere = geo.computeBoundingSphere.bind(geo);
    geo.computeBoundingBox = (): void => {
      ++boxCalls;
      origBox();
    };
    geo.computeBoundingSphere = (): void => {
      ++sphereCalls;
      origSphere();
    };

    mesh.apply(0);
    assert.deepEqual([boxCalls, sphereCalls], [1, 1]);
    mesh.apply(1);
    assert.deepEqual([boxCalls, sphereCalls], [2, 2]);
    // Interior shallower print at t=2: zero full-grid box or sphere scans, exact match with full clone.
    mesh.apply(2);
    assert.deepEqual([boxCalls, sphereCalls], [2, 2]);
    const ref2 = geo.clone();
    ref2.computeBoundingBox();
    ref2.computeBoundingSphere();
    assert.deepEqual(geo.boundingBox, ref2.boundingBox);
    assert.deepEqual(geo.boundingSphere, ref2.boundingSphere);
    ref2.dispose();

    // Positive control: deeper print at t=3 moves minY -> falls back to full recomputation.
    mesh.apply(3);
    assert.deepEqual([boxCalls, sphereCalls], [3, 3]);
    const ref3 = geo.clone();
    ref3.computeBoundingBox();
    ref3.computeBoundingSphere();
    assert.deepEqual(geo.boundingBox, ref3.boundingBox);
    assert.deepEqual(geo.boundingSphere, ref3.boundingSphere);
    ref3.dispose();
  } finally {
    mesh.dispose();
    material.dispose();
  }

  // NaN height on a partial ground update must trigger fallback bounds recomputation.
  const nanImprint: AutoMovieGeometryGroundImprint.IPrepared = {
    prints: [
      { contact: 0, time: 1, depth: 0.5 },
      { contact: 1, time: 2, depth: 0.2 },
    ],
    affected: {
      spacing: 1,
      bounds: [
        { minX: 4, maxX: 4, minZ: 4, maxZ: 4 },
        { minX: 8, maxX: 8, minZ: 8, maxZ: 8 },
      ],
    },
    sunk: () => () => 0,
    at: (time) => ({
      height: (x, z) => {
        if (time >= 2 && x === 8 && z === 8) return NaN;
        if (time >= 1 && x === 4 && z === 4) return -0.5;
        return 0;
      },
    }),
  };
  const nanMaterial = new THREE.MeshBasicMaterial();
  const nanMesh = AutoMovieRenderGroundImprint.prepare({
    imprint: nanImprint,
    material: nanMaterial,
    spacing: 1,
    bounds,
  });
  try {
    let nanSphereCalls: number = 0;
    const origNanSphere = nanMesh.mesh.geometry.computeBoundingSphere.bind(nanMesh.mesh.geometry);
    nanMesh.mesh.geometry.computeBoundingSphere = (): void => {
      ++nanSphereCalls;
      origNanSphere();
    };
    nanMesh.apply(0);
    nanMesh.apply(1);
    const beforeNan: number = nanSphereCalls;
    nanMesh.apply(2);
    assert.equal(nanSphereCalls, beforeNan + 1);
  } finally {
    nanMesh.dispose();
    nanMaterial.dispose();
  }
});

test("retires tied corner radius witnesses in Three operation order across simultaneous, successive, transfer, expansion and undo updates", () => {
  const material = new THREE.MeshBasicMaterial();
  const bounds = { minX: -0.2, maxX: 0.2, minZ: -0.3, maxZ: 0.3 };

  function assertExactSphere(geo: THREE.BufferGeometry, label: string): void {
    const ref = geo.clone();
    ref.computeBoundingBox();
    ref.computeBoundingSphere();
    assert.deepEqual(geo.boundingBox, ref.boundingBox, `${label} box`);
    assert.ok(
      Object.is(geo.boundingSphere!.radius, ref.boundingSphere!.radius),
      `${label} radius=${geo.boundingSphere!.radius} vs ref=${ref.boundingSphere!.radius}`,
    );
    assert.deepEqual(geo.boundingSphere!.center.toArray(), ref.boundingSphere!.center.toArray(), `${label} center`);
    ref.dispose();
  }

  // 1. Exact binary32 witness-retirement counterexample: spacing 0.1 over x=+-0.2, z=+-0.3,
  // central depth -0.007 at t=1, then all four corners drop simultaneously to -0.0035 at t=2.
  const simultaneous = AutoMovieRenderGroundImprint.prepare({
    spacing: 0.1,
    material,
    bounds,
    imprint: {
      prints: [
        { contact: 0, time: 1, depth: 0.007 },
        { contact: 1, time: 2, depth: 0.0035 },
        { contact: 2, time: 2, depth: 0.0035 },
        { contact: 3, time: 2, depth: 0.0035 },
        { contact: 4, time: 2, depth: 0.0035 },
      ],
      affected: {
        spacing: 0.1,
        bounds: [
          { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
          { minX: -2, maxX: -2, minZ: -3, maxZ: -3 },
          { minX: 2, maxX: 2, minZ: -3, maxZ: -3 },
          { minX: -2, maxX: -2, minZ: 3, maxZ: 3 },
          { minX: 2, maxX: 2, minZ: 3, maxZ: 3 },
        ],
      },
      sunk: () => () => 0,
      at: (t) => ({
        height: (px, pz) => {
          if (Math.abs(px) < 1e-6 && Math.abs(pz) < 1e-6) return t >= 1 ? -0.007 : 0;
          if (t >= 2 && Math.abs(Math.abs(px) - 0.2) < 1e-6 && Math.abs(Math.abs(pz) - 0.3) < 1e-6)
            return -0.0035;
          return 0;
        },
      }),
    },
  });
  try {
    simultaneous.apply(1);
    assertExactSphere(simultaneous.mesh.geometry, "simultaneous t=1");
    simultaneous.apply(2);
    assertExactSphere(simultaneous.mesh.geometry, "simultaneous t=2");
    // Undo back to t=1 restores exact original corner radius.
    simultaneous.apply(1);
    assertExactSphere(simultaneous.mesh.geometry, "simultaneous undo t=1");
  } finally {
    simultaneous.dispose();
  }

  // 2. Successive removal of 3 corners (0 rescans) then 4th corner (triggers rescan),
  // plus witness transfer (lowering corner (-2,-3) while lifting corner (2,3) back to 0 in same step) and expansion.
  const successive = AutoMovieRenderGroundImprint.prepare({
    spacing: 0.1,
    material,
    bounds,
    imprint: {
      prints: [
        { contact: 0, time: 1, depth: 0.007 },
        { contact: 1, time: 2, depth: 0.0035 },
        { contact: 2, time: 2, depth: 0.0035 },
        { contact: 3, time: 2, depth: 0.0035 },
        { contact: 4, time: 3, depth: 0.0035 },
        { contact: 5, time: 4, depth: 0.007 },
        { contact: 6, time: 5, depth: 0.02 },
      ],
      affected: {
        spacing: 0.1,
        bounds: [
          { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
          { minX: -2, maxX: -2, minZ: -3, maxZ: -3 },
          { minX: 2, maxX: 2, minZ: -3, maxZ: -3 },
          { minX: -2, maxX: -2, minZ: 3, maxZ: 3 },
          { minX: 2, maxX: 2, minZ: 3, maxZ: 3 },
          { minX: -2, maxX: -2, minZ: -3, maxZ: -3 },
          { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
        ],
      },
      sunk: () => () => 0,
      at: (t) => ({
        height: (px, pz) => {
          if (Math.abs(px) < 1e-6 && Math.abs(pz) < 1e-6)
            return t >= 5 ? -0.02 : t >= 1 ? -0.007 : 0;
          if (Math.abs(px + 0.2) < 1e-6 && Math.abs(pz + 0.3) < 1e-6)
            return t >= 4 ? -0.007 : t >= 2 ? -0.0035 : 0;
          if (Math.abs(px - 0.2) < 1e-6 && Math.abs(pz + 0.3) < 1e-6)
            return t >= 2 ? -0.0035 : 0;
          if (Math.abs(px + 0.2) < 1e-6 && Math.abs(pz - 0.3) < 1e-6)
            return t >= 2 ? -0.0035 : 0;
          if (Math.abs(px - 0.2) < 1e-6 && Math.abs(pz - 0.3) < 1e-6)
            return t >= 3 ? -0.0035 : 0;
          return 0;
        },
      }),
    },
  });
  try {
    let sphereCalls: number = 0;
    const origSphere = successive.mesh.geometry.computeBoundingSphere.bind(successive.mesh.geometry);
    successive.mesh.geometry.computeBoundingSphere = (): void => {
      ++sphereCalls;
      origSphere();
    };
    successive.apply(1);
    assert.equal(sphereCalls, 1);
    // Lowering 3 of 4 corners keeps 1 corner witness alive -> 0 rescans.
    successive.apply(2);
    assert.equal(sphereCalls, 1);
    assertExactSphere(successive.mesh.geometry, "successive t=2");
    // Lowering 4th corner retires the last witness -> triggers rescan.
    successive.apply(3);
    assert.equal(sphereCalls, 2);
    assertExactSphere(successive.mesh.geometry, "successive t=3");
    // Transfer / radius increase within [minY, maxY] at t=4: (-0.2,-0.3) drops to -0.007 (new maxRadiusSq) -> 0 rescans!
    successive.apply(4);
    assert.equal(sphereCalls, 2);
    assertExactSphere(successive.mesh.geometry, "successive t=4 transfer");
    // Expansion at t=5 (minY drops to -0.02) -> triggers rescan; undo back to t=2 restores exact sphere.
    successive.apply(5);
    assert.equal(sphereCalls, 3);
    assertExactSphere(successive.mesh.geometry, "successive t=5 expand");
    successive.apply(2);
    assertExactSphere(successive.mesh.geometry, "successive undo t=2");
  } finally {
    successive.dispose();
    material.dispose();
  }
});
