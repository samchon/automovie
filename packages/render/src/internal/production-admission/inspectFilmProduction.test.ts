import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import type { IAutoMovieActingRhythmError, IAutoMovieInspectionDiagnostics, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSkinnedMesh } from "../../scene/skeletal/AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderSelectPlacedChecksGripWindow } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksGripWindow";
import { reduceInspectionEpisodes } from "../diagnostic-overlays/reduceInspectionEpisodes";
import { select } from "../diagnostic-overlays/select";
import type { IFilmProductionCollisionCache } from "./IFilmProductionCollisionCache";
import type { IInspectFilmProductionProps } from "./IInspectFilmProductionProps";
import { createFilmProductionCollisionCache } from "./createFilmProductionCollisionCache";
import { inspectFilmProduction } from "./inspectFilmProduction";
import { projectMotionDiagnostics } from "./projectMotionDiagnostics";

test("retains one prepared rhythm episode and draws its measured point only at its frame", async (): Promise<void> => {
  const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 50);
  const production = { scene, camera, seek: (): void => {}, dispose: (): void => {} };
  const collisions: IFilmProductionCollisionCache = createFilmProductionCollisionCache();
  const point = { x: 1, y: 2, z: 3 };
  const warning: IAutoMovieActingRhythmError = {
    domain: "rhythm", kind: "frozen-hold", severity: "warning", span: { start: 0.1, end: 0.3 },
    path: "actor.arm", value: 0, expected: "An active pose",
    reason: "The arm stops in the air", fix: "Add a supported beat",
    location: { subject: "actor", filmTime: 0.2, point },
  };
  const motionDiagnostics = projectMotionDiagnostics([warning], 10, 1);
  const packets: IAutoMovieInspectionDiagnostics[] = Array.from({ length: 5 }, (_, outputFrame) =>
    inspectFilmProduction({
      name: "film",
      production,
      geometry,
      collisions,
      motionDiagnostics,
      sample: {
        scene, camera, time: { filmTime: outputFrame / 10, outputFrame },
        width: 320, height: 320, mode: "delivery",
      },
    }),
  );
  assert.deepEqual(packets.map((packet) => select(packet).length), [0, 0, 1, 0, 0]);
  assert.deepEqual(select(packets[2]), [{ point, color: 0xe6a300, warning: true }]);
  const audit = reduceInspectionEpisodes(packets, 5);
  const rhythm = audit.episodes.filter(({ first }) => first.finding.check === "acting-rhythm");
  assert.equal(rhythm.length, 1);
  assert.equal(rhythm[0]?.samples, 3);
  assert.deepEqual(rhythm[0]?.firstSample, { filmTime: 0.1, outputFrame: 1 });
  assert.deepEqual(rhythm[0]?.worst.finding.witness, {
    time: { filmTime: 0.2 }, interval: { start: 0.1, end: 0.3 }, point,
  });
  const coverage = audit.coverage.filter((range) => range.coverage.check === "acting-rhythm");
  assert.equal(coverage.length, 1);
  assert.equal(coverage[0]?.coverage.basis, undefined);
  assert.equal(coverage[0]?.coverage.required, false);
  assert.equal(audit.hasBlockingFinding, false);
  function capture(
    filmTime: number,
    witnessWindow?: IAutoMovieInspectionDiagnostics.IInterval,
  ): IAutoMovieInspectionDiagnostics {
    return inspectFilmProduction({
      name: "film",
      production,
      geometry,
      collisions,
      motionDiagnostics,
      sample: {
        scene, camera, time: { filmTime },
        width: 320, height: 320, mode: "capture",
        ...(witnessWindow === undefined ? {} : { witnessWindow }),
      },
    });
  }
  const exact: IAutoMovieInspectionDiagnostics = capture(0.19);
  const exactRhythm = exact.findings.find(({ check }) => check === "acting-rhythm");
  assert.deepEqual(exactRhythm?.witness, { time: { filmTime: 0.2 }, interval: { start: 0.1, end: 0.3 } });
  assert.deepEqual(select(exact), []);
  assert.deepEqual(select(capture(0.2)), [{ point, color: 0xe6a300, warning: true }]);
  assert.deepEqual(select(capture(0.19, { start: 0.15, end: 0.25 })), [{ point, color: 0xe6a300, warning: true }]);
});

