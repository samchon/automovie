import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMaterial, IAutoMovieRenderSoftPropFrame, IAutoMovieSoftBodySurface } from "@automovie/interface";
import * as THREE from "three";
import { nclose } from "@automovie/config";

import { AutoMovieRenderSceneLayout } from "../../index";

import { readBoundCollisionCapsules } from "../collision-inspection/readBoundCollisionCapsules";
import type { IAutoMovieRenderSceneSoftProps } from "../../scene/assembly/IAutoMovieRenderSceneSoftProps";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildSceneSoftProps } from "./buildSceneSoftProps";

const sheet: IAutoMovieSoftBodySurface = {
  domain: "sheet",
  step: 1,
  mesh: {
    positions: [0, 0, 0, 1, 0, 0, 0, 0, 1],
    normals: [0, 1, 0, 0, 1, 0, 0, 1, 0],
    uvs: [0, 0, 1, 0, 0, 1],
    indices: [0, 2, 1],
    skin: null,
  },
  bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0, z: 1 } },
};

function rope(positions: number[]): IAutoMovieSoftBodySurface {
  return { domain: "rope", step: 1, bounds: null, mesh: { positions, normals: null, uvs: null, indices: null, skin: null } };
}

function frame(subject: string, surface: IAutoMovieSoftBodySurface, radius?: number): IAutoMovieRenderSoftPropFrame {
  return { subject, surface, status: "solved", ...(radius === undefined ? {} : { shape: { type: "line" as const, radius } }) };
}

const INDIGO: IAutoMovieMaterial = {
  id: "indigo", name: null, baseColor: { r: 0.05, g: 0.1, b: 0.24, a: 1, hex: null }, roughness: 0.6, metallic: 0.2,
  emissive: null, opacity: 1, baseColorTexture: null, doubleSided: true, sheen: { color: { r: 1, g: 1, b: 1, a: 1, hex: null }, roughness: 0.4 },
};

