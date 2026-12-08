import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineKinematics, AutoMovieEnginePhysicalGeometry } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { createCollisionShellGeometry } from "../test/render/createCollisionShellGeometry";

import { bindCollisionJointedBody } from "../collision-inspection/bindCollisionJointedBody";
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

void test("confirms a witness inside equally directed nested shells and clears a reversed cavity", async () => {
  // Nested shells wound alike have degree two at the witness, which an
  // even-odd ray would clear; reversing the inner shell cancels the cavity.
  const geometry = await AutoMovieEnginePhysicalGeometry.prepare();
  const nested = createCollisionShellGeometry(false);
  const cavity = createCollisionShellGeometry(true);
  const probeBox = new THREE.BoxGeometry(0.125, 0.125, 0.125);
  const material = new THREE.MeshBasicMaterial();
  const root = new THREE.Scene();
  const host = new THREE.Mesh(nested, material);
  const probe = new THREE.Mesh(probeBox, material);
  host.name = "host";
  probe.name = "probe";
  probe.position.set(0.125, 0.25, 0.375);
  root.add(probe, host);
  root.updateMatrixWorld(true);
  const observe = () => {
    const spent = { comparisons: 0, posedVertices: 0, surfaceTriangles: 0, sweptCells: 0 };
    const result = observePlacedSceneCollisions({
      time: { filmTime: 0 },
      layers: [{ id: "main", root, localSeconds: 0 }],
      geometry,
      limits: { comparisons: 12_000, posedVertices: 100_000, surfaceTriangles: 1_000_000, sweptCells: 1_000 },
      spent,
    });
    assert.ok(spent.surfaceTriangles > 0, "the query reserves triangle visits");
    return result;
  };
  try {
    assert.ok(observe().findings.some(({ category }) => category === "error"));
    host.geometry = cavity;
    const clear = observe();
    assert.deepEqual(clear.findings, []);
    assert.ok(
      clear.coverage.some(
        (row) => row.key === JSON.stringify(["main", "layer"]) && row.success,
      ),
    );
    assert.deepEqual(
      clear.coverage.filter((row) => row.basis === "static" && row.success),
      [],
      "clear broadphase pairs emit no redundant per-pair coverage row",
    );
  } finally {
    for (const disposable of [nested, cavity, probeBox, material]) disposable.dispose();
  }
});

void test("lets two parts of one jointed body pass into each other only within its give", async () => {
  // Two parts side by side along x under one root, with no excluded pair and
  // the human skin's 10 mm give. Unit boxes are exact displayed solids; the
  // 0.1 m icosahedra are drawn surfaces whose facets lie within 1.3 mm of the
  // sphere, so their depths stay on their side of the give.
  const geometry = await AutoMovieEnginePhysicalGeometry.prepare();
  const give = AutoMovieEngineKinematics.HUMANOID_SKIN_GIVE;
  const disposables: { dispose(): void }[] = [];
  const observe = (make: () => THREE.BufferGeometry, span: number, overlap: number, declared: boolean) => {
    const root = new THREE.Scene();
    const body = new THREE.Group();
    const material = new THREE.MeshBasicMaterial();
    const left = new THREE.Mesh(make(), material);
    const right = new THREE.Mesh(make(), material);
    disposables.push(left.geometry, right.geometry, material);
    left.name = "left";
    right.name = "right";
    right.position.x = span - overlap;
    body.add(left, right);
    if (declared) bindCollisionJointedBody(body, { parts: [left, right], exclusions: [], give });
    root.add(body);
    root.updateMatrixWorld(true);
    return observePlacedSceneCollisions({
      time: { filmTime: 0 },
      layers: [{ id: "main", root, localSeconds: 0 }],
      geometry,
      limits: { comparisons: 100_000, posedVertices: 1_000_000, surfaceTriangles: 10_000_000, sweptCells: 1_000 },
    }).findings;
  };
  const errors = (findings: readonly { category: string }[]): number =>
    findings.filter(({ category }) => category === "error").length;
  const box = (): THREE.BufferGeometry => new THREE.BoxGeometry(1, 1, 1);
  const ball = (): THREE.BufferGeometry => new THREE.IcosahedronGeometry(0.1, 3);
  try {
    assert.equal(observe(box, 1, 0.005, true).length, 0, "boxes overlapping 5 mm rest in contact");
    assert.equal(errors(observe(box, 1, 0.02, true)), 1, "boxes overlapping 20 mm are one error");
    assert.equal(observe(box, 1, 0.005, false).length, 1, "the give is the declaration's");
    assert.equal(observe(ball, 0.2, 0.004, true).length, 0, "icosahedra overlapping 4 mm rest in contact");
    assert.equal(errors(observe(ball, 0.2, 0.025, true)), 1, "icosahedra overlapping 25 mm are one error");
  } finally {
    for (const disposable of disposables) disposable.dispose();
  }
});
