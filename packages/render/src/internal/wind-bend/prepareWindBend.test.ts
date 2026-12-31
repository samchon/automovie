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

  it.each([3, 6])("draws the gusts once for %i meshes in one wind", (count) => {
    let draws: number = 0;
    const wind: IAutoMovieWind = {
      ...GUSTY,
      gusts: {
        ...GUSTY.gusts!,
        get seed(): string {
          ++draws;
          return GUSTY.gusts!.seed;
        },
      },
    };
    /** The cells of all meshes, and how often the seed was read for them. */
    const bind = (calls: readonly number[]) => {
      draws = 0;
      const meshes: THREE.Mesh[] = [];
      const handles = calls.map((size) => {
        const own = Array.from({ length: size }, () => blades(new THREE.MeshStandardMaterial()));
        meshes.push(...own);
        return AutoMovieRenderWindBend.prepare({ wind, plates: own.map((mesh) => ({ mesh, beam: BEAM })) });
      });
      const used: number = draws;
      for (const handle of handles) handle.apply(1.5);
      assert.equal(draws, used);
      const cells = meshes.map((mesh) => bendOf(mesh).uniforms.automovieBendGusts.value.map((gust) => gust.toArray()));
      for (const handle of handles) handle.dispose();
      return { used, cells };
    };
    const one: number = bind([1]).used;
    assert.ok(one > 0);
    const together = bind([count]);
    assert.equal(together.used, one);
    // A preparation for each mesh draws the same gusts as often as there are meshes.
    const apart = bind(Array.from({ length: count }, () => 1));
    assert.equal(apart.used, count * one);
    assert.equal(together.cells.length, count);
    assert.deepEqual(together.cells, apart.cells);
    assert.equal(bind([0]).used, 0);
  });

  it("tells each mesh once what could not be read of the wind and turns it by the rest", () => {
    const meshes = [0, 1].map(() => blades(new THREE.MeshStandardMaterial()));
    const plates = meshes.map((mesh) => ({ mesh, beam: BEAM }));
    const { shear: _, ...uniform } = GUSTY;
    // A shear from no height means nothing, so the gusty mean blows alike at every height.
    const partly = AutoMovieRenderWindBend.prepare({ wind: { ...GUSTY, shear: { height: 0, exponent: 0.2 } }, plates });
    for (const mesh of meshes) {
      const faults = readDrawFaults(mesh);
      assert.deepEqual(faults.map(({ code, category }) => [code, category]), [["wind-bend-partial", "warning"]]);
      assert.equal(faults[0]!.message.split("a height above zero").length, 2);
    }
    const cells = meshes.map((mesh) => bendOf(mesh).uniforms.automovieBendGusts.value.map((gust) => gust.toArray()));
    partly.dispose();
    const whole = AutoMovieRenderWindBend.prepare({ wind: uniform, plates });
    for (const [i, mesh] of meshes.entries()) {
      assert.deepEqual(readDrawFaults(mesh), []);
      assert.deepEqual(bendOf(mesh).uniforms.automovieBendGusts.value.map((gust) => gust.toArray()), cells[i]);
    }
    whole.dispose();
  });

  it("tells an assumed drag and a steep bend side by side, and takes both back at the next preparation", () => {
    const mesh = blades(new THREE.MeshStandardMaterial());
    const { drag: _, ...undragged } = BEAM;
    // The slope at the tip is that of one square metre per square second times the square of the speed.
    const { slope } = AutoMoviePhysicsWind.plates(BEAM, GUSTY).value;
    const top: number = new THREE.Box3().setFromObject(mesh).max.y;
    const told = (share: number, beam: AutoMoviePhysicsWind.IBeam, sheared: boolean): readonly (string | undefined)[] => {
      const handle = AutoMovieRenderWindBend.prepare({
        // The stated mean blows at the top of the mesh.
        wind: { mean: { x: Math.sqrt(share / slope), y: 0, z: 0 }, ...(sheared ? { shear: { height: top, exponent: 0.2 } } : {}) },
        plates: [{ mesh, beam }],
      });
      handle.dispose();
      const faults = readDrawFaults(mesh);
      assert.ok(faults.every(({ code, category }) => code === "wind-bend-rough" && category === "warning"));
      return faults.map(({ about }) => about).sort();
    };
    for (const sheared of [false, true]) {
      assert.deepEqual(told(1.01, undragged, sheared), ["beam.drag", "beam.stiffness"]);
      assert.deepEqual(told(0.99, undragged, sheared), ["beam.drag"]);
      assert.deepEqual(told(1.01, BEAM, sheared), ["beam.stiffness"]);
      assert.deepEqual(told(0.99, BEAM, sheared), []);
    }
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

  it("Restore wind bindings on partial installation and keep empty placement bounds finite", () => {
    // 1. At N=8 and 2N=16 plates, fail on the last plate's customDepthMaterial.clone()
    //    AND throw inside one copied material's dispose listener: every plate still
    //    restores original materials, bindings and attributes, and every acquired copy disposes once.
    for (const plateCount of [8, 16]) {
      const plates: { mesh: THREE.Mesh; beam: AutoMoviePhysicsWind.IBeam }[] = [];
      const originals: {
        material: THREE.Material;
        depth: THREE.Material | undefined;
        distance: THREE.Material | undefined;
      }[] = [];
      const copyDisposeCounts: Map<THREE.Material, number> = new Map();
      let madeCount: number = 0;

      for (let i: number = 0; i < plateCount; ++i) {
        const mat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
        const origClone = mat.clone.bind(mat);
        const plateIdx: number = i;
        mat.clone = (): THREE.MeshStandardMaterial => {
          const cloned: THREE.MeshStandardMaterial = origClone();
          ++madeCount;
          copyDisposeCounts.set(cloned, 0);
          cloned.addEventListener("dispose", (): void => {
            copyDisposeCounts.set(cloned, (copyDisposeCounts.get(cloned) ?? 0) + 1);
            // Throw on the first plate's copy disposal to prove unwinding still completes all restorations.
            if (plateIdx === 0) throw new Error("dispose listener failed");
          });
          return cloned;
        };
        const mesh: THREE.Mesh = blades(mat);
        if (i === plateCount - 1) {
          const depth: THREE.MeshDepthMaterial = new THREE.MeshDepthMaterial();
          depth.clone = (): never => {
            throw new Error("depth clone boom");
          };
          mesh.customDepthMaterial = depth;
        }
        originals.push({
          material: mesh.material as THREE.Material,
          depth: mesh.customDepthMaterial,
          distance: mesh.customDistanceMaterial,
        });
        plates.push({ mesh, beam: BEAM });
      }

      assert.throws(() => AutoMovieRenderWindBend.prepare({ wind: GUSTY, plates }));
      assert.ok(madeCount >= plateCount);
      for (const count of copyDisposeCounts.values()) assert.equal(count, 1);
      for (let i: number = 0; i < plateCount; ++i) {
        const mesh: THREE.Mesh = plates[i]!.mesh;
        const orig = originals[i]!;
        assert.strictEqual(mesh.material, orig.material);
        assert.strictEqual(mesh.customDepthMaterial, orig.depth);
        assert.strictEqual(mesh.customDistanceMaterial, orig.distance);
        assert.deepEqual(readVertexDeformations(mesh), []);
        assert.equal(mesh.geometry.getAttribute("automovieBendBase"), undefined);
        assert.equal(mesh.geometry.getAttribute("automovieBendTip"), undefined);
        mesh.geometry.dispose();
        orig.material.dispose();
        orig.depth?.dispose();
      }
    }

    // 2. Zero-count InstancedMesh keeps finite bounds and transitions cleanly to populated.
    const baseMesh: THREE.Mesh = blades(new THREE.MeshStandardMaterial());
    const instanced: THREE.InstancedMesh = new THREE.InstancedMesh(
      baseMesh.geometry,
      baseMesh.material,
      4,
    );
    instanced.count = 0;
    instanced.updateMatrixWorld();
    const emptyHandle = AutoMovieRenderWindBend.prepare({
      wind: GUSTY,
      plates: [{ mesh: instanced, beam: BEAM }],
    });
    try {
      const box = instanced.geometry.boundingBox!;
      const sphere = instanced.geometry.boundingSphere!;
      assert.ok(box.min.x > -Infinity && box.max.x < Infinity);
      assert.ok(box.min.y > -Infinity && box.max.y < Infinity);
      assert.ok(box.min.z > -Infinity && box.max.z < Infinity);
      assert.ok(sphere.radius >= 0 && sphere.radius < Infinity);
      // Populate after prepare and verify computed instance bounds stay finite.
      instanced.count = 1;
      instanced.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 2, 0));
      instanced.computeBoundingBox();
      instanced.computeBoundingSphere();
      assert.ok(instanced.boundingBox!.max.y < Infinity && instanced.boundingSphere!.radius < Infinity);
    } finally {
      emptyHandle.dispose();
      baseMesh.geometry.dispose();
      (baseMesh.material as THREE.Material).dispose();
    }

    // 3. Zero-scale axis keeps bounds finite and disables untrusted frustum culling, restoring on dispose.
    const flatMat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const flatMesh: THREE.Mesh = blades(flatMat);
    flatMesh.scale.set(2, 0, 1);
    flatMesh.updateMatrixWorld();
    const flatHandle = AutoMovieRenderWindBend.prepare({
      wind: GUSTY,
      plates: [{ mesh: flatMesh, beam: BEAM }],
    });
    try {
      assert.equal(flatMesh.frustumCulled, false);
      assert.ok(flatMesh.geometry.boundingSphere!.radius < Infinity);
      assert.ok(flatMesh.geometry.boundingBox!.max.x < Infinity);
    } finally {
      flatHandle.dispose();
      assert.equal(flatMesh.frustumCulled, true);
      flatMesh.geometry.dispose();
      flatMat.dispose();
    }
  });
});

/** The live cells of the one deformation bound to the leaves. */
function bendOf(mesh: THREE.Mesh): IWindBend {
  const [deformation] = readVertexDeformations(mesh) as (IVertexDeformation & IWindBend)[];
  return deformation!;
}

/** A leaf: 4 cm of stem bearing 30 cm² of blade. It states its drag, since an assumed one is told. */
const BEAM: AutoMoviePhysicsWind.IBeam = {
  length: 0.04,
  radius: 0.0012,
  tip: 0.0008,
  stiffness: 2e8,
  density: 900,
  area: 0.003,
  drag: 1,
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
