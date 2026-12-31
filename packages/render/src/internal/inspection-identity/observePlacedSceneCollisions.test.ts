import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMoviePreparePhysicalGeometry, IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInspection } from "../../index";
import { isBlockingInspectionFinding } from "../delivery-verification/isBlockingInspectionFinding";
import type { IFilmProductionCollisionCache } from "../production-admission/IFilmProductionCollisionCache";
import { createFilmProductionCollisionCache } from "../production-admission/createFilmProductionCollisionCache";
import { createCollisionPrismGeometry } from "../test/render/createCollisionPrismGeometry";
import { createCollisionShellGeometry } from "../test/render/createCollisionShellGeometry";

import { bindCollisionGeometry } from "../collision-inspection/bindCollisionGeometry";
import { bindCollisionJointedBody } from "../collision-inspection/bindCollisionJointedBody";
import { observePlacedScene } from "./observePlacedScene";
import { observePlacedSceneCollisions } from "./observePlacedSceneCollisions";

/** Place an analytic witness along the two boxes' only displacement axis. */
function x(value: number): IAutoMovieVector3 {
  return { x: value, y: 0, z: 0 };
}

void test("permits overlap only at its named allowance and defers a sweep across its boundary", async () => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const ball: IAutoMovieRigSolid = {
    kind: "sphere", id: "ball", material: "stone", radius: 0.1, transform: { position: x(0), rotation: still },
  };
  const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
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
            first: { solids: [ball], place: { position: x(-1), rotation: still }, shift: x(2), turn: x(0), basis: "displayed" },
            second: { solids: [ball], place: { position: x(0), rotation: still }, shift: x(0), turn: x(0), basis: "displayed" },
            startSeconds: 0.45,
            endSeconds: 0.5,
            tolerance: 0.001,
            maxIntervals: 20,
          },
        }],
      }],
    });
    assert.equal(allowed.findings.length, 1);
    const contact = allowed.findings[0]!;
    assert.equal(contact.code, "permitted-contact");
    assert.equal(contact.category, "warning");
    assert.equal(contact.confidence, "confirmed");
    assert.deepEqual(contact.paths, paths);
    assert.equal(isBlockingInspectionFinding(contact), false);
    const physical = allowed.coverage
      .filter((row) => row.paths?.join() === paths.join())
      .map((row) => [row.basis, row.success ? "checked" : row.type]);
    assert.deepEqual(physical, [["static", "checked"], ["swept", "deferred"]]);

    const later = observePlacedSceneCollisions({
      time: { filmTime: 0.625, outputFrame: 15 },
      geometry,
      limits,
      layers: [{ id: "entry", root, localSeconds: 0.625, required: true }],
    });
    assert.equal(later.findings.length, 1);
    assert.deepEqual(later.findings[0]?.paths, paths);
    assert.equal(later.findings[0]?.witness.time?.outputFrame, 15);
    assert.equal(isBlockingInspectionFinding(later.findings[0]!), true);
    assert.ok(later.coverage.some((row) =>
      row.success && row.basis === "static" && row.paths?.join() === paths.join(),
    ));
  } finally {
    box.dispose();
    material.dispose();
  }
});

