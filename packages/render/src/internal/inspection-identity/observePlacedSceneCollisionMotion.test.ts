import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieRenderInspection,
  AutoMovieRenderSkinnedMesh,
} from "../../index";
import * as THREE from "three";

/**
 * `AutoMovieRenderInspection.observePlacedSceneCollisionMotion` searches the
 * span between two placed instants for the first contact of moving meshes.
 *
 * Scenarios:
 *
 * 1. A box that stays 3 m from another through the span gives no finding.
 * 2. A box that travels from 3 m to -3 m, clear at both instants but through the
 *    other box between them, gives a finding; contact at an instant itself is
 *    left to the placed-frame observation.
 * 3. A cached sphere-envelope pair needs the exact endpoint pose before its drawn
 *    surface can clear it. A rigid mover's surface is read from its world
 *    matrix taken at collection, so no placement replays the endpoint; a stock
 *    skinned mover's is read from its live pose, so the endpoint is placed
 *    again first. The replay may mount another scene with the same names.
 * 4. Exhausted replay budget is deferred, and only the drawn pose is restored.
 * 5. Three boxes overlap along X and are separated along Y. The observer spends
 *    three pair visits to reject them all, and defers when fewer visits fit.
 *
 */
test("finds the first contact between two placed instants within its replay and pair budgets", async (): Promise<void> => {
  const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
  function run(endX: number) {
    const root: THREE.Scene = new THREE.Scene();
    const still: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial(),
    );
    const mover: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial(),
    );
    still.name = "still";
    mover.name = "mover";
    root.add(still, mover);
    function place(seconds: number): void {
      mover.position.x = 3 + (endX - 3) * seconds;
      root.updateMatrixWorld(true);
    }
    // The drawn instant is the one already placed when the span is observed.
    place(1);
    const spent = {
      placements: 0,
      depth: 0,
      comparisons: 0,
      posedVertices: 0,
      surfaceTriangles: 0,
    };
    const result = AutoMovieRenderInspection.observePlacedSceneCollisionMotion({
      time: { filmTime: 1 },
      fromSeconds: 0,
      continuous: true,
      place,
      layers: (seconds: number) => [
        { id: "main", root, localSeconds: seconds },
      ],
      geometry,
      limits: {
        placements: 64,
        depth: 8,
        comparisons: 12_000,
        posedVertices: 100_000,
        surfaceTriangles: 1_000_000,
      },
      spent,
    });
    return { count: result.findings.length, placements: spent.placements };
  }
  assert.deepEqual(run(3), { count: 0, placements: 1 });
  assert.ok(run(-3).count > 0);
  for (const skin of [false, true]) {
    const observed = envelopeEpisode(skin, 64);
    assert.deepEqual(
      observed.sought.slice(0, 4),
      skin ? [0, 1, 0.5, 1] : [0, 0.5, 1],
    );
    assert.equal(observed.finalX, 0.85);
    assert.equal(observed.spent, observed.sought.length - 1);
    assert(
      observed.result.findings.some(
        ({ paths, witness }) =>
          paths.includes("mover") &&
          paths.includes("sphere") &&
          witness.time?.filmTime === 0.5,
      ),
    );
  }
  const exhausted = envelopeEpisode(false, 1);
  assert.deepEqual(exhausted.sought, [0, 1]);
  assert.equal(exhausted.finalX, 0.85);
  assert.equal(exhausted.spent, 1);
  assert.deepEqual(exhausted.result.findings, []);
  assert(
    exhausted.result.coverage.some(
      (row) =>
        !row.success &&
        row.type === "deferred" &&
        row.reason === "motion-placement-limit",
    ),
  );

  const separated: THREE.Scene = new THREE.Scene();
  const box: THREE.BoxGeometry = new THREE.BoxGeometry();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  for (let i: number = 0; i < 3; ++i) {
    const mesh: THREE.Mesh = new THREE.Mesh(box, material);
    mesh.name = `box-${i}`;
    mesh.position.y = i * 3;
    separated.add(mesh);
  }
  separated.updateMatrixWorld(true);
  for (const comparisons of [0, 2, 3]) {
    const limits: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits = {
      placements: 1,
      depth: 0,
      comparisons,
      posedVertices: 0,
      surfaceTriangles: 0,
    };
    const spent: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits = {
      ...limits,
    };
    const result: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
      AutoMovieRenderInspection.observePlacedSceneCollisionMotion({
        time: { filmTime: 1 },
        fromSeconds: 0,
        continuous: true,
        place: (): void => {},
        layers: (localSeconds: number) => [
          { id: "separated", root: separated, localSeconds, required: true },
        ],
        geometry,
        limits,
        spent,
      });
    assert.deepEqual(result.findings, []);
    assert.equal(spent.comparisons, comparisons);
    assert.deepEqual(result.coverage, [
      {
        check: "collision",
        key: '["separated","motion"]',
        required: true,
        ...(comparisons === 3
          ? { success: true, basis: "swept" }
          : {
              success: false,
              type: "deferred",
              code: "motion-comparison-limit",
              reason: "motion-comparison-limit",
            }),
      },
    ]);
  }
  material.dispose();
  box.dispose();

  function envelopeEpisode(skin: boolean, placements: number) {
    const material = new THREE.MeshBasicMaterial();
    const moverGeometry = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    const count = moverGeometry.getAttribute("position").count;
    moverGeometry.setAttribute(
      "skinIndex",
      new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4),
    );
    const weights = new Float32Array(count * 4);
    for (let vertex = 0; vertex < count; vertex++) weights[vertex * 4] = 1;
    moverGeometry.setAttribute(
      "skinWeight",
      new THREE.Float32BufferAttribute(weights, 4),
    );
    const sphereGeometry = new THREE.SphereGeometry(1, 32, 16);
    const sought: number[] = [];
    let root = new THREE.Scene();
    let finalX: number = 0;
    function place(seconds: number): void {
      sought.push(seconds);
      // Both the native scene and same-named mesh are replaced on every seek.
      root = new THREE.Scene();
      const sphere = new THREE.Mesh(sphereGeometry, material);
      sphere.name = "sphere";
      root.add(sphere);
      const mover = skin
        ? new AutoMovieRenderSkinnedMesh(moverGeometry, material)
        : new THREE.Mesh(moverGeometry, material);
      mover.name = "mover";
      finalX = seconds === 1 ? 0.85 : -2 + 2.85 * seconds;
      mover.position.y = 0.85;
      root.add(mover);
      if (mover instanceof AutoMovieRenderSkinnedMesh) {
        const bone = new THREE.Bone();
        bone.name = "joint";
        mover.add(bone);
        root.updateMatrixWorld(true);
        mover.bind(new THREE.Skeleton([bone]));
        bone.position.x = finalX;
        mover.invalidatePose();
      } else mover.position.x = finalX;
      root.updateMatrixWorld(true);
    }
    place(1);
    sought.length = 0;
    const spent = {
      placements: 0,
      depth: 0,
      comparisons: 0,
      posedVertices: 0,
      surfaceTriangles: 0,
    };
    const result = AutoMovieRenderInspection.observePlacedSceneCollisionMotion({
      time: { filmTime: 1 },
      fromSeconds: 0,
      continuous: true,
      place,
      layers: (seconds) => [
        { id: "main", root, localSeconds: seconds, required: true },
      ],
      geometry,
      limits: {
        placements,
        depth: 8,
        comparisons: 12_000,
        posedVertices: 100_000,
        surfaceTriangles: 1_000_000,
      },
      spent,
    });
    material.dispose();
    moverGeometry.dispose();
    sphereGeometry.dispose();
    return { result, sought, finalX, spent: spent.placements };
  }
});

