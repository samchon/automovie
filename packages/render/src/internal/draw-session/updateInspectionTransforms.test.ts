import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieInspectionRequest, IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { prepareDrawInspectionMarks } from "./prepareDrawInspectionMarks";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { updateInspectionTransforms } from "./updateInspectionTransforms";

function subject(width: number, height: number): IAutoMovieRenderDrawScene {
  return {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(50, 1, 0.1, 100),
    durationSeconds: 1,
    fps: 24,
    width,
    height,
    seek: async (): Promise<void> => {},
    dispose: (): void => {},
  };
}

test("fits the camera aspect to the picture and settles every world matrix", () => {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  const drawn: IAutoMovieRenderDrawScene = { ...subject(1920, 1080), camera };
  const mesh: THREE.Mesh = new THREE.Mesh();
  mesh.position.set(1, 2, 3);
  drawn.scene.add(mesh);
  drawn.camera.position.set(0, 0, 5);
  updateInspectionTransforms(drawn);
  assert.equal(camera.aspect, 1920 / 1080);
  // Element 0 of the projection is 1 / (aspect * tan(fov / 2)).
  assert.ok(Math.abs(drawn.camera.projectionMatrix.elements[0]! - 1 / ((1920 / 1080) * AutoMovieGeometryMath.tan((25 * Math.PI) / 180))) < 1e-12);
  assert.deepEqual(new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld).toArray(), [1, 2, 3]);
  assert.deepEqual(new THREE.Vector3().setFromMatrixPosition(drawn.camera.matrixWorld).toArray(), [0, 0, 5]);
});

function request(entries: Record<string, string>): IAutoMovieInspectionRequest {
  const read: Map<string, string> = new Map(Object.entries(entries));
  return parseInspectionRequest((key: string): string | undefined => read.get(key));
}

test("prepares no marks when the request asks for neither marks nor colours", () => {
  const drawn: IAutoMovieRenderDrawScene = { ...subject(4, 4), marks: () => [] };
  assert.equal(prepareDrawInspectionMarks(drawn, request({})), undefined);
});

test("reads the subject's marks when it cannot prepare them, and none when it has none", () => {
  const drawn: IAutoMovieRenderDrawScene = {
    ...subject(4, 4),
    marks: (seconds: number) => [{ path: `m${seconds}`, kind: "check", label: "check", color: 0, shape: { type: "points", points: [0, 0, 0] }, flagged: false, anchor: null }],
  };
  const marks: IAutoMovieRenderDrawScene["marks"] = prepareDrawInspectionMarks(drawn, request({ marks: "check" }));
  assert.deepEqual(marks?.(2).map((mark: IAutoMovieMark): string => mark.path), ["m2"]);
  assert.equal(prepareDrawInspectionMarks(subject(4, 4), request({ marks: "check" })), undefined);
});

test("prepares the subject's marks for the requested kind patterns only", () => {
  const asked: boolean[] = [];
  const drawn: IAutoMovieRenderDrawScene = {
    ...subject(4, 4),
    prepareMarks: (asks: (kind: string) => boolean) => {
      asked.push(asks("contact/grip"), asks("collision"), asks("contact"));
      return () => [];
    },
  };
  assert.notEqual(prepareDrawInspectionMarks(drawn, request({ marks: "contact" })), undefined);
  assert.deepEqual(asked, [true, false, true]);
});
