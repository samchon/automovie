import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { flattenRigidParts } from "./flattenRigidParts";

test("draws each placement of a nested instance draw", (): void => {
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const batch: THREE.InstancedMesh = new THREE.InstancedMesh(geometry, material, 2);
  batch.setMatrixAt(1, new THREE.Matrix4().makeTranslation(4, 0, 0));
  const result: ReturnType<typeof flattenRigidParts> =
    flattenRigidParts([batch], "nested");
  try {
    assert.ok(result.success);
    assert.deepEqual(result.value.materials, [material, material]);
    result.value.geometry.computeBoundingBox();
    assert.deepEqual(result.value.geometry.boundingBox!.min.toArray(), [-0.5, -0.5, -0.5]);
    assert.deepEqual(result.value.geometry.boundingBox!.max.toArray(), [4.5, 0.5, 0.5]);
    assert.ok(Array.from(result.value.geometry.getAttribute("automoviePart").array).every((part) => part === 0));
  } finally {
    result.value?.geometry.dispose();
    geometry.dispose();
    material.dispose();
    batch.dispose();
  }
});

test("draws each placement of a nested multi-draw batch beside its neighbour", (): void => {
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const batch: THREE.BatchedMesh = new THREE.BatchedMesh(2, 24, 36, material);
  try {
    const id: number = batch.addGeometry(geometry);
    batch.addInstance(id);
    batch.setMatrixAt(batch.addInstance(id), new THREE.Matrix4().makeTranslation(4, 0, 0));
    const result: ReturnType<typeof flattenRigidParts> =
      flattenRigidParts([batch, new THREE.Mesh(geometry, material)], "nested");
    assert.ok(result.success);
    assert.deepEqual(result.value.materials, [material, material, material]);
    // The neighbour keeps its place among the parts, by which a cycle moves it.
    assert.deepEqual([0, 24, 48].map((vertex) => result.value.geometry.getAttribute("automoviePart").getX(vertex)), [0, 0, 1]);
    result.value.geometry.computeBoundingBox();
    assert.deepEqual(result.value.geometry.boundingBox!.max.toArray(), [4.5, 0.5, 0.5]);
    result.value.geometry.dispose();
    batch.setVisibleAt(0, false).setVisibleAt(1, false);
    const none: ReturnType<typeof flattenRigidParts> = flattenRigidParts([batch], "nested");
    assert.equal(none.value, null);
    assert.ok(!none.success);
    assert.deepEqual(none.errors.map(({ path }) => path), ["$input.parts[0].geometry"]);
  } finally {
    batch.dispose();
    geometry.dispose();
    material.dispose();
  }
});

