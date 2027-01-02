import type {
  IAutoMovieMaterial,
  IAutoMovieResolvedRig,
  IAutoMovieStagedLayer,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { DUAL_QUATERNION_DEFORMATION } from "../skeletal-pose/DUAL_QUATERNION_DEFORMATION";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { stageOne } from "../test/render/stageOne";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import type { IMotionRow } from "./IMotionRow";
import { SURFACE_LAYER } from "./SURFACE_LAYER";
import { advanceStampEpoch } from "./advanceStampEpoch";
import { listPassingSolids } from "./listPassingSolids";
import { mergeAttributeUpdateRanges } from "./mergeAttributeUpdateRanges";
import { prepareLayerGeometryUpdater } from "./prepareLayerGeometryUpdater";
import { prepareStagedLayers } from "./prepareStagedLayers";
import { prepareStagedMarks } from "./prepareStagedMarks";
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
  /** A blade rests 20 mm below the floor from half a second on. */
  function floor(keeps: number = 1, segments: number = 8) {
    const base = stageOne({
      links: ["floor", "pin"],
      joints: [{
        id: "pin", parent: "floor", child: "pin",
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn",
          direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
      }],
    }, [{ times: [0, 1], coefficients: [0, 0, 0, 0] }]);
    const source = base.bodies[0]!;
    const plate = (y: number): IAutoMovieResolvedRig => ({
      ...source.rig,
      rig: {
        ...source.rig.rig,
        materials: [{ id: "soft", pressed: { area: 1, greatest: 0.1, keeps, rows: [{ force: 1, depth: 0.02 }] } }],
        links: source.rig.rig.links.map((link, i) => i ? link : {
          ...link,
          solids: [{ id: "plate", kind: "box", material: "soft",
            halfExtents: { x: 0.2, y: 0.05, z: 0.2 },
            transform: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
        }),
      },
    });
    const rig = plate(0);
    const layer: IAutoMovieStagedLayer = {
      body: 0, link: 0, id: "foam", material: FOAM, repose: 180,
      patches: [{ depth: 0.01, within: null }], lays: [], by: null, given: [],
    };
    const current: IAutoMovieStagedMotion = { ...base, bodies: [{ ...source, rig }], layers: [layer] };
    const before: IAutoMovieStagedMotion = {
      ...base,
      bodies: [{
        ...source, rig: plate(0.03), id: "blade", exists: [{ start: 0.5, end: 1 }],
        placements: source.placements.map((place) => ({ ...place, interval: { start: 0.5, end: 1 } })),
      }, ...current.bodies],
      orders: [
        { interval: { start: 0, end: 0.5 }, bodies: Int32Array.of(1) },
        { interval: { start: 0.5, end: 1 }, bodies: Int32Array.of(0, 1) },
      ],
      layers: [{ ...layer, body: 1 }],
    };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, segments, segments).rotateX(-Math.PI / 2));
    const target = { object: new THREE.Group().add(mesh), parts: new Map([["plate", mesh]]) };
    const still = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    return { current, layer, before, mesh, rig, target, still };
  }

  test("keeps dents across reordered joins only up to the inherited left limit", (): void => {
    for (const keeps of [0, 0.5, 1]) {
      const { current, before, mesh, rig, target } = floor(keeps);
      for (const [cut, inherited] of [[0.75, 1], [0.5, 1], [1, -1]] as const) {
        let opens: number = 0;
        const motion = { ...current, history: {
          bodies: [inherited], second: cut,
          get motion(): IAutoMovieStagedMotion { ++opens; return before; },
        } };
        const draw = prepareStagedMarks(target, rig, {
          body: 0, motion, interval: current.interval, read: () => ({ type: "absent" }),
        });
        assert.ok(draw);
        const held = opens;
        const depth = cut === 0.75 ? 0.02 * keeps : 0;
        for (const time of [1, 0, 0.5, 0.5]) {
          draw(time);
          assert.ok(Math.abs(mesh.geometry.getAttribute("position").getY(40) + depth) < 1e-7);
        }
        assert.equal(opens, held);
        if (!keeps || inherited < 0) assert.equal(opens, 0);
      }
    }
  });

  test("reads each predecessor at most once for any order of frames", (): void => {
    for (const count of [4, 8]) {
      const { current, before, mesh, rig, target } = floor();
      const visits = new Array<number>(count).fill(0);
      let motion = before;
      for (let i: number = 0; i < count; ++i) {
        const previous = motion;
        motion = { ...current, history: {
          bodies: [i === 0 ? 1 : 0], second: 0.75,
          get motion(): IAutoMovieStagedMotion { ++visits[i]!; return previous; },
        } };
      }
      const draw = prepareStagedMarks(target, rig, {
        body: 0, motion, interval: current.interval, read: () => ({ type: "absent" }),
      });
      assert.ok(draw);
      for (const second of [1, 0, 0.1, 1]) {
        draw(second);
        assert.ok(Math.abs(mesh.geometry.getAttribute("position").getY(40) + 0.02) < 1e-7);
      }
      assert.ok(visits.every((count) => count <= 1));
    }
  });

  test("retires successive bindings once without releasing the carrier", (): void => {
    const { current, target, rig, still, mesh } = floor();
    const owners: { dispose(): void }[] = [];
    const released: string[] = [];
    mesh.geometry.addEventListener("dispose", (): void => { released.push("carrier"); });
    const bind = (id: string): THREE.Mesh => {
      const place = prepareStagedLayers(target, rig, still, new Map(), (owner) => { owners.push(owner); });
      const draw = place({
        motion: current, body: 0, interval: current.interval, read: () => ({ type: "absent" }),
      });
      assert.ok(draw);
      draw(0, still);
      const layer = target.object.children.find((child) => child.userData[SURFACE_LAYER]);
      assert.ok(layer instanceof THREE.Mesh);
      layer.geometry.addEventListener("dispose", (): void => { released.push(id + " geometry"); });
      layer.material.addEventListener("dispose", (): void => { released.push(id + " material"); });
      return layer;
    };
    const first = bind("first");
    const second = bind("second");
    assert.equal(first.parent, null);
    assert.equal(second.parent, target.object);
    assert.deepEqual(released, ["first geometry", "first material"]);
    for (const owner of owners) owner.dispose();
    assert.equal(second.parent, null);
    assert.deepEqual(released, ["first geometry", "first material", "second geometry", "second material"]);
  });

  test("reports an unavailable path only for a carried surface that keeps dents", (): void => {
    for (const keeps of [1, 0]) {
      const { current, mesh, rig, target } = floor(keeps);
      for (const inherited of [1, -1]) {
        const draw = prepareStagedMarks(target, rig, {
          motion: { ...current, carried: [inherited] }, body: 0,
          interval: current.interval, read: () => ({ type: "absent" }),
        });
        assert.ok(draw);
        draw(0);
        assert.equal(mesh.geometry.getAttribute("position").getY(40), 0);
        assert.deepEqual(readDrawFaults(target.object).map(({ code }) => code),
          keeps && inherited >= 0 ? ["marks-history"] : []);
      }
    }
  });

  test("reports a missing earlier layer while still drawing every known stroke", (): void => {
    const { current, before, target, rig, still } = floor();
    const bind = prepareStagedLayers(target, rig, still, new Map());
    for (const prior of [{ ...before, carried: [-1, 0] }, before]) {
      const draw = bind({
        motion: { ...current, history: { motion: prior, bodies: [1], second: 0.75 } },
        body: 0, interval: current.interval, read: () => ({ type: "absent" }),
      });
      assert.ok(draw);
      draw(0, still);
      const shown = target.object.children.find((one) => one.userData[SURFACE_LAYER]);
      assert.ok(shown instanceof THREE.Mesh);
      const positions = shown.geometry.getAttribute("position");
      let cut: boolean = false;
      for (let i: number = 0; i < positions.count; ++i)
        if (positions.getY(i) < 0) cut = true;
      assert.ok(cut);
      assert.deepEqual(readDrawFaults(target.object).map(({ code }) => code),
        prior === before ? [] : ["layer-history"]);
    }
  });

  test("a cut in foam survives a second handoff without replaying its initial patch", (): void => {
    const { current, before, layer, target, rig, still } = floor();
    const middle = { ...current, history: { motion: before, bodies: [1], second: 0.75 } };
    const motion = { ...current, history: { motion: middle, bodies: [0], second: 1 } };
    const bind = prepareStagedLayers(target, rig, still, new Map());
    for (const changed of [false, true]) {
      const draw = bind({
        motion: changed ? { ...motion, layers: [{ ...layer, patches: [{ depth: 0.02, within: null }] }] } : motion,
        body: 0, interval: current.interval, read: () => ({ type: "absent" }),
      });
      assert.ok(draw);
      const shown = target.object.children.find((one) => one.userData[SURFACE_LAYER]);
      assert.ok(shown instanceof THREE.Mesh);
      for (const time of [1, 0, 0.5]) {
        draw(time, still);
        const positions = shown.geometry.getAttribute("position");
        let lowest: number = Infinity;
        let highest: number = -Infinity;
        for (let i: number = 0; i < positions.count; ++i) {
          lowest = Math.min(lowest, positions.getY(i));
          highest = Math.max(highest, positions.getY(i));
        }
        assert.ok(Math.abs(highest - (changed ? 0.02 : 0.01)) < 1e-7);
        assert.ok(changed ? lowest > 0.019 : lowest < 0);
      }
      assert.deepEqual(readDrawFaults(target.object), []);
    }
  });

  test("compares only the laid and given volumes covered by the played interval", (): void => {
    const { current, layer, target, rig, still } = floor();
    const amount = { volume: 0.001, interval: { start: 0, end: 1 } };
    const bind = prepareStagedLayers(target, rig, still, new Map());
    const draw = bind({
      motion: { ...current, layers: [{ ...layer, by: [], given: [amount],
        lays: [{ ...amount, from: { body: -1, link: -1 }, place: { x: 0, y: 0, z: 0 }, radius: 0.2 }],
      }] },
      body: 0, interval: { start: 0.25, end: 0.5 }, read: () => ({ type: "absent" }),
    });
    assert.ok(draw);
    draw(0.5, still);
    assert.deepEqual(readDrawFaults(target.object), []);
    const short = bind({
      motion: { ...current, layers: [{ ...layer, by: [], given: [{ ...amount, volume: 1 }] }] },
      body: 0, interval: current.interval, read: () => ({ type: "absent" }),
    });
    assert.ok(short);
    short(1, still);
    assert.ok(readDrawFaults(target.object).some(
      (fault) => fault.code === "layer-uneven" && fault.about === "foam taken",
    ));
  });

  test("a ball too fast for its size is told for the matter and the dents that it leaves gaps in", (): void => {
    const { current, target, rig, still } = floor();
    const source = current.bodies[0]!;
    const motion: IAutoMovieStagedMotion = { ...current, bodies: [source, {
      ...source,
      id: "ball",
      rig: { ...source.rig, rig: { ...source.rig.rig, links: source.rig.rig.links.map((link, i) => i ? link : { ...link, solids: [{
        id: "ball", kind: "sphere", material: "steel", radius: 0.05,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }] }) } },
    }] };
    const standing = (x: number, y: number): IAutoMovieStagedSamplePresent => ({
      type: "present", frames: Float64Array.of(x, y, 0, 0, 0, 0, 1, x, y, 0, 0, 0, 0, 1),
      velocities: null, values: new Float64Array(1), rates: null, loose: [], looseSpeeds: null, cells: [],
    });
    const bind = prepareStagedLayers(target, rig, still, new Map());
    // A part is a third of the radius, so the ball goes 36 parts in a picture and then 120, of which 64 are read.
    for (const [speed, told] of [[18, false], [60, true], [18, false]] as const) {
      const row: IMotionRow = (second) => ({
        second, side: "right", relations: new Int32Array(0),
        bodies: [standing(0, 0), standing(speed * (second - 0.5), 0.04)],
      });
      const bound = { motion, body: 0, interval: current.interval, read: () => ({ type: "absent" as const }) };
      assert.ok(prepareStagedMarks(target, rig, bound, undefined, () => row));
      assert.ok(bind(bound, () => row));
      const faults = readDrawFaults(target.object);
      assert.deepEqual(faults.map(({ code, about }) => `${code} ${about}`).sort(),
        told ? ["layer-coarse foam", "marks-coarse plate"] : []);
      for (const { message } of faults) assert.ok(message.includes("too fast for its size"), message);
    }
  });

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

    let fullNormalsCalls: number = 0;
    const origComputeNormals = layer.geometry.computeVertexNormals.bind(layer.geometry);
    layer.geometry.computeVertexNormals = (): void => {
      ++fullNormalsCalls;
      origComputeNormals();
    };
    try {
      update(1, still);
      assert.equal(fullNormalsCalls, 0);
    } finally {
      layer.geometry.computeVertexNormals = origComputeNormals;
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

  test("matches full binary32 normal order, resets stamp epochs before 2^32 wrap and coalesces pending ranges", (): void => {
    // Exact RV-R2 counterexample: O=(0,0,0), d=2^-12, triangles
    // 0: (O, (d,0,0), (0,d,0)), 1: (O, (1,0,0), (0,1,-1)), 2: ((-d,0,0), (0,-d,0), O),
    // plus an isolated padding triangle (7,8,9) so editing vertex 5 stays partial.
    const d: number = 1 / 4096;
    const positions = new Float32Array([
      0, 0, 0, // 0: O
      d, 0, 0, // 1
      0, d, 0, // 2
      1, 0, 0, // 3
      0, 1, -1, // 4
      -2 * d, 0, 0, // 5 (will move to -d)
      0, -d, 0, // 6
      5, 0, 0, // 7
      6, 0, 0, // 8
      5, 1, 0, // 9
    ]);
    const indices = new Uint16Array([0, 1, 2, 0, 3, 4, 5, 6, 0, 7, 8, 9]);
    const geometry = new THREE.BufferGeometry();
    const position = new THREE.BufferAttribute(positions, 3);
    geometry.setAttribute("position", position);
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    const updater = prepareLayerGeometryUpdater(geometry, position, indices, 10);
    updater.commit([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], true);
    const normal = geometry.getAttribute("normal") as THREE.BufferAttribute;
    position.onUploadCallback();
    normal.onUploadCallback();

    // Alternating edits on vertex 5 before upload must match computeVertexNormals bit-for-bit
    // and coalesce pending GPU ranges instead of growing linearly with edit count.
    for (const rounds of [8, 16]) {
      const beforeNormal: Float32Array = Float32Array.from(normal.array);
      for (let r: number = 0; r < rounds; ++r) {
        positions[5 * 3] = r % 2 === 0 ? -2 * d : -d;
        updater.commit([5], false);
      }
      assert.equal(position.updateRanges.length, 1);
      assert.deepEqual(position.updateRanges[0], { start: 15, count: 3 });
      assert.ok(normal.updateRanges.length >= 1 && normal.updateRanges.length <= 2);
      const partial: Float32Array = Float32Array.from(normal.array);
      for (let i: number = 0; i < partial.length; ++i) {
        if (!Object.is(partial[i], beforeNormal[i]))
          assert.ok(
            normal.updateRanges.some((r) => i >= r.start && i < r.start + r.count),
            `uncovered changed normal[${i}]`,
          );
      }
      const reference = geometry.clone();
      reference.computeVertexNormals();
      const expected = reference.getAttribute("normal").array as Float32Array;
      for (let i: number = 0; i < partial.length; ++i)
        assert.ok(
          Object.is(partial[i], expected[i]),
          `normal[${i}] partial=${partial[i]} expected=${expected[i]}`,
        );
      reference.dispose();
      position.onUploadCallback();
      normal.onUploadCallback();
    }

    // Reciprocal normalization parity counterexample: u = 2^-149, triangle (0,0,0), (0,0,1), (98,-147u,0).
    // Direct division gives 1.5u -> 2u in binary32, whereas Three's Vector3.normalize (multiply by 1/98) gives u.
    const u: number = Math.fround(1.401298464324817e-45);
    const subnormalPositions = new Float32Array([
      0, 0, 0,
      0, 0, 1,
      98, -146 * u, 0,
      500, 0, 0,
      501, 0, 0,
      500, 1, 0,
    ]);
    const subnormalIndices = new Uint16Array([0, 1, 2, 3, 4, 5]);
    const subnormalGeo = new THREE.BufferGeometry();
    const subnormalPosAttr = new THREE.BufferAttribute(subnormalPositions, 3);
    subnormalGeo.setAttribute("position", subnormalPosAttr);
    subnormalGeo.setIndex(new THREE.BufferAttribute(subnormalIndices, 1));
    const subnormalUpdater = prepareLayerGeometryUpdater(subnormalGeo, subnormalPosAttr, subnormalIndices, 6);
    subnormalUpdater.commit([0, 1, 2, 3, 4, 5], true);
    const subnormalNormAttr = subnormalGeo.getAttribute("normal") as THREE.BufferAttribute;
    subnormalPosAttr.onUploadCallback();
    subnormalNormAttr.onUploadCallback();
    subnormalPositions[2 * 3 + 1] = -147 * u;
    subnormalUpdater.commit([2], false);
    const subnormalRef = subnormalGeo.clone();
    subnormalRef.computeVertexNormals();
    const subnormalExpected = subnormalRef.getAttribute("normal").array as Float32Array;
    const subnormalActual = subnormalNormAttr.array as Float32Array;
    for (let i: number = 0; i < subnormalActual.length; ++i)
      assert.ok(
        Object.is(subnormalActual[i], subnormalExpected[i]),
        `subnormal[${i}] actual=${subnormalActual[i]} expected=${subnormalExpected[i]}`,
      );
    subnormalRef.dispose();

    // Epoch wrap guard: advancing from 0xffffffff resets both Uint32 arrays and restarts at 1.
    const bentStamp = Uint32Array.of(0xffffffff, 42);
    const triStamp = Uint32Array.of(0xffffffff, 7);
    assert.equal(advanceStampEpoch(0xfffffffe, bentStamp, triStamp), 0xffffffff);
    assert.equal(bentStamp[0], 0xffffffff);
    const wrapped: number = advanceStampEpoch(0xffffffff, bentStamp, triStamp);
    assert.equal(wrapped, 1);
    assert.deepEqual(Array.from(bentStamp), [0, 0]);
    assert.deepEqual(Array.from(triStamp), [0, 0]);
  });

  test("coalesces first-batch overlapping GPU ranges and appends disjoint rising ranges linearly", (): void => {
    for (const count of [8, 16]) {
      const attr = new THREE.BufferAttribute(new Float32Array(count * 30), 3);
      let adds: number = 0;
      let clears: number = 0;
      const origAdd = attr.addUpdateRange.bind(attr);
      const origClear = attr.clearUpdateRanges.bind(attr);
      attr.addUpdateRange = (start: number, len: number): void => {
        ++adds;
        origAdd(start, len);
      };
      attr.clearUpdateRanges = (): void => {
        ++clears;
        origClear();
      };
      // First batch with overlapping ranges must merge immediately (zero duplicate halos).
      mergeAttributeUpdateRanges(attr, [
        { start: 0, count: 9 },
        { start: 3, count: 9 },
        { start: 6, count: 9 },
      ]);
      assert.deepEqual(attr.updateRanges, [{ start: 0, count: 15 }]);
      assert.equal(adds, 1);
      assert.equal(clears, 0);

      // Repeating an already-contained range does zero work.
      mergeAttributeUpdateRanges(attr, [{ start: 3, count: 6 }]);
      assert.equal(adds, 1);
      assert.equal(clears, 0);

      // Appending N disjoint rising ranges does O(N) appends and zero clears/resorts.
      for (let i: number = 1; i <= count; ++i)
        mergeAttributeUpdateRanges(attr, [{ start: i * 24, count: 6 }]);
      assert.equal(attr.updateRanges.length, count + 1);
      assert.equal(adds, count + 1);
      assert.equal(clears, 0);

      // Appending N disjoint descending ranges also does O(N) appends and zero clears/resorts.
      const descAttr = new THREE.BufferAttribute(new Float32Array((count + 2) * 30), 3);
      let descAdds: number = 0;
      let descClears: number = 0;
      const origDescAdd = descAttr.addUpdateRange.bind(descAttr);
      const origDescClear = descAttr.clearUpdateRanges.bind(descAttr);
      descAttr.addUpdateRange = (start: number, len: number): void => {
        ++descAdds;
        origDescAdd(start, len);
      };
      descAttr.clearUpdateRanges = (): void => {
        ++descClears;
        origDescClear();
      };
      for (let i: number = count; i >= 1; --i)
        mergeAttributeUpdateRanges(descAttr, [{ start: i * 24, count: 6 }]);
      assert.equal(descAttr.updateRanges.length, count);
      assert.equal(descAdds, count);
      assert.equal(descClears, 0);
      // Repeating an already-contained descending range does zero work.
      mergeAttributeUpdateRanges(descAttr, [{ start: 24, count: 6 }]);
      assert.equal(descAdds, count);
      assert.equal(descClears, 0);
      // Overlapping bridge merges descending ranges into strictly disjoint ascending ranges.
      mergeAttributeUpdateRanges(descAttr, [{ start: 24, count: 30 }]);
      assert.equal(descClears, 1);
      assert.equal(descAttr.updateRanges.length, count - 1);
    }
  });

  test("updates interior layer bounding spheres in O(k) without full-vertex scans and falls back on boundary changes", (): void => {
    for (const segs of [8, 16]) {
      const geometry: THREE.BufferGeometry = new THREE.PlaneGeometry(4, 4, segs, segs).rotateX(-Math.PI / 2);
      const rawPos = geometry.getAttribute("position") as THREE.BufferAttribute;
      const rawArray = rawPos.array as Float32Array;
      let posReads: number = 0;
      const trackedArray = new Proxy(rawArray, {
        get(target, prop) {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++posReads;
          const v = Reflect.get(target, prop, target);
          return typeof v === "function" ? v.bind(target) : v;
        },
      });
      const position = new THREE.BufferAttribute(trackedArray, 3);
      geometry.setAttribute("position", position);
      const indices = geometry.getIndex()!.array;
      const updater = prepareLayerGeometryUpdater(geometry, position, indices, position.count);
      const all: number[] = Array.from({ length: position.count }, (_, i): number => i);

      let sphereCalls: number = 0;
      const origSphere = geometry.computeBoundingSphere.bind(geometry);
      geometry.computeBoundingSphere = (): void => {
        ++sphereCalls;
        origSphere();
      };

      // Full commit computes exact sphere in 2V bounds reads (zero extra Three sphere walks).
      posReads = 0;
      updater.commit(all, true);
      assert.equal(sphereCalls, 0);
      const fullRef = geometry.clone();
      fullRef.computeBoundingSphere();
      assert.ok(Object.is(geometry.boundingSphere!.radius, fullRef.boundingSphere!.radius));
      fullRef.dispose();

      // Expand Y bounds with vertex 0 (triggers fallback recompute in 2V bounds reads).
      const before0 = Float32Array.of(rawArray[0]!, rawArray[1]!, rawArray[2]!);
      rawArray[1] = 0.5;
      posReads = 0;
      updater.commit([0], false, before0);
      const fallbackReads: number = posReads;
      assert.ok(fallbackReads >= position.count * 6, `fallbackReads=${fallbackReads}`);

      // Interior partial edit stays O(k) (independent of grid size V) and matches clone() bit-for-bit.
      const centerVert: number = Math.floor(segs / 2) * (segs + 1) + Math.floor(segs / 2);
      for (const dy of [0.1, 0.25, 0.05]) {
        const before = Float32Array.of(
          rawArray[centerVert * 3]!,
          rawArray[centerVert * 3 + 1]!,
          rawArray[centerVert * 3 + 2]!,
        );
        rawArray[centerVert * 3 + 1] = dy;
        posReads = 0;
        updater.commit([centerVert], false, before);
        assert.equal(sphereCalls, 0);
        // 1 interior vertex touches at most ~18 incident triangles (<= 220 float reads), independent of V.
        assert.ok(posReads < 250, `interior posReads=${posReads} for segs=${segs}`);
        const ref = geometry.clone();
        ref.computeBoundingSphere();
        assert.ok(Object.is(geometry.boundingSphere!.radius, ref.boundingSphere!.radius));
        assert.deepEqual(geometry.boundingSphere!.center.toArray(), ref.boundingSphere!.center.toArray());
        ref.dispose();
      }

      // Positive control: retracting the sole max-Y vertex triggers fallback recomputation.
      const beforeRetract = Float32Array.of(rawArray[0]!, rawArray[1]!, rawArray[2]!);
      rawArray[1] = 0;
      posReads = 0;
      updater.commit([0], false, beforeRetract);
      assert.ok(posReads >= position.count * 6, `retract fallback reads=${posReads}`);
      const refAfter = geometry.clone();
      refAfter.computeBoundingSphere();
      assert.ok(Object.is(geometry.boundingSphere!.radius, refAfter.boundingSphere!.radius));
      assert.deepEqual(geometry.boundingSphere!.center.toArray(), refAfter.boundingSphere!.center.toArray());
      refAfter.dispose();

      // NaN coordinate on a partial update must fall back to computeBoundingSphere instead of
      // keeping a stale finite radius.
      const beforeNan = Float32Array.of(
        rawArray[centerVert * 3]!,
        rawArray[centerVert * 3 + 1]!,
        rawArray[centerVert * 3 + 2]!,
      );
      rawArray[centerVert * 3 + 1] = NaN;
      updater.commit([centerVert], false, beforeNan);
      assert.equal(sphereCalls, 1);
      assert.ok(Object.is(geometry.boundingSphere!.radius, NaN));
      geometry.dispose();
    }
  });

  test("draws identical interpolated layer geometry, visibility, normals and bounds across direct, sequential and reverse seeks on rigid and skinned carriers", (): void => {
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
                { id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 },
              ],
            },
          },
        ],
      },
      [{ times: [0, 1], coefficients: [0, 0, 0, 0] }],
    );
    const rig: IAutoMovieResolvedRig = baseMotion.bodies[0]!.rig;
    const still: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1);

    function createCarrier(skinned: boolean): {
      readonly draw: (second: number, poses: Float64Array) => void;
      readonly mesh: THREE.Mesh;
      readonly invalidations: () => number;
    } {
      const geo: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 2, 4, 4);
      geo.rotateX(-Math.PI / 2);
      const object: THREE.Group = new THREE.Group();
      const nodes: Map<string, readonly THREE.Object3D[]> = new Map();
      if (skinned) {
        const count: number = geo.getAttribute("position").count;
        const idx = new Uint16Array(count * 4);
        const w = new Float32Array(count * 4);
        for (let v: number = 0; v < count; ++v) {
          idx[4 * v] = 0;
          w[4 * v] = 1;
        }
        geo.setAttribute("skinIndex", new THREE.BufferAttribute(idx, 4));
        geo.setAttribute("skinWeight", new THREE.BufferAttribute(w, 4));
        const upperBone = new THREE.Bone();
        const lowerBone = new THREE.Bone();
        lowerBone.position.set(1, 0, 0);
        upperBone.add(lowerBone);
        const skin = new PosedSkinnedMesh(geo, new THREE.MeshBasicMaterial(), "linear");
        skin.add(upperBone);
        skin.bind(new THREE.Skeleton([upperBone, lowerBone]));
        object.add(skin);
        nodes.set("upper", [upperBone]);
        nodes.set("lower", [lowerBone]);
      } else {
        object.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial()));
      }
      const bind = prepareStagedLayers({ object, parts: new Map() }, rig, still, nodes);
      // Two history rows only (0 and 1): depth interpolates linearly across (0, 1).
      const motion = {
        ...baseMotion,
        layers: [
          {
            id: "snow",
            body: 0,
            link: 0,
            material: FOAM,
            repose: 180,
            patches: [],
            lays: [
              {
                interval: { start: 0, end: 1 },
                volume: 0.04,
                from: { body: -1, link: 0 },
                place: { x: 0, y: 0, z: 0 },
                radius: 1.5,
              },
            ],
            by: null,
            given: [],
          },
        ],
      };
      const draw = bind({ motion, body: 0, interval: { start: 0, end: 1 } } as unknown as Parameters<typeof bind>[0]);
      assert.ok(draw !== null);
      const mesh = object.children.find(
        (child): child is THREE.Mesh => child.userData[SURFACE_LAYER] === true,
      )!;
      let poseInvalidations: number = 0;
      if (mesh instanceof PosedSkinnedMesh) {
        const origInvalidate = mesh.invalidatePose.bind(mesh);
        mesh.invalidatePose = (): void => {
          ++poseInvalidations;
          origInvalidate();
        };
      }
      return { draw, mesh, invalidations: (): number => poseInvalidations };
    }

    for (const skinned of [false, true]) {
      // Fresh direct draw at t = 0.75 vs sequential 0 -> 0.005 -> 0.25 -> 0.75 vs reverse 1 -> 0.75.
      const direct = createCarrier(skinned);
      const forward = createCarrier(skinned);
      const reverse = createCarrier(skinned);

      direct.draw(0.75, still);
      // Drawing at 0 starts hidden (depth = 0), then 0.005 inside the same first interval must show it!
      forward.draw(0, still);
      assert.equal(forward.mesh.visible, false);
      forward.draw(0.005, still);
      assert.equal(forward.mesh.visible, true);
      forward.draw(0.25, still);
      const posAtQuarter = Float32Array.from(forward.mesh.geometry.getAttribute("position").array);
      forward.draw(0.75, still);
      assert.ok(
        Array.from(forward.mesh.geometry.getAttribute("position").array).some(
          (v, i) => Math.abs(v - posAtQuarter[i]!) > 1e-4,
        ),
      );
      reverse.draw(1, still);
      reverse.draw(0.75, still);

      for (const candidate of [forward, reverse]) {
        assert.equal(candidate.mesh.visible, direct.mesh.visible);
        assert.deepEqual(
          candidate.mesh.geometry.getAttribute("position").array,
          direct.mesh.geometry.getAttribute("position").array,
        );
        assert.deepEqual(
          candidate.mesh.geometry.getAttribute("normal").array,
          direct.mesh.geometry.getAttribute("normal").array,
        );
        assert.ok(
          Object.is(
            candidate.mesh.geometry.boundingSphere!.radius,
            direct.mesh.geometry.boundingSphere!.radius,
          ),
        );
      }
      if (skinned) assert.ok(forward.invalidations() >= 4);

      // Identical repeated second skips geometry updates.
      const posAttr = forward.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
      const versionBeforeRepeat: number = posAttr.version;
      forward.draw(0.75, still);
      assert.equal(posAttr.version, versionBeforeRepeat);
    }
  });
});
