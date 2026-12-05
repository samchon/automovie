import type {
  IAutoMovieInspectionDrawable,
  IAutoMovieMark,
} from "@automovie/interface";
import * as THREE from "three";
import {
  BoxGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
} from "three";

import { vclose } from "../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderInspectionGeometry } from "../index";

describe("AutoMovieRenderInspectionGeometry", (): void => {
  test("the collision collector reads a mesh's triangles", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.IcosahedronGeometry(0.1, 1);
    const mesh: THREE.Mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial(),
    );
    mesh.name = "ball";
    const root: THREE.Scene = new THREE.Scene();
    root.add(mesh);
    root.updateMatrixWorld(true);
    function collect(): AutoMovieRenderInspectionGeometry.IResult {
      return AutoMovieRenderInspectionGeometry.collectCollisionParts(
        { root },
        { posedVertices: 1_000_000 },
      );
    }

    // 1.
    const first = collect();
    const second = collect();
    assert.equal(
      first.parts.length === 1 &&
        first.parts[0]!.geometry?.kind === "envelope" &&
        JSON.stringify(first.parts) === JSON.stringify(second.parts) &&
        second.reasons.size === 0,
      true,
      "unchanged, it is the same closed envelope part",
    );

    // 2.
    const triangles: number = geometry.getAttribute("position").count / 3;
    geometry.setDrawRange(0, 3 * Math.floor(triangles / 2));
    assert.deepEqual(
      collect().reasons.get(first.parts[0]!.id),
      "open-surface",
      "half drawn, it is an open surface",
    );

    // 3.
    geometry.setDrawRange(0, Infinity);
    const positions: THREE.BufferAttribute = geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    for (let i: number = 0; i < positions.count; ++i)
      positions.setX(i, positions.getX(i) + 0.4);
    positions.needsUpdate = true;
    const moved = collect().parts[0]!.geometry;
    assert.equal(
      moved?.kind === "envelope" && moved.bounds.max.x >= 0.5 - 1e-9,
      true,
      "an edited buffer is read again",
    );

    // 4.
    const box: THREE.BoxGeometry = new THREE.BoxGeometry();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const batch: THREE.InstancedMesh = new THREE.InstancedMesh(box, material, 2);
    batch.name = "batch";
    batch.setMatrixAt(0, new THREE.Matrix4());
    batch.setMatrixAt(1, new THREE.Matrix4().makeTranslation(3, 0, 0));
    root.clear();
    root.add(batch);
    root.updateMatrixWorld(true);
    function centres(): (number | undefined)[] {
      return collect().parts.map(({ geometry: part }) =>
        part?.kind === "shape" ? part.collider.pose.position.x : undefined,
      );
    }
    assert.deepEqual(centres(), [0, 3], "instance centres before an edit");
    const boxPositions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      box.getAttribute("position");
    for (let i: number = 0; i < boxPositions.count; ++i)
      boxPositions.setX(i, boxPositions.getX(i) + 1);
    assert.deepEqual(centres(), [1, 4], "instance centres after a raw edit");
    batch.dispose();
    material.dispose();
    box.dispose();
  });

  test("AutoMovieRenderInspectionGeometry.measureBounds bounds what an object draws, in world space", (): void => {
    const root: THREE.Group = new THREE.Group();
    const cube: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    cube.position.set(3, 0, 0);
    cube.scale.y = 2;
    root.add(cube);
    assert.deepEqual(
      AutoMovieRenderInspectionGeometry.measureBounds(root),
      {
        min: { x: 2.5, y: -1, z: -0.5 },
        max: { x: 3.5, y: 1, z: 0.5 },
      },
      "cube",
    );

    const points: THREE.Points = new THREE.Points(
      new THREE.BufferGeometry().setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 2, 3]), 3),
      ),
    );
    points.position.x = 10;
    const far: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    far.position.x = 100;
    far.visible = false;
    const group: THREE.Group = new THREE.Group();
    group.add(points, far);
    assert.deepEqual(
      AutoMovieRenderInspectionGeometry.measureBounds(group),
      {
        min: { x: 10, y: 0, z: 0 },
        max: { x: 11, y: 2, z: 3 },
      },
      "points",
    );
    assert.deepEqual(
      AutoMovieRenderInspectionGeometry.measureBounds(new THREE.Group()),
      null,
      "nothing",
    );
  });

  test("AutoMovieRenderInspectionGeometry.measureEdges marks each triangle side of a mesh once", (): void => {
    const cube: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    const measured = AutoMovieRenderInspectionGeometry.measureEdges({
      mesh: cube,
      path: "box",
    });
    assert.deepEqual(measured.marks.length, 1, "one mark");
    const mark = measured.marks[0]!;
    assert.deepEqual(
      [mark.kind, mark.path],
      ["edge", "box/edge"],
      "kind and path",
    );
    assert.deepEqual(
      mark.shape.type === "segments" ? mark.shape.points.length : -1,
      18 * 2 * 3,
      "coordinates",
    );
    const empty = AutoMovieRenderInspectionGeometry.measureEdges({
      mesh: new THREE.Mesh(
        new THREE.BufferGeometry().setAttribute(
          "position",
          new THREE.BufferAttribute(new Float32Array(0), 3),
        ),
      ),
      path: "",
    });
    assert.deepEqual(empty.marks.length, 0, "empty");
  });

  test("inspection paths unite drawable bounds and world-space mark endpoints", (): void => {
    /** Every placement and extent in this fixture is an exact integer. */
    const BOUND_TOLERANCE: number = 0;

    const geometry: BoxGeometry = new BoxGeometry(2, 2, 2);
    const material: MeshBasicMaterial = new MeshBasicMaterial();
    const node: Mesh = new Mesh(geometry, material);
    const anchor: InstancedMesh = new InstancedMesh(geometry, material, 2);
    anchor.position.y = 2;
    anchor.setMatrixAt(0, new Matrix4().makeTranslation(3, 0, 0));
    anchor.setMatrixAt(1, new Matrix4().makeTranslation(100, 0, 0));
    const arrow: IAutoMovieMark = {
      path: "body",
      kind: "axis",
      label: "Axis",
      color: 0,
      shape: { type: "arrows", origins: [0, 0, 0], vectors: [1, 0, 4] },
      flagged: false,
      anchor: null,
    };
    const measured: IAutoMovieInspectionDrawable[] =
      AutoMovieRenderInspectionGeometry.measurePaths({
        objects: [
          { path: "body", object: node },
          { path: "skipped", object: node },
        ],
        marks: [
          { mark: arrow, anchor },
          {
            mark: {
              ...arrow,
              path: "empty",
              shape: { type: "points", points: [] },
            },
            anchor: null,
          },
        ],
        choose: (path: string): boolean => path !== "skipped",
      });
    assert.deepEqual(
      measured.map((entry) => entry.path),
      ["body"],
      "selected nonempty paths",
    );
    const bounds: IAutoMovieInspectionDrawable = measured[0]!;
    assert.equal(
      (() =>
        vclose(bounds.min, { x: -1, y: -1, z: -1 }, BOUND_TOLERANCE) &&
        vclose(bounds.max, { x: 4, y: 2, z: 4 }, BOUND_TOLERANCE))(),
      true,
      "box union with first instance arrow",
    );
  });
});
