import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import { AutoMovieRenderScenePass } from "../../scene/viewer/AutoMovieRenderScenePass";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import type { ICertifiedModelLod } from "./ICertifiedModelLod";
import { collectModelLodOverrides } from "./collectModelLodOverrides";
import { selectCertifiedModelLod } from "./selectCertifiedModelLod";

/** Build a dense welded planar grid (N x N quads = 2*N*N triangles) with UV/normals. */
function buildDenseGrid(segments: number, size: number = 2): THREE.BufferGeometry {
  const geo: THREE.PlaneGeometry = new THREE.PlaneGeometry(
    size,
    size,
    segments,
    segments,
  );
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/** A level grid of 4 by 4 squares in one colour. Its vertices run left to right and top to bottom, so 12 is the middle. */
function buildColoredGrid(): THREE.BufferGeometry {
  const geometry: THREE.BufferGeometry = buildDenseGrid(4, 2);
  const { count } = geometry.getAttribute("position");
  geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(3 * count).fill(0.25), 3));
  return geometry;
}

/** The same square as a fan from its middle over its 16 border vertices, drawing the rows of the source. */
function fanTier(source: THREE.BufferGeometry): ICertifiedModelLod.IAuthoredTier {
  const at = source.getAttribute("position") as THREE.BufferAttribute;
  const ring: number[] = Array.from({ length: at.count }, (_, i: number): number => i)
    .filter((i: number): boolean => Math.abs(at.getX(i)) === 1 || Math.abs(at.getY(i)) === 1)
    .sort((a: number, b: number): number => Math.atan2(at.getY(a), at.getX(a)) - Math.atan2(at.getY(b), at.getX(b)));
  const indices: number[] = ring.flatMap((_, i: number): number[] => [0, 1 + i, 1 + (i + 1) % ring.length]);
  return pickTier(source, [12, ...ring], indices, 0.01);
}

/** Offer one authored tier. */
function offer(source: THREE.BufferGeometry, authored: ICertifiedModelLod.IAuthoredTier): ICertifiedModelLod {
  const lod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
    geometry: source, errors: [], expectedUses: 4, authoredTiers: [authored],
  });
  assert.equal(lod.certifiedTiers, lod.tiers.length - 1);
  return lod;
}

/** Offer one authored tier and give its certificate, or null where it is refused. */
function admit(source: THREE.BufferGeometry, authored: ICertifiedModelLod.IAuthoredTier) {
  return offer(source, authored).tiers[1]?.certificate ?? null;
}

/** Some rows of a source under other faces. */
function pickTier(source: THREE.BufferGeometry, vertices: number[], indices: number[], error: number): ICertifiedModelLod.IAuthoredTier {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const { array, itemSize } = attribute as THREE.BufferAttribute;
    geometry.setAttribute(name, new THREE.BufferAttribute(
      Float32Array.from(vertices.flatMap((v: number): number[] => [...array.slice(v * itemSize, (v + 1) * itemSize)])),
      itemSize,
    ));
  }
  geometry.setIndex(indices);
  return { geometry, reduced: { vertices, indices }, error };
}

/**
 * Two level unit squares side by side. The left one has the corners 0 to 3 and the
 * diagonal from 0 to 2. The right one is a fan over its middle, vertex 6.
 */
function buildSquares(name: string, rows: readonly (readonly number[])[]): THREE.BufferGeometry {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(
    Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 2, 0, 0, 2, 1, 0, 1.5, 0.5, 0), 3,
  ));
  geometry.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(rows.flat()), rows[0]!.length));
  geometry.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 6, 4, 5, 6, 5, 2, 6, 2, 1, 6]);
  return geometry;
}

/** The squares without vertex 6. The left one keeps its diagonal or gets the other one. */
function squareTier(source: THREE.BufferGeometry, flipped: boolean): ICertifiedModelLod.IAuthoredTier {
  return pickTier(source, [0, 1, 2, 3, 4, 5], [
    ...(flipped ? [0, 1, 3, 1, 2, 3] : [0, 1, 2, 0, 2, 3]), 1, 4, 5, 1, 5, 2,
  ], 1e-6);
}

/** A ball without seams. Vertex 0 is one pole, the rings follow and the other pole is last. */
function buildBall(radius: number, rings: number, columns: number): THREE.BufferGeometry {
  const at: number[] = [0, radius, 0];
  for (let r: number = 1; r < rings; ++r)
    for (let c: number = 0; c < columns; ++c) {
      const down: number = (Math.PI * r) / rings, round: number = (2 * Math.PI * c) / columns;
      at.push(radius * Math.sin(down) * Math.cos(round), radius * Math.cos(down), -radius * Math.sin(down) * Math.sin(round));
    }
  at.push(0, -radius, 0);
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(at), 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(Float32Array.from(at, (value: number): number => value / radius), 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(at.length).fill(0.25), 3));
  geometry.setIndex(listBallFaces(rings, columns));
  return geometry;
}

