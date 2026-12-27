import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieRenderInspection,
  type IAutoMovieRenderObservePlacedSceneCheck,
} from "../../index";
import { Group, Mesh, PerspectiveCamera, Scene } from "three";

import { IDENTITY_TRANSFORM } from "../test/engine/IDENTITY_TRANSFORM";

test("names the part of a body that is turned by no unit quaternion", (): void => {
  const named = <Node extends Group | Mesh>(node: Node, name: string): Node => Object.assign(node, { name });
  const trolley: Mesh = named(new Mesh(), "trolley");
  const scene: Scene = new Scene();
  scene.add(named(new Group(), "crane").add(named(new Mesh(), "jib").add(trolley)));
  const camera: PerspectiveCamera = new PerspectiveCamera();
  scene.updateMatrixWorld(true);
  assert.deepEqual(AutoMovieRenderInspection.observePlacedScene({ scene, camera }).findings, []);
  trolley.quaternion.set(0, 0, 0, 2);
  scene.updateMatrixWorld(true);
  const paths: string[] = AutoMovieRenderInspection.observePlacedScene({ scene, camera })
    .findings.flatMap((finding) => [...finding.paths]);
  assert.ok(paths.some((path: string): boolean => path.includes("trolley")), paths.join());
  assert.ok(paths.every((path: string): boolean => path.includes("trolley")), paths.join());
});

test("observes a placed scene and its declared steps at exact film seconds", (): void => {
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  camera.quaternion.set(0, 0, 0, 2);
  scene.updateMatrixWorld();
  const time = {
    filmTime: 1.5,
    outputFrame: 45,
    shot: { path: "entry[2]", time: 4.25 },
  };
  const uninstrumented = AutoMovieRenderInspection.observePlacedScene({
    scene,
    camera,
    time,
  });
  assert.deepEqual(
    uninstrumented.findings.map(({ paths }) => paths[0]),
    ["camera.quaternion"],
  );
  for (const check of ["transform-continuity", "authored-track"])
    assert.ok(uninstrumented.coverage.some(
      (entry) =>
        entry.check === check &&
        !entry.required &&
        !entry.success &&
        entry.type === "unsupported",
    ), check);

  const edge = {
    kind: "step",
    path: "lantern.transform",
    boundary: "continuous",
    before: { seconds: 1.25, transform: IDENTITY_TRANSFORM },
    after: {
      seconds: 1.375,
      transform: { ...IDENTITY_TRANSFORM, translation: { x: 0.5, y: 0, z: 0 } },
    },
    maxDistance: 0.25,
  } as const;
  const checks: readonly IAutoMovieRenderObservePlacedSceneCheck[] = [
    { key: "lantern:continuous", required: true, input: edge },
    { key: "lantern:cut", required: true, input: { ...edge, boundary: "cut" } },
  ];
  const placed = AutoMovieRenderInspection.observePlacedScene({
    scene,
    camera,
    time,
    checks,
  });
  const step = placed.findings.find(
    ({ check }) => check === "transform-continuity",
  );
  assert.equal(step?.key, "lantern:continuous");
  assert.deepEqual(step?.witness.interval, { start: 1.25, end: 1.375 });
  assert.deepEqual(step?.witness.time, { filmTime: 1.375 });
  assert.ok(placed.coverage.some(
    (row) => row.key === "lantern:cut" && !row.success && row.type === "excluded",
  ));
});