test("unbound and aliased part tables never gain identity from mesh names", (): void => {
  const mesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial> =
    new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  mesh.name = "claimed";
  try {
    for (const names of [[], ["claimed", "alias"], ["source"]]) {
      const bindings: Map<string, THREE.Object3D> = new Map(
        names.map((name: string): [string, THREE.Object3D] => [name, mesh]),
      );
      const result: ReturnType<typeof flattenRigidParts> =
        flattenRigidParts([mesh], "borrowed", "$input.parts", bindings);
      assert.ok(result.success);
      try {
        assert.deepEqual(result.value.parts?.ranges, names.length === 1
          ? [{ id: "source", start: 0, end: 36 }]
          : undefined);
      } finally {
        result.value.geometry.dispose();
      }
    }
  } finally {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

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

  const prepared: ReturnType<typeof flattenRigidParts> = flattenRigidParts(parts, "rigid pack");
  assert.ok(prepared.success);
  const { geometry, materials }: typeof prepared.value = prepared.value;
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

test("bakes mirrored parts with the front faces, normals, tangents and picks of their unflattened meshes", () => {
  const positions: readonly number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0];
  const normals: readonly number[] = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1];
  const tangents: readonly number[] = [1, 0, 0, 1, 1, 0, 0, -1, 1, 0, 0, 1, 1, 0, 0, -1];
  const order: readonly number[] = [0, 1, 2, 2, 1, 3];
  function quad(indexed: boolean): THREE.BufferGeometry {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const vertices: readonly number[] = indexed ? [0, 1, 2, 3] : order;
    const pick = (values: readonly number[], size: number): Float32Array =>
      new Float32Array(vertices.flatMap((vertex: number): number[] => values.slice(vertex * size, vertex * size + size)));
    geometry.setAttribute("position", new THREE.BufferAttribute(pick(positions, 3), 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(pick(normals, 3), 3));
    geometry.setAttribute("tangent", new THREE.BufferAttribute(pick(tangents, 4), 4));
    if (indexed) geometry.setIndex([...order]);
    return geometry;
  }
  const matrix: THREE.Matrix4 = new THREE.Matrix4().compose(
    new THREE.Vector3(3, -1, 2),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, -0.7, 0.2)),
    new THREE.Vector3(-1, 2, 0.5),
  );
  assert.ok(matrix.determinant() < 0);
  const normalMatrix: THREE.Matrix3 = new THREE.Matrix3().getNormalMatrix(matrix);
  for (const indexed of [true, false]) {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const upright: THREE.Mesh = new THREE.Mesh(quad(indexed), material);
    const mirrored: THREE.Mesh = new THREE.Mesh(quad(indexed), material);
    mirrored.applyMatrix4(matrix);
    mirrored.updateMatrixWorld();
    const source: Float32Array = (mirrored.geometry.getAttribute("position").array as Float32Array).slice();
    const sourceIndex: readonly number[] | null = mirrored.geometry.index === null ? null : [...mirrored.geometry.index.array];
    const prepared: ReturnType<typeof flattenRigidParts> = flattenRigidParts([upright, mirrored], "mirror pack");
    assert.ok(prepared.success);
    const geometry: THREE.BufferGeometry = prepared.value.geometry;
    assert.deepEqual(geometry.groups, [
      { start: 0, count: 6, materialIndex: 0 },
      { start: 6, count: 6, materialIndex: 1 },
    ]);
    const position: THREE.BufferAttribute = geometry.getAttribute("position") as THREE.BufferAttribute;
    const normal: THREE.BufferAttribute = geometry.getAttribute("normal") as THREE.BufferAttribute;
    const tangent: THREE.BufferAttribute = geometry.getAttribute("tangent") as THREE.BufferAttribute;
    const vertexAt = (corner: number): number => geometry.index === null ? corner : geometry.index.getX(corner);
    for (const [part, world] of [[0, new THREE.Matrix4()], [1, matrix]] as const) {
      // three's front side for the unflattened part is its local +Z face carried by the normal matrix.
      const front: THREE.Vector3 = new THREE.Vector3(0, 0, 1).applyMatrix3(new THREE.Matrix3().getNormalMatrix(world));
      for (let corner: number = part * 6; corner < part * 6 + 6; corner += 3) {
        const [a, b, c] = [0, 1, 2].map((offset: number): THREE.Vector3 =>
          new THREE.Vector3().fromBufferAttribute(position, vertexAt(corner + offset)));
        const facing: THREE.Vector3 = new THREE.Vector3().subVectors(b!, a!).cross(new THREE.Vector3().subVectors(c!, a!));
        assert.ok(facing.dot(front) > 0, `${indexed ? "indexed" : "non-indexed"} part ${part} keeps its front face`);
      }
    }
    for (let corner: number = 6; corner < 12; ++corner) {
      const vertex: number = vertexAt(corner);
      const local: THREE.Vector3 = new THREE.Vector3().fromBufferAttribute(position, vertex).applyMatrix4(matrix.clone().invert());
      const id: number = positions.findIndex((_: number, at: number): boolean =>
        at % 3 === 0 && new THREE.Vector3(positions[at], positions[at + 1], positions[at + 2]).distanceTo(local) < 1e-5) / 3;
      assert.ok(id >= 0);
      const expectedNormal: THREE.Vector3 = new THREE.Vector3(...normals.slice(id * 3, id * 3 + 3) as [number, number, number])
        .applyMatrix3(normalMatrix).normalize();
      assert.ok(new THREE.Vector3().fromBufferAttribute(normal, vertex).distanceTo(expectedNormal) < 1e-5);
      const expectedTangent: THREE.Vector3 = new THREE.Vector3(...tangents.slice(id * 4, id * 4 + 3) as [number, number, number])
        .transformDirection(matrix);
      assert.ok(new THREE.Vector3(tangent.getX(vertex), tangent.getY(vertex), tangent.getZ(vertex)).distanceTo(expectedTangent) < 1e-5);
      assert.equal(tangent.getW(vertex), tangents[id * 4 + 3]);
    }
    // Front-side picking through the baked instance matches the unflattened mirrored mesh.
    const instanced: THREE.InstancedMesh = new THREE.InstancedMesh(geometry, [material, material], 1);
    instanced.setMatrixAt(0, new THREE.Matrix4());
    instanced.updateMatrixWorld();
    const target: THREE.Vector3 = new THREE.Vector3(0.25, 0.25, 0).applyMatrix4(matrix);
    for (const side of [1, -1]) {
      const origin: THREE.Vector3 = target.clone().addScaledVector(new THREE.Vector3(0, 0, 1).applyMatrix3(normalMatrix).normalize(), side * 4);
      const raycaster: THREE.Raycaster = new THREE.Raycaster(origin, target.clone().sub(origin).normalize());
      const direct: THREE.Intersection[] = raycaster.intersectObject(mirrored);
      const baked: THREE.Intersection[] = raycaster.intersectObject(instanced).filter((hit: THREE.Intersection): boolean => hit.face!.materialIndex === 1);
      assert.equal(direct.length, side === 1 ? 1 : 0);
      assert.equal(baked.length, direct.length);
      if (direct.length === 1) assert.ok(baked[0]!.point.distanceTo(direct[0]!.point) < 1e-5);
    }
    assert.deepEqual(mirrored.geometry.getAttribute("position").array, source);
    assert.deepEqual(mirrored.geometry.index === null ? null : [...mirrored.geometry.index.array], sourceIndex);
    for (const name of ["position", "normal", "tangent"])
      for (const part of [upright, mirrored])
        assert.notEqual(geometry.getAttribute(name).array.buffer, part.geometry.getAttribute(name).array.buffer);
    instanced.dispose();
    geometry.dispose();
    upright.geometry.dispose();
    mirrored.geometry.dispose();
    material.dispose();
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
  const prepared: ReturnType<typeof flattenRigidParts> = flattenRigidParts(
    [rgbaMesh, bareMesh],
    "rgba pack",
  );
  assert.ok(prepared.success);
  const packed: typeof prepared.value = prepared.value;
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

  // Drawn with its skin, or in the shape of its targets. Left out: groups that draw nothing.
  const skinned: THREE.SkinnedMesh = new THREE.SkinnedMesh(
    bareGeo,
    new THREE.MeshBasicMaterial(),
  );
  skinned.bind(new THREE.Skeleton([new THREE.Bone()]));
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
  const multiMesh: THREE.Mesh = new THREE.Mesh(bareGeo, [
    new THREE.MeshBasicMaterial(),
    new THREE.MeshBasicMaterial(),
  ]);
  const refused: ReturnType<typeof flattenRigidParts> =
    flattenRigidParts([skinned, morphMesh, multiMesh], "refuse");
  assert.ok(!refused.success);
  assert.equal(refused.value?.geometry.groups.length, 2);
  assert.deepEqual(refused.value.materials, [skinned.material, morphMesh.material]);
  refused.value.geometry.dispose();
  assert.deepEqual(refused.errors.map((error) => error.path), [
    "$input.parts[2].material",
  ]);
  assert.match(refused.errors[0]!.reason, /multi-material source mesh/u);
  const empty: ReturnType<typeof flattenRigidParts> = flattenRigidParts([], "refuse");
  assert.equal(empty.success, false);
  assert.equal(empty.value, null);
  assert.match(empty.errors[0]!.reason, /cannot be flattened/u);

  // Each material of a mesh with groups draws its own corners.
  bareGeo.addGroup(0, 3, 1);
  const grouped: ReturnType<typeof flattenRigidParts> = flattenRigidParts([multiMesh], "groups");
  assert.ok(grouped.success);
  assert.deepEqual(grouped.value.materials, [(multiMesh.material as THREE.Material[])[1]]);
  grouped.value.geometry.dispose();
  bareGeo.clearGroups();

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

test("decodes quantized positions and normals before baking their dequantizing world matrix", () => {
  const source: Int16Array = new Int16Array([0, 0, 0, 32767, 0, 0, 0, 32767, 0]);
  const quantized: THREE.BufferGeometry = new THREE.BufferGeometry();
  quantized.setAttribute("position", new THREE.BufferAttribute(source, 3, true));
  quantized.setAttribute(
    "normal",
    new THREE.BufferAttribute(new Int8Array([0, 0, 127, 0, 0, 127, 0, 0, 127]), 3, true),
  );
  const plain: THREE.BufferGeometry = new THREE.BufferGeometry();
  plain.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3),
  );
  plain.setAttribute(
    "normal",
    new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3),
  );
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const dequantized: THREE.Mesh = new THREE.Mesh(quantized, material);
  dequantized.scale.setScalar(4);
  dequantized.position.set(10, 0, 0);
  dequantized.updateMatrixWorld();
  const reference: THREE.Mesh = new THREE.Mesh(plain, material);
  reference.updateMatrixWorld();

  const flattened: ReturnType<typeof flattenRigidParts> = flattenRigidParts(
    [dequantized, reference],
    "Quantized model",
  );

  assert.ok(flattened.success);
  const position: THREE.BufferAttribute = flattened.value.geometry.getAttribute(
    "position",
  ) as THREE.BufferAttribute;
  assert.ok(position.array instanceof Float32Array);
  assert.equal(position.normalized, false);
  assert.deepEqual(
    Array.from(position.array).slice(0, 9),
    [10, 0, 0, 14, 0, 0, 10, 4, 0],
  );
  assert.deepEqual(
    Array.from(flattened.value.geometry.getAttribute("normal").array).slice(0, 3),
    [0, 0, 1],
  );
  assert.deepEqual(Array.from(source), [0, 0, 0, 32767, 0, 0, 0, 32767, 0]);
  flattened.value.geometry.dispose();
  quantized.dispose();
  plain.dispose();
  material.dispose();
});

