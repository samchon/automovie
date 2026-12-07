import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderCaptureFolder,
  AutoMovieRenderInspection,
} from "@automovie/render";
import { AutoMovieCliFile, AutoMovieCliReview } from "automovie";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";
import * as THREE from "three";

/*
 * A picked review mark joins three packages: the CLI review writes the mark,
 * Render's capture grammar and folder draw its one cell, and Render's
 * inspection hits the drawn Three scene. Only a real skinned actor shows that
 * the receipt names what the reviewer pointed at and that the record's own
 * request reproduces it.
 */
void describe("picked review mark", () => {
  void test("names the actor's hand and the floor, reproduces them from the record and re-picks a moved actor", async () => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-review-pick-"));
    try {
      const stage: IPickStage = createPickStage();
      async function publish(bytes: string): Promise<void> {
        const file: string = path.join(root, "film.mp4");
        await fs.writeFile(file, bytes);
        const digest: string = await AutoMovieCliFile.hash(file);
        // An audit of six frames at 24000/1001 frames per second.
        await fs.writeFile(
          path.join(root, "render-report.json"),
          JSON.stringify({
            subject: "scene",
            video: "film.mp4",
            status: "published",
            source: { sha256: digest },
            delivery: {
              source: { sha256: digest },
              passed: true,
              expected: { frameCount: 6, frameRate: [24_000, 1001] },
              streams: {
                video: {
                  success: true,
                  continuous: true,
                  start: { ticks: 0, timeBase: [1, 24_000] },
                  end: { ticks: 6006, timeBase: [1, 24_000] },
                },
              },
            },
          }),
        );
      }
      async function pick(pairs: [string, string][]) {
        const options = AutoMovieCliReview.readOptions(new Map(pairs));
        assert.ok(options.type !== "inspector");
        return AutoMovieCliReview.reviewFile({
          options,
          root,
          env: {},
          capture: (args: readonly string[]) => capturePick(stage, args),
        });
      }

      await publish("picked");
      const marked = await pick([
        ["file", "film.mp4"],
        ["at", "0.18"],
        ["note", "The cup goes through her hand"],
        ["pick", `${stage.hand.u}:${stage.hand.v},${stage.floor.u}:${stage.floor.v}`],
        ["module", "src/subjects.ts"],
        ["out", "picked"],
      ]);
      assert.deepEqual(
        marked.picks?.results.map((result: IAutoMovieInspectionPick) =>
          result.hits.map((hit) => [hit.path, hit.node, hit.bone?.name ?? null]),
        ),
        [[["actor/body", "actor", "hand"]], [["floor", "floor", null]]],
      );

      const recorded: { request: [string, string][] } = JSON.parse(
        await fs.readFile(path.join(root, "picked", "pick", "record.json"), "utf8"),
      );
      const again = await capturePick(stage, [
        "--out",
        path.join(root, "reproduced"),
        ...recorded.request.flatMap(([key, value]): string[] => [`--${key}`, value]),
      ]);
      assert.deepEqual(JSON.parse(again.text).rows[0].picks, marked.picks?.results);

      await publish("picked again");
      stage.actor.position.x += 1;
      stage.scene.updateMatrixWorld(true);
      const repicked = await pick([
        ["mark", "picked/review.json"],
        ["file", "film.mp4"],
        ["at", "0.18"],
        ["out", "repicked"],
      ]);
      assert.deepEqual(
        repicked.picks?.results.map((result: IAutoMovieInspectionPick) => result.hits.map((hit) => hit.path)),
        [[], ["floor"]],
      );
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });
});

/** The synthetic delivered subject a reviewer points at. */
interface IPickStage {
  /** A floor 1.5 m below the lens and an actor before it. */
  scene: THREE.Scene;

  /** The delivery camera, 5 m back on +Z. */
  camera: THREE.PerspectiveCamera;

  /** The actor's root, which a re-render moves. */
  actor: THREE.Group;

  /** The picture point of the actor's hand. */
  hand: IAutoMovieInspectionPickPoint;

