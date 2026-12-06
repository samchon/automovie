import { AutoMovieEngineFluid } from "@automovie/engine";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionWave } from "@automovie/motions";
import {
  AutoMovieRenderFluidSurface,
  type IAutoMovieRenderFluidSprayObject,
  type IAutoMovieRenderFluidSurfaceObject,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

import { fluidDomain } from "../../../../tooling/test-runner/src/support/motions/fluidDomain";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Draw one prepared water patch and its spray from the same film clock.
 *
 * Scenarios:
 *
 * 1. Inflow wets a dry quad. Only the indexed vertices determine its culling
 *    sphere, and spray positions and ages follow the sampled step.
 * 2. The two draw objects own their uploaded attributes, and another domain
 *    cannot replace the fluid surface.
 * 3. Spray expires at its lifetime while the water stays visible. Reverse
 *    seeks restore both native objects from the existing solves.
 * 4. Compatible water attributes reuse their storage across all five frames.
 *    Shape or layout changes and externally supplied storage require a fresh
 *    attribute.
 * 5. Equal index layouts reuse storage across wet frames. Wetting and reverse
 *    seeks to the dry frame change the index count and replace its storage.
 * 6. Same-count spray reads reuse three buffers, including repeated empty
 *    reads. An upload reads a particle's position once and rounds its values
 *    to Float32. Expiry and reverse seeks that change count replace the buffers.
 * 7. Spray replaces externally supplied or changed layouts and disposes its
 *    geometry and default material. A supplied material remains borrowed.
 * 8. Two distinct particles keep their order across the three attributes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared clock, drawable bounds, input ownership and independent particle expiry.
 * @evidence contracts/development/testing.md#behavioral-verification Solves a patch through Engine, samples it through Motion at film keys and uploads those samples through both Render entries. Observes one particle's position reads, native attributes, bounds and visibility, counts attribute and array identities and GPU update versions, and observes spray disposal through native events.
 * @evidence contracts/development/testing.md#independent-expectations Four equal inflows into cells of known area fix the water height and wet quad. The lattice elevations fix the central and edge normals. The jet's rate, lifetime and gravity fix its displacement and expiry. Four compatible uploads advance each vertex attribute version once with no new vertex storage. The sequence of triangle counts is zero, two, two, zero and two, with exactly one compatible index upload after creation. Particle counts are one, one, zero, zero, one and one, so three buffers are created initially and on each of two count changes. Each of three same-count updates advances three versions. Math.fround supplies the Float32 expectation for each spray scalar. A second particle differs on all five scalars to detect incorrect indexing or ordering.
 */
export function test_render_scene_fluid_surface(): void {
  const dryDepth: number[] = [0, 0, 0, 0, 0, 0];
  let initialDepthReads: number = 0;
  const domain: IAutoMovieFluidDomain = {
    ...fluidDomain({
      grid: {
        columns: 3,
        rows: 2,
        cellX: 2,
        cellZ: 4,
        origin: { x: 3, y: 5, z: -4 },
      },
      bed: [0.5, 0.5, 4, 0.5, 0.5, 4],
      solid: [false, false, true, false, false, true],
      sources: [0, 1, 3, 4].map((cell: number) => ({
        id: `feed-${cell}`,
        row: Math.floor(cell / 3),
        column: cell % 3,
        flowRate: 2,
        start: 0,
        end: null,
      })),
      sprays: [
        {
          id: "jet",
          row: 0,
          column: 0,
          rate: 2,
          lifetime: 0.25,
          direction: { x: 0, y: 1, z: 0 },
          speed: 3,
          spread: 0,
          size: 0.02,
          seed: 11,
          maxParticles: 1,
          lodDistance: 10,
        },
      ],
    }),
    get depth(): number[] {
      ++initialDepthReads;
      return dryDepth;
    },
  };
  const states: IAutoMovieFluidState[] = [0, 1, 2].map(
    (step: number): IAutoMovieFluidState =>
      AutoMovieEngineFluid.simulateFluidDomain(domain, step),
  );
  const result: ReturnType<typeof AutoMovieMotionWave.spray> =
    AutoMovieMotionWave.spray({ domain, states, start: 4 });
  assert(result.success);
  const prepared: AutoMovieMotionWave.IPreparedSpray = result.value;
  const preparationReads: number = initialDepthReads;
  assert(preparationReads > 0);
  const dry: IAutoMovieFluidSurface | null = prepared.surface(4);
  const birth: IAutoMovieFluidSpraySample | null = prepared.at(4);
  assert(dry !== null && birth !== null);
  const material: THREE.ShaderMaterial = new THREE.ShaderMaterial();
  const surface: IAutoMovieRenderFluidSurfaceObject =
    AutoMovieRenderFluidSurface.buildFluidSurfaceObject({
      surface: dry,
      material,
      mode: "flowing",
    });
  const spray: IAutoMovieRenderFluidSprayObject =
    AutoMovieRenderFluidSurface.buildSprayObject({ sample: birth });
  const scene: THREE.Scene = new THREE.Scene();
  const mesh: THREE.Mesh = surface.object;
  const geometry: THREE.BufferGeometry = mesh.geometry;
  const points: THREE.Points = spray.object;
  const attributeNames: readonly string[] = [
    "position",
    "normal",
    "uv",
    "aFlow",
  ];
  const versions: Map<THREE.BufferAttribute, number> = new Map();
  const arrays: Set<THREE.TypedArray> = new Set();
  const indexVersions: Map<THREE.BufferAttribute, number> = new Map();
  const indexArrays: Set<THREE.TypedArray> = new Set();
  const sprayVersions: Map<THREE.BufferAttribute, number> = new Map();
  const sprayArrays: Set<THREE.TypedArray> = new Set();
  let dirtyVersions: number = 0;
  let dirtyIndexVersions: number = 0;
  let dirtySprayVersions: number = 0;
  let geometryDisposals: number = 0;
  let materialDisposals: number = 0;
  let sprayGeometryDisposals: number = 0;
  let sprayMaterialDisposals: number = 0;
  geometry.addEventListener("dispose", (): void => {
    ++geometryDisposals;
  });
  material.addEventListener("dispose", (): void => {
    ++materialDisposals;
  });
  points.geometry.addEventListener("dispose", (): void => {
    ++sprayGeometryDisposals;
  });
  assert(points.material instanceof THREE.PointsMaterial);
  points.material.addEventListener("dispose", (): void => {
    ++sprayMaterialDisposals;
  });
  scene.add(mesh, points);
  try {
    expectFrame(0, 5.5, 5.5, 0);

    const wet: IAutoMovieFluidSurface | null = prepared.surface(4.125);
    const live: IAutoMovieFluidSpraySample | null = prepared.at(4.125);
    assert(wet !== null && live !== null);
    assert(wet.mesh.indices !== null && wet.bounds !== null);
    assert(wet.mesh.normals !== null && wet.mesh.uvs !== null);
    const particle: IAutoMovieFluidSpraySample["particles"][number] =
      live.particles[0]!;
    let positionReads: number = 0;
    const observedParticle: IAutoMovieFluidSpraySample["particles"][number] = {
      ...particle,
      get position(): IAutoMovieVector3 {
        ++positionReads;
        return particle.position;
      },
    };
    const observedLive: IAutoMovieFluidSpraySample = {
      ...live,
      particles: [observedParticle],
    };
    waterAttribute("position").addUpdateRange(0, 1);
    sprayAttribute("position").addUpdateRange(0, 1);
    sprayAttribute("aSize").addUpdateRange(0, 1);
    sprayAttribute("aAge").addUpdateRange(0, 1);
    surface.update(wet);
    spray.update(observedLive);
    wet.mesh.positions[1] = -1;
    wet.mesh.normals[1] = -1;
    wet.mesh.uvs[0] = -1;
    wet.mesh.indices[0] = 2;
    wet.bounds.min.y = -1;
    wet.flow[0] = -1;
    particle.position.y = -1;
    observedParticle.size = 1;
    observedParticle.ageRatio = 0;

    assert.throws(
      (): void => surface.update({ ...dry, domain: "other" }),
      /cannot upload a surface of "other"/,
    );
    // The water rises 1/32 m per step. The jet adds 3/8 - 4/64 m
    // to the current free surface at age 1/8 s.
    expectFrame(1, 5.53125, 5.84375, 0.5);

    geometry.getIndex()!.addUpdateRange(0, 1);
    update(4.25);
    expectFrame(2, 5.5625, null, 0);
    const expired: IAutoMovieFluidSpraySample | null = prepared.at(4.25);
    assert(expired !== null);
    spray.update(expired);
    expectSprayFrame(2, null, 0);
    update(4);
    expectFrame(0, 5.5, 5.5, 0);
    update(4.125);
    expectFrame(1, 5.53125, 5.84375, 0.5);

    assert.equal(prepared.surface(4.375), null);
    assert.equal(prepared.at(4.375), null);
    assert.equal(initialDepthReads, preparationReads, "no water replay");
    assert.deepEqual(
      { attributes: versions.size, arrays: arrays.size, dirtyVersions },
      { attributes: 4, arrays: 4, dirtyVersions: 16 },
    );
    assert.deepEqual(
      {
        attributes: indexVersions.size,
        arrays: indexArrays.size,
        dirtyVersions: dirtyIndexVersions,
      },
      { attributes: 4, arrays: 4, dirtyVersions: 1 },
      "only the compatible wet-to-wet upload keeps its index storage",
    );
    assert.deepEqual(
      {
        attributes: sprayVersions.size,
        arrays: sprayArrays.size,
        dirtyVersions: dirtySprayVersions,
      },
      { attributes: 9, arrays: 9, dirtyVersions: 9 },
      "same-count uploads keep all three spray buffers and dirty each once",
    );

    const previousSprayPosition: THREE.BufferAttribute =
      sprayAttribute("position");
    const previousSpraySize: THREE.BufferAttribute = sprayAttribute("aSize");
    const borrowedSprayPositions: Float32Array = new Float32Array([3, 4, 5]);
    previousSprayPosition.array = borrowedSprayPositions;
    previousSpraySize.normalized = true;
    previousSpraySize.setX(0, 0.125);
    const borrowedSprayAge: THREE.BufferAttribute =
      new THREE.Float32BufferAttribute([0.75], 1);
    points.geometry.setAttribute("aAge", borrowedSprayAge);
    spray.update(birth);
    assert.notEqual(sprayAttribute("position"), previousSprayPosition);
    assert.notEqual(sprayAttribute("aSize"), previousSpraySize);
    assert.notEqual(sprayAttribute("aAge"), borrowedSprayAge);
    assert(
      vclose(new THREE.Vector3().fromArray(borrowedSprayPositions), {
        x: 3,
        y: 4,
        z: 5,
      }),
    );
    assert(nclose(previousSpraySize.getX(0), 0.125));
    assert(nclose(borrowedSprayAge.getX(0), 0.75));
    assert.equal(borrowedSprayAge.version, 0);
    expectSprayFrame(0, 5.5, 0);

    const pair: IAutoMovieFluidSpraySample["particles"] = [
      birth.particles[0]!,
      {
        ...birth.particles[0]!,
        index: 1,
        position: { x: 8.1, y: 6.2, z: -4.3 },
        size: 0.031,
        ageRatio: 0.23,
      },
    ];
    spray.update({ ...birth, particles: pair });
    assert.equal(spray.count(), 2);
    const pairPosition: THREE.BufferAttribute = sprayAttribute("position");
    const pairSize: THREE.BufferAttribute = sprayAttribute("aSize");
    const pairAge: THREE.BufferAttribute = sprayAttribute("aAge");
    assert.equal(pairPosition.count, pair.length);
    assert.equal(pairSize.count, pair.length);
    assert.equal(pairAge.count, pair.length);
    for (const [index, expected] of pair.entries()) {
      assert.equal(pairPosition.getX(index), Math.fround(expected.position.x));
      assert.equal(pairPosition.getY(index), Math.fround(expected.position.y));
      assert.equal(pairPosition.getZ(index), Math.fround(expected.position.z));
      assert.equal(pairSize.getX(index), Math.fround(expected.size));
      assert.equal(pairAge.getX(index), Math.fround(expected.ageRatio));
    }

    const borrowedMaterial: THREE.PointsMaterial = new THREE.PointsMaterial();
    let borrowedMaterialDisposals: number = 0;
    borrowedMaterial.addEventListener("dispose", (): void => {
      ++borrowedMaterialDisposals;
    });
    try {
      const borrowedSpray: IAutoMovieRenderFluidSprayObject =
        AutoMovieRenderFluidSurface.buildSprayObject({
          sample: birth,
          material: borrowedMaterial,
        });
      try {
        assert.equal(borrowedSpray.object.material, borrowedMaterial);
      } finally {
        borrowedSpray.dispose();
      }
      assert.equal(borrowedMaterialDisposals, 0);
    } finally {
      borrowedMaterial.dispose();
    }

    const position: THREE.BufferAttribute = waterAttribute("position");
    const normal: THREE.BufferAttribute = waterAttribute("normal");
    const uv: THREE.BufferAttribute = waterAttribute("uv");
    const flow: THREE.BufferAttribute = waterAttribute("aFlow");
    uv.normalized = true;
    const borrowedFlow: THREE.BufferAttribute =
      new THREE.Float32BufferAttribute(
        new Float32Array(flow.array.length).fill(2),
        2,
      );
    geometry.setAttribute("aFlow", borrowedFlow);
    const borrowedPositions: Float32Array = new Float32Array(
      position.array.length,
    ).fill(3);
    position.array = borrowedPositions;
    surface.update({ ...dry, mesh: { ...dry.mesh, normals: null } });
    assert.notEqual(waterAttribute("position"), position);
    assert(nclose(borrowedPositions[1], 3));
    assert.notEqual(waterAttribute("normal"), normal);
    assert.equal(waterAttribute("normal").count, 0);
    assert.notEqual(waterAttribute("uv"), uv);
    assert(!waterAttribute("uv").normalized);
    assert.notEqual(waterAttribute("aFlow"), borrowedFlow);
    assert(nclose(borrowedFlow.getX(0), 2));
    update(4);
    expectFrame(0, 5.5, 5.5, 0);
    assert.equal(geometryDisposals, 0);
    assert.equal(positionReads, 1, "read each particle position once");
  } finally {
    scene.remove(mesh, points);
    spray.dispose();
    try {
      surface.dispose();
      assert.equal(sprayGeometryDisposals, 1);
      assert.equal(sprayMaterialDisposals, 1);
      assert.equal(geometryDisposals, 1);
      assert.equal(materialDisposals, 0);
    } finally {
      material.dispose();
    }
  }

  function waterAttribute(name: string): THREE.BufferAttribute {
    const attribute: ReturnType<THREE.BufferGeometry["getAttribute"]> =
      geometry.getAttribute(name);
    assert(attribute instanceof THREE.BufferAttribute);
    return attribute;
  }

  function sprayAttribute(name: string): THREE.BufferAttribute {
    const attribute: ReturnType<THREE.BufferGeometry["getAttribute"]> =
      points.geometry.getAttribute(name);
    assert(attribute instanceof THREE.Float32BufferAttribute);
    return attribute;
  }

  function update(filmTime: number): void {
    const water: IAutoMovieFluidSurface | null = prepared.surface(filmTime);
    const particles: IAutoMovieFluidSpraySample | null = prepared.at(filmTime);
    assert(water !== null && particles !== null);
    surface.update(water);
    spray.update(particles);
  }

  function expectFrame(
    step: number,
    waterHeight: number,
    particleHeight: number | null,
    ageRatio: number,
  ): void {
    assert.equal(surface.object, mesh);
    assert.equal(spray.object, points);
    assert.equal(mesh.parent, scene);
    assert.equal(points.parent, scene);
    assert.equal(mesh.geometry, geometry);
    assert.equal(mesh.material, material);
    assert.equal(mesh.userData.step, step);
    assert.equal(mesh.userData.flowing, true);

    for (const name of attributeNames) {
      const attribute: THREE.BufferAttribute = waterAttribute(name);
      const previous: number | undefined = versions.get(attribute);
      if (previous !== undefined) {
        assert.equal(attribute.version, previous + 1);
        ++dirtyVersions;
      }
      versions.set(attribute, attribute.version);
      arrays.add(attribute.array);
      assert(attribute.array instanceof Float32Array);
      assert.equal(attribute.updateRanges.length, 0);
    }

    const drawn: boolean = step > 0;
    const indices: THREE.BufferAttribute | null = mesh.geometry.getIndex();
    assert(indices !== null);
    assert(indices.array instanceof Uint16Array);
    const previousIndexVersion: number | undefined = indexVersions.get(indices);
    if (previousIndexVersion !== undefined) {
      assert.equal(indices.version, previousIndexVersion + 1);
      ++dirtyIndexVersions;
    }
    indexVersions.set(indices, indices.version);
    indexArrays.add(indices.array);
    assert.equal(indices.updateRanges.length, 0);
    assert.deepEqual(
      Array.from(indices.array),
      drawn ? [0, 3, 1, 1, 3, 4] : [],
    );
    assert.equal(mesh.visible, drawn);
    const vertices: IAutoMovieVector3[] = [
      { x: 4, y: waterHeight, z: -2 },
      { x: 6, y: waterHeight, z: -2 },
      { x: 8, y: 9, z: -2 },
      { x: 4, y: waterHeight, z: 2 },
      { x: 6, y: waterHeight, z: 2 },
      { x: 8, y: 9, z: 2 },
    ];
    const vertex: THREE.Vector3 = new THREE.Vector3();
    const normal: THREE.BufferAttribute = waterAttribute("normal");
    const uv: THREE.BufferAttribute = waterAttribute("uv");
    const flow: THREE.BufferAttribute = waterAttribute("aFlow");
    assert.equal(waterAttribute("position").count, vertices.length);
    assert.equal(normal.count, vertices.length);
    assert.equal(uv.count, vertices.length);
    assert.equal(flow.count, vertices.length);
    for (const [index, expected] of vertices.entries()) {
      assert(vclose(mesh.getVertexPosition(index, vertex), expected));
      const column: number = index % 3;
      const slopeX: number =
        column === 0 ? 0 : (9 - waterHeight) / (column === 1 ? 4 : 2);
      const length: number = Math.hypot(slopeX, 1);
      assert(
        vclose(vertex.fromBufferAttribute(normal, index), {
          x: -slopeX / length,
          y: 1 / length,
          z: 0,
        }),
      );
      assert(nclose(uv.getX(index), column / 2));
      assert(nclose(uv.getY(index), Math.floor(index / 3)));
      assert(nclose(flow.getX(index), 0) && nclose(flow.getY(index), 0));
    }
    const surfaceBounds: THREE.Sphere | null = mesh.geometry.boundingSphere;
    assert(surfaceBounds !== null);
    assert(nclose(surfaceBounds.radius, drawn ? Math.sqrt(5) : 0));
    assert(
      vclose(
        surfaceBounds.center,
        drawn ? { x: 5, y: waterHeight, z: 0 } : { x: 0, y: 0, z: 0 },
      ),
    );

    expectSprayFrame(step, particleHeight, ageRatio);
  }

  function expectSprayFrame(
    step: number,
    particleHeight: number | null,
    ageRatio: number,
  ): void {
    assert.equal(points.name, "water-spray");
    assert.equal(points.userData.step, step);
    const count: number = particleHeight === null ? 0 : 1;
    assert.equal(spray.count(), count);
    assert.equal(points.visible, count > 0);
    assert.equal(points.geometry.getIndex(), null);
    const position: THREE.BufferAttribute = sprayAttribute("position");
    const size: THREE.BufferAttribute = sprayAttribute("aSize");
    const age: THREE.BufferAttribute = sprayAttribute("aAge");
    assert.equal(position.itemSize, 3);
    assert.equal(size.itemSize, 1);
    assert.equal(age.itemSize, 1);
    for (const attribute of [position, size, age]) {
      const previous: number | undefined = sprayVersions.get(attribute);
      if (previous === undefined) {
        assert.equal(attribute.version, 0);
      } else {
        assert.equal(attribute.version, previous + 1);
        ++dirtySprayVersions;
      }
      sprayVersions.set(attribute, attribute.version);
      sprayArrays.add(attribute.array);
      assert(attribute.array instanceof Float32Array);
      assert.equal(attribute.count, count);
      assert.equal(attribute.array.length, count * attribute.itemSize);
      assert.equal(attribute.updateRanges.length, 0);
      assert(!attribute.normalized);
    }
    const centre: IAutoMovieVector3 =
      particleHeight === null
        ? { x: 0, y: 0, z: 0 }
        : { x: 4, y: particleHeight, z: -2 };
    const sprayBounds: THREE.Sphere | null = points.geometry.boundingSphere;
    assert(sprayBounds !== null);
    assert(vclose(sprayBounds.center, centre) && nclose(sprayBounds.radius, 0));
    if (particleHeight !== null) {
      assert.equal(position.getX(0), Math.fround(centre.x));
      assert.equal(position.getY(0), Math.fround(centre.y));
      assert.equal(position.getZ(0), Math.fround(centre.z));
      assert.equal(size.getX(0), Math.fround(0.02));
      assert.equal(age.getX(0), Math.fround(ageRatio));
    }
  }
}
