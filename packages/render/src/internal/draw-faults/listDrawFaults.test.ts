import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import { clearDrawFaults } from "./clearDrawFaults";
import { listDrawFaults } from "./listDrawFaults";
import { readDrawFaults } from "./readDrawFaults";
import { setDrawFault } from "./setDrawFault";

function named<T extends THREE.Object3D>(object: T, name: string): T {
  object.name = name;
  return object;
}

describe("listDrawFaults", (): void => {
  test("names each object, and for a material every object that draws it", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const shared: THREE.Material = new THREE.MeshBasicMaterial();
    const [wall, door] = ["wall", "door"].map((name): THREE.Mesh => named(new THREE.Mesh(undefined, [shared, new THREE.MeshBasicMaterial()]), name));
    const hidden: THREE.Group = named(new THREE.Group(), "hidden");
    hidden.visible = false;
    scene.add(wall!, door!, hidden);
    assert.deepEqual(listDrawFaults(scene), { findings: [], coverage: [] });

    setDrawFault(shared, { code: "texture-missing", about: "brick", message: "no brick" });
    setDrawFault(hidden, { code: "effect-undrawn", message: "no smoke", category: "warning" });
    setDrawFault(scene, { code: "shot-unplaced", message: "one shot" });
    const { findings, coverage } = listDrawFaults(scene);
    assert.deepEqual(findings.map(({ code, paths, category, blocks }) => [code, paths, category, blocks]), [
      ["shot-unplaced", ["scene"], "error", false],
      ["texture-missing", ["door", "wall"], "error", false],
      ["effect-undrawn", ["hidden"], "warning", false],
    ]);
    assert.deepEqual(coverage.map(({ key }) => key), findings.map(({ key }) => key));
    assert.equal(new Set(findings.map(({ key }) => key)).size, 3);

    setDrawFault(door!.geometry, { code: "morph-normals", message: "too many" });
    assert.deepEqual(listDrawFaults(scene).findings.filter(({ code }) => code === "morph-normals").map(({ paths }) => paths), [["door"]]);
  });

  test("keeps one fault for each subject, lets a clone have its own and takes a code back", (): void => {
    const material: THREE.Material = new THREE.MeshBasicMaterial();
    for (const [about, message] of [["a", "old"], ["a", "new"], ["b", "other"]] as const)
      setDrawFault(material, { code: "texture-missing", about, message });
    setDrawFault(material, { code: "texture-reduced", message: "smaller" });
    const clone: THREE.Material = material.clone();
    clearDrawFaults(material, "texture-missing");
    assert.deepEqual(readDrawFaults(material).map(({ message }) => message), ["smaller"]);
    clearDrawFaults(material, "texture-reduced");
    assert.deepEqual(readDrawFaults(material), []);
    assert.deepEqual(readDrawFaults(clone).map(({ message }) => message), ["new", "other", "smaller"]);
  });

  test("clears draw faults in a single record write without re-stringifying kept entries", (): void => {
    let stored: unknown = undefined;
    let writes: number = 0;
    const userData: Record<string, unknown> = {};
    Object.defineProperty(userData, "automovieDrawFaults", {
      configurable: true,
      enumerable: true,
      get: (): unknown => stored,
      set: (value: unknown): void => {
        ++writes;
        stored = value;
      },
    });
    const holder = { userData };
    setDrawFault(holder, { code: "target", message: "remove me" });
    for (let i: number = 0; i < 20; ++i)
      setDrawFault(holder, { code: "kept", about: `item-${i}`, message: `keep ${i}` });

    writes = 0;
    const stringify = vi.spyOn(JSON, "stringify");
    try {
      clearDrawFaults(holder, "absent");
      assert.equal(writes, 0);
      assert.equal(stringify.mock.calls.length, 0);

      clearDrawFaults(holder, "target");
      assert.equal(writes, 1);
      assert.equal(stringify.mock.calls.length, 0);
    } finally {
      stringify.mockRestore();
    }
    assert.equal(readDrawFaults(holder).length, 20);
  });
});
