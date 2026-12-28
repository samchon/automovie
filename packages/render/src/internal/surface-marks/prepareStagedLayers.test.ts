import type {
  IAutoMovieMaterial,
  IAutoMovieResolvedRig,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { DUAL_QUATERNION_DEFORMATION } from "../skeletal-pose/DUAL_QUATERNION_DEFORMATION";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { stageOne } from "../test/render/stageOne";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { SURFACE_LAYER } from "./SURFACE_LAYER";
import { listPassingSolids } from "./listPassingSolids";
import { prepareStagedLayers } from "./prepareStagedLayers";
import { surfaceOfLink } from "./surfaceOfLink";

function stand(): IAutoMovieResolvedRig {
  const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> =
    AutoMovieKinematicsRigAdmission.admit({
      rig: {
        type: "rig",
        id: "stand",
        links: [{ id: "stand", mass: null, solids: [] }],
        joints: [],
      },
    });
  assert.ok(admitted.success);
  return admitted.value;
}

const FOAM: IAutoMovieMaterial = {
  id: "foam", name: null, baseColor: { r: 1, g: 1, b: 1, a: 1 }, metallic: 0, roughness: 1,
  emissive: null, opacity: 1, baseColorTexture: null,
} as IAutoMovieMaterial;

describe("the drawn matter over a link", (): void => {
  test("belongs to the link that moves the mesh, a mirrored one still turned outward", (): void => {
    const object: THREE.Group = new THREE.Group();
    const arm: THREE.Group = new THREE.Group();
    const plate: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1));
    plate.scale.x = -1;
    arm.add(plate);
    object.add(arm, new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)));
    const links: ReadonlyMap<THREE.Object3D, number> = new Map<THREE.Object3D, number>([[object, 0], [arm, 1]]);
    assert.equal(surfaceOfLink(object, links, 0, new THREE.Matrix4(), null).indices.length, 36);
    const { positions, indices } = surfaceOfLink(object, links, 1, new THREE.Matrix4(), null);
    assert.equal(indices.length, 6);
    const [a, b, c] = [0, 1, 2].map((side) => new THREE.Vector3().fromArray(positions as number[], 3 * indices[side]!)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    assert.ok(b.sub(a).cross(c.sub(a)).z > 0);
    assert.equal(surfaceOfLink(object, links, 0, new THREE.Matrix4(), new Set([arm])).indices.length, 0);
  });

  test("is none for a motion without it", (): void => {
    const object: THREE.Group = new THREE.Group().add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)));
    const bind = prepareStagedLayers({ object, parts: new Map() }, stand(), Float64Array.of(0, 0, 0, 0, 0, 0, 1), new Map());
    const motion = { layers: [{ id: "foam", body: 1, link: 0, material: FOAM, repose: 180, patches: [], lays: [], by: null, given: [] }] };
    assert.equal(bind({ motion, body: 0, interval: { start: 0, end: 1 } } as unknown as Parameters<typeof bind>[0]), null);
    assert.equal(object.children.length, 1);
    assert.deepEqual(readDrawFaults(object), []);
  });

  test("binds matter over a skin to the skin's skeleton, weights across joints and GPU program", (): void => {
    const baseMotion = stageOne(
      {
        links: ["upper", "lower"],
        joints: [
          {
            id: "elbow",
            parent: "upper",
            child: "lower",
            frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [
                {
                  id: "flexion",
                  motion: "turn",
                  direction: { x: 0, y: 0, z: 1 },
                  range: null,
                  rest: 0,
                },
              ],
            },
          },
        ],
      },
      [{ times: [0, 1], coefficients: [0, 0, 0, 0] }],
    );
    const rig: IAutoMovieResolvedRig = baseMotion.bodies[0]!.rig;

    const geo: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 1, 4, 1);
    geo.rotateX(-Math.PI / 2);
    geo.translate(1, 0, 0);
    const pos = geo.getAttribute("position");
    const skinIdx: Uint16Array = new Uint16Array(pos.count * 4);
    const skinW: Float32Array = new Float32Array(pos.count * 4);
    for (let v: number = 0; v < pos.count; ++v) {
      const t: number = Math.min(1, Math.max(0, pos.getX(v) / 2));
      skinIdx[4 * v] = 0;
      skinIdx[4 * v + 1] = 1;
      skinW[4 * v] = 1 - t;
      skinW[4 * v + 1] = t;
    }
    geo.setAttribute("skinIndex", new THREE.BufferAttribute(skinIdx, 4));
    geo.setAttribute("skinWeight", new THREE.BufferAttribute(skinW, 4));

    const object: THREE.Group = new THREE.Group();
    const upperBone: THREE.Bone = new THREE.Bone();
    const lowerBone: THREE.Bone = new THREE.Bone();
    lowerBone.position.set(1, 0, 0);
    upperBone.add(lowerBone);
    const skin: PosedSkinnedMesh = new PosedSkinnedMesh(geo, new THREE.MeshBasicMaterial(), "dual-quaternion");
    skin.add(upperBone);
    skin.bind(new THREE.Skeleton([upperBone, lowerBone]));
    bindVertexDeformations(skin, [DUAL_QUATERNION_DEFORMATION]);
    object.add(skin);

    const nodes: ReadonlyMap<string, readonly THREE.Object3D[]> = new Map([
      ["upper", [upperBone]],
      ["lower", [lowerBone]],
    ]);
    const still: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1);
    const bind = prepareStagedLayers({ object, parts: new Map() }, rig, still, nodes);
    const motion = {
      ...baseMotion,
      layers: [
        {
          id: "foam",
          body: 0,
          link: 0,
          material: FOAM,
          repose: 180,
          patches: [{ depth: 0.01, within: null }],
          lays: [],
          by: null,
          given: [],
        },
      ],
    };
    const update = bind({ motion, body: 0, interval: baseMotion.interval } as unknown as Parameters<typeof bind>[0]);
    assert.ok(update !== null);
    update(0, still);
    const layerMesh = object.children.find((child) => child.userData[SURFACE_LAYER] === true);
    assert.ok(layerMesh instanceof PosedSkinnedMesh);
    assert.equal(layerMesh.skeleton, skin.skeleton);
    assert.deepEqual(readVertexDeformations(layerMesh), [DUAL_QUATERNION_DEFORMATION]);
    const weights = layerMesh.geometry.getAttribute("skinWeight");
    assert.ok(weights !== undefined && weights.count > 0);
    // At the joint the layer blends both upper and lower bones rather than riding upper alone.
    let blended: boolean = false;
    for (let v: number = 0; v < weights.count; ++v) {
      const sum: number = weights.getX(v) + weights.getY(v) + weights.getZ(v) + weights.getW(v);
      assert.ok(Math.abs(sum - 1) < 1e-5, `weight sum ${sum}`);
      if (weights.getY(v) > 0.05) blended = true;
    }
    assert.ok(blended);
  });

  test("anchors each carrier slice to its own skin across a welded multi-mesh boundary", (): void => {
    const baseMotion = stageOne(
      {
        links: ["upper", "lower"],
        joints: [
          {
            id: "elbow",
            parent: "upper",
            child: "lower",
            frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [
                {
                  id: "flexion",
                  motion: "turn",
                  direction: { x: 0, y: 0, z: 1 },
                  range: null,
                  rest: 0,
                },
              ],
            },
          },
        ],
      },
      [{ times: [0, 1], coefficients: [0, 0, 0, 0] }],
    );
    const rig: IAutoMovieResolvedRig = baseMotion.bodies[0]!.rig;

    // Two skinned meshes meeting on the exact seam x = 0 with different vertex counts and bone weights.
    const geoA: THREE.PlaneGeometry = new THREE.PlaneGeometry(1, 1, 1, 1);
    geoA.rotateX(-Math.PI / 2);
    geoA.translate(-0.5, 0, 0);
    const countA: number = geoA.getAttribute("position").count;
    geoA.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint16Array(countA * 4), 4));
    geoA.setAttribute(
      "skinWeight",
      new THREE.BufferAttribute(
        Float32Array.from({ length: countA * 4 }, (_, i): number => (i % 4 === 0 ? 1 : 0)),
        4,
      ),
    );

    const geoB: THREE.PlaneGeometry = new THREE.PlaneGeometry(1, 1, 4, 2);
    geoB.rotateX(-Math.PI / 2);
    geoB.translate(0.5, 0, 0);
    const countB: number = geoB.getAttribute("position").count;
    const idxB: Uint16Array = new Uint16Array(countB * 4);
    const wB: Float32Array = new Float32Array(countB * 4);
    for (let v: number = 0; v < countB; ++v) {
      idxB[4 * v] = 0;
      idxB[4 * v + 1] = 1;
      wB[4 * v] = 0.7;
      wB[4 * v + 1] = 0.3;
    }
    geoB.setAttribute("skinIndex", new THREE.BufferAttribute(idxB, 4));
    geoB.setAttribute("skinWeight", new THREE.BufferAttribute(wB, 4));

    const object: THREE.Group = new THREE.Group();
    const upperBone: THREE.Bone = new THREE.Bone();
    const lowerBone: THREE.Bone = new THREE.Bone();
    lowerBone.position.set(1, 0, 0);
    upperBone.add(lowerBone);
    const skeleton: THREE.Skeleton = new THREE.Skeleton([upperBone, lowerBone]);
    const skinA: PosedSkinnedMesh = new PosedSkinnedMesh(geoA, new THREE.MeshBasicMaterial(), "linear");
    const skinB: PosedSkinnedMesh = new PosedSkinnedMesh(geoB, new THREE.MeshBasicMaterial(), "linear");
    skinA.add(upperBone);
    skinA.bind(skeleton);
    skinB.bind(skeleton);
    object.add(skinA, skinB);

    const nodes: ReadonlyMap<string, readonly THREE.Object3D[]> = new Map([
      ["upper", [upperBone]],
      ["lower", [lowerBone]],
    ]);
    const still: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1);
    const bind = prepareStagedLayers({ object, parts: new Map() }, rig, still, nodes);
    const motion = {
      ...baseMotion,
      layers: [
        {
          id: "mud",
          body: 0,
          link: 0,
          material: FOAM,
          repose: 180,
          patches: [{ depth: 0.01, within: null }],
          lays: [],
          by: null,
          given: [],
        },
      ],
    };
    const update = bind({ motion, body: 0, interval: baseMotion.interval } as unknown as Parameters<typeof bind>[0]);
    assert.ok(update !== null);
    update(0, still);
    const layers = object.children.filter(
      (child): child is PosedSkinnedMesh => child.userData[SURFACE_LAYER] === true && child instanceof PosedSkinnedMesh,
    );
    assert.equal(layers.length, 2);
    // Slice A must carry 100% bone 0 on every vertex (including seam vertices) and slice B 70%/30%.
    const secondWeights: number[] = layers.map((layer): number => {
      const weights = layer.geometry.getAttribute("skinWeight");
      let maxSecond: number = 0;
      for (let v: number = 0; v < weights.count; ++v) {
        const sum: number = weights.getX(v) + weights.getY(v) + weights.getZ(v) + weights.getW(v);
        assert.ok(Math.abs(sum - 1) < 1e-5, `weight sum ${sum}`);
        maxSecond = Math.max(maxSecond, weights.getY(v));
      }
      return maxSecond;
    }).sort((a, b): number => a - b);
    assert.ok(Math.abs(secondWeights[0]! - 0) < 1e-5, `slice A leaked bone 1 weight ${secondWeights[0]}`);
    assert.ok(Math.abs(secondWeights[1]! - 0.3) < 1e-5, `slice B bone 1 weight ${secondWeights[1]}`);
  });

  test("indexes rig links once in listPassingSolids instead of quadratic per-link find", (): void => {
    let reads: number = 0;
    const linkDefs = Array.from({ length: 80 }, (_, i) => ({
      id: `link-${i}`,
      solids: [{ id: `solid-${i}` }],
    }));
    const trackedDefs = new Proxy(linkDefs, {
      get(target, prop, receiver): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++reads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const motion = {
      bodies: [
        {
          rig: {
            links: linkDefs.map(({ id }) => ({ id })),
            rig: { links: trackedDefs },
          },
        },
      ],
    };
    const solids = listPassingSolids(
      motion as unknown as Parameters<typeof listPassingSolids>[0],
      (): boolean => true,
    );
    assert.equal(solids.length, 80);
    // One O(L) pass reads <= 160 entries, vs ~3,200+ from quadratic find().
    assert.ok(reads <= 160, `expected <= 160 link reads, got ${reads}`);
  });

  test("updates only changed vertices and partial GPU ranges on a rigid staged layer", (): void => {
    const baseMotion = stageOne(
      {
        links: ["floor", "pin"],
        joints: [
          {
            id: "j",
            parent: "floor",
            child: "pin",
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [
                {
                  id: "a",
                  motion: "turn",
                  direction: { x: 0, y: 0, z: 1 },
                  range: null,
                  rest: 0,
                },
              ],
            },
          },
        ],
      },
      [{ times: [0, 1], coefficients: [0, 0, 0, 0] }],
    );
    const object: THREE.Group = new THREE.Group();
    const plate: THREE.Mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4, 4, 16, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial(),
    );
    object.add(plate);
    const still: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    const bind = prepareStagedLayers(
      { object, parts: new Map() },
      baseMotion.bodies[0]!.rig,
      still,
      new Map(),
    );
    const motion = {
      ...baseMotion,
      layers: [
        {
          id: "snow",
          body: 0,
          link: 0,
          material: FOAM,
          repose: 180,
          patches: [{ depth: 0.05, within: null }],
          lays: [
            {
              interval: { start: 0.5, end: 1 },
              volume: 0.01,
              from: { body: -1, link: 0 },
              place: { x: 0, y: 0, z: 0 },
              radius: 0.3,
            },
          ],
          by: null,
          given: [],
        },
      ],
    };
    const update = bind({
      motion,
      body: 0,
      interval: { start: 0, end: 1 },
    } as unknown as Parameters<typeof bind>[0]);
    assert.ok(update !== null);
    const layer = object.children.find(
      (child): child is THREE.Mesh => child.userData[SURFACE_LAYER] === true,
    );
    assert.ok(layer !== undefined);

    update(0, still);
    const position = layer.geometry.getAttribute("position") as THREE.BufferAttribute;
    const normal = layer.geometry.getAttribute("normal") as THREE.BufferAttribute;
    position.onUploadCallback();
    normal.onUploadCallback();
    const beforePos: Float32Array = Float32Array.from(position.array);
    const beforeNorm: Float32Array = Float32Array.from(normal.array);

    const fullNormalsSpy = vi.spyOn(THREE.BufferGeometry.prototype, "computeVertexNormals");
    try {
      update(1, still);
      assert.equal(fullNormalsSpy.mock.calls.length, 0);
    } finally {
      fullNormalsSpy.mockRestore();
    }
    assert.ok(position.updateRanges.length > 0);
    assert.ok(normal.updateRanges.length > 0);
    const posFloats: number = position.updateRanges.reduce((sum, r) => sum + r.count, 0);
    assert.ok(posFloats < position.array.length / 2, `position floats ${posFloats} of ${position.array.length}`);
    for (let i: number = 0; i < position.array.length; ++i) {
      if (position.array[i] !== beforePos[i])
        assert.ok(position.updateRanges.some((r) => i >= r.start && i < r.start + r.count));
      if (normal.array[i] !== beforeNorm[i])
        assert.ok(normal.updateRanges.some((r) => i >= r.start && i < r.start + r.count));
    }
    const partialNormals: Float32Array = Float32Array.from(normal.array);
    layer.geometry.computeVertexNormals();
    for (let i: number = 0; i < partialNormals.length; ++i)
      assert.ok(Math.abs(partialNormals[i]! - normal.array[i]!) < 1e-5);
  });
});