function listBallFaces(rings: number, columns: number): number[] {
  const last: number = 1 + (rings - 1) * columns;
  const at = (r: number, c: number): number => 1 + (r - 1) * columns + (c % columns);
  const faces: number[] = [];
  for (let c: number = 0; c < columns; ++c) {
    faces.push(0, at(1, c), at(1, c + 1), last, at(rings - 1, c + 1), at(rings - 1, c));
    for (let r: number = 1; r < rings - 1; ++r)
      faces.push(at(r, c), at(r + 1, c), at(r + 1, c + 1), at(r, c), at(r + 1, c + 1), at(r, c + 1));
  }
  return faces;
}

describe("the attributes of a certified tier", (): void => {
  test("holds colour and texture to their limits at a removed vertex and at a kept one", (): void => {
    // Vertex 6 lies halfway from the middle to a corner, so the fan draws the mean of both there.
    for (const [name, limit] of [["color", 1.5e-4], ["uv", 1e-3]] as const)
      for (const [share, holds] of [[0.95, true], [1.05, false], [-0.95, true], [-1.05, false]] as const) {
        const source: THREE.BufferGeometry = buildColoredGrid();
        const removed = source.getAttribute(name) as THREE.BufferAttribute;
        removed.setX(6, removed.getX(6) + share * limit);
        assert.equal(admit(source, fanTier(source)) !== null, holds, `${name}, removed, ${share}`);

        const plain: THREE.BufferGeometry = buildColoredGrid();
        const authored = fanTier(plain);
        const kept = authored.geometry.getAttribute(name) as THREE.BufferAttribute;
        kept.setX(0, kept.getX(0) + share * limit);
        assert.equal(admit(plain, authored) !== null, holds, `${name}, kept, ${share}`);
      }
  });

  test("reports the greatest turn of a normal that a scan of every reduced face finds", (): void => {
    const source: THREE.BufferGeometry = buildColoredGrid();
    const at = source.getAttribute("position") as THREE.BufferAttribute;
    const normals = source.getAttribute("normal") as THREE.BufferAttribute;
    for (let v: number = 0; v < at.count; ++v) {
      const x: number = at.getX(v), y: number = at.getY(v);
      const normal = new THREE.Vector3(0.05 * Math.sin(3 * x + y), 0.05 * Math.cos(2 * y - 5 * x), 1).normalize();
      normals.setXYZ(v, normal.x, normal.y, normal.z);
    }
    const authored = fanTier(source);
    const { vertices, indices } = authored.reduced;
    const place = (v: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(at, v);
    const normalOf = (v: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(normals, v);
    let most: number = 0, scanned: number = 0;
    for (let v: number = 0; v < at.count; ++v) {
      if (vertices.includes(v)) continue;
      ++scanned;
      let nearest: number = Infinity;
      const drawn: THREE.Vector3 = new THREE.Vector3();
      for (let i: number = 0; i < indices.length; i += 3) {
        const corners: number[] = [0, 1, 2].map((k: number): number => vertices[indices[i + k]!]!);
        const face: THREE.Triangle = new THREE.Triangle(place(corners[0]!), place(corners[1]!), place(corners[2]!));
        const closest: THREE.Vector3 = face.closestPointToPoint(place(v), new THREE.Vector3());
        const distance: number = closest.distanceTo(place(v));
        if (distance >= nearest) continue;
        nearest = distance;
        const shares: THREE.Vector3 = face.getBarycoord(closest, new THREE.Vector3())!;
        drawn.set(0, 0, 0);
        for (const [k, share] of [shares.x, shares.y, shares.z].entries()) drawn.addScaledVector(normalOf(corners[k]!), share);
      }
      const own: THREE.Vector3 = normalOf(v);
      most = Math.max(most, THREE.MathUtils.radToDeg(Math.atan2(own.clone().cross(drawn).length(), own.dot(drawn))));
    }
    assert.equal(scanned, 8);
    assert.ok(most > 1);
    // The faces are level, so the normals alone turn.
    const tier: ICertifiedModelLod.ITier = offer(source, authored).tiers[1]!;
    assert.ok(Math.abs(tier.certificate!.maxNormalAngleDegrees - most) <= 1e-6);

    // Where an edge of the fan crosses one of the grid the turn is greater than at any vertex.
    const blend = (corners: readonly number[], shares: readonly number[]): THREE.Vector3 =>
      corners.reduce((sum: THREE.Vector3, corner: number, k: number) => sum.addScaledVector(normalOf(corner), shares[k]!), new THREE.Vector3());
    const drawnFaces: readonly number[] = [...source.getIndex()!.array];
    let anywhere: number = 0;
    for (let i: number = 0; i < drawnFaces.length; i += 3)
      for (let j: number = 0; j <= 8; ++j)
        for (let k: number = 0; j + k <= 8; ++k) {
          const corners: number[] = drawnFaces.slice(i, i + 3);
          const shares: number[] = [1 - (j + k) / 8, j / 8, k / 8];
          const spot: THREE.Vector3 = new THREE.Vector3();
          for (const [n, corner] of corners.entries()) spot.addScaledVector(place(corner), shares[n]!);
          const own: THREE.Vector3 = blend(corners, shares);
          for (let f: number = 0; f < indices.length; f += 3) {
            const fan: number[] = [0, 1, 2].map((n: number): number => vertices[indices[f + n]!]!);
            const inside: THREE.Vector3 = new THREE.Triangle(place(fan[0]!), place(fan[1]!), place(fan[2]!)).getBarycoord(spot, new THREE.Vector3())!;
            if (Math.min(inside.x, inside.y, inside.z) < -1e-9) continue;
            const drawn: THREE.Vector3 = blend(fan, [inside.x, inside.y, inside.z]);
            anywhere = Math.max(anywhere, THREE.MathUtils.radToDeg(Math.atan2(own.clone().cross(drawn).length(), own.dot(drawn))));
          }
        }
    assert.ok(anywhere > most + 0.1, `${anywhere} over ${most}`);
    // A bound may stay above the scan, here by up to a tenth.
    assert.ok(tier.maxNormalAngleDegrees >= anywhere - 1e-6, `${tier.maxNormalAngleDegrees} for ${anywhere}`);
    assert.ok(tier.maxNormalAngleDegrees <= 1.1 * anywhere, `${tier.maxNormalAngleDegrees} for ${anywhere}`);
  });

  test("refuses another diagonal between kept vertices where it changes the picture", (): void => {
    // The corners 1 and 3 hold a value and 0 and 2 none, so the middle of the left square draws
    // none along one diagonal and the value along the other. The right square is linear.
    for (const [name, size, limit] of [["color", 3, 1.5e-4], ["uv", 2, 1e-3]] as const)
      for (const [value, holds] of [[1, false], [1.01 * limit, false], [0.99 * limit, true]] as const) {
        const source: THREE.BufferGeometry = buildSquares(
          name,
          [0, 1, 0, 1, 1, 0, 0.5].map((share: number): number[] => [share * value, ...new Array<number>(size - 1).fill(0)]),
        );
        assert.equal(admit(source, squareTier(source, true)) !== null, holds, `${name} ${value}`);
        assert.ok(admit(source, squareTier(source, false)) !== null, `${name} ${value}, same diagonal`);
      }
  });

  test("tells a view how far another diagonal turns the normals between kept vertices", (): void => {
    const lean: number = 10 * Math.PI / 180;
    const up: readonly number[] = [0, 0, 1];
    const tilted: readonly number[] = [Math.sin(lean), 0, Math.cos(lean)];
    const between: readonly number[] = up.map((value: number, k: number): number => (value + tilted[k]!) / 2);
    const source: THREE.BufferGeometry = buildSquares("normal", [up, tilted, up, tilted, tilted, up, between]);
    const mesh: THREE.Mesh = new THREE.Mesh(source);
    mesh.position.set(0, 0, -60);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
    for (const flipped of [true, false]) {
      const lod: ICertifiedModelLod = offer(source, squareTier(source, flipped));
      const tierAt = (maxNormalAngleDegrees: number): number => selectCertifiedModelLod({
        lod, mesh, camera, viewport: { width: 1280, height: 720 }, pass: "beauty",
        options: { maxPixelError: 5, maxNormalAngleDegrees },
      }).tierIndex;
      // No vertex turns, so the certificate alone would admit the flipped tier for every view.
      assert.ok(lod.tiers[1]!.certificate!.maxNormalAngleDegrees <= 1e-4);
      assert.equal(tierAt(9.99), flipped ? 0 : 1);
      assert.equal(tierAt(11), 1);
    }
  });

  test("admits the coarser forms of a ball, authored and generated", (): void => {
    const source: THREE.BufferGeometry = buildBall(1, 24, 48);
    // Every second ring and column. A step of 15 degrees leaves the ball by less than 0.02.
    const vertices: number[] = [0];
    for (let r: number = 2; r < 24; r += 2)
      for (let c: number = 0; c < 48; c += 2) vertices.push(1 + (r - 1) * 48 + c);
    vertices.push(1 + 23 * 48);
    const tier: ICertifiedModelLod.ITier | undefined =
      offer(source, pickTier(source, vertices, listBallFaces(12, 24), 0.05)).tiers[1];
    assert.ok(tier !== undefined);
    // The faces of a ball turn by degrees, its drawn normals by far less.
    assert.equal(tier.maxNormalAngleDegrees, tier.certificate!.maxNormalAngleDegrees);
    assert.ok(tier.maxNormalAngleDegrees > 1 && tier.maxNormalAngleDegrees < 15, `${tier.maxNormalAngleDegrees}`);

    const generated = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({ geometry: source, errors: [0.02, 0.05], expectedUses: 4 });
    assert.ok(generated.certifiedTiers >= 1);
    assert.ok(generated.tiers.at(-1)!.triangles < generated.sourceTriangles / 2);
    generated.dispose();
  });

  test("leaves out a vertex that no triangle draws", (): void => {
    const drawn: THREE.BufferGeometry = buildColoredGrid();
    const source: THREE.BufferGeometry = new THREE.BufferGeometry();
    const stray: Record<string, readonly number[]> = { position: [0.3, 0.3, 0], normal: [0, 0, -1], uv: [9, 9], color: [1, 1, 1] };
    for (const [name, attribute] of Object.entries(drawn.attributes)) {
      const { array, itemSize } = attribute as THREE.BufferAttribute;
      source.setAttribute(name, new THREE.BufferAttribute(Float32Array.from([...array, ...stray[name]!]), itemSize));
    }
    source.setIndex([...drawn.getIndex()!.array]);
    const certificate = admit(source, fanTier(source));
    assert.ok(certificate !== null && certificate.maxNormalAngleDegrees <= 1e-6);
  });

  test("needs the same attributes as the source and takes a source without normals", (): void => {
    const source: THREE.BufferGeometry = buildColoredGrid();
    source.deleteAttribute("normal");
    assert.ok(admit(source, fanTier(source)) !== null);
    assert.equal(admit(source, fanTier(buildColoredGrid())), null, "a normal that the source lacks");
    const bare = fanTier(source);
    bare.geometry.deleteAttribute("uv");
    assert.equal(admit(source, bare), null, "a texture coordinate that the tier lacks");

    const generated = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({ geometry: source, errors: [0.02], expectedUses: 4 });
    assert.equal(generated.certifiedTiers, 1);
    assert.deepEqual(Object.keys(generated.tiers[1]!.geometry.attributes).sort(), ["color", "position", "uv"]);
    generated.dispose();
  });

  test("bounds how far an uneven scale turns the normals apart", (): void => {
    const source: THREE.BufferGeometry = buildColoredGrid();
    const lean: number = 3 * Math.PI / 180;
    (source.getAttribute("normal") as THREE.BufferAttribute).setXYZ(6, Math.sin(lean), 0, Math.cos(lean));
    const lod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: source, errors: [], expectedUses: 4, authoredTiers: [fanTier(source)],
    });
    assert.ok(Math.abs(lod.tiers[1]!.certificate!.maxNormalAngleDegrees - 3) <= 1e-4);
    const mesh: THREE.Mesh = new THREE.Mesh(source);
    mesh.position.set(0, 0, -60);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
    const tierAt = (maxNormalAngleDegrees: number): number => selectCertifiedModelLod({
      lod, mesh, camera, viewport: { width: 1280, height: 720 }, pass: "beauty",
      options: { maxPixelError: 5, maxNormalAngleDegrees },
    }).tierIndex;
    // Four times along the level normal, the lean of the other one grows to atan(4 tan 3). An arc grows at most four times.
    const turned: number = Math.atan(4 * Math.tan(lean)) * 180 / Math.PI;
    for (const rotation of [0, 0.4]) {
      mesh.rotation.set(rotation, rotation / 2, -rotation);
      mesh.scale.set(1, 1, 4);
      assert.equal(tierAt(turned - 0.01), 0);
      assert.equal(tierAt(12.01), 1);
      // One scale in all directions keeps every angle.
      mesh.scale.set(4, 4, 4);
      assert.equal(tierAt(2.99), 0);
      assert.equal(tierAt(3.01), 1);
    }
  });
});