/**
 * A sheet and a needle that both lie diagonally in their world boxes, so each
 * box is far thicker than the way of the needle. The needle is clear of the
 * sheet at both instants and crosses it between them.
 */
test("finds a needle that crosses a thin diagonal sheet by a small motion", (): void => {
  const root: THREE.Scene = new THREE.Scene();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const turn: THREE.Matrix4 = new THREE.Matrix4().makeRotationFromEuler(
    new THREE.Euler(0.6, 0.7, 0.5),
  );
  const sheet: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 0.0001, 2, 2, 1).applyMatrix4(turn),
    material,
  );
  const needle: THREE.Mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.001, 0.001, 0.3, 8).applyMatrix4(turn),
    material,
  );
  sheet.name = "sheet";
  needle.name = "needle";
  root.add(sheet, needle);
  const normal: THREE.Vector3 = new THREE.Vector3(0, 0, 1).applyMatrix4(turn);
  function place(seconds: number): void {
    needle.position.copy(normal).multiplyScalar(0.01 * (seconds - 0.5));
    root.updateMatrixWorld(true);
  }
  place(1);
  const result: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
    AutoMovieRenderInspection.observePlacedSceneCollisionMotion({
      time: { filmTime: 1 },
      fromSeconds: 0,
      continuous: true,
      place,
      layers: (localSeconds: number) => [{ id: "main", root, localSeconds }],
      geometry: { contact: (): never => assert.fail("both are drawn surfaces") },
      limits: {
        placements: null,
        depth: 2,
        comparisons: null,
        posedVertices: null,
        surfaceTriangles: null,
      },
    });
  assert.deepEqual(result.findings.map(({ paths }) => paths), [["needle", "sheet"]]);
  sheet.geometry.dispose();
  needle.geometry.dispose();
  material.dispose();
});