void test("keeps exact drawn contact within its authored depth visible without releasing deeper overlap", async (): Promise<void> => {
  const geometry: Awaited<ReturnType<typeof AutoMoviePhysicsPhysicalGeometry.prepare>> =
    await AutoMoviePhysicsPhysicalGeometry.prepare();
  const root: THREE.Scene = new THREE.Scene();
  const cuboid: THREE.BoxGeometry = new THREE.BoxGeometry();
  const drawn: THREE.BufferGeometry = new THREE.BufferGeometry().copy(cuboid);
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const thigh: THREE.Mesh = new THREE.Mesh(drawn, material);
  const bench: THREE.Mesh = new THREE.Mesh(drawn, material);
  thigh.name = "thigh";
  bench.name = "bench";
  root.add(thigh, bench);
  const read = (): ReturnType<typeof observePlacedSceneCollisions> => {
    root.updateMatrixWorld(true);
    return observePlacedSceneCollisions({
      time: { filmTime: 0.5 },
      layers: [{
        id: "seated", root, localSeconds: 0.5, required: true,
        allowances: [{ first: thigh.name, second: bench.name, startSeconds: 0, endSeconds: 1, maxPenetration: 0.015 }],
      }],
      geometry,
      limits: { comparisons: 10_000, posedVertices: 5_000, surfaceTriangles: 100_000, sweptCells: 0 },
    });
  };
  try {
    // Stagger the faces to put corners inside the opposite solid. The first
    // overlap is 10 mm along X, inside the 15 mm authored contact allowance.
    thigh.position.set(0.99, 0.1, 0.1);
    const permitted = read().findings;
    assert.deepEqual(permitted.map((finding) => [finding.code, finding.category, isBlockingInspectionFinding(finding)]), [
      ["permitted-contact", "warning", false],
    ]);
    assert.ok(permitted[0]!.witness.point !== undefined);
    thigh.position.x = 0.94;
    const deeper = read().findings;
    assert.deepEqual(deeper.map((finding) => [finding.code, finding.category, isBlockingInspectionFinding(finding)]), [
      ["scene-penetration", "error", true],
    ]);
  } finally {
    cuboid.dispose();
    drawn.dispose();
    material.dispose();
  }
});

void test("checks a valid transform and names its own coverage", () => {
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
    }],
  });
  assert.deepEqual(present.findings, []);
  const addressed = present.coverage.filter((row) => row.paths?.includes("dancer/hand"));
  assert.deepEqual(addressed.map((row) => [row.check, row.success ? "checked" : row.type]), [
    ["authored-transform", "checked"],
  ]);
  assert.ok(present.coverage.some((row) =>
    row.check === "placed-transform" && row.success && row.paths === undefined,
  ));
});

