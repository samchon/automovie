import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieRenderInspectionCamera } from "../../index";

import { measureCameraFrameEdge } from "./measureCameraFrameEdge";
import { measureCameraNearClip } from "./measureCameraNearClip";

describe("camera surface vertex sharing", (): void => {
  test("reads the stock surface once for both placed-camera checks", (): void => {
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(2, 1, 1, 4, 4, 4);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
    const camera: THREE.PerspectiveCamera = perspective();
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(mesh);
    placeBox(mesh);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const position = geometry.getAttribute("position");
    assert.ok(position instanceof THREE.BufferAttribute);
    let reads: number = 0;
    // Read through the fixture's real stock attribute and Three's native mesh.
    position.array = new Proxy(position.array, {
      get(array, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(array, key, array);
      },
    });
    try {
      const framing = AutoMovieRenderInspectionCamera.observe({
        scene,
        camera,
        target: mesh,
        triangleBudget: 3_000,
      });
      assert.equal(framing.framing, "crosses-side");
      const surface = AutoMovieRenderInspectionCamera.measureNearSurface({
        scene,
        camera,
        subjects: [mesh],
        distance: 1,
        triangleBudget: 50_000,
      });
      assert.ok(surface.success);
      const otherReads: number = reads;
      reads = 0;
      const { findings, coverage } = observe(camera, scene, mesh);
      const near = findings.find(({ check }) => check === "camera-near-clip");
      const edge = findings.find(({ check }) => check === "camera-frame-edge");
      assert.ok(near && edge);
      assert.equal(near.code, "camera-subject-clipped-near");
      assert.equal(edge.code, "frame-edge-cut");
      assert.equal(near.confidence, "confirmed");
      assert.equal(edge.confidence, "confirmed");
      close(near.witness.rank!, 0.5);
      close(near.witness.point!.z, -1);
      close(edge.witness.rank!, 0.75);
      assert.equal(near.witness.measurements?.[1]?.value, 192);
      assert.equal(
        coverage.find(({ check }) => check === "camera-near-clip")?.success,
        true,
      );
      assert.equal(
        coverage.find(({ check }) => check === "camera-frame-edge")?.success,
        true,
      );
      // Each of six faces has a 5 × 5 vertex grid. Each placed vertex reads xyz.
      assert.equal(reads - otherReads, 6 * 5 * 5 * 3);
    } finally {
      geometry.dispose();
      material.dispose();
    }
  });

  test("preserves custom vertex reads in submitted triangle order", (): void => {
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(2, 1, 1, 4, 4, 4);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const submitted: number[] = Array.from(geometry.getIndex()!.array);
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
    const reads: number[] = [];
    mesh.getVertexPosition = (index: number, target: THREE.Vector3): THREE.Vector3 => {
      reads.push(index);
      return THREE.Mesh.prototype.getVertexPosition.call(mesh, index, target);
    };
    placeBox(mesh);
    const camera: THREE.PerspectiveCamera = perspective();
    const pose: IMeasureInput = {
      camera,
      meshes: [mesh],
      triangleBudget: 192,
    };
    const shared: VertexShare = new VertexShare();
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(mesh);
    try {
      const expectedNear = measureCameraNearClip(pose);
      const expectedEdge = measureCameraFrameEdge(pose);
      const expectedReads: number[] = [...submitted, ...submitted];
      assert.deepEqual(reads, expectedReads);
      reads.length = 0;
      assert.deepEqual(measureCameraNearClip(pose, shared.read), expectedNear);
      assert.deepEqual(measureCameraFrameEdge(pose, shared.read), expectedEdge);
      assert.deepEqual(reads, expectedReads);
      assert.equal(shared.opens, 0);

      reads.length = 0;
      const { findings } = observe(camera, scene, mesh);
      // The surrounding-surface snapshot reads the whole visible attribute once.
      assert.deepEqual(reads, [
        ...expectedReads,
        ...new Set(submitted),
      ]);
      assert.equal(reads.length, 1_302);
      assert.deepEqual(findings.map(({ code }) => code), [
        "camera-subject-clipped-near",
        "frame-edge-cut",
      ]);
    } finally {
      geometry.dispose();
      material.dispose();
    }
  });

  test("charges near and edge triangles even when the world vertices are shared", (): void => {
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(2, 1, 1, 4, 4, 4);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
    placeBox(mesh);
    const input: IMeasureInput = {
      camera: perspective(),
      meshes: [mesh],
      triangleBudget: 192,
    };
    const sharing: VertexShare = new VertexShare();
    try {
      assert.deepEqual(
        measureCameraNearClip({ ...input, triangleBudget: 191 }, sharing.read),
        {
          success: false,
          type: "over-budget",
          reason: "Near-clip check needs more than 191 triangles.",
        },
      );
      const refusedEdge = measureCameraFrameEdge(
        { ...input, triangleBudget: 191 },
        sharing.read,
      );
      assert.ok(refusedEdge.success && refusedEdge.type === "crossed");
      assert.deepEqual(refusedEdge.surface, {
        success: false,
        type: "over-budget",
        reason: "Frame-edge check needs more than 191 triangles.",
      });
      assert.equal(sharing.opens, 0);

      const acceptedNear = measureCameraNearClip(input, sharing.read);
      assert.ok(acceptedNear.success && acceptedNear.type === "clipped");
      assert.equal(acceptedNear.triangles, 192);
      assert.equal(sharing.vertices.size, 150);
      const acceptedEdge = measureCameraFrameEdge(input, sharing.read);
      assert.ok(acceptedEdge.success && acceptedEdge.type === "crossed");
      assert.ok(acceptedEdge.surface.success && acceptedEdge.surface.type === "cut");
      assert.equal(acceptedEdge.surface.triangles, 192);
      assert.equal(sharing.vertices.size, 150);

      mesh.position.set(0, 0, -3);
      mesh.updateMatrixWorld(true);
      const inside: VertexShare = new VertexShare();
      assert.deepEqual(measureCameraNearClip(input, inside.read), {
        success: true,
        type: "clear",
        triangles: 0,
      });
      assert.deepEqual(measureCameraFrameEdge(input, inside.read), {
        success: true,
        type: "inside",
      });
      assert.equal(inside.opens, 0);
    } finally {
      geometry.dispose();
      material.dispose();
    }
  });

  test("keeps the measured near and side witnesses on cropped and orthographic views", (): void => {
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(2, 1, 1, 4, 4, 4);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
    placeBox(mesh);
    const cropped: THREE.PerspectiveCamera = perspective();
    cropped.setViewOffset(800, 800, 200, 0, 600, 800);
    const orthographic: THREE.OrthographicCamera = new THREE.OrthographicCamera(
      -1,
      1.5,
      1,
      -1,
      1,
      100,
    );
    orthographic.updateMatrixWorld(true);
    try {
      for (const [camera, extent] of [
        [cropped, 1],
        [orthographic, 0.2],
      ] as const) {
        const props: IMeasureInput = {
          camera,
          meshes: [mesh],
          triangleBudget: 192,
        };
        const sharing: VertexShare = new VertexShare();
        const near = measureCameraNearClip(props, sharing.read);
        const edge = measureCameraFrameEdge(props, sharing.read);
        assert.deepEqual(near, measureCameraNearClip(props));
        assert.deepEqual(edge, measureCameraFrameEdge(props));
        assert.ok(near.success && near.type === "clipped");
        assert.ok(edge.success && edge.type === "crossed");
        assert.ok(edge.surface.success && edge.surface.type === "cut");
        assert.equal(near.triangles, 192);
        assert.equal(edge.surface.triangles, 192);
        close(near.depth, 0.5);
        close(near.cut.z, -1);
        assert.deepEqual(edge.crossings.map(({ side }) => side), ["right"]);
        close(edge.crossings[0]!.extent!, extent);
        const original: THREE.Vector3 = new THREE.Vector3()
          .copy(near.point)
          .project(camera);
        const clipped: THREE.Vector3 = new THREE.Vector3()
          .copy(near.cut)
          .project(camera);
        close(clipped.x, original.x);
        close(clipped.y, original.y);
      }
    } finally {
      geometry.dispose();
      material.dispose();
    }
  });
});

