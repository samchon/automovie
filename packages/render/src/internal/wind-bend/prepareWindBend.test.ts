import { AutoMoviePhysicsWind } from "@automovie/physics";
import type { IAutoMovieWind } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, it } from "vitest";

import { AutoMovieRenderWindBend } from "../../index";
import { snapshotInspectionSurfaces } from "../collision-inspection/snapshotInspectionSurfaces";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { overrideRenderModeMaterials } from "../render-modes/overrideRenderModeMaterials";
import { prepareGuideSlots } from "../render-modes/prepareGuideSlots";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { createPlacedDeformation } from "../vertex-deformation/createPlacedDeformation";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import type { IWindBend } from "./IWindBend";
import { WIND_BEND_POSITION } from "./WIND_BEND_POSITION";
import { turnWindPoint } from "./turnWindPoint";

describe("AutoMovieRenderWindBend.prepare", () => {
  it("turns each leaf by its stem's tip turn and keeps its stem in place", () => {
    const { mesh, leaves } = prepare(GUSTY);
    const bend: IWindBend = bendOf(mesh);
    const field = AutoMoviePhysicsWind.prepare(GUSTY);
    assert.ok(field.success);
    for (const t of [0, 1, 1.1, 7.25]) {
      leaves.apply(t);
      for (const blade of [0, 1]) {
        const { base, tip } = ends(mesh, blade);
        const world: THREE.Vector3 = base.clone().applyMatrix4(mesh.matrixWorld);
        const direction: THREE.Vector3 = tip
          .clone()
          .applyMatrix4(mesh.matrixWorld)
          .sub(world)
          .normalize();
        const sway = AutoMoviePhysicsWind.sway({ ...BEAM, base: world, direction }, field.value);
        assert.ok(sway.success);
        const turned = turnWindPoint(bend, mesh.matrixWorld, base, tip, tip);
        assert.ok(Math.abs(turned.angle - sway.value(t).angle(1)) < 1e-9);
        assert.ok(turned.point.distanceTo(tip) > 0);
        const stem = turnWindPoint(bend, mesh.matrixWorld, base, tip, base);
        assert.ok(stem.point.distanceTo(base) < 1e-12);
      }
    }
    leaves.dispose();
  });

  it("gives neighbours their own turn and a second the same turn however reached", () => {
    const { mesh, leaves } = prepare(GUSTY);
    const bend: IWindBend = bendOf(mesh);
    const angle = (blade: number): number => {
      const { base, tip } = ends(mesh, blade);
      return turnWindPoint(bend, mesh.matrixWorld, base, tip, tip).angle;
    };
    leaves.apply(2);
    const direct: number[] = [angle(0), angle(1)];
    assert.notEqual(direct[0], direct[1]);
    for (let t: number = 0; t <= 2; t += 0.25) leaves.apply(t);
    assert.deepEqual([angle(0), angle(1)], direct);
    leaves.apply(4);
    leaves.apply(2);
    assert.deepEqual([angle(0), angle(1)], direct);
    leaves.dispose();
  });

  it("turns colour, depth and distance with one patch reading the same cells", () => {
    const { mesh, leaves } = prepare(GUSTY);
    const bend: IWindBend = bendOf(mesh);
    for (const [material, base] of [
      [mesh.material as THREE.Material, THREE.ShaderLib.physical],
      [mesh.customDepthMaterial!, THREE.ShaderLib.depth],
      [mesh.customDistanceMaterial!, THREE.ShaderLib.distance],
    ] as const) {
      assert.deepEqual(
        readMaterialShaderPatches(material).map(({ key }) => key),
        ["automovie-wind-bend-16"],
      );
      const shader = compileMaterialShaderSource(material, base);
      assert.ok(shader.vertexShader.includes(WIND_BEND_POSITION));
      for (const [name, cell] of Object.entries(bend.uniforms))
        assert.equal(shader.uniforms[name], cell, name);
    }
    leaves.dispose();
  });

  it("turns the leaves in the passes that swap their materials", () => {
    const { mesh, leaves } = prepare(GUSTY);
    const other = prepare(GUSTY).mesh;
    const bend: IWindBend = bendOf(mesh);
    const scene = new THREE.Scene().add(mesh);
    const own = mesh.material;
    const handle = overrideRenderModeMaterials(
      scene,
      "depth",
      () => new THREE.MeshDepthMaterial(),
    );
    const depth = compileMaterialShaderSource(
      mesh.material as THREE.Material,
      THREE.ShaderLib.depth,
    );
    assert.equal(depth.uniforms["automovieBendGusts"], bend.uniforms.automovieBendGusts);
    handle.restore();
    assert.equal(mesh.material, own);

    const created: THREE.Material[] = [];
    const slot = prepareGuideSlots(created, () => new THREE.MeshBasicMaterial());
    const mine = slot(mesh, 1) as THREE.Material;
    assert.equal(slot(mesh, 1), mine);
    assert.notEqual(slot(other, 1), mine);
    assert.equal(
      compileMaterialShaderSource(mine).uniforms["automovieBendGusts"],
      bend.uniforms.automovieBendGusts,
    );
    for (const made of created) made.dispose();
    leaves.dispose();
  });

  it("leaves a mesh in still air exactly as it was", () => {
    const original = new THREE.MeshStandardMaterial();
    const mesh = blades(original);
    const leaves = AutoMovieRenderWindBend.prepare({
      wind: { mean: { x: 0, y: 0, z: 0 }, gusts: GUSTY.gusts! },
      plates: [{ mesh, beam: BEAM }],
    });
    leaves.apply(3);
    assert.equal(mesh.material, original);
    assert.equal(original.onBeforeCompile, THREE.Material.prototype.onBeforeCompile);
    assert.equal(mesh.customDepthMaterial, undefined);
    assert.equal(mesh.geometry.getAttribute("automovieBendBase"), undefined);
    assert.equal(readVertexDeformations(mesh).length, 0);
  });

  it("keeps leaves that cannot turn still, names why, and turns the others", () => {
    const [bare, flat, good] = [0, 1, 2].map(() => blades(new THREE.MeshStandardMaterial()));
    bare!.geometry.deleteAttribute("uv");
    (flat!.geometry.getAttribute("uv") as THREE.BufferAttribute).array.fill(0.5);
    const all: readonly THREE.Mesh[] = [bare!, flat!, good!];
    const materials = all.map(({ material }) => material);
    const leaves = AutoMovieRenderWindBend.prepare({ wind: GUSTY, plates: all.map((mesh) => ({ mesh, beam: BEAM })) });
    leaves.apply(1);
    assert.deepEqual(all.map((mesh) => readVertexDeformations(mesh).length), [0, 0, 1]);
    assert.deepEqual(all.map((mesh) => readDrawFaults(mesh).map(({ code }) => code)), [["wind-bend-still"], ["wind-bend-still"], []]);
    assert.match(readDrawFaults(bare!)[0]!.message, /no texture coordinates/);
    leaves.dispose();
    assert.deepEqual(all.map(({ material }) => material), materials);
  });

  it("turns the leaves of a skin and of a shape after another function, with their own shadows", () => {
    const rigid: THREE.Mesh = blades(new THREE.MeshStandardMaterial());
    const count: number = rigid.geometry.getAttribute("position").count;
    rigid.geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Uint16Array(4 * count), 4));
    rigid.geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(new Float32Array(4 * count).map((_, i) => i % 4 ? 0 : 1), 4));
    rigid.geometry.morphAttributes.position = [rigid.geometry.getAttribute("position") as THREE.BufferAttribute];
    const mesh: THREE.SkinnedMesh = new THREE.SkinnedMesh(rigid.geometry, rigid.material);
    mesh.bind(new THREE.Skeleton([new THREE.Bone()]));
    const other: IPlacedDeformation = createPlacedDeformation({
      key: "lift", uniforms: {}, declarations: "", prepare: "", normal: "", position: "transformed.y += 1.0;", bounded: true,
    });
    bindVertexDeformations(mesh, [other]);
    const shadow: THREE.MeshDepthMaterial = new THREE.MeshDepthMaterial();
    other.install(shadow);
    mesh.customDepthMaterial = shadow;
    const leaves = AutoMovieRenderWindBend.prepare({ wind: GUSTY, plates: [{ mesh, beam: BEAM }] });
    assert.deepEqual(readDrawFaults(mesh), []);
    assert.deepEqual([readVertexDeformations(mesh).length, readVertexDeformations(mesh)[1], mesh.frustumCulled], [2, other, false]);
    assert.deepEqual(readMaterialShaderPatches(mesh.customDepthMaterial!).map(({ key }) => key), ["lift", "automovie-wind-bend-16"]);
    leaves.dispose();
    assert.deepEqual([readVertexDeformations(mesh), mesh.customDepthMaterial, mesh.frustumCulled], [[other], shadow, true]);
  });

  it("bounds every turned vertex over a minute of the strongest gusts", () => {
    const wind: IAutoMovieWind = {
      mean: { x: 14, y: 0, z: 6 },
      gusts: { intensity: 0.5, length: 2, seed: "storm" },
      shear: { height: 1, exponent: 0.3 },
    };
    const { mesh, leaves } = prepare(wind);
    const bend: IWindBend = bendOf(mesh);
    const box: THREE.Box3 = mesh.geometry.boundingBox!.clone();
    const sphere: THREE.Sphere = mesh.geometry.boundingSphere!.clone();
    const position = mesh.geometry.getAttribute("position");
    let moved: number = 0;
    // The gusts of 2 m pass at 15 m/s, so looks 2.5 s apart meet different ones.
    for (let t: number = 0; t < 60; t += 2.5) {
      leaves.apply(t);
      for (const blade of [0, 1]) {
        const { base, tip } = ends(mesh, blade);
        for (let i: number = blade * 6; i < blade * 6 + 6; ++i) {
          const rest = new THREE.Vector3().fromBufferAttribute(position, i);
          const { point } = turnWindPoint(bend, mesh.matrixWorld, base, tip, rest);
          moved = Math.max(moved, point.distanceTo(rest));
          assert.ok(box.containsPoint(point) && sphere.containsPoint(point));
        }
      }
    }
    assert.ok(moved > 0.01);
    leaves.dispose();
    assert.ok(mesh.geometry.boundingBox!.max.y < box.max.y);
  });

  it("reports turned leaves within their bounds and gives everything back", () => {
    const original = new THREE.MeshStandardMaterial();
    const { mesh, leaves } = prepare(GUSTY, original);
    const scene = new THREE.Scene().add(mesh);
    const camera = new THREE.PerspectiveCamera();
    const snapshot = (admit: (box: THREE.Box3) => boolean) =>
      snapshotInspectionSurfaces({
        scene,
        camera,
        admit,
        opaqueOnly: false,
        query: { type: "budget", triangleBudget: 1000 },
      });
    const near = snapshot(() => true);
    assert.ok(near.success);
    assert.deepEqual(near.value.surfaces, []);
    assert.equal(near.value.skipped.length, 1);
    const far = snapshot(() => false);
    assert.ok(far.success);
    assert.deepEqual(far.value.skipped, []);

    leaves.dispose();
    leaves.dispose();
    assert.equal(mesh.material, original);
    assert.equal(mesh.customDepthMaterial, undefined);
    assert.equal(mesh.geometry.getAttribute("automovieBendTip"), undefined);
    assert.equal(readVertexDeformations(mesh).length, 0);
  });
});