  /** The picture point of empty floor. */
  floor: IAutoMovieInspectionPickPoint;
}

/**
 * A floor and an actor whose two-bone strip ends in the bone `hand`, with the
 * picture points of the hand, 0.1 m below the strip's top, and of empty floor 2
 * m in front of the actor.
 */
function createPickStage(): IPickStage {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    60,
    16 / 9,
    0.1,
    100,
  );
  camera.position.set(0, 0, 5);
  const floor: THREE.Mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  );
  floor.name = "floor";
  floor.position.y = -1.5;
  // Rows run from the top: y = 2 on the hand, y = 1 shared, y = 0 the shoulder.
  const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(0.2, 2, 1, 2);
  geometry.translate(0, 1, 0);
  geometry.setAttribute(
    "skinIndex",
    new THREE.Uint16BufferAttribute(
      [1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      4,
    ),
  );
  geometry.setAttribute(
    "skinWeight",
    new THREE.Float32BufferAttribute(
      [
        1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0, 1,
        0, 0, 0,
      ],
      4,
    ),
  );
  const body: THREE.SkinnedMesh = new THREE.SkinnedMesh(
    geometry,
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  );
  body.name = "body";
  const shoulder: THREE.Bone = new THREE.Bone();
  shoulder.name = "shoulder";
  const hand: THREE.Bone = new THREE.Bone();
  hand.name = "hand";
  hand.position.set(0, 1, 0);
  shoulder.add(hand);
  body.add(shoulder);
  const actor: THREE.Group = new THREE.Group();
  actor.name = "actor";
  actor.position.set(0, -1, 0);
  actor.add(body);
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(floor, actor);
  scene.updateMatrixWorld(true);
  body.bind(new THREE.Skeleton([shoulder, hand]));
  camera.updateMatrixWorld();
  function at(point: THREE.Vector3): IAutoMovieInspectionPickPoint {
    const projected: THREE.Vector3 = point.project(camera);
    return { u: (projected.x + 1) / 2, v: (1 - projected.y) / 2 };
  }
  return {
    scene,
    camera,
    actor,
    hand: at(new THREE.Vector3(0, 0.9, 0)),
    floor: at(new THREE.Vector3(0, -1.5, 2)),
  };
}

/**
 * Capture as `automovie capture` would with these tokens, drawing the stage in
 * memory: the capture grammar reads the request, so it refuses what the
 * command refuses, and each cell's picks are the stage's.
 */
async function capturePick(stage: IPickStage, args: readonly string[]): Promise<{ file: string; text: string }> {
  const values: Map<string, string> = AutoMovieRenderCapture.readArguments(
    args,
  );
  const out: string = values.get("out")!;
  for (const key of ["out", "module", "props"]) values.delete(key);
  const plan: IAutoMovieCapturePlan = AutoMovieRenderCapture.plan({
    request: AutoMovieRenderCapture.parsePlanRequest(values),
    subject: {
      name: "scene",
      durationSeconds: 1,
      fps: 24,
      width: 64,
      height: 36,
      views: [],
      drawables: [],
      marks: [],
    },
    cuts: [],
  });
  await AutoMovieRenderCapture.run({
    plan,
    draw: async (cell: IAutoMovieCaptureCell): Promise<IAutoMovieCaptureDrawing> => ({
      picture: {
        width: 64,
        height: 36,
        pixels: new Uint8ClampedArray(64 * 36 * 4).fill(255),
      },
      labels: [],
      picks: cell.request.pick.map(
        (point: IAutoMovieInspectionPickPoint): IAutoMovieInspectionPick =>
          AutoMovieRenderInspection.pick({
            scene: stage.scene,
            camera: stage.camera,
            point,
          }),
      ),
    }),
    folder: await AutoMovieRenderCaptureFolder.open({ storage: fs, root: out, round: null, compare: null }),
    revision: "r",
    match: "cell",
  });
  const file: string = path.join(out, "record.json");
  return { file, text: await fs.readFile(file, "utf8") };
}