type IMeasureInput = Parameters<typeof measureCameraNearClip>[0] &
  Parameters<typeof measureCameraFrameEdge>[0];

class VertexShare {
  public readonly vertices: Map<number, THREE.Vector3> = new Map();
  public opens: number = 0;

  public readonly read = (): Map<number, THREE.Vector3> => {
    ++this.opens;
    return this.vertices;
  };
}

function perspective(): THREE.PerspectiveCamera {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    90,
    1,
    1,
    100,
  );
  camera.updateMatrixWorld(true);
  return camera;
}

function placeBox(mesh: THREE.Mesh): void {
  mesh.position.set(0.75, 0, -1);
  mesh.updateMatrixWorld(true);
}

function observe(
  camera: THREE.PerspectiveCamera,
  scene: THREE.Scene,
  mesh: THREE.Mesh,
): AutoMovieRenderInspectionCamera.IObservePlacedResult {
  return AutoMovieRenderInspectionCamera.observePlaced({
    sample: {
      scene,
      camera,
      time: { filmTime: 0 },
      width: 640,
      height: 640,
      mode: "viewer",
    },
    targets: [{ path: "target", target: mesh }],
  });
}

function close(actual: number, expected: number): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-12,
    `Expected ${expected}, received ${actual}`,
  );
}