test("merges only each part's drawn triangles, rewinding a mirrored range from its own start", () => {
  // Vertex 0 lies outside every draw range; vertices 1..6 are two +Z-facing
  // triangles and vertex 7 completes no triangle.
  const local: readonly number[] = [9, 9, 9, 0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 0, 3, 0, 0, 2, 1, 0, 5, 5, 5];
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const mirror: THREE.Matrix4 = new THREE.Matrix4().makeScale(-1, 1, 1).setPosition(4, 0, 0);
  for (const indexed of [false, true]) {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(local), 3));
    if (indexed) geometry.setIndex([0, 0, 0, 1, 2, 3, 4, 5, 6, 7]);
    geometry.setDrawRange(indexed ? 3 : 1, 7);
    const upright: THREE.Mesh = new THREE.Mesh(geometry, material);
    upright.updateMatrixWorld();
    const mirrored: THREE.Mesh = new THREE.Mesh(geometry, material);
    mirrored.applyMatrix4(mirror);
    mirrored.updateMatrixWorld();
    const label: string = indexed ? "indexed" : "non-indexed";

    const prepared: ReturnType<typeof flattenRigidParts> = flattenRigidParts([upright, mirrored], "ranged pack");
    assert.ok(prepared.success, label);
    const merged: THREE.BufferGeometry = prepared.value.geometry;
    assert.deepEqual(merged.groups, [
      { start: 0, count: 6, materialIndex: 0 },
      { start: 6, count: 6, materialIndex: 1 },
    ], label);
    assert.deepEqual(merged.drawRange, { start: 0, count: Infinity }, label);
    const position: THREE.BufferAttribute = merged.getAttribute("position") as THREE.BufferAttribute;
    const corner = (at: number): THREE.Vector3 =>
      new THREE.Vector3().fromBufferAttribute(position, merged.index === null ? at : merged.index.getX(at));
    for (let at: number = 0; at < 12; at += 3) {
      const [a, b, c] = [corner(at), corner(at + 1), corner(at + 2)];
      // Both the unflattened upright and mirrored parts show their front to +Z.
      assert.ok(b.clone().sub(a).cross(c.clone().sub(a)).z > 0, `${label} triangle ${at / 3} faces +Z`);
      for (const point of [a, b, c]) assert.equal(point.z, 0, `${label} keeps no undrawn vertex`);
    }
    for (const [part, mesh] of [[0, upright], [1, mirrored]] as const) {
      const xs: number[] = [0, 1, 2, 3, 4, 5].map((at: number): number => corner(part * 6 + at).x).sort((p: number, q: number): number => p - q);
      const expected: number[] = [0, 1, 0, 2, 3, 2].map((x: number): number => mesh === upright ? x : 4 - x).sort((p: number, q: number): number => p - q);
      assert.deepEqual(xs, expected, `${label} part ${part}`);
    }
    // Picking through the baked instance sees only the drawn triangles, as the meshes do.
    const instanced: THREE.InstancedMesh = new THREE.InstancedMesh(merged, [material, material], 1);
    instanced.setMatrixAt(0, new THREE.Matrix4());
    instanced.updateMatrixWorld();
    // Three.js Mesh raycasting reads past a range ending inside a triangle, so
    // the comparison meshes draw only the range's complete triangles.
    const complete: THREE.BufferGeometry = geometry.clone();
    complete.setDrawRange(indexed ? 3 : 1, 6);
    const completeUpright: THREE.Mesh = new THREE.Mesh(complete, material);
    completeUpright.updateMatrixWorld();
    const completeMirrored: THREE.Mesh = new THREE.Mesh(complete, material);
    completeMirrored.applyMatrix4(mirror);
    completeMirrored.updateMatrixWorld();
    // Upright triangles span x 0..1 and 2..3; mirrored ones span x 3..4 and 1..2.
    for (const [x, y, part] of [[0.25, 0.25, 0], [2.25, 0.25, 0], [3.75, 0.25, 1], [1.75, 0.25, 1], [9, 9, null], [-1, 5, null]] as const) {
      const at: string = `${label} pick at ${x},${y}`;
      const raycaster: THREE.Raycaster = new THREE.Raycaster(new THREE.Vector3(x, y, 5), new THREE.Vector3(0, 0, -1));
      const hits: THREE.Intersection[] = raycaster.intersectObject(instanced);
      const control: THREE.Intersection[] = raycaster.intersectObjects([completeUpright, completeMirrored]);
      assert.equal(hits.length, part === null ? 0 : 1, at);
      assert.equal(control.length, hits.length, `${at} matches complete-range meshes`);
      if (part === null) continue;
      const [hit] = hits as [THREE.Intersection];
      assert.equal(hit.distance, 5, at);
      assert.deepEqual(hit.point.toArray(), [x, y, 0], at);
      assert.equal(hit.face!.materialIndex, part, at);
      assert.equal(hit.instanceId, 0, at);
      assert.equal(control[0]!.object, part === 0 ? completeUpright : completeMirrored, at);
      assert.equal(control[0]!.distance, 5, at);
      assert.deepEqual(control[0]!.point.toArray(), [x, y, 0], at);
    }
    complete.dispose();
    assert.deepEqual(geometry.drawRange, { start: indexed ? 3 : 1, count: 7 }, label);
    assert.equal(geometry.getAttribute("position").count, 8, label);
    assert.deepEqual(Array.from(geometry.getAttribute("position").array), local, label);
    instanced.dispose();
    merged.dispose();
    geometry.dispose();
  }
  material.dispose();
});

