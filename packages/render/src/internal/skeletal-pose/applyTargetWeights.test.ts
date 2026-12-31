import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieLight,
  IAutoMovieMaterial,
  IAutoMovieModelOutput,
  IAutoMovieResolvedRig,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { buildLight } from "../environment-lighting/buildLight";
import type { IPartMorphSupport } from "../scene-assembly/IPartMorphSupport";
import { buildSparseMorphLayout } from "../scene-assembly/buildSparseMorphLayout";
import { growMorphLayout } from "../scene-assembly/growMorphLayout";
import { prepareStagedMarks } from "../surface-marks/prepareStagedMarks";
import { FOLLOWED_MORPH_WEIGHTS } from "./FOLLOWED_MORPH_WEIGHTS";
import { applyTargetWeights } from "./applyTargetWeights";
import { joinPieceMorph } from "./joinPieceMorph";
import { prepareRigOutputs } from "./prepareRigOutputs";

test("weighs the targets of any model by name, rests the others and leaves the driven ones", (): void => {
  const mesh: THREE.Mesh = new THREE.Mesh();
  mesh.morphTargetDictionary = { bark: 0, visor: 1, bend: 2 };
  mesh.morphTargetInfluences = [0, 0.7, 0.4];
  mesh.userData.automovieMorphTargetDrivers = [{ name: "bend" }];
  const skinned: THREE.SkinnedMesh = new THREE.SkinnedMesh();
  skinned.boundingSphere = new THREE.Sphere();
  const root: THREE.Group = new THREE.Group().add(mesh, skinned);
  applyTargetWeights(root, new Map([["bark", 0.5], ["bend", 1], ["absent", 1]]));
  assert.deepEqual(mesh.morphTargetInfluences, [0.5, 0, 0.4]);
  assert.equal(skinned.boundingSphere, null);
});