describe("inspectFilmProduction collision reuse", (): void => {
  test("a separately placed shot cannot supply the next timeline sweep", async (): Promise<void> => {
    const geometry: IInspectFilmProductionProps["geometry"] =
      await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    const box: THREE.BoxGeometry = new THREE.BoxGeometry();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const prop: THREE.Mesh = new THREE.Mesh(box, material);
    prop.name = "prop";
    scene.add(prop);
    const seeks: number[] = [];
    function place(at: number): void {
      seeks.push(at);
      prop.position.x = at;
      scene.updateMatrixWorld(true);
    }
    const production: IInspectFilmProductionProps["production"] = {
      scene, camera, seek: place, dispose: (): void => {},
    };
    function read(
      collisions: IFilmProductionCollisionCache,
      outputFrame: number,
      byShot: boolean,
    ): IAutoMovieInspectionDiagnostics {
      return inspectFilmProduction({
        name: "film", production, fps: 24, geometry, collisions,
        sample: {
          scene, camera, width: 320, height: 320, mode: "delivery",
          time: { filmTime: outputFrame / 24, outputFrame },
          ...(byShot ? {} : { place }),
        },
      });
    }
    try {
      const collisions: IFilmProductionCollisionCache = createFilmProductionCollisionCache();
      place(0);
      read(collisions, 0, false);
      assert.ok(collisions.previous);
      prop.position.x = 8;
      scene.updateMatrixWorld(true);
      read(collisions, 1, true);
      assert.equal(collisions.previous, undefined);
      place(2 / 24);
      seeks.length = 0;
      const warm: IAutoMovieInspectionDiagnostics = read(collisions, 2, false);
      assert.ok(seeks.includes(1 / 24));
      assert.equal(prop.position.x, 2 / 24);
      const warmSeeks: number[] = seeks.slice();
      seeks.length = 0;
      assert.deepEqual(read(createFilmProductionCollisionCache(), 2, false), warm);
      assert.deepEqual(seeks, warmSeeks);
    } finally {
      box.dispose();
      material.dispose();
    }
  });

  test("carries active fitted support and grip roles into their exact collision pairs", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 20);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const contactBox: THREE.BoxGeometry = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    const seatBox: THREE.BoxGeometry = new THREE.BoxGeometry(0.7, 0.2, 0.7);
    const make = (name: string, x: number, y: number, box = contactBox): THREE.Mesh => {
      const mesh = new THREE.Mesh(box, material);
      mesh.name = name;
      mesh.position.set(x, y, 0);
      return mesh;
    };
    const bench: THREE.Mesh = make("bench", 0, -0.1, seatBox);
    const thigh: THREE.Mesh = make("thigh", 0, 0.09);
    const socket: THREE.Group = new THREE.Group();
    socket.position.y = -0.1;
    thigh.add(socket);
    const hand: THREE.Mesh = make("hand", 2, 0.1);
    const held: THREE.Mesh = make("held", 2.19, 0.1);
    const torso: THREE.Mesh = make("torso", -2, 0.1);
    const rail: THREE.Mesh = make("rail", -1.86, 0.1);
    scene.add(bench, thigh, hand, held, torso, rail);
    camera.position.z = 5;
    camera.updateMatrixWorld();
    type Sample = Parameters<NonNullable<Parameters<typeof inspectFilmProduction>[0]["production"]["inspectionChecks"]>>[0];
    function inspect(
      seconds: number,
      handDepth: number,
      badGrip = false,
      options: { misbound?: boolean; layerRoot?: THREE.Group; manualDepth?: number } = {},
    ): IAutoMovieInspectionDiagnostics {
      held.position.x = hand.position.x + 0.2 - handDepth;
      scene.updateMatrixWorld(true);
      const { layerRoot, manualDepth } = options;
      return inspectFilmProduction({
        name: "film",
        production: {
          scene, camera, seek: (): void => {}, dispose: (): void => {},
          ...(layerRoot === undefined ? {} : {
            inspectionLayers: ({ time }: Sample) => [{
              id: "room", root: layerRoot, localSeconds: time.shot!.time,
              shotPath: time.shot!.path,
              ...(manualDepth === undefined ? {} : { allowances: [{
                first: "hand", second: "held", startSeconds: 11, endSeconds: 11.25,
                maxPenetration: manualDepth,
              }] }),
            }],
          }),
          inspectionChecks: (sample: Sample) => AutoMovieRenderInspection.selectPlacedChecks({
            scene, time: sample.time, fps: 30,
            supports: [{
              key: "seat", required: true, path: "seat", maxGap: 0.02, maxSlip: 0.01,
              phases: [{
                from: 0, to: 1, socket, support: bench, anchor: { x: 0, y: 0.1, z: 0 },
                contactParts: options.misbound ? { first: torso, second: rail } : { first: thigh, second: bench },
              }],
            }],
            grips: [{
              key: "hold", required: true, path: "hold", maxDistance: 0.01, maxAngle: 0.01,
              windows: [{
                from: 0, to: 1, hand, prop: held,
                expected: { type: "static", transform: {
                  position: { x: 0.2 - handDepth, y: 0, z: 0 },
                  rotation: badGrip ? { x: 0, y: 1, z: 0, w: 0 } : { x: 0, y: 0, z: 0, w: 1 },
                } },
              }],
            }],
          }),
        },
        geometry,
        collisions: createFilmProductionCollisionCache(),
        sample: {
          scene, camera,
          time: {
            filmTime: seconds,
            ...(layerRoot === undefined ? {} : { shot: { path: "room-shot", time: 10 + seconds * 2 } }),
          },
          width: 320, height: 320, mode: "delivery",
        },
      });
    }
    const pairs = (packet: IAutoMovieInspectionDiagnostics, code: string): readonly (readonly string[])[] =>
      packet.findings.filter((finding) => finding.code === code).map((finding) => finding.paths);
    try {
      const active = inspect(0.5, 0.01, true);
      assert.deepEqual(pairs(active, "permitted-contact"), [["bench", "thigh"], ["hand", "held"]]);
      assert.deepEqual(pairs(active, "scene-penetration"), [["rail", "torso"]]);
      const grip = active.findings.filter(({ code }) => code === "grip-physics-error");
      assert.equal(grip.length, 1);
      assert.ok(grip[0]!.paths.includes("hold.windows[0].angle"));
      assert.deepEqual(grip[0]!.witness?.measurements?.find(({ name }) => name === "angle"),
        { name: "angle", value: Math.PI, limit: 0.01, unit: "rad" });
      const observed = reduceInspectionEpisodes(
        [active, inspect(0.75, 0.012)].map((packet, outputFrame) => ({
          ...packet,
          time: { ...packet.time, outputFrame },
        })),
      );
      const contacts = observed.episodes.filter(({ worst }) => worst.finding.code === "permitted-contact");
      assert.deepEqual(contacts.map(({ samples }) => samples), [2, 2]);
      const deep = inspect(0.5, 0.06);
      assert.deepEqual(pairs(deep, "permitted-contact"), [["bench", "thigh"]]);
      assert.ok(pairs(deep, "scene-penetration").some((pair) => pair.join("/") === "hand/held"));
      const expired = inspect(1, 0.01);
      assert.deepEqual(pairs(expired, "permitted-contact"), []);
      assert.equal(pairs(expired, "scene-penetration").length, 3);
      rail.position.x = -1.81;
      const misbound = inspect(0.5, 0.01, false, { misbound: true });
      assert.deepEqual(pairs(misbound, "permitted-contact"), [["hand", "held"]]);
      assert.ok(pairs(misbound, "scene-penetration").some((pair) => pair.join("/") === "rail/torso"));
      const room: THREE.Group = new THREE.Group();
      room.name = "room";
      room.add(bench, thigh, hand, held, torso, rail);
      scene.add(room);
      const inRoom = inspect(0.5, 0.01, false, { layerRoot: room });
      assert.deepEqual(pairs(inRoom, "permitted-contact"), [["bench", "thigh"], ["hand", "held"]]);
      assert.deepEqual(pairs(inRoom, "scene-penetration"), [["rail", "torso"]]);
      const strict = inspect(0.5, 0.01, false, { layerRoot: room, manualDepth: 0.004 });
      assert.ok(pairs(strict, "scene-penetration").some((pair) => pair.join("/") === "hand/held"));
      const afterManual = inspect(0.75, 0.01, false, { layerRoot: room, manualDepth: 0.004 });
      assert.deepEqual(pairs(afterManual, "permitted-contact"), [["bench", "thigh"], ["hand", "held"]]);
      const manual = inspect(0.5, 0.02, false, { layerRoot: room, manualDepth: 0.025 });
      assert.deepEqual(pairs(manual, "permitted-contact"), [["bench", "thigh"], ["hand", "held"]]);
      assert.equal(pairs(inspect(1, 0.01, false, { layerRoot: room }), "permitted-contact").length, 0);
    } finally {
      contactBox.dispose();
      seatBox.dispose();
      material.dispose();
    }
  });

  test("checks an earlier contact window without replaying the production checks", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 20);
    const shape: THREE.BoxGeometry = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const hand: THREE.Mesh = new THREE.Mesh(shape, material);
    const prop: THREE.Mesh = new THREE.Mesh(shape, material);
    hand.name = "hand";
    prop.name = "held";
    scene.add(hand, prop);
    function inspect(grantEarlierContact: boolean): IAutoMovieInspectionDiagnostics {
      const checkedAt: number[] = [];
      const expectedAt: number[] = [];
      const placedAt: number[] = [];
      function place(seconds: number): void {
        placedAt.push(seconds);
        prop.position.set(2 * (seconds - 0.25), 0.19, 0);
        scene.updateMatrixWorld(true);
      }
      const window: IAutoMovieRenderSelectPlacedChecksGripWindow = {
        from: 0.375, to: 0.75, hand, prop,
        expected: { type: "sampled", sample: (seconds: number): IAutoMovieRigidTransform => {
          expectedAt.push(seconds);
          return {
            position: { x: 2 * (seconds - 0.25), y: 0.19, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          };
        } },
      };
      const contactRoles: NonNullable<IInspectFilmProductionProps["production"]["contactRoles"]> = {
        grips: [{
          key: "held", path: "held", required: true, maxDistance: 0.01, maxAngle: 0.01,
          windows: grantEarlierContact ? [{ ...window, from: 0.125, to: 0.375 }, window] : [window],
        }],
      };
      place(0.5);
      const packet: IAutoMovieInspectionDiagnostics = inspectFilmProduction({
        name: "swept",
        geometry,
        collisions: createFilmProductionCollisionCache(),
        fps: 2,
        sample: { scene, camera, place, time: { filmTime: 0.5, outputFrame: 1 }, width: 320, height: 320, mode: "delivery" },
        production: {
          scene, camera, seek: place, dispose: (): void => {},
          contactRoles,
          inspectionChecks: (sample) => {
            checkedAt.push(sample.time.filmTime);
            return AutoMovieRenderInspection.selectPlacedChecks({
              scene, time: sample.time, fps: 2, ...contactRoles,
            });
          },
        },
      });
      assert.ok(placedAt.includes(0) && placedAt.includes(0.25));
      assert.deepEqual(checkedAt, [0.5]);
      assert.deepEqual(expectedAt, [0.5]);
      return packet;
    }
    try {
      const permitted: IAutoMovieInspectionDiagnostics = inspect(true);
      assert.equal(permitted.findings.some(({ code }) => code === "swept-penetration"), false);
      const unrelated: IAutoMovieInspectionDiagnostics = inspect(false);
      const rejected: IAutoMovieInspectionDiagnostics.IFinding | undefined =
        unrelated.findings.find(({ code }) => code === "swept-penetration");
      assert.deepEqual(rejected?.paths, ["hand", "held"]);
      assert.equal(rejected?.witness.time?.filmTime, 0.25);
    } finally {
      material.dispose();
      shape.dispose();
    }
  });

  test("sequential delivery reuse matches cold single-frame inspection and skips redundant placements", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const floorGeo: THREE.BoxGeometry = new THREE.BoxGeometry(10, 0.2, 10);
    const propGeo: THREE.CylinderGeometry = new THREE.CylinderGeometry(
      0.2,
      0.2,
      0.6,
      12,
    );
    const moverGeo: THREE.IcosahedronGeometry = new THREE.IcosahedronGeometry(
      0.25,
      1,
    );
    const floor: THREE.Mesh = new THREE.Mesh(floorGeo, material);
    floor.name = "floor";
    floor.position.set(0, -0.1, 0);
    const staticProp: THREE.Mesh = new THREE.Mesh(propGeo, material);
    staticProp.name = "prop";
    staticProp.position.set(2, 0.3, 0);
    const mover: THREE.Mesh = new THREE.Mesh(moverGeo, material);
    mover.name = "mover";
    scene.add(floor, staticProp, mover);

    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      45,
      16 / 9,
      0.1,
      50,
    );
    camera.position.set(0, 2, 8);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    let placeCalls: number = 0;
    function place(seconds: number): void {
      ++placeCalls;
      // Slides level over the floor, so each span is proven without bisection,
      // and overlaps staticProp from frame 1 on.
      mover.position.set(1.5 + seconds * 2.4, 0.3, 0);
      scene.updateMatrixWorld(true);
    }

    try {
      const production = { scene, camera, seek: place, dispose: (): void => {} };
      const collisions: IFilmProductionCollisionCache = createFilmProductionCollisionCache();
      const sequential: IAutoMovieInspectionDiagnostics[] = [];
      const motionPlaceCounts: number[] = [];
      for (let frame: number = 0; frame < 5; ++frame) {
        const seconds: number = frame / 24;
        place(seconds);
        const before: number = placeCalls;
        sequential.push(
          inspectFilmProduction({
            name: "film",
            production,
            geometry,
            collisions,
            fps: 24,
            sample: {
              scene,
              camera,
              time: { filmTime: seconds, outputFrame: frame },
              width: 640,
              height: 360,
              mode: "delivery",
              place,
            },
          }),
        );
        motionPlaceCounts.push(placeCalls - before);
      }

      // Every sequential frame after frame 0 reuses the prior snapshotted instant
      // with zero extra placements because no bisection is triggered.
      assert.deepEqual(motionPlaceCounts, [0, 0, 0, 0, 0]);

      // Exact determinism: cold single-frame runs with new collision state
      // report identical findings and coverage on every frame.
      for (let frame: number = 0; frame < 5; ++frame) {
        const seconds: number = frame / 24;
        place(seconds);
        const cold: IAutoMovieInspectionDiagnostics = inspectFilmProduction({
          name: "film",
          production,
          geometry,
          collisions: createFilmProductionCollisionCache(),
          fps: 24,
          sample: {
            scene,
            camera,
            time: { filmTime: seconds, outputFrame: frame },
            width: 640,
            height: 360,
            mode: "delivery",
            place,
          },
        });
        assert.deepEqual(sequential[frame], cold);
      }

      // Moving staticProp invalidates the static rigid-pair cache immediately.
      staticProp.position.set(2, -0.05, 0);
      scene.updateMatrixWorld(true);
      const afterMove: IAutoMovieInspectionDiagnostics = inspectFilmProduction({
        name: "film",
        production,
        geometry,
        collisions,
        fps: 24,
        sample: {
          scene,
          camera,
          time: { filmTime: 5 / 24, outputFrame: 5 },
          width: 640,
          height: 360,
          mode: "delivery",
          place,
        },
      });
      assert.ok(
        afterMove.findings.some(
          (f) => f.paths.includes("floor") && f.paths.includes("prop"),
        ),
      );
    } finally {
      floorGeo.dispose();
      propGeo.dispose();
      moverGeo.dispose();
      material.dispose();
    }
  });

  test("a viewer that draws faster than the film places each film frame once and reports as a fresh mount does", async (): Promise<void> => {
    const geometry: IInspectFilmProductionProps["geometry"] = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    const box: THREE.BoxGeometry = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const [still, mover, extra] = ["still", "mover", "extra"].map((name): THREE.Mesh => {
      const mesh: THREE.Mesh = new THREE.Mesh(box, material);
      mesh.name = name;
      scene.add(mesh);
      return mesh;
    }) as [THREE.Mesh, THREE.Mesh, THREE.Mesh];
    still.rotation.y = 0.3;
    extra.position.y = 9;
    let speed: number = 0;
    let seeks: number[] = [];
    function place(at: number): void {
      seeks.push(at);
      mover.position.x = 1 - speed * at;
      scene.updateMatrixWorld(true);
    }
    const production: IInspectFilmProductionProps["production"] = { scene, camera, seek: place, dispose: (): void => {} };
    function read(collisions: IFilmProductionCollisionCache, filmTime: number): IAutoMovieInspectionDiagnostics {
      place(filmTime);
      seeks = [];
      return inspectFilmProduction({
        name: "film", production, fps: 24, geometry, collisions, now: (): number => 0,
        sample: { scene, camera, width: 320, height: 320, mode: "viewer", time: { filmTime }, place },
      });
    }
    try {
      // Nothing comes near, the mover jumps through the other box, and it leaves again.
      const found: number[] = [];
      for (speed of [0.5, 60]) {
        const kept: IFilmProductionCollisionCache = createFilmProductionCollisionCache();
        const starts: number[] = [];
        for (let i: number = 1; i <= 10; ++i) {
          const warm: IAutoMovieInspectionDiagnostics = read(kept, i / 120);
          if (seeks.length > 0) starts.push(i);
          assert.deepEqual(warm, read(createFilmProductionCollisionCache(), i / 120));
          found.push(warm.findings.length);
        }
        // Film frames 0 and 1 begin the checks of the draws 1 to 5 and 6 to 10.
        // Draw 5 shows film frame 1, so frame 0 alone is placed for a check.
        if (speed === 0.5) assert.deepEqual(starts, [1]);
      }
      assert.ok(found.slice(0, 10).every((count) => count === 0) && found.slice(10).some((count) => count > 0));

      // A repeated second goes on from what it holds. A changed set of parts
      // reads the scene again.
      speed = 0.5;
      const edited: IFilmProductionCollisionCache = createFilmProductionCollisionCache();
      read(edited, 1 / 120);
      assert.deepEqual(seeks, [0, 1 / 120]);
      read(edited, 1 / 120);
      assert.deepEqual(seeks, []);
      extra.visible = false;
      read(edited, 2 / 120);
      assert.deepEqual(seeks, [0, 2 / 120]);
      read(edited, 3 / 120);
      assert.deepEqual(seeks, []);
    } finally {
      box.dispose();
      material.dispose();
    }
  });

  test("a viewer that stands still ends with the report of a capture, however slow the checks are", async (): Promise<void> => {
    const geometry: IInspectFilmProductionProps["geometry"] = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 50);
    camera.position.z = 8;
    scene.add(camera);
    const box: THREE.BoxGeometry = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const ball: THREE.IcosahedronGeometry = new THREE.IcosahedronGeometry(0.2, 2);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const meshes: readonly THREE.Mesh[] = Array.from({ length: 12 }, (_, i): THREE.Mesh => {
      const mesh: THREE.Mesh = new THREE.Mesh(i % 2 === 0 ? ball : box, material);
      mesh.name = `part-${i}`;
      mesh.position.y = Math.floor(i / 2) * 0.41 - 1;
      scene.add(mesh);
      return mesh;
    });
    // One ball jumps through the box beside it, the other balls come nearer.
    function place(at: number): void {
      meshes.forEach((mesh, i): void => {
        if (i % 2 === 0) mesh.position.x = 1 - (i === 4 ? 60 : 1 + i) * at;
      });
      scene.updateMatrixWorld(true);
    }
    // Each look at the clock takes a quarter of a viewer's share or more.
    let time: number = 0;
    function read(
      mode: "viewer" | "capture",
      collisions: IFilmProductionCollisionCache,
    ): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> {
      place(1 / 24);
      const { findings, coverage } = inspectFilmProduction({
        name: "film", fps: 24, geometry, collisions, now: (): number => (time += 1), milliseconds: 4,
        production: {
          scene, camera, seek: place, dispose: (): void => {},
          inspectionCamera: () => ({ targets: [{ path: "ball", target: meshes[0]! }] }),
        },
        sample: { scene, camera, width: 320, height: 320, mode, time: { filmTime: 1 / 24 }, place },
      });
      return { findings, coverage };
    }
    try {
      const exact: ReturnType<typeof read> = read("capture", createFilmProductionCollisionCache());
      assert.deepEqual(
        exact.findings.map(({ code, paths }) => [code, paths]),
        [["swept-penetration", ["part-4", "part-5"]]],
      );
      const kept: IFilmProductionCollisionCache = createFilmProductionCollisionCache();
      const first: ReturnType<typeof read> = read("viewer", kept);
      assert.ok(first.coverage.some((row) => !row.success && row.code === "time-limit"));
      let last: ReturnType<typeof read> = first;
      for (let i: number = 0; i < 40; ++i) last = read("viewer", kept);
      assert.deepEqual(last, exact);
    } finally {
      box.dispose();
      ball.dispose();
      material.dispose();
    }
  });

  test("does not reuse previous instant across a live skinned mesh", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const boxGeo: THREE.BoxGeometry = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const count: number = boxGeo.getAttribute("position").count;
    boxGeo.setAttribute(
      "skinIndex",
      new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4),
    );
    const weights: Float32Array = new Float32Array(count * 4);
    for (let i: number = 0; i < count; ++i) weights[i * 4] = 1;
    boxGeo.setAttribute(
      "skinWeight",
      new THREE.Float32BufferAttribute(weights, 4),
    );
    const skin: AutoMovieRenderSkinnedMesh = new AutoMovieRenderSkinnedMesh(
      boxGeo,
      material,
    );
    skin.name = "skin";
    const bone: THREE.Bone = new THREE.Bone();
    bone.name = "root";
    skin.add(bone);
    scene.add(skin);
    scene.updateMatrixWorld(true);
    skin.bind(new THREE.Skeleton([bone]));

    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      45,
      1,
      0.1,
      20,
    );
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    let placeCalls: number = 0;
    function place(seconds: number): void {
      ++placeCalls;
      bone.position.x = seconds;
      skin.invalidatePose();
      scene.updateMatrixWorld(true);
    }

    try {
      const production = { scene, camera, seek: place, dispose: (): void => {} };
      const collisions: IFilmProductionCollisionCache = createFilmProductionCollisionCache();
      place(0);
      inspectFilmProduction({
        name: "skin-film",
        production,
        geometry,
        collisions,
        fps: 24,
        sample: {
          scene,
          camera,
          time: { filmTime: 0, outputFrame: 0 },
          width: 320,
          height: 320,
          mode: "delivery",
          place,
        },
      });
      place(1 / 24);
      const before: number = placeCalls;
      inspectFilmProduction({
        name: "skin-film",
        production,
        geometry,
        collisions,
        fps: 24,
        sample: {
          scene,
          camera,
          time: { filmTime: 1 / 24, outputFrame: 1 },
          width: 320,
          height: 320,
          mode: "delivery",
          place,
        },
      });
      // Because the skinned mesh surface is not snapshotted, frame 1 still
      // places `from` and restores `to`.
      assert.ok(placeCalls - before >= 2);
    } finally {
      boxGeo.dispose();
      material.dispose();
    }
  });
});
