import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { flattenRigidParts } from "./flattenRigidParts";

test("merges world-rest clones with part indices, filled colour and relief, and retires them", () => {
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
  for (const [index, clone] of retired.entries())
    assert.notEqual(clone, parts[index]!.geometry);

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
  geometry.dispose();
  for (const part of parts) {
    part.geometry.dispose();
    part.material.dispose();
  }
});

test("wraps owned Float32 buffers directly without subclass copies and preserves RGBA, transforms and refusals", () => {
  // #4706 work-count guard: intermediate clones receive plain THREE.BufferAttribute
  // wrapping the newly created Float32Array directly rather than Float32BufferAttribute
  // (which copies the typed array in its constructor before mergeGeometries copies again).
  const attributed: Array<{
    name: string;
    isFloat32Subclass: boolean;
    isFloat32Array: boolean;
  }> = [];
  class ObservedCloneGeometry extends THREE.BufferGeometry {
    public override setAttribute(
      name: string,
      attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
    ): this {
      if (
        name === "automoviePart" ||
        name === "color" ||
        name === "reliefWeight"
      )
        attributed.push({
          name,
          isFloat32Subclass: attribute instanceof THREE.Float32BufferAttribute,
          isFloat32Array:
            attribute instanceof THREE.BufferAttribute &&
            attribute.array instanceof Float32Array,
        });
      return super.setAttribute(name, attribute);
    }

    public override clone(): this {
      const copy: ObservedCloneGeometry = new ObservedCloneGeometry();
      copy.copy(this);
      return copy as this;
    }
  }

  const rgbaGeo: ObservedCloneGeometry = new ObservedCloneGeometry();
  rgbaGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3),
  );
  rgbaGeo.setAttribute(
    "color",
    new THREE.BufferAttribute(
      new Float32Array([0.5, 0.25, 0.75, 0.4, 0, 1, 0, 0.8, 0, 0, 1, 0.6]),
      4,
    ),
  );
  const rgbaMesh: THREE.Mesh<ObservedCloneGeometry, THREE.MeshBasicMaterial> =
    new THREE.Mesh(rgbaGeo, new THREE.MeshBasicMaterial());
  rgbaMesh.rotation.set(0, Math.PI / 2, 0);
  rgbaMesh.position.set(1, 2, 3);
  rgbaMesh.updateMatrixWorld();

  const bareGeo: ObservedCloneGeometry = new ObservedCloneGeometry();
  bareGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0, 1, 0, 0, 0, 1]), 3),
  );
  bareGeo.setAttribute(
    "reliefWeight",
    new THREE.BufferAttribute(new Float32Array([0.2, 0.4, 0.6]), 1),
  );
  const bareMesh: THREE.Mesh<ObservedCloneGeometry, THREE.MeshBasicMaterial> =
    new THREE.Mesh(bareGeo, new THREE.MeshBasicMaterial());
  bareMesh.updateMatrixWorld();

  // Clear observations from fixture setup so only flattenRigidParts writes count.
  attributed.length = 0;
  const packed: ReturnType<typeof flattenRigidParts> = flattenRigidParts(
    [rgbaMesh, bareMesh],
    "rgba pack",
  );
  assert.ok(attributed.length > 0);
  for (const record of attributed) {
    assert.equal(
      record.isFloat32Subclass,
      false,
      `${record.name} must wrap Float32Array directly without Float32BufferAttribute copy`,
    );
    assert.equal(record.isFloat32Array, true, `${record.name} keeps Float32Array storage`);
  }
  assert.equal(packed.geometry.getAttribute("color").itemSize, 4);
  assert.deepEqual(
    packed.geometry.getAttribute("color").array,
    new Float32Array([
      0.5, 0.25, 0.75, 0.4, 0, 1, 0, 0.8, 0, 0, 1, 0.6,
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    ]),
  );
  assert.deepEqual(
    packed.geometry.getAttribute("reliefWeight").array,
    new Float32Array([1, 1, 1, 0.2, 0.4, 0.6]),
  );
  // 90 deg Y rotation maps (1, 0, 0) -> (0, 0, -1), then + (1, 2, 3) -> (1, 2, 2).
  const pos: THREE.BufferAttribute = packed.geometry.getAttribute(
    "position",
  ) as THREE.BufferAttribute;
  assert.ok(Math.abs(pos.getX(1) - 1) < 1e-6);
  assert.ok(Math.abs(pos.getY(1) - 2) < 1e-6);
  assert.ok(Math.abs(pos.getZ(1) - 2) < 1e-6);

  // Refusals: skinned, morph, multi-material, empty.
  const skinned: THREE.SkinnedMesh = new THREE.SkinnedMesh(
    bareGeo,
    new THREE.MeshBasicMaterial(),
  );
  assert.throws(
    (): void => {
      flattenRigidParts([skinned], "refuse");
    },
    /skinned source mesh/u,
  );
  const morphGeo: THREE.BufferGeometry = new THREE.BufferGeometry();
  morphGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3),
  );
  morphGeo.morphAttributes.position = [
    new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3),
  ];
  const morphMesh: THREE.Mesh = new THREE.Mesh(
    morphGeo,
    new THREE.MeshBasicMaterial(),
  );
  assert.throws(
    (): void => {
      flattenRigidParts([morphMesh], "refuse");
    },
    /morph-target source geometry/u,
  );
  const multiMesh: THREE.Mesh = new THREE.Mesh(bareGeo, [
    new THREE.MeshBasicMaterial(),
    new THREE.MeshBasicMaterial(),
  ]);
  assert.throws(
    (): void => {
      flattenRigidParts([multiMesh], "refuse");
    },
    /multi-material source mesh/u,
  );
  assert.throws(
    (): void => {
      flattenRigidParts([], "refuse");
    },
    /cannot be flattened/u,
  );

  packed.geometry.dispose();
  rgbaGeo.dispose();
  bareGeo.dispose();
  morphGeo.dispose();
  rgbaMesh.material.dispose();
  bareMesh.material.dispose();
  (skinned.material as THREE.Material).dispose();
  (morphMesh.material as THREE.Material).dispose();
  for (const m of multiMesh.material as THREE.Material[]) m.dispose();
});