test("merges an empty draw range as an empty part group", () => {
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const meshes: THREE.Mesh[] = [3, 0].map((drawn: number): THREE.Mesh => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
    geometry.setDrawRange(0, drawn);
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
    mesh.updateMatrixWorld();
    return mesh;
  });
  const prepared: ReturnType<typeof flattenRigidParts> = flattenRigidParts(meshes, "empty range pack");
  assert.ok(prepared.success);
  assert.equal(prepared.value.geometry.getAttribute("position").count, 3);
  assert.deepEqual(prepared.value.geometry.groups, [
    { start: 0, count: 3, materialIndex: 0 },
    { start: 3, count: 0, materialIndex: 1 },
  ]);
  assert.deepEqual(Array.from(prepared.value.geometry.getAttribute("automoviePart").array), [0, 0, 0]);
  prepared.value.geometry.dispose();
  for (const mesh of meshes) mesh.geometry.dispose();
  material.dispose();
});

test("decodes quantized-only parts before baking their world offsets", () => {
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const meshes: THREE.Mesh[] = [[10, 0, 0], [0, -3, 2]].map(([x, y, z]: number[]): THREE.Mesh => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Int16Array([0, 0, 0, 32767, 0, 0, 0, -32767, 0]), 3, true));
    geometry.setAttribute("normal", new THREE.BufferAttribute(new Int8Array([0, 0, 127, 0, 0, 127, 0, 0, 127]), 3, true));
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(2);
    mesh.position.set(x!, y!, z!);
    mesh.updateMatrixWorld();
    return mesh;
  });
  const prepared: ReturnType<typeof flattenRigidParts> = flattenRigidParts(meshes, "Quantized-only model");
  assert.ok(prepared.success);
  const position: THREE.BufferAttribute = prepared.value.geometry.getAttribute("position") as THREE.BufferAttribute;
  assert.ok(position.array instanceof Float32Array);
  assert.equal(position.normalized, false);
  assert.deepEqual(Array.from(position.array, (value: number): number => value + 0),
    [10, 0, 0, 12, 0, 0, 10, -2, 0, 0, -3, 2, 2, -3, 2, 0, -5, 2]);
  assert.deepEqual(Array.from(prepared.value.geometry.getAttribute("normal").array, (value: number): number => value + 0),
    [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
  for (const mesh of meshes)
    assert.deepEqual(Array.from(mesh.geometry.getAttribute("position").array), [0, 0, 0, 32767, 0, 0, 0, -32767, 0]);
  prepared.value.geometry.dispose();
  for (const mesh of meshes) mesh.geometry.dispose();
  material.dispose();
});