/**
 * Two bars cross two posts, each within one fiftieth of the span: from 0.8 to 0.82
 * and a little later. Physics tells these times from the ends alone.
 */
test("places the scene only within the time in which a pair can meet, once for all pairs", (): void => {
  const root: THREE.Scene = new THREE.Scene();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const post: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const bar: THREE.BoxGeometry = new THREE.BoxGeometry(0.01, 0.5, 0.5);
  const movers: THREE.Mesh[] = [0, 5].map((y: number, i: number): THREE.Mesh => {
    const still: THREE.Mesh = new THREE.Mesh(post, material);
    const mover: THREE.Mesh = new THREE.Mesh(bar, material);
    still.name = `post-${i}`;
    mover.name = `bar-${i}`;
    still.position.y = mover.position.y = y;
    root.add(still, mover);
    return mover;
  });
  const placed: number[] = [];
  /** How high the bars are lifted at a second between the ends. */
  let lift: (seconds: number) => number = () => 0;
  function place(seconds: number): void {
    placed.push(seconds);
    for (const [i, mover] of movers.entries()) {
      mover.position.x = -40.905 + 50.5 * (seconds - 0.002 * i);
      mover.position.z = lift(seconds);
    }
    root.updateMatrixWorld(true);
  }
  function observe(): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
    place(1);
    placed.length = 0;
    return AutoMovieRenderInspection.observePlacedSceneCollisionMotion({
      time: { filmTime: 1 },
      fromSeconds: 0,
      continuous: true,
      place,
      layers: (localSeconds: number) => [{ id: "main", root, localSeconds }],
      geometry: { contact: (): never => assert.fail("both are drawn surfaces") },
      limits: {
        placements: null,
        depth: 2,
        comparisons: null,
        posedVertices: null,
        surfaceTriangles: null,
      },
    });
  }
  const { findings } = observe();
  // Halving comes to 13/16 after 1/2, 3/4 and 7/8, at which neither bar touches its post.
  assert.deepEqual(
    findings.map(({ paths, witness: { time, interval } }) => [paths, time?.filmTime, interval]),
    [0, 1].map((i) => [[`bar-${i}`, `post-${i}`], 0.8125, { start: 0.75, end: 0.875 }]),
  );
  assert.deepEqual(placed, [0, 0.8125, 1]);

  // They really go over the posts, which only the placed instants show.
  lift = (seconds: number): number => 4 * seconds * (1 - seconds) * 4;
  const over = observe();
  assert.deepEqual(over.findings, []);
  assert.ok(over.coverage.every(({ success }) => success));
  assert.deepEqual(placed, [0, 0.8125, 1]);
  for (const disposable of [material, post, bar]) disposable.dispose();
});

/**
 * A pair that touches is never proven by halving its span: its parts are at
 * distance zero at every instant. The plane between them proves it at once.
 */
test("proves a ball that slides on a floor without any instant between", (): void => {
  const root: THREE.Scene = new THREE.Scene();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const floor: THREE.Mesh = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.2, 24), material);
  const ball: THREE.Mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 2), material);
  floor.name = "floor";
  ball.name = "ball";
  root.add(floor, ball);
  const placed: number[] = [];
  function place(seconds: number): void {
    placed.push(seconds);
    ball.position.set(0.02 * seconds, 0.35, 0);
    root.updateMatrixWorld(true);
  }
  place(1);
  placed.length = 0;
  const result: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
    AutoMovieRenderInspection.observePlacedSceneCollisionMotion({
      time: { filmTime: 1 },
      fromSeconds: 0,
      continuous: true,
      place,
      layers: (localSeconds: number) => [{ id: "main", root, localSeconds }],
      geometry: { contact: (): never => assert.fail("both are drawn surfaces") },
      limits: {
        placements: null,
        depth: 2,
        comparisons: null,
        posedVertices: null,
        surfaceTriangles: null,
      },
    });
  assert.deepEqual(result.findings, []);
  assert.ok(result.coverage.every(({ success }) => success));
  assert.deepEqual(placed, [0, 1]);
  floor.geometry.dispose();
  ball.geometry.dispose();
  material.dispose();
});