describe("buildSceneSoftProps", (): void => {
  test("draws a declared material whole, keeps it while it is declared and returns to the plain cloth", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const props: IAutoMovieRenderSceneSoftProps = AutoMovieRenderSceneLayout.buildSoftProps(scene);
    const plain: IAutoMovieRenderSoftPropFrame = frame("panel", sheet);
    try {
      props.update([plain]);
      const [mesh] = scene.children;
      assert.ok(mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshStandardMaterial);
      const cloth: THREE.Material = mesh.material;
      props.update([{ ...plain, material: INDIGO }]);
      const drawn: unknown = mesh.material;
      assert.ok(drawn instanceof THREE.MeshPhysicalMaterial && drawn !== cloth);
      assert.ok(nclose(drawn.color.b, 0.24, 1e-12));
      assert.ok(nclose(drawn.roughness, 0.6, 1e-12));
      assert.ok(nclose(drawn.metalness, 0.2, 1e-12));
      // Every other property of a material is drawn as well.
      assert.deepEqual([drawn.sheen, drawn.sheenRoughness, drawn.side], [1, 0.4, THREE.DoubleSide]);
      let disposed: number = 0;
      drawn.addEventListener("dispose", (): void => { ++disposed; });
      props.update([{ ...plain, material: INDIGO }]);
      assert.equal(mesh.material, drawn);
      assert.equal(disposed, 0);
      props.update([plain]);
      assert.equal(mesh.material, cloth);
      assert.equal(disposed, 1);
    } finally {
      props.dispose();
    }
  });

  test("mounts each subject once, shadow-participating, and updates it in place", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const props: IAutoMovieRenderSceneSoftProps = AutoMovieRenderSceneLayout.buildSoftProps(scene);
    props.update([frame("cloth", sheet)]);
    const [cloth] = scene.children;
    assert.ok(cloth instanceof THREE.Mesh);
    const drawn = (): number[] => Array.from(cloth.geometry.getAttribute("position").array);
    assert.deepEqual([scene.children.length, cloth.name, cloth.castShadow, cloth.receiveShadow], [1, "soft:cloth", true, true]);
    assert.deepEqual(drawn(), sheet.mesh.positions);
    const raised: number[] = [0, 0.75, 0, 1, 0.75, 0, 0, 0.75, 1];
    props.update([frame("cloth", { ...sheet, step: 2, mesh: { ...sheet.mesh, positions: raised } })]);
    assert.deepEqual(scene.children, [cloth]);
    assert.deepEqual(drawn(), raised);
    assert.deepEqual([cloth.visible, cloth.userData.step, cloth.userData.status], [true, 2, "solved"]);
  });

  test("reads each cord coordinate once per visible update and publishes the same fault until repair", (): void => {
    const costs: number[] = [];
    const refused: number[][] = [];
    for (const n of [8, 16]) {
      const scene = new THREE.Scene();
      const props = AutoMovieRenderSceneLayout.buildSoftProps(scene);
      try {
        const raw = Array.from({ length: n }, (_, i) => [i, 0, 0]).flat();
        let reads = 0;
        const surface = rope(new Proxy(raw, {
          get(target, key, receiver) {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
            return Reflect.get(target, key, receiver);
          },
        }));
        const line = frame("line", surface, 0.1);
        let mounted: THREE.Mesh | undefined;
        for (const broken of [false, false, true, true, false]) {
          raw[0] = broken ? 1e39 : 0;
          reads = 0;
          props.update([line]);
          const mesh = scene.children[0]!;
          assert.ok(mesh instanceof THREE.Mesh);
          mounted ??= mesh;
          assert.equal(mesh, mounted);
          assert.equal(mesh.visible, !broken);
          assert.deepEqual([mesh.userData.domain, mesh.userData.step, mesh.userData.status], ["rope", 1, "solved"]);
          const faults = readDrawFaults(mesh).filter(({ code }) => code === "cord-undrawn");
          if (broken) {
            refused.push([reads, mesh.geometry.getAttribute("position").count]);
            assert.equal(faults.length, 1);
            assert.match(faults[0]!.message, /beyond the range/u);
            assert.equal(readBoundCollisionCapsules(mesh), undefined);
          } else {
            costs.push(reads);
            assert.deepEqual(faults, []);
            assert.deepEqual(readBoundCollisionCapsules(mesh), { radius: 0.1, points: raw });
          }
        }
        props.update([frame("line", rope([0, 0, 0, 0, 0, 0]), 0.1)]);
        assert.ok(mounted);
        assert.equal(mounted.visible, false);
        assert.equal(mounted.geometry.getAttribute("position").count, 2);
        assert.equal(readDrawFaults(mounted).some(({ code }) => code === "cord-undrawn"), false);
        props.update([frame("line", sheet, 0.1)]);
        refused.push([Number(mounted.visible), mounted.geometry.getAttribute("position").count]);
        assert.ok(readDrawFaults(mounted).some(({ code }) => code === "cord-undrawn"));
      } finally {
        props.dispose();
      }
      assert.deepEqual(scene.children, []);
    }
    assert.deepEqual(costs, [24, 24, 24, 48, 48, 48]);
    assert.deepEqual(refused, [[1, 0], [1, 0], [0, 0], [1, 0], [1, 0], [0, 0]]);
  });

  test("draws a cord as a tube and binds the particles it was drawn through for collision", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const props: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(scene);
    props.update([frame("line", rope([0, 0, 0, 1, 0, 0, 2, 0, 0]), 0.1)]);
    const [line] = scene.children;
    assert.ok(line instanceof THREE.Mesh);
    // Three rings of 33 vertices and two ends of 32.
    assert.equal(line.geometry.getAttribute("position").count, 163);
    assert.deepEqual(readBoundCollisionCapsules(line), { radius: 0.1, points: [0, 0, 0, 1, 0, 0, 2, 0, 0] });
    // A frame drawn as a plain surface drops the binding.
    props.update([frame("line", sheet)]);
    assert.equal(readBoundCollisionCapsules(line), undefined);
  });

  test("removes and retires subjects a frame omits", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const props: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(scene);
    props.update([frame("a", sheet), frame("b", sheet)]);
    const [first, second] = scene.children;
    assert.ok(second instanceof THREE.Mesh);
    let retired: boolean = false;
    second.geometry.addEventListener("dispose", (): void => {
      retired = true;
    });
    props.update([frame("a", sheet)]);
    assert.deepEqual(scene.children, [first]);
    assert.equal(retired, true);
  });

  test("draws the first of two surfaces with one name and names the other, while both are there", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const props: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(scene);
    props.update([frame("a", sheet), frame("a", sheet), frame("b", sheet)]);
    assert.deepEqual(scene.children.map(({ name }): string => name), ["soft:a", "soft:b"]);
    assert.deepEqual(readDrawFaults(scene).map(({ code, about }) => [code, about]), [["soft-prop-doubled", "a"]]);
    props.update([frame("a", sheet)]);
    assert.deepEqual(readDrawFaults(scene), []);
    props.dispose();
  });

  test("leaves only the other objects of the scene on dispose and refuses later frames", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const rigid: THREE.Group = new THREE.Group();
    scene.add(rigid);
    const props: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(scene);
    props.update([frame("a", sheet)]);
    assert.equal(scene.children.length, 2);
    props.dispose();
    props.dispose();
    assert.deepEqual(scene.children, [rigid]);
    assert.throws((): void => props.update([]), /closed/u);
  });
});
