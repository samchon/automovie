import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderViewerSnapshot } from "../../scene/IAutoMovieRenderViewerSnapshot";
import type { IAutoMovieRenderViewerSnapshotRenderer } from "../../scene/IAutoMovieRenderViewerSnapshotRenderer";
import { captureSnapshot } from "./captureSnapshot";

function renderer(rendered: [THREE.Scene, THREE.Camera][], encoded: [string | undefined, number | undefined][]): IAutoMovieRenderViewerSnapshotRenderer {
  return {
    render: (scene: THREE.Scene, camera: THREE.Camera): void => {
      rendered.push([scene, camera]);
    },
    domElement: {
      width: 64,
      height: 32,
      toDataURL: (type?: string, quality?: number): string => {
        encoded.push([type, quality]);
        return `data:${type ?? ""};${quality ?? ""}`;
      },
    },
  };
}

test("renders the scene once and encodes the canvas as PNG by default", () => {
  const rendered: [THREE.Scene, THREE.Camera][] = [];
  const encoded: [string | undefined, number | undefined][] = [];
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const snapshot: IAutoMovieRenderViewerSnapshot = captureSnapshot(renderer(rendered, encoded), scene, camera);
  assert.deepEqual(snapshot, { width: 64, height: 32, mimeType: "image/png", dataUrl: "data:image/png;" });
  assert.equal(rendered.length, 1);
  assert.equal(rendered[0]![0], scene);
  assert.deepEqual(encoded, [["image/png", undefined]]);
});

test("encodes with the requested type and quality", () => {
  const encoded: [string | undefined, number | undefined][] = [];
  const snapshot: IAutoMovieRenderViewerSnapshot = captureSnapshot(renderer([], encoded), new THREE.Scene(), new THREE.PerspectiveCamera(), { mimeType: "image/jpeg", quality: 0.9 });
  assert.deepEqual([snapshot.mimeType, snapshot.dataUrl], ["image/jpeg", "data:image/jpeg;0.9"]);
  assert.deepEqual(encoded, [["image/jpeg", 0.9]]);
});