void test("confirms a witness inside equally directed nested shells and clears a reversed cavity", async () => {
  // Nested shells wound alike have degree two at the witness, which an
  // even-odd ray would clear; reversing the inner shell cancels the cavity.
  const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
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
  // a give of 10 mm. Unit boxes are exact displayed solids; the
  // 0.1 m icosahedra are drawn surfaces whose facets lie within 1.3 mm of the
  // sphere, so their depths stay on their side of the give.
  const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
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
    if (declared) bindCollisionJointedBody(body, { parts: [left, right], exclusions: [], give: 0.01 });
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

/**
 * An edge witness between closed drawn surfaces needs triangle work for both
 * crossings and winding.
 *
 * Scenarios:
 *
 * 1. Two perpendicular subdivided beams have no vertices inside each other,
 *    but the thinner beam's longitudinal edges pass inside the thicker beam.
 *    A complete search confirms their penetration.
 * 2. With zero triangle visits, the same pair defers coverage before scanning.
 * 3. With 20 visits, one crossing scan fits, leaving no visits for winding.
 * 4. Translating the same bound geometry preserves the witness at its new
 *    world position.
 * 5. A diagonal beam misses the corner of a box despite their overlapping
 *    world bounds. The boxes in their own frames clear it without a visit.
 * 6. Two octahedra miss each other although their boxes overlap in every
 *    frame. The complete surface query clears the candidate, with no
 *    limit and with exactly the visits it needs alike. One visit less defers it.
 */
test("confirms an edge crossing within its triangle budget and defers it when the budget runs out", async (): Promise<void> => {
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await AutoMoviePhysicsPhysicalGeometry.prepare();
  const root: THREE.Scene = new THREE.Scene();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const thin: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(4, 0.5, 0.25, 1, 2, 1),
    material,
  );
  const thick: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(4, 0.5, 0.5, 1, 2, 1),
    material,
  );
  thin.name = "thin";
  thick.name = "thick";
  thick.rotation.z = Math.PI / 2;
  bindCollisionGeometry(thin.geometry);
  bindCollisionGeometry(thick.geometry);
  root.add(thin, thick);
  root.updateMatrixWorld(true);

  function observe(surfaceTriangles: number | null): IObservation {
    const spent = {
      comparisons: 0,
      posedVertices: 0,
      surfaceTriangles: 0,
      sweptCells: 0,
    };
    const result: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
      AutoMovieRenderInspection.observePlacedSceneCollisions({
        time: { filmTime: 0 },
        layers: [{ id: "main", root, localSeconds: 0 }],
        geometry,
        limits: {
          comparisons: 12_000,
          posedVertices: 100_000,
          surfaceTriangles,
          sweptCells: 1_000,
        },
        spent,
      });
    return { result, spent: spent.surfaceTriangles };
  }

  const complete: IObservation = observe(1_000_000);
  assert.ok(complete.result.findings.some(({ category }) => category === "error"),
  );
  for (const limit of [0, 20]) {
    const bounded: IObservation = observe(limit);
    assert.ok(bounded.result.coverage.some(
        (row) =>
          !row.success &&
          row.type === "deferred" &&
          row.reason === "surface-witness-limit",
      ),
    );
    assert.ok(!bounded.result.findings.some(({ category }) => category === "error"),
    );
    assert.deepEqual(bounded.spent, limit);
  }

  root.position.x = 64;
  root.updateMatrixWorld(true);
  assert.ok(observe(1_000_000).result.findings.some(
      ({ category, witness: { point } }) =>
        category === "error" &&
        point !== undefined &&
        point.x > 62 &&
        point.x < 66,
    ),
  );

  // Every point of the diagonal beam has y - x greater than one.
  // The box occupies x and y in [-0.5, 0.5].
  root.position.x = 0;
  thin.rotation.z = Math.PI / 4;
  thin.position.y = 1.5;
  thick.rotation.z = 0;
  thick.scale.set(0.25, 2, 1);
  root.updateMatrixWorld(true);
  // Their boxes in the world meet, and those in their own frames do not.
  const beside: IObservation = observe(1_000_000);
  assert.deepEqual([beside.spent, beside.result.findings.length], [0, 0]);

  // Two octahedra share 0.99 m along x and y in every frame, and no point.
  for (const mesh of [thin, thick]) {
    mesh.geometry = new THREE.OctahedronGeometry(1);
    bindCollisionGeometry(mesh.geometry);
    mesh.rotation.z = 0;
    mesh.scale.set(1, 1, 1);
  }
  thin.position.y = 0;
  thick.position.set(1.01, 1.01, 0);
  root.updateMatrixWorld(true);
  const clear: IObservation = observe(1_000_000);
  assert.ok(clear.spent > 0,
  );
  assert.deepEqual(clear.result.findings.length,
    0,
  );
  // A limit changes how much is searched, never how: the exact need answers
  // as no limit does, and one visit less leaves the pair not checked.
  assert.deepEqual(observe(null).result, clear.result);
  assert.deepEqual(observe(clear.spent), clear);
  const short: IObservation = observe(clear.spent - 1);
  assert.deepEqual(
    short.result.coverage
      .filter((row) => !row.success && row.code === "surface-witness-limit")
      .map((row) => [...row.paths ?? []].sort()),
    [["thick", "thin"]],
  );
});