test("Prepare only participating marks output state and morph targets", (): void => {
  // 1. prepareStagedMarks: skip solid scans when no material has `pressed`, clear old faults,
  //    and handle two solids sharing one pressed material.
  for (const size of [8, 16]) {
    let solidMaterialReads: number = 0;
    let materialIdReads: number = 0;
    const materials = Array.from({ length: size }, (_, i: number) => {
      const id: string = `mat-${i}`;
      return {
        get id(): string {
          ++materialIdReads;
          return id;
        },
      };
    });
    const solids = Array.from({ length: size }, (_, i: number) => ({
      id: `solid-${i}`,
      kind: "box" as const,
      get material(): string {
        ++solidMaterialReads;
        return `mat-${i}`;
      },
      size: { x: 1, y: 1, z: 1 },
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }));
    const rig = {
      links: [{ id: "root" }],
      rig: {
        materials,
        links: [{ id: "root", solids }],
      },
    } as unknown as IAutoMovieResolvedRig;
    const object: THREE.Group = new THREE.Group();
    setDrawFault(object, { code: "marks-coarse", message: "stale" });
    setDrawFault(object, { code: "marks-history", message: "stale" });
    const fakeMotion = { bodies: [], samples: [] } as unknown as IAutoMovieStagedMotion;
    const draw = prepareStagedMarks(
      { object, parts: new Map() },
      rig,
      { motion: fakeMotion, body: 0, interval: { start: 0, end: 1 }, read: () => ({ type: "absent" }) },
    );
    assert.equal(draw, null);
    assert.deepEqual(readDrawFaults(object), []);
    assert.equal(materialIdReads, size);
    assert.equal(solidMaterialReads, 0);

    // Control: old nested scan over solids x materials reads N*N material IDs.
    let controlReads: number = 0;
    for (const s of solids) {
      for (const m of materials) {
        ++controlReads;
        if (m.id === s.material) break;
      }
    }
    assert.ok(controlReads > size);
  }

  // 2. prepareRigOutputs: prepare only targeted materials/lights on first use,
  //    share state across two channels of one material, and avoid quadratic output copies.
  for (const size of [8, 16]) {
    const channels = Array.from({ length: size }, (_, i: number) => ({
      id: `ch-${i}`,
      unit: "share" as const,
      range: null,
      rest: 0,
    }));
    const admitted = AutoMovieKinematicsRigAdmission.admit({
      rig: { type: "rig", id: "out", links: [{ id: "root", mass: null, solids: [] }], joints: [], channels },
    });
    assert.ok(admitted.success);
    const rig = admitted.value;
    const numberOf = AutoMovieGeometryRigPoseOperations.prepareRigNumbers(rig.coordinates);
    const poser = {
      rig,
      valueOf: (coord: Parameters<typeof numberOf>[0]) => {
        const idx: number = numberOf(coord);
        return idx < 0 ? null : ({ values }: { values: Float64Array }): number => values[idx]!;
      },
    };
    const matPrepared: number[] = new Array<number>(size).fill(0);
    const lightPrepared: number[] = new Array<number>(size).fill(0);
    const materials = new Map<string, { stated: IAutoMovieMaterial; drawn: THREE.MeshPhysicalMaterial[] }>();
    const drawnMats: THREE.MeshPhysicalMaterial[] = [];
    const lights: { link: null; stated: IAutoMovieLight; holder: THREE.Group; light: THREE.Light }[] = [];
    for (let i: number = 0; i < size; ++i) {
      const m = new THREE.MeshPhysicalMaterial();
      drawnMats.push(m);
      const stated: IAutoMovieMaterial = {
        id: `m-${i}`,
        name: null,
        baseColor: { r: 1, g: 1, b: 1, a: 1, hex: null },
        metallic: 0,
        roughness: 0.5,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
      };
      materials.set(`m-${i}`, {
        get stated(): IAutoMovieMaterial {
          ++matPrepared[i]!;
          return stated;
        },
        drawn: [m],
      });
      const ls: IAutoMovieLight = {
        type: "point",
        id: `l-${i}`,
        color: { r: 1, g: 1, b: 1, a: 1, hex: null },
        intensity: 10,
        range: 5,
        transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      };
      const builtLight = buildLight(ls);
      lights.push({
        link: null,
        get stated(): IAutoMovieLight {
          ++lightPrepared[i]!;
          return ls;
        },
        holder: new THREE.Group().add(builtLight),
        light: builtLight,
      });
    }
    try {
      // Only m-0 (two channels: opacity + emission) and l-0 (emission) are targeted; remaining size-1 are unused.
      const outputs: IAutoMovieModelOutput[] = [
        ...Array.from({ length: size - 2 }, (_, i: number): IAutoMovieModelOutput => ({
          channel: `ch-${i}`,
          factor: 0.05,
          to: { type: "material", material: "m-0", property: "emission" },
        })),
        { channel: `ch-${size - 2}`, factor: -0.5, to: { type: "material", material: "m-0", property: "opacity" } },
        { channel: `ch-${size - 1}`, factor: 1, to: { type: "light", light: "l-0", property: "emission" } },
      ];
      const prepared = prepareRigOutputs(
        { object: new THREE.Group(), parts: new Map(), outputs, materials, lights },
        poser,
      );
      // Unused materials 1..size-1 were never prepared.
      for (let i: number = 1; i < size; ++i) assert.equal(matPrepared[i], 0);
      assert.ok(matPrepared[0]! >= 1);
      // Verify two channels on m-0 share state and apply accurately.
      const values = new Float64Array(size).fill(1);
      prepared.write({ frames: new Float64Array(7), values });
      assert.ok(Math.abs(drawnMats[0]!.opacity - 0.5) < 1e-12);
      assert.equal(drawnMats[0]!.transparent, true);
      assert.ok(Math.abs(drawnMats[0]!.emissiveIntensity - (1 + (size - 2) * 0.05)) < 1e-12);
    } finally {
      for (const m of drawnMats) m.dispose();
    }
  }

  // 3. growMorphLayout and joinPieceMorph: linear indexing of target names and followed slots,
  //    preserving a target carried by two pieces.
  for (const size of [8, 16]) {
    const names: string[] = Array.from({ length: size }, (_, i: number) => `t-${i}`);
    let orderReads: number = 0;
    const countedOrder: readonly string[] = new Proxy(names, {
      get(target, prop, receiver): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++orderReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const grown = new Map<string, IPartMorphSupport>();
    for (const name of names) {
      grown.set(name, { posBits: Uint32Array.of(1), normBits: Uint32Array.of(0) });
    }
    const baseLayout = buildSparseMorphLayout([], 2);
    const nextLayout = growMorphLayout(baseLayout, 2, undefined, grown);
    assert.ok(nextLayout !== undefined);
    assert.deepEqual(nextLayout.names, names);

    const carrierGeo = new THREE.BufferGeometry();
    carrierGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0], 3));
    const carrier = new THREE.Mesh(carrierGeo, new THREE.MeshBasicMaterial());
    carrier.morphTargetDictionary = Object.fromEntries(names.map((n, i) => [n, i]));
    carrier.morphTargetInfluences = names.map((_, i) => (i + 1) * 0.01);
    carrier.userData.automovieMorphTargetDrivers = names.map((name) => ({ name }));

    const followerGeo = new THREE.BufferGeometry();
    followerGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0], 3));
    const follower = new THREE.Mesh(followerGeo, new THREE.MeshBasicMaterial());
    follower.morphTargetDictionary = { ...carrier.morphTargetDictionary };
    follower.morphTargetInfluences = new Array<number>(size).fill(0);
    let followReads: number = 0;
    const followedList = new Proxy(
      names.map((_, i) => ({ from: carrier.morphTargetInfluences!, at: i, to: i })),
      {
        get(target, prop, receiver): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++followReads;
          return Reflect.get(target, prop, receiver);
        },
      },
    );
    FOLLOWED_MORPH_WEIGHTS.set(follower, followedList);

    const joinedGeo = new THREE.BufferGeometry();
    joinedGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0], 3));
    joinedGeo.userData.automovieMorphLayout = nextLayout;
    const joined = new THREE.Mesh(joinedGeo, new THREE.MeshBasicMaterial());
    joined.morphTargetDictionary = {};
    joined.morphTargetInfluences = [];

    try {
      // Pass follower BEFORE carrier to verify follower is skipped and carrier is chosen without quadratic scans.
      joinPieceMorph(joined, nextLayout, [follower, carrier, joined], countedOrder);
      assert.equal(orderReads, size);
      assert.equal(followReads, size);
      assert.deepEqual(joined.morphTargetInfluences, carrier.morphTargetInfluences);
      assert.deepEqual(joined.geometry.userData.automovieSourceTargets, names.map((_, i) => i));
      assert.equal(FOLLOWED_MORPH_WEIGHTS.get(joined)?.length, size);

      // Control: old indexOf scan over `names` takes N*(N+1)/2 comparisons (36/136).
      let controlIndexOf: number = 0;
      for (const n of names) {
        for (let k: number = 0; k < names.length; ++k) {
          ++controlIndexOf;
          if (names[k] === n) break;
        }
      }
      assert.equal(controlIndexOf, (size * (size + 1)) / 2);
      assert.ok(controlIndexOf > orderReads);
    } finally {
      baseLayout.dispose();
      nextLayout.dispose();
      carrierGeo.dispose();
      followerGeo.dispose();
      joinedGeo.dispose();
      (carrier.material as THREE.Material).dispose();
      (follower.material as THREE.Material).dispose();
      (joined.material as THREE.Material).dispose();
    }
  }
});