describe("AutoMovieRenderSceneLayout.prepareCertifiedModelLod and renderScenePass integration (#8763)", (): void => {
  test("decodes normalized positions and consumes locks only for requested profitable reductions", (): void => {
    const geometry: THREE.BufferGeometry = buildDenseGrid(4);
    const positions = geometry.getAttribute("position") as THREE.BufferAttribute;
    const packed: Int16Array = Int16Array.from(positions.array, (value) => Math.round(value * 32767));
    let reads: number = 0;
    let visits: number = 0;
    const counted: Int16Array = new Proxy(packed, {
      get(target, key): unknown {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    geometry.setAttribute("position", new THREE.BufferAttribute(counted, 3, true));
    function* locks(): Generator<number> {
      ++visits;
      yield 0;
    }
    const prepare = (errors: number[], expectedUses: number): ICertifiedModelLod =>
      AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
        geometry, errors, expectedUses, lockedVertices: locks(),
      });
    try {
      for (const [lod, skipped] of [
        [prepare([], 4), false], [prepare([0, Infinity], 4), false], [prepare([0.01], 1), true],
      ] as const) {
        assert.equal(lod.skippedUnprofitable, skipped);
        assert.equal(lod.reductionAttempts, 0);
        assert.equal(lod.tiers.length, 1);
        assert.equal(lod.tiers[0]!.geometry, geometry);
        lod.dispose();
      }
      assert.deepEqual([reads, visits], [0, 0]);
      const reduced: ICertifiedModelLod = prepare([0.01, 0.02], 2);
      try {
        assert.equal(reduced.certifiedTiers, 2);
        assert.equal(visits, 1);
        const copied: number = reduced.tiers.slice(1).reduce(
          (sum, tier) => sum + 3 * tier.geometry.getAttribute("position").count, 0,
        );
        assert.equal(reads, packed.length + copied);
        reads = 0;
        for (const [i, error] of [0.01, 0.02].entries()) {
          const single: ICertifiedModelLod = prepare([error], 2);
          try {
            assert.deepEqual(single.tiers[1]!.certificate, reduced.tiers[i + 1]!.certificate);
          } finally {
            single.dispose();
          }
        }
        assert.equal(visits, 3);
        assert.equal(reads, 2 * packed.length + copied);
      } finally {
        reduced.dispose();
      }
    } finally {
      geometry.dispose();
    }
  });

  test("refuses unprofitable single-use sources with 0 retained bytes, shares certified tiers across N/2N meshes and releases cleanly on dispose", (): void => {
    const dense: THREE.BufferGeometry = buildDenseGrid(8, 2); // 128 triangles
    try {
      // One-use loss control: expectedUses=1 < minUses=2 skips reduction cleanly.
      const unprofitable = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
        geometry: dense,
        errors: [0.005, 0.02],
        expectedUses: 1,
        minUses: 2,
      });
      assert.equal(unprofitable.skippedUnprofitable, true);
      assert.equal(unprofitable.certifiedTiers, 0);
      assert.equal(unprofitable.tiers.length, 1);
      assert.equal(unprofitable.retainedBytes, 0);
      assert.equal(unprofitable.peakBytes, 0);
      unprofitable.dispose();

      // Profitable source (N=8 and N=16): one camera-independent preparation serves
      // all occurrences with zero rebuilds across camera-only edits.
      for (const count of [8, 16]) {
        const lod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
          geometry: dense,
          errors: [0.005, 0.02],
          expectedUses: count,
          minUses: 2,
        });
        assert.equal(lod.skippedUnprofitable, false);
        assert.ok(lod.certifiedTiers >= 1);
        assert.ok(lod.retainedBytes > 0);
        assert.equal(lod.peakBytes, lod.retainedBytes);
        const coarseTier = lod.tiers[lod.tiers.length - 1]!;
        assert.ok(coarseTier.triangles < lod.sourceTriangles);
        assert.ok(coarseTier.certificate?.certified === true);

        const scene: THREE.Scene = new THREE.Scene();
        const meshes: THREE.Mesh[] = [];
        const mat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
        for (let i: number = 0; i < count; ++i) {
          const mesh: THREE.Mesh = new THREE.Mesh(dense, mat);
          mesh.name = `panel-${i}`;
          mesh.position.set((i - count / 2) * 3, 0, -40);
          lod.attach(mesh, { maxPixelError: 0.5 });
          scene.add(mesh);
          meshes.push(mesh);
        }

        const farCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
          50,
          16 / 9,
          0.1,
          200,
        );
        farCam.position.set(0, 0, 0);
        farCam.lookAt(0, 0, -40);
        const viewport = { width: 1280, height: 720 };

        // Observe real triangle counts through AutoMovieRenderScenePass.render:
        // Beauty draws certified reduced geometry; structural ("depth") draws exact full geometry.
        let beautyTriangles: number = 0;
        let structuralTriangles: number = 0;
        let beautyMeshGeometries: Set<THREE.BufferGeometry> = new Set();
        const makeRenderer = (onDraw: (renderedScene: THREE.Scene) => void) =>
          ({
            shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
            outputColorSpace: THREE.SRGBColorSpace,
            toneMapping: THREE.NoToneMapping,
            toneMappingExposure: 1,
            getCurrentViewport(target: THREE.Vector4): THREE.Vector4 {
              return target.set(0, 0, viewport.width, viewport.height);
            },
            render(renderedScene: THREE.Scene): void {
              onDraw(renderedScene);
            },
          }) as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];

        const countSceneTriangles = (s: THREE.Scene): number => {
          let total: number = 0;
          s.traverseVisible((obj: THREE.Object3D): void => {
            if (obj instanceof THREE.Mesh && meshes.includes(obj)) {
              const idx = obj.geometry.getIndex();
              total += idx !== null ? Math.floor(idx.count / 3) : 0;
              beautyMeshGeometries.add(obj.geometry);
            }
          });
          return total;
        };

        AutoMovieRenderScenePass.render(
          makeRenderer((s) => {
            beautyTriangles = countSceneTriangles(s);
          }),
          scene,
          farCam,
          null,
          "beauty",
        );
        // All N meshes share the single certified reduced BufferGeometry during beauty!
        assert.equal(beautyTriangles, count * coarseTier.triangles);
        assert.ok(beautyTriangles < count * lod.sourceTriangles);
        assert.equal(beautyMeshGeometries.size, 1);
        assert.strictEqual([...beautyMeshGeometries][0], coarseTier.geometry);
        // Original full geometry is unconditionally restored after renderScenePass returns!
        for (const mesh of meshes) assert.strictEqual(mesh.geometry, dense);

        // Structural pass MUST draw exact full geometry (0 reduced triangles).
        beautyMeshGeometries = new Set();
        AutoMovieRenderScenePass.render(
          makeRenderer((s) => {
            structuralTriangles = countSceneTriangles(s);
          }),
          scene,
          farCam,
          null,
          "depth",
        );
        assert.equal(structuralTriangles, count * lod.sourceTriangles);
        assert.strictEqual([...beautyMeshGeometries][0], dense);

        // Panorama camera through real AutoMovieRenderScenePass.render -> drawPanorama
        // calls draw(faceView) with 6 face cameras: EVERY face MUST keep exact full geometry!
        const pano: PanoramaCamera = new PanoramaCamera();
        pano.position.set(0, 0, 0);
        const panoFaceTriangles: number[] = [];
        const panoRenderer = {
          shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
          outputColorSpace: THREE.SRGBColorSpace,
          toneMapping: THREE.NoToneMapping,
          toneMappingExposure: 1,
          autoClear: true,
          getRenderTarget: () => null,
          setRenderTarget: () => {},
          getCurrentViewport(target: THREE.Vector4): THREE.Vector4 {
            return target.set(0, 0, viewport.width, viewport.height);
          },
          render(renderedScene: THREE.Scene): void {
            if (renderedScene === scene) {
              panoFaceTriangles.push(countSceneTriangles(renderedScene));
            }
          },
        } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
        AutoMovieRenderScenePass.render(panoRenderer, scene, pano, null, "beauty");
        assert.equal(panoFaceTriangles.length, 6);
        for (const tris of panoFaceTriangles) {
          assert.equal(tris, count * lod.sourceTriangles);
        }

        // Shadow-enabled beauty pass: castShadow=true meshes MUST keep exact full geometry
        // (WebGLRenderer renders shadow maps inside the beauty call), while non-caster
        // meshes in the same pass still draw certified reduced geometry!
        meshes[0]!.castShadow = true;
        let casterGeoDuringShadowBeauty: THREE.BufferGeometry | undefined;
        let nonCasterGeoDuringShadowBeauty: THREE.BufferGeometry | undefined;
        const shadowRenderer = {
          shadowMap: { enabled: true, type: THREE.PCFSoftShadowMap, needsUpdate: false },
          outputColorSpace: THREE.SRGBColorSpace,
          toneMapping: THREE.NoToneMapping,
          toneMappingExposure: 1,
          getRenderTarget: () => null,
          setRenderTarget: () => {},
          getCurrentViewport(target: THREE.Vector4): THREE.Vector4 {
            return target.set(0, 0, viewport.width, viewport.height);
          },
          render(): void {
            casterGeoDuringShadowBeauty = meshes[0]!.geometry;
            nonCasterGeoDuringShadowBeauty = meshes[1]!.geometry;
          },
        } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
        const shadowEnv = {
          image: null,
          background: null,
          intensity: 1,
          rotationDeg: 0,
          exposure: 1,
          toneMapping: "none" as const,
          shadows: { enabled: true, type: "soft" as const },
        };
        AutoMovieRenderScenePass.render(shadowRenderer, scene, farCam, shadowEnv, "beauty");
        assert.strictEqual(casterGeoDuringShadowBeauty, dense);
        assert.strictEqual(nonCasterGeoDuringShadowBeauty, coarseTier.geometry);
        assert.strictEqual(meshes[1]!.geometry, dense);
        meshes[0]!.castShadow = false;

        // Also check direct collectModelLodOverrides with PanoramaCamera.
        const panoSel = collectModelLodOverrides(scene, pano, viewport, "beauty");
        assert.equal(panoSel.overrides.length, 0);
        assert.equal(panoSel.drawnTriangles, count * lod.sourceTriangles);

        // Disposal drops retainedBytes to 0, drops tier buffer references, and detaches all meshes.
        lod.dispose();
        mat.dispose();
        assert.equal(lod.retainedBytes, 0);
        assert.equal(lod.tiers.length, 1);
        for (const mesh of meshes)
          assert.equal(mesh.userData.automovieCertifiedLod, undefined);
      }
    } finally {
      dense.dispose();
    }
  });

  test("honors meters-to-world scaling, zoom-between-choices, shading/motion/alpha/silhouette limits, excess promotions and preserves camera projection", (): void => {
    const dense: THREE.BufferGeometry = buildDenseGrid(4, 0.4);
    // Add gentle z curvature (~0.28 deg normal change, <= 0.5 deg default policy)
    // so reduced tier has genuine nonzero geometric error and normal deviation.
    const pos = dense.getAttribute("position") as THREE.BufferAttribute;
    for (let i: number = 0; i < pos.count; ++i) {
      const x: number = pos.getX(i);
      const y: number = pos.getY(i);
      pos.setZ(i, 0.0005 * (1 - 25 * x * x) * (1 - 25 * y * y));
    }
    dense.computeVertexNormals();
    dense.computeBoundingBox();
    dense.computeBoundingSphere();

    const lod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: dense,
      errors: [0.015, 0.03],
      expectedUses: 4,
      minUses: 2,
    });
    try {
      assert.ok(lod.certifiedTiers >= 1);
      const mesh: THREE.Mesh = new THREE.Mesh(dense);
      mesh.name = "curved-panel";
      mesh.position.set(0, 0, -60);
      const viewport = { width: 1280, height: 720 };

      const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
      cam.position.set(0, 0, 0);
      cam.lookAt(0, 0, -60);
      // Custom cropped projection matrix must stay bit-for-bit untouched by selection.
      cam.projectionMatrix.makePerspective(-0.08, 0.12, 0.07, -0.05, 0.1, 500);
      const beforeProj: readonly number[] = [...cam.projectionMatrix.elements];

      const farSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: cam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5 },
      });
      assert.deepEqual([...cam.projectionMatrix.elements], beforeProj);
      assert.ok(farSel.tierIndex >= 1);
      assert.equal(farSel.fallbackToFull, false);

      // Parent non-uniform scale (2,1,1) composed with child Z-rotation 45 deg produces
      // true stretch 2.0 > maxColumnScale=sqrt(2.5), and skewed projection matrices
      // must fall back safely to full geometry.
      const skewCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
      skewCam.position.set(0, 0, 0);
      skewCam.lookAt(0, 0, -60);
      skewCam.projectionMatrix.elements[4] = 0.25; // XY skew
      const skewSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: skewCam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5 },
      });
      assert.equal(skewSel.tierIndex, 0);
      assert.equal(skewSel.fallbackToFull, true);

      const scaledParent: THREE.Group = new THREE.Group();
      scaledParent.scale.set(2, 1, 1);
      mesh.rotation.z = Math.PI / 4;
      scaledParent.add(mesh);
      const shearSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: cam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5 },
      });
      // Certified under conservative operator norm >= 2.0 (or falls back safely if over limit).
      if (!shearSel.fallbackToFull && shearSel.projectedCertificate !== null) {
        assert.ok(shearSel.projectedCertificate.pixelError <= 0.5);
      }
      scaledParent.remove(mesh);
      mesh.rotation.z = 0;

      // Meters-to-world scaling: scaling mesh by 50x amplifies local geometric error by 50x,
      // forcing fallback to full when projected error exceeds 0.5 px.
      mesh.scale.set(50, 50, 50);
      const scaledSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: cam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5 },
      });
      assert.equal(scaledSel.tierIndex, 0);
      assert.equal(scaledSel.fallbackToFull, true);
      mesh.scale.set(1, 1, 1);

      // At 58 m the 10 degree lens still admits the finer tier. Allow for
      // 0.21 m laterally and 1 mm of relief on a panel 0.4 m wide.
      const zoomedCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(10, 16 / 9, 0.1, 500);
      zoomedCam.position.set(0, 0, -2);
      zoomedCam.lookAt(0, 0, -60);
      const focal: number = 360 / Math.tan(Math.PI / 36);
      const fine: number = lod.tiers[1]!.certificate!.twoSidedError;
      const coarse: number = lod.tiers[2]!.certificate!.twoSidedError;
      const depth: number = 58 - 0.001;
      assert.ok(Math.SQRT2 * focal * fine * (1 + 0.21 / depth) / depth < 0.5);
      assert.ok(focal * coarse / 58 > 0.5);
      assert.equal(farSel.tierIndex, 2);
      const intermediate = selectCertifiedModelLod({
        lod, mesh, camera: cam, viewport, pass: "beauty",
        options: { maxPixelError: 0.5, nextCamera: zoomedCam },
      });
      assert.equal(intermediate.tierIndex, 1);
      assert.equal(intermediate.fallbackToFull, false);
      assert.ok(intermediate.projectedCertificate!.pixelError <= 0.5);

      // At 10 m the same tier fits with the wide lens. The narrow lens alone
      // takes even its single-axis bound above the unchanged half-pixel limit.
      zoomedCam.position.set(0, 0, -50);
      assert.ok(focal * fine / 10 > 0.5);
      const wide: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
      wide.position.copy(zoomedCam.position);
      wide.lookAt(0, 0, -60);
      const beforeZoom = selectCertifiedModelLod({
        lod, mesh, camera: cam, viewport, pass: "beauty",
        options: { maxPixelError: 0.5, nextCamera: wide },
      });
      assert.equal(beforeZoom.tierIndex, 1);
      const zoomSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: cam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5, nextCamera: zoomedCam },
      });
      assert.equal(zoomSel.tierIndex, 0);
      assert.equal(zoomSel.fallbackToFull, true);
      assert.equal(zoomSel.reason, "pixel_error_exceeded");

      // Alpha holes, silhouette change, tight shading normal limit, large deformation margin
      // and non-beauty passes ALL fall back to full geometry.
      for (const opts of [
        { maxPixelError: 0.5, hasAlphaHoles: true },
        { maxPixelError: 0.5, silhouetteOwnershipChanged: true },
        { maxPixelError: 0.5, maxNormalAngleDegrees: 0.0001 },
        { maxPixelError: 0.5, deformationMargin: 1.0 },
        { maxPixelError: 0.5, requireExact: true },
      ]) {
        const res = selectCertifiedModelLod({
          lod,
          mesh,
          camera: cam,
          viewport,
          pass: "beauty",
          options: opts,
        });
        assert.equal(res.tierIndex, 0);
        assert.equal(res.fallbackToFull, true);
      }

      // Excess simultaneous promotions: when budget is 0 and held coarse tier violates
      // the close view's pixel bound, MUST fall back safely to full (tier 0) with finding.
      const closeCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
      closeCam.position.set(0, 0, -58);
      closeCam.lookAt(0, 0, -60);
      const promoBudget = { remaining: 0 };
      const cappedSel = selectCertifiedModelLod({
        lod,
        mesh,
        camera: closeCam,
        viewport,
        pass: "beauty",
        options: { maxPixelError: 0.5, previousTier: farSel.tierIndex },
        promotionBudget: promoBudget,
      });
      assert.equal(cappedSel.tierIndex, 0);
      assert.equal(cappedSel.fallbackToFull, true);
      assert.equal(cappedSel.findings[0]?.code, "lod-promotion-budget-fallback-full");
    } finally {
      lod.dispose();
      dense.dispose();
    }

    // Per-vertex color preservation guard: a planar mesh with an interior vertex-color
    // stripe whose colors cannot be linearly interpolated after removing interior vertices
    // MUST retain full geometry (0 reduced tiers admitted).
    const painted: THREE.BufferGeometry = buildDenseGrid(4, 2);
    const paintedPos = painted.getAttribute("position") as THREE.BufferAttribute;
    const colors: Float32Array = new Float32Array(paintedPos.count * 3);
    for (let i: number = 0; i < paintedPos.count; ++i) {
      const isCenter: boolean =
        Math.abs(paintedPos.getX(i)) < 0.01 && Math.abs(paintedPos.getY(i)) < 0.01;
      colors[i * 3] = isCenter ? 1 : 0;
      colors[i * 3 + 1] = 0;
      colors[i * 3 + 2] = isCenter ? 0 : 1;
    }
    painted.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const paintedLod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: painted,
      errors: [0.02],
      expectedUses: 8,
      minUses: 2,
    });
    try {
      assert.equal(paintedLod.certifiedTiers, 0);
      assert.equal(paintedLod.tiers.length, 1);
      assert.equal(paintedLod.retainedBytes, 0);
    } finally {
      paintedLod.dispose();
      painted.dispose();
    }

    // Uint8 normalized color preservation: normalized Uint8Array 255 stays normalized Uint8Array 255.
    const uint8Colored: THREE.BufferGeometry = buildDenseGrid(4, 2);
    const u8Count: number = uint8Colored.getAttribute("position").count;
    const u8Colors: Uint8Array = new Uint8Array(u8Count * 3).fill(255);
    uint8Colored.setAttribute("color", new THREE.BufferAttribute(u8Colors, 3, true));
    const u8Lod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: uint8Colored,
      errors: [0.02],
      expectedUses: 4,
      minUses: 2,
    });
    try {
      assert.ok(u8Lod.certifiedTiers >= 1);
      const reducedColor = u8Lod.tiers[1]!.geometry.getAttribute("color") as THREE.BufferAttribute;
      assert.ok(reducedColor.array instanceof Uint8Array);
      assert.equal(reducedColor.normalized, true);
      assert.equal(reducedColor.array[0], 255);
      assert.equal(reducedColor.getX(0), 1);
    } finally {
      u8Lod.dispose();
      uint8Colored.dispose();
    }

    // Reject mismatched/translated authored buffer, grouped/drawRange/extra-attribute geometries,
    // mismatched attached meshes, and transparent/shader materials.
    const base: THREE.BufferGeometry = buildDenseGrid(4, 2);
    const translatedAuthored: THREE.BufferGeometry = buildDenseGrid(1, 2);
    translatedAuthored.translate(10, 0, 0);
    const badAuthoredLod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: base,
      errors: [],
      expectedUses: 4,
      authoredTiers: [
        {
          geometry: translatedAuthored,
          reduced: { vertices: [0, 4, 20, 24], indices: [0, 2, 1, 2, 3, 1] },
          error: 0.01,
        },
      ],
    });
    assert.equal(badAuthoredLod.certifiedTiers, 0);
    badAuthoredLod.dispose();
    translatedAuthored.dispose();

    const grouped: THREE.BufferGeometry = buildDenseGrid(4, 2);
    grouped.addGroup(0, 6, 0);
    const groupedLod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: grouped,
      errors: [0.02],
      expectedUses: 4,
    });
    assert.equal(groupedLod.reductionAttempts, 0);
    assert.equal(groupedLod.certifiedTiers, 0);
    groupedLod.dispose();
    grouped.dispose();

    const extraAttr: THREE.BufferGeometry = buildDenseGrid(4, 2);
    extraAttr.setAttribute(
      "tangent",
      new THREE.BufferAttribute(new Float32Array(extraAttr.getAttribute("position").count * 4), 4),
    );
    const extraAttrLod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: extraAttr,
      errors: [0.02],
      expectedUses: 4,
    });
    assert.equal(extraAttrLod.reductionAttempts, 0);
    extraAttrLod.dispose();
    extraAttr.dispose();

    const okLod = AutoMovieRenderSceneLayout.prepareCertifiedModelLod({
      geometry: base,
      errors: [0.02],
      expectedUses: 4,
    });
    const otherGeo: THREE.BufferGeometry = buildDenseGrid(2, 2);
    const wrongMesh: THREE.Mesh = new THREE.Mesh(otherGeo, new THREE.MeshStandardMaterial());
    const transMesh: THREE.Mesh = new THREE.Mesh(
      base,
      new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5 }),
    );
    const camTest: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    camTest.position.set(0, 0, 40);
    camTest.lookAt(0, 0, 0);
    try {
      okLod.attach(wrongMesh);
      assert.equal(wrongMesh.userData.automovieCertifiedLod, undefined);
      const wrongSel = selectCertifiedModelLod({
        lod: okLod,
        mesh: wrongMesh,
        camera: camTest,
        viewport: { width: 1280, height: 720 },
        pass: "beauty",
      });
      assert.equal(wrongSel.tierIndex, 0);
      assert.equal(wrongSel.fallbackToFull, true);

      const transSel = selectCertifiedModelLod({
        lod: okLod,
        mesh: transMesh,
        camera: camTest,
        viewport: { width: 1280, height: 720 },
        pass: "beauty",
      });
      assert.equal(transSel.tierIndex, 0);
      assert.equal(transSel.fallbackToFull, true);
    } finally {
      okLod.dispose();
      base.dispose();
      otherGeo.dispose();
      (wrongMesh.material as THREE.Material).dispose();
      (transMesh.material as THREE.Material).dispose();
    }
  });
});
