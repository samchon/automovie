import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { measureInspectionEdges } from "./measureInspectionEdges";

describe("measureInspectionEdges", (): void => {
  function segments(measured: ReturnType<typeof measureInspectionEdges>): number[] {
    const shape = measured.marks[0]!.shape;
    assert.equal(shape.type, "segments");
    return shape.type === "segments" ? shape.points : [];
  }

  test("marks each welded triangle side of a mesh once, anchored to the mesh", (): void => {
    const cube: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    const measured = measureInspectionEdges({ mesh: cube, path: "box" });
    assert.equal(measured.anchor, cube);
    assert.equal(measured.marks.length, 1);
    const mark = measured.marks[0]!;
    assert.deepEqual([mark.kind, mark.path, mark.anchor, mark.flagged], ["edge", "box/edge", "box", false]);
    // 12 cube edges plus one diagonal per face, each with two 3D ends.
    assert.equal(segments(measured).length, 18 * 2 * 3);
  });

  test("skips a side whose ends weld into one corner", (): void => {
    // The first two corners share a position, so only the side to the third remains.
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0, 0, 0, 1, 0, 0]), 3),
    );
    const measured = measureInspectionEdges({ mesh: new THREE.Mesh(geometry), path: "" });
    assert.equal(measured.marks[0]!.path, "edge");
    assert.deepEqual(segments(measured), [0, 0, 0, 1, 0, 0]);
  });

  test("leaves an empty mesh unmarked", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(0), 3),
    );
    assert.deepEqual(measureInspectionEdges({ mesh: new THREE.Mesh(geometry), path: "box" }).marks, []);
  });

  test("refreshes the same mark from the current posed vertices", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3),
    );
    const measured = measureInspectionEdges({ mesh: new THREE.Mesh(geometry), path: "tri" });
    const points: number[] = segments(measured);
    geometry.getAttribute("position").setX(1, 2);
    measured.refresh();
    assert.equal(segments(measured), points);
    assert.deepEqual(points.slice(0, 6), [0, 0, 0, 2, 0, 0]);
  });

  test("welds -0 and +0 corners identically to string keys across subdivided meshes", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array([
          -0, 0, 0, 1, 0, 0, 0, 1, 0,
          0, -0, -0, 1, -0, 0, 1, 1, 0,
        ]),
        3,
      ),
    );
    const measured = measureInspectionEdges({ mesh: new THREE.Mesh(geometry), path: "quad" });
    // Two triangles sharing the edge (0,0,0)-(1,0,0) weld to 5 unique edges (10 endpoints = 30 floats).
    assert.equal(segments(measured).length, 5 * 2 * 3);
  });
});
