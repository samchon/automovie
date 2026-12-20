import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieHumanBindBone, IAutoMovieHumanBonePlacement, IAutoMovieMeshTopology } from "@automovie/interface";
import * as THREE from "three";

import { createHumanPolygonFixture } from "../test/human/createHumanPolygonFixture";
import { buildHumanPolygon } from "./buildHumanPolygon";

const fixture: ReturnType<typeof createHumanPolygonFixture> = createHumanPolygonFixture();

/**
 * A node that counts the world passes reaching it: `Object3D.updateWorldMatrix`
 * reads each child's `matrixWorldAutoUpdate` exactly once before descending.
 */
function witness(): [THREE.Object3D, () => number] {
  const node: THREE.Object3D = new THREE.Object3D();
  let reads: number = 0;
  Object.defineProperty(node, "matrixWorldAutoUpdate", {
    get: (): boolean => {
      ++reads;
      return true;
    },
  });
  return [node, (): number => reads];
}

describe("buildHumanPolygon", (): void => {
  test("closes each rigid module including the hinge bevels and the crown", (): void => {
    const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(fixture);
    try {
      for (const [bone, part] of drawing.parts) {
        const geometry: THREE.BufferGeometry = part.geometry;
        const topology: IAutoMovieMeshTopology = AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology({
          positions: Array.from(geometry.getAttribute("position").array),
          indices: geometry.index === null ? null : Array.from(geometry.index.array),
          normals: null,
          uvs: null,
          skin: null,
        });
        assert.equal(topology.degenerate, 0, bone);
        assert.ok(topology.watertight, bone);
        assert.ok(topology.volume > 0, bone);
      }
    } finally {
      drawing.dispose();
    }
  });

  test("draws the posed skeleton as a named surface with hidden diagnostic sections", (): void => {
    const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(fixture);
    try {
      assert.deepEqual(
        [drawing.object.name, drawing.surface.name, drawing.sections.name, drawing.sections.visible],
        ["human.polygon", "human.polygon.surface", "human.polygon.sections", false],
      );
      assert.ok(drawing.parts.has("head") && drawing.parts.has("chest"));
      // Every bone, emitted or not, is a scene node at its placement.
      for (const bone of fixture.bones) assert.ok(drawing.bones.has(bone.bone), bone.bone);
      assert.deepEqual(drawing.object.position.toArray(), [0, 0, 0]);
    } finally {
      drawing.dispose();
    }
  });

  test("carries the section loops and crown spokes in one rigid line draw per bone", (): void => {
    const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(fixture);
    try {
      for (const [name, part] of drawing.parts) {
        const section: THREE.Object3D = drawing.bindings.get(name)![1]!;
        assert.equal(section.children.length, 1, name);
        const lines: THREE.Object3D = section.children[0]!;
        assert.ok(lines instanceof THREE.LineSegments);
        const geometry: THREE.BufferGeometry = lines.geometry;
        const vertices: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
          part.geometry.getAttribute("position");
        assert.equal(geometry.getAttribute("position"), vertices);
        // Each octagon closes once. The two pointed ends each have eight spokes.
        const count: number = vertices.count - 2;
        const edges: number[] = [];
        for (let i: number = 0; i < count; ++i)
          edges.push(i, i % 8 === 7 ? i - 7 : i + 1);
        if (name === "head")
          for (let i: number = count - 8; i < count; ++i) edges.push(i, count + 1);
        if (name === "chest")
          for (let i: number = 0; i < 8; ++i) edges.push(i, count);
        assert.deepEqual(Array.from(geometry.index!.array), edges, name);
      }
    } finally {
      drawing.dispose();
    }
  });

  test("tapers the existing eight chest cap triangles below the pivot", (): void => {
    const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(fixture);
    try {
      const chest: THREE.BufferGeometry = drawing.parts.get("chest")!.geometry;
      const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
        chest.getAttribute("position");
      assert.equal(position.count, 4 * 8 + 2);
      assert.equal(chest.index!.count, 64 * 3);
      assert.ok(Math.abs(position.getY(32) + position.getX(0)) < 1e-7);
    } finally {
      drawing.dispose();
    }
  });

  test("compresses the actual chest ring by the requested metres with its back fixed", (): void => {
    const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(fixture);
    try {
      const chest: THREE.Mesh = drawing.parts.get("chest")!;
      const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
        chest.geometry.getAttribute("position");
      function at(index: number): number {
        return new THREE.Vector3().fromBufferAttribute(positions, index)
          .applyMatrix4(chest.matrixWorld).x;
      }
      // Opposite vertices of the octagon at the chest pivot. Allow one
      // float32 rounding step in metre-scale vertex coordinates.
      const front: number = at(0);
      const back: number = at(4);
      drawing.setPose({ posed: fixture.posed, compression: 0.02 });
      assert.ok(Math.abs(at(0) - (front - 0.02)) < 1e-7);
      assert.ok(Math.abs(at(4) - back) < 1e-7);
    } finally {
      drawing.dispose();
    }
  });

  test("stages a presented draw before its single world refresh", (): void => {
    const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(fixture);
    try {
      const [probe, passes] = witness();
      drawing.bones.get("head")?.add(probe);
      const prepared: ReturnType<typeof drawing.preparePresentation> = drawing.preparePresentation({
        subject: "actor", cues: [],
        poseAt: (): { posed: IAutoMovieHumanBonePlacement[] } => ({ posed: fixture.posed }),
      });
      assert.ok(prepared.success);
      assert.equal(passes(), 0);
      const position: THREE.Vector3 = new THREE.Vector3(1, 2, 3);
      const rotation: THREE.Quaternion = new THREE.Quaternion(0, 1, 0, 0);
      assert.ok(prepared.value(0.5, { position, rotation }).success);
      assert.equal(passes(), 1);
      const staged: THREE.Matrix4 = new THREE.Matrix4().compose(position, rotation, new THREE.Vector3(1, 1, 1));
      assert.deepEqual(drawing.object.matrixWorld.elements, staged.elements);
      const head: THREE.Object3D | undefined = drawing.bones.get("head");
      assert.ok(head !== undefined);
      // Bit-exact composition: the parent's world times the head's own local matrix.
      assert.deepEqual(head.matrixWorld.elements, new THREE.Matrix4().multiplyMatrices(drawing.surface.matrixWorld, head.matrix).elements);
    } finally {
      drawing.dispose();
    }
  });

  test("refuses a degenerate bone and a pose after dispose", (): void => {
    assert.throws(
      (): unknown => buildHumanPolygon({ ...fixture, bones: fixture.bones.map((bone: IAutoMovieHumanBindBone): IAutoMovieHumanBindBone => (bone.bone === "neck" ? { ...bone, radius: 0 } : bone)) }),
      /Invalid polygon skeleton bone: neck/u,
    );
    const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(fixture);
    drawing.dispose();
    drawing.dispose();
    assert.throws((): void => drawing.setPose({ posed: fixture.posed }), /disposed/u);
    assert.throws((): void => drawing.setPartColors({ head: 0xffffff }), /disposed/u);
  });
});