test("decodes half-float positions, tangents and colours before baking a world offset", () => {
  const half = (values: readonly number[]): number[] =>
    values.map((value: number): number => THREE.DataUtils.toHalfFloat(value));
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float16BufferAttribute(half([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  geometry.setAttribute("normal", new THREE.Float16BufferAttribute(half([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  geometry.setAttribute("tangent", new THREE.Float16BufferAttribute(half([1, 0, 0, -1, 1, 0, 0, 1, 1, 0, 0, -1]), 4));
  geometry.setAttribute("color", new THREE.Float16BufferAttribute(half([0.5, 0.25, 1, 1, 0, 0, 0, 1, 0]), 3));
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(5, 6, 7);
  mesh.updateMatrixWorld();

  const prepared: ReturnType<typeof flattenRigidParts> = flattenRigidParts([mesh], "Half-float model");
  assert.ok(prepared.success);
  const merged: THREE.BufferGeometry = prepared.value.geometry;
  assert.deepEqual(Array.from(merged.getAttribute("position").array), [5, 6, 7, 6, 6, 7, 5, 7, 7]);
  assert.deepEqual(Array.from(merged.getAttribute("normal").array), [0, 0, 1, 0, 0, 1, 0, 0, 1]);
  assert.deepEqual(Array.from(merged.getAttribute("tangent").array, (value: number): number => value + 0),
    [1, 0, 0, -1, 1, 0, 0, 1, 1, 0, 0, -1]);
  assert.deepEqual(Array.from(merged.getAttribute("color").array), [0.5, 0.25, 1, 1, 0, 0, 0, 1, 0]);
  assert.ok(geometry.getAttribute("position") instanceof THREE.Float16BufferAttribute);
  merged.dispose();
  geometry.dispose();
  material.dispose();
});
