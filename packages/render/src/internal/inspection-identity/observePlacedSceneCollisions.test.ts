import { AutoMovieEnginePhysicalGeometry } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../test/src/support/unit";

import { observePlacedScene } from "./observePlacedScene";
import { observePlacedSceneCollisions } from "./observePlacedSceneCollisions";

/** Place an analytic witness along the two boxes' only displacement axis. */
function x(value: number): IAutoMovieVector3 {
  return { x: value, y: 0, z: 0 };
}

void test("permits overlap only at its named allowance and defers a sweep across its boundary", async () => {
  const geometry = await AutoMovieEnginePhysicalGeometry.prepare();
  const root = new THREE.Scene();
  const box = new THREE.BoxGeometry();
  const material = new THREE.MeshBasicMaterial();
  const dancer = new THREE.Group();
  const hand = new THREE.Mesh(box, material);
  const doorway = new THREE.Mesh(box, material);
  dancer.name = "dancer";
  hand.name = "hand";
  doorway.name = "doorway";
  doorway.position.x = 0.875;
  dancer.add(hand);
  root.add(dancer, doorway);
  root.updateMatrixWorld(true);
  const paths = ["dancer/hand", "doorway"] as const;
  const limits = { comparisons: 20, posedVertices: 500, surfaceTriangles: 500, sweptCells: 100 };
  try {
    const allowed = observePlacedSceneCollisions({
      time: { filmTime: 0.5, outputFrame: 12 },
      geometry,
      limits,
      layers: [{
        id: "entry",
        root,
        localSeconds: 0.5,
        required: true,
        allowances: [{
          first: paths[0], second: paths[1],
          startSeconds: 0.49, endSeconds: 0.525, maxPenetration: 0.25,
        }],
        sweeps: [{
          paths,
          filmOffset: 0,
          props: {
            first: { a0: x(-1), b0: x(-1), a1: x(1), b1: x(1), radius: 0.1, basis: "displayed" },
            second: { a0: x(0), b0: x(0), a1: x(0), b1: x(0), radius: 0.1, basis: "displayed" },
            startSeconds: 0.45,
            endSeconds: 0.5,
            maxIntervals: 20,
          },
        }],
      }],
    });
    assert.deepEqual(allowed.findings, []);
    const physical = allowed.coverage
      .filter((row) => row.paths?.join() === paths.join())
      .map((row) => [row.basis, row.success ? "checked" : row.type]);
    assert.deepEqual(physical, [["static", "excluded"], ["swept", "deferred"]]);

    const later = observePlacedSceneCollisions({
      time: { filmTime: 0.625, outputFrame: 15 },
      geometry,
      limits,
      layers: [{ id: "entry", root, localSeconds: 0.625, required: true }],
    });
    assert.equal(later.findings.length, 1);
    assert.deepEqual(later.findings[0]?.paths, paths);
    assert.equal(later.findings[0]?.witness.time?.outputFrame, 15);
    assert.ok(later.coverage.some((row) =>
      row.success && row.basis === "static" && row.paths?.join() === paths.join(),
    ));
  } finally {
    box.dispose();
    material.dispose();
  }
});

void test("checks a valid transform without claiming missing solver contact", () => {
  const present = observePlacedScene({
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    time: { filmTime: 2, outputFrame: 48 },
    checks: [{
      key: "hand-origin",
      required: true,
      paths: ["dancer/hand"],
      input: {
        kind: "transform",
        path: "hand-origin",
        observation: {
          kind: "present",
          transform: {
            translation: x(2),
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      },
      observedContact: { success: false, seconds: 2, reason: "solver receipt missing" },
    }],
  });
  assert.deepEqual(present.findings, []);
  const addressed = present.coverage.filter((row) => row.paths?.includes("dancer/hand"));
  assert.deepEqual(addressed.map((row) => [row.check, row.success ? "checked" : row.type]), [
    ["received-contact", "unsupported"],
    ["authored-transform", "checked"],
  ]);
  assert.ok(present.coverage.some((row) =>
    row.check === "placed-transform" && row.success && row.paths === undefined,
  ));
});
