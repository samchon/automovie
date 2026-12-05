import * as THREE from "three";

import { assert, test } from "../../../../../test/src/support/unit";
import { flattenRigidParts } from "./flattenRigidParts";

test("rigid packing attaches owned attributes without copying their arrays", () => {
  const retired: THREE.BufferGeometry[] = [];
  class ObservedGeometry extends THREE.BufferGeometry {
    public constructor() {
      super();
      this.addEventListener("dispose", (): void => {
        retired.push(this);
      });
    }
  }

  const positions: readonly number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  function triangle(
    x: number,
  ): THREE.Mesh<ObservedGeometry, THREE.MeshBasicMaterial> {
    const geometry: ObservedGeometry = new ObservedGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(positions), 3),
    );
    const part: THREE.Mesh<ObservedGeometry, THREE.MeshBasicMaterial> =
      new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
    part.position.x = x;
    part.updateMatrixWorld();
    return part;
  }
  const colored: ReturnType<typeof triangle> = triangle(0);
  const bare: ReturnType<typeof triangle> = triangle(2);
  const parts: readonly ReturnType<typeof triangle>[] = [colored, bare];
  const interleaved: Uint8Array = new Uint8Array([
    17, 255, 0, 0, 17, 0, 255, 0, 17, 0, 0, 255,
  ]);
  const rgbAttribute: THREE.InterleavedBufferAttribute =
    new THREE.InterleavedBufferAttribute(
      new THREE.InterleavedBuffer(interleaved, 4),
      3,
      1,
      true,
    );
  colored.geometry.setAttribute("color", rgbAttribute);
  colored.geometry.setAttribute(
    "reliefWeight",
    new THREE.BufferAttribute(new Float32Array([0.25, 0.5, 0.75]), 1),
  );

  const { geometry, materials }: ReturnType<typeof flattenRigidParts> =
    flattenRigidParts(parts, "rigid pack");
  assert.equal(retired.length, 2);
  for (const [index, clone] of retired.entries()) {
    assert.notEqual(clone, parts[index]!.geometry);
    // Float32BufferAttribute copies its input. Inspect the intermediate
    // attributes at disposal because the final merge uses BufferAttribute.
    const names: readonly string[] =
      index === 0
        ? ["automoviePart", "color"]
        : ["automoviePart", "color", "reliefWeight"];
    for (const name of names)
      assert.equal(
        clone.getAttribute(name).constructor,
        THREE.BufferAttribute,
        `part ${index} owns its original ${name} array`,
      );
  }

  assert.deepEqual(
    geometry.getAttribute("automoviePart").array,
    new Float32Array([0, 0, 0, 1, 1, 1]),
  );
  assert.equal(geometry.getAttribute("color").itemSize, 3);
  assert.equal(geometry.getAttribute("color").normalized, false);
  assert.deepEqual(
    geometry.getAttribute("color").array,
    new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]),
  );
  assert.deepEqual(
    geometry.getAttribute("reliefWeight").array,
    new Float32Array([0.25, 0.5, 0.75, 1, 1, 1]),
  );
  assert.deepEqual(
    geometry.getAttribute("position").array,
    new Float32Array([...positions, 2, 0, 0, 3, 0, 0, 2, 1, 0]),
  );
  assert.deepEqual(geometry.groups, [
    { start: 0, count: 3, materialIndex: 0 },
    { start: 3, count: 3, materialIndex: 1 },
  ]);
  for (const [index, part] of parts.entries()) {
    assert.equal(materials[index], part.material);
    assert.deepEqual(
      part.geometry.getAttribute("position").array,
      new Float32Array(positions),
    );
    assert.equal(part.geometry.hasAttribute("automoviePart"), false);
  }
  assert.equal(colored.geometry.getAttribute("color"), rgbAttribute);
  assert.deepEqual(
    interleaved,
    new Uint8Array([17, 255, 0, 0, 17, 0, 255, 0, 17, 0, 0, 255]),
  );
  assert.equal(bare.geometry.hasAttribute("color"), false);
  assert.equal(bare.geometry.hasAttribute("reliefWeight"), false);
});