/** The live cells of the one deformation bound to the leaves. */
function bendOf(mesh: THREE.Mesh): IWindBend {
  const [deformation] = readVertexDeformations(mesh) as (IVertexDeformation & IWindBend)[];
  return deformation!;
}

/** A leaf: 4 cm of stem bearing 30 cm² of blade. */
const BEAM: AutoMoviePhysicsWind.IBeam = {
  length: 0.04,
  radius: 0.0012,
  tip: 0.0008,
  stiffness: 2e8,
  density: 900,
  area: 0.003,
  damping: 0.3,
};

const GUSTY: IAutoMovieWind = {
  mean: { x: 4, y: 0, z: 3 },
  gusts: { intensity: 0.3, length: 3, seed: "crown" },
  shear: { height: 2, exponent: 0.2 },
};

/**
 * Two blades of two rows, a midrib between two edges, each row's `v` its share
 * of the length: one up from (0, 1, 0), one leaning from (2, 1.5, 1).
 */
function blades(material: THREE.Material): THREE.Mesh {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const [base, along] of [
    [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.1, 0)],
    [new THREE.Vector3(2, 1.5, 1), new THREE.Vector3(0.06, 0.06, 0.05)],
  ] as const) {
    const first: number = positions.length / 3;
    for (const v of [0, 1])
      for (const u of [0, 0.5, 1]) {
        const point = base
          .clone()
          .addScaledVector(along, v)
          .add(new THREE.Vector3((u - 0.5) * 0.04, 0, 0));
        positions.push(point.x, point.y, point.z);
        uvs.push(u, v);
      }
    for (const [a, b, c] of [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]])
      indices.push(first + a!, first + b!, first + c!);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "leaves";
  mesh.position.set(0.5, 0.2, -0.3);
  mesh.rotation.set(0.2, 0.7, 0);
  mesh.scale.setScalar(1.5);
  mesh.updateMatrixWorld();
  return mesh;
}

function prepare(
  wind: IAutoMovieWind,
  material: THREE.Material = new THREE.MeshStandardMaterial(),
) {
  const mesh = blades(material);
  const leaves = AutoMovieRenderWindBend.prepare({ wind, plates: [{ mesh, beam: BEAM }] });
  return { mesh, leaves };
}

/** A blade's base and tip, read back from the attributes it was given. */
function ends(mesh: THREE.Mesh, blade: number): { base: THREE.Vector3; tip: THREE.Vector3 } {
  const vertex: number = blade * 6;
  return {
    base: new THREE.Vector3().fromBufferAttribute(
      mesh.geometry.getAttribute("automovieBendBase") as THREE.BufferAttribute,
      vertex,
    ),
    tip: new THREE.Vector3().fromBufferAttribute(
      mesh.geometry.getAttribute("automovieBendTip") as THREE.BufferAttribute,
      vertex,
    ),
  };
}