test("tells drawn bodies that fill the same room, and clears bodies that touch", async (): Promise<void> => {
  // Each bar has the bounds of the whole box. Equal bars share room without an edge going in.
  // In the whole box the diagonal of the slanted face runs through its centre.
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await AutoMoviePhysicsPhysicalGeometry.prepare();
  const lower: THREE.BufferGeometry = createCollisionPrismGeometry(0, 2);
  const upper: THREE.BufferGeometry = createCollisionPrismGeometry(0, 2, "above");
  const around: THREE.BufferGeometry = new THREE.BufferGeometry().copy(
    new THREE.BoxGeometry(2, 1, 1).translate(1, 0.5, 0.5),
  );
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const observe = (
    other: THREE.BufferGeometry,
    shift: number,
    cache?: IFilmProductionCollisionCache,
  ): readonly (readonly [string, readonly string[]])[] => {
    const root: THREE.Scene = new THREE.Scene();
    for (const [name, mesh] of [
      ["one", new THREE.Mesh(lower, material)],
      ["other", new THREE.Mesh(other, material)],
    ] as const) {
      mesh.name = name;
      mesh.position.x = name === "one" ? 0 : shift;
      root.add(mesh);
    }
    root.updateMatrixWorld(true);
    const { findings, coverage } = observePlacedSceneCollisions({
      time: { filmTime: 0 },
      layers: [{ id: "main", root, localSeconds: 0, required: true }],
      geometry,
      limits: { comparisons: null, posedVertices: null, surfaceTriangles: null, sweptCells: null },
    }, undefined, undefined, cache);
    // Only the frame was supplied. Both paths must disclose the missing motion cells.
    assert.deepEqual(
      coverage.map((row) => [
        row.basis, row.required, row.success ? "checked" : row.type, row.success ? undefined : row.code,
      ]),
      [
        [undefined, true, "checked", undefined],
        ...(findings.length ? [["static", true, "checked", undefined]] : []),
        ["swept", false, "unsupported", "no-certified-motion-cells"],
      ],
    );
    return findings.map(({ code, paths }) => [code, [...paths].sort()]);
  };
  try {
    for (const [name, other, shift, shared] of [
      ["equal bodies in one place", lower, 0, true],
      ["bodies that overlap along their axis", lower, 1, true],
      ["a bar with a diagonal through the centre of the box", around, 0, true],
      ["bodies that touch along a slanted side", upper, 0, false],
      ["bodies end to end", lower, 2, false],
      ["bodies apart", lower, 2.5, false],
    ] as const) {
      const expected = shared ? [["scene-penetration", ["one", "other"]]] : [];
      assert.deepEqual(observe(other, shift), expected, name);
      // The world that a film mount keeps judges alike.
      assert.deepEqual(observe(other, shift, createFilmProductionCollisionCache()), expected, name);
    }
  } finally {
    for (const disposable of [lower, upper, around, material]) disposable.dispose();
  }
});

test("leaves pairs beyond the time not checked and never calls them clear", async (): Promise<void> => {
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await AutoMoviePhysicsPhysicalGeometry.prepare();
  const root: THREE.Scene = new THREE.Scene();
  const box: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  // Four boxes in a row, each 0.1 m inside the next: three overlaps.
  for (const [index, name] of ["a", "b", "c", "d"].entries()) {
    const mesh: THREE.Mesh = new THREE.Mesh(box, material);
    mesh.name = name;
    mesh.position.x = index * 0.9;
    root.add(mesh);
  }
  root.updateMatrixWorld(true);
  const observe = (
    expired?: () => boolean,
  ): AutoMovieRenderInspection.IPlacedSceneCollisionResult =>
    observePlacedSceneCollisions({
      time: { filmTime: 0 },
      layers: [{ id: "main", root, localSeconds: 0 }],
      geometry,
      limits: { comparisons: null, posedVertices: null, surfaceTriangles: null, sweptCells: null },
      ...(expired === undefined ? {} : { expired }),
    });
  try {
    assert.equal(observe().findings.length, 3);
    // The time is over from the start, and one pair is examined all the same.
    const stopped: AutoMovieRenderInspection.IPlacedSceneCollisionResult = observe((): boolean => true);
    assert.equal(stopped.findings.length, 1);
    assert.equal(
      stopped.coverage.filter((row) => !row.success && row.code === "time-limit").length,
      2,
    );
  } finally {
    box.dispose();
    material.dispose();
  }
});

interface IObservation {
  readonly result: AutoMovieRenderInspection.IPlacedSceneCollisionResult;
  readonly spent: number;
}
