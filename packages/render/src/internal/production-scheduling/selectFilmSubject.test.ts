import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMovieCompiledEffect,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieFilmView,
  IAutoMovieModel,
  IAutoMovieModelPublication,
  IAutoMoviePartUse,
  IAutoMovieProductionReader,
  IAutoMovieSequence,
  IAutoMovieShot,
  IAutoMovieStaging,
  IAutoMovieFilmOptics,
  IAutoMovieFluidDomain,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundEvent,
  IAutoMovieSoftBodySurface,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieFluidFeature,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawSubject } from "../../draw/IAutoMovieRenderDrawSubject";
import { AutoMovieRenderDrawnSource } from "../../film/AutoMovieRenderDrawnSource";
import { AutoMovieRenderFilm } from "../../film/AutoMovieRenderFilm";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { IAutoMovieRenderSurfaces } from "../../film/IAutoMovieRenderSurfaces";
import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { AutoMovieRenderScenePass } from "../../scene/viewer/AutoMovieRenderScenePass";
import type { IImageProxy } from "../image-proxy/IImageProxy";
import type { ICertifiedModelLod } from "../model-lod/ICertifiedModelLod";
import { mixFilmSound } from "../dialogue-audio/mixFilmSound";
import { requireVideoValue } from "../test/requireVideoValue";
import { observePlacedInspection } from "../draw-session/observePlacedInspection";
import { describeDrawScene } from "../draw-session/describeDrawScene";
import { filmEffectRecipe } from "../test/engine/filmEffectRecipe";
import { compileTestProduction } from "../test/engine/compileTestProduction";
import { createTestProduction } from "../test/engine/createTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { flameNodeName } from "../semantic-mask/flameNodeName";
import { maskRoots } from "../semantic-mask/maskRoots";
import { SCENE_NODE_IDS } from "../semantic-mask/SCENE_NODE_IDS";
import { readSceneMedia } from "../volumetric-lighting/readSceneMedia";
import { createModel } from "../test/engine/createModel";
import { prepareFilmSurfaceGraphics } from "./prepareFilmSurfaceGraphics";
import { selectFilmSubject } from "./selectFilmSubject";

interface IRecord {
  seeks: number[];
  shotSeeks: [string, number, number][];
  optics: number[];
  disposed: number;
}

function film(
  extra: Partial<IAutoMovieRenderFilmProduction> = {},
  size: Pick<IAutoMovieRenderFilm, "width" | "height"> = {},
): { film: IAutoMovieRenderFilm; record: IRecord } {
  const record: IRecord = { seeks: [], shotSeeks: [], optics: [], disposed: 0 };
  return {
    record,
    film: {
      durationSeconds: 4,
      fps: 24,
      ...size,
      create: async (): Promise<IAutoMovieRenderFilmProduction> => ({
        scene: new THREE.Scene(),
        camera: new THREE.PerspectiveCamera(),
        seek: (seconds: number): void => void record.seeks.push(seconds),
        seekShot: (shot: string, time: number, seconds: number): void =>
          void record.shotSeeks.push([shot, time, seconds]),
        optics: (seconds: number): IAutoMovieFilmOptics => {
          record.optics.push(seconds);
          return { ev100: 12, toneMapping: "none" };
        },
        dispose: (): void => void record.disposed++,
        ...extra,
      }),
    },
  };
}

describe("selectFilmSubject", (): void => {
  test.each(["seek", "seekShot", "bodies", "material", "light"])(
    "does not certify the same reader across different %s implementations",
    async (change): Promise<void> => {
      const production = compileTestProduction([{ shot: "a", duration: 1 }], 4);
      let disposals = 0;
      async function mount(edit: boolean) {
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
        camera.position.z = 4;
        const material = new THREE.MeshLambertMaterial({
          color: edit && change === "material" ? 0 : 0xffffff,
        });
        const object = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, 0.1), material);
        object.position.x = -0.5;
        const light = new THREE.AmbientLight(0xffffff, edit && change === "light" ? 0 : 1);
        scene.add(object, light);
        const mounted = await AutoMovieRenderFilm.subject("same", {
          durationSeconds: 1, fps: 4, width: 4, height: 4,
          create: async () => ({
            scene, camera,
            playback: {
              production,
              bodies: () => ({
                ball: {
                  object,
                  write(_sample, second) {
                    object.position.x = edit && change === "bodies" && second > 0 ? 0.5 : -0.5;
                  },
                },
              }),
            },
            seek(second) {
              camera.position.x = edit && change === "seek" && second > 0 ? 1 : 0;
            },
            seekShot(_shot, second) {
              camera.position.x = edit && change === "seekShot" && second > 0 ? 1 : 0;
            },
            dispose() {
              ++disposals;
              material.dispose();
              object.geometry.dispose();
            },
          }),
        }).create();
        try {
          const described = describeDrawScene("same", mounted);
          const samples: number[] = [];
          for (const second of [0.75, 0, 0.75]) {
            if (change === "seekShot") await mounted.seekShot!("a", second, second);
            else await mounted.seek(second);
            camera.updateMatrixWorld();
            scene.updateMatrixWorld();
            const ray = new THREE.Raycaster();
            ray.setFromCamera(new THREE.Vector2(-0.5, 0), camera);
            samples.push(ray.intersectObject(object).length ? material.color.r * light.intensity : 0);
          }
          return { described, samples };
        } finally {
          mounted.dispose();
        }
      }
      const before = await mount(false);
      const after = await mount(true);
      assert.deepEqual(before.samples, [1, 1, 1]);
      assert.deepEqual(after.samples, [0, ["material", "light"].includes(change) ? 0 : 1, 0]);
      assert.deepEqual(before.described, after.described);
      assert.deepEqual(after.described.schedule?.frameDependencies, [
        { startFrame: 0, endFrame: 4, complete: false, identity: null, files: [] },
      ]);
      assert.equal(disposals, 2);
    },
  );

  test("prepares a shared report once on first inspection and projects each occurrence", async (): Promise<void> => {
    const costs: number[][] = [];
    for (const count of [8, 16]) {
      let descriptions: number = 0;
      let projections: number = 0;
      const plays = Array.from({ length: count }, (_, i) => {
        const rate = i % 2 === 0 ? 1 : 2;
        return { shot: "same", start: i / count, rate, duration: rate * 4 / count };
      });
      const base = stageTestProduction(createTestProduction(plays), {
        "play-0": { bodies: [], report: { statements: [{
          statement: { path: ["lift"], passes: [] }, answers: [], removed: null, assumed: [],
          get unread() { ++descriptions; return ["speed"]; },
        }] } },
      });
      const first = base.staging("play-0");
      assert.ok(first.success);
      const methods: Pick<IAutoMovieProductionReader, "staging" | "project" | "stagingLoads"> = {
        staging: () => first,
        project: (entry, interval) => {
          ++projections;
          return base.project(entry, interval);
        },
        stagingLoads: () => assert.fail("A report needs no forces"),
      };
      const production = Object.assign(Object.create(base) as IAutoMovieProductionReader, methods);
      const { film: source, record } = film({ playback: { production } });
      const mounted = await AutoMovieRenderFilm.subject("repeat", source).create();
      try {
        assert.deepEqual([descriptions, projections], [0, 0]);
        for (const index of [count - 1, 0, count - 1]) {
          const filmTime = (index + 0.5) * 4 / count;
          const result = mounted.inspectPlaced?.({
            time: { filmTime }, scene: mounted.scene, camera: mounted.camera,
            width: 320, height: 320, mode: "capture", collisions: "frame",
          });
          const rows = result?.findings.filter(({ check }) => check === "staging-report");
          assert.deepEqual(rows?.map(({ key }) => key), [JSON.stringify([`play-${index}`, "unread", 0])]);
          assert.deepEqual(rows?.[0]?.witness.interval, { start: 4 * index / count, end: 4 * (index + 1) / count });
        }
      } finally {
        mounted.dispose();
      }
      assert.equal(record.disposed, 1);
      costs.push([descriptions, projections]);
    }
    assert.deepEqual(costs, [[1, 8], [1, 16]]);
  });

  test("shares the staged plays among placement, contacts and reports only within one mount", async (): Promise<void> => {
    const base = stageTestProduction(createTestProduction([
      { shot: "same", duration: 2 }, { shot: "same", duration: 2, start: 1 },
    ]), { "play-0": { bodies: ["cart"] }, "play-1": { bodies: ["cart"] } });
    const plays: string[] = [];
    const methods: Pick<IAutoMovieProductionReader, "staging" | "stagingLoads"> = {
      staging: (id) => {
        plays.push(id);
        return base.staging(id);
      },
      stagingLoads: () => assert.fail("No force marks were requested."),
    };
    const production = Object.assign(Object.create(base) as IAutoMovieProductionReader, methods);
    const subject = selectFilmSubject("film", film({ playback: { production } }).film,
      () => ({ success: true, value: [] }));
    for (let mount = 0; mount < 2; mount++) {
      plays.length = 0;
      const scene = await subject.create();
      try {
        for (const second of [0, 2, 3, 1]) {
          await scene.seek(second);
          const result = scene.inspectPlaced?.({
            scene: scene.scene, camera: scene.camera, width: 320, height: 320,
            time: { filmTime: second }, mode: "capture", collisions: "frame",
          });
          assert.ok(result?.findings.some(({ code }) => code === "body-undrawn"));
        }
        assert.deepEqual(plays, ["play-0", "play-1"]);
      } finally {
        scene.dispose();
      }
    }
  });

  test("starts each mount of a retained production without the collision state of another", async (): Promise<void> => {
    const source: ReturnType<typeof film> = film();
    const production: IAutoMovieRenderFilmProduction = await source.film.create();
    const box: THREE.BoxGeometry = new THREE.BoxGeometry();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    for (const [name, y] of [["lower", 0], ["upper", 0.9]] as const) {
      const mesh: THREE.Mesh = new THREE.Mesh(box, material);
      mesh.name = name;
      mesh.position.y = y;
      production.scene.add(mesh);
    }
    production.scene.updateMatrixWorld(true);
    const subject: IAutoMovieRenderDrawSubject = selectFilmSubject("f", {
      ...source.film,
      create: async (): Promise<IAutoMovieRenderFilmProduction> => production,
    });
    async function mountAndInspect(): Promise<IAutoMovieInspectionDiagnostics | undefined> {
      const mounted: IAutoMovieRenderDrawScene = await subject.create();
      try {
        return mounted.inspectPlaced?.({
          scene: mounted.scene, camera: mounted.camera, width: 320, height: 320,
          time: { filmTime: 0 }, mode: "delivery", collisions: "frame",
        });
      } finally {
        mounted.dispose();
      }
    }
    try {
      const first: IAutoMovieInspectionDiagnostics | undefined = await mountAndInspect();
      assert.ok(first?.findings.some(({ paths }) => paths.includes("lower") && paths.includes("upper")));
      assert.deepEqual(await mountAndInspect(), first);
      assert.equal(source.record.disposed, 2);
    } finally {
      box.dispose();
      material.dispose();
    }
  });

  test("clamps a staged placement once across readiness, seek and body placement", async (): Promise<void> => {
    const production = createTestProduction([{ shot: "yard", duration: 3, rate: 0.75 }]);
    const ready: number[] = [];
    const source = film({
      playback: { production },
      ready: async (seconds): Promise<void> => { ready.push(seconds); },
    });
    let reads = 0;
    const subject = await selectFilmSubject("film", {
      ...source.film,
      get durationSeconds() {
        reads++;
        return 4;
      },
    }, () => ({ success: true, value: [] })).create();
    try {
      const counts: number[] = [];
      for (const size of [8, 16]) {
        reads = 0;
        for (let i = 0; i < size; i++) {
          await subject.seek(-1);
          await subject.seekShot!("yard", 3, 5, "play-0");
        }
        counts.push(reads);
      }
      assert.deepEqual(ready, Array.from({ length: 24 }, () => [0, 4]).flat());
      assert.deepEqual(source.record.seeks, Array.from({ length: 24 }, () => 0));
      assert.deepEqual(source.record.shotSeeks, Array.from({ length: 24 }, () => ["yard", 3, 4]));
      assert.deepEqual(counts, [16, 32]);
    } finally {
      subject.dispose();
    }
  });

  test("clamps every film-time reader into the film's closed interval and keeps the shot-local second", async (): Promise<void> => {
    const { film: source, record } = film();
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject("f", source).create();
    await mounted.seek(-1);
    mounted.place?.(9);
    await mounted.seek(2.5);
    await mounted.seekShot?.("s", 7, 6);
    mounted.optics?.(-3);
    assert.deepEqual(record.seeks, [0, 4, 2.5]);
    assert.deepEqual(record.shotSeeks, [["s", 7, 4]]);
    assert.deepEqual(record.optics, [0]);
  });

  test("waits until a second is ready before it places the film there", async (): Promise<void> => {
    const waits: number[] = [];
    let open: () => void = (): void => undefined;
    const { film: source, record } = film({
      ready: (seconds: number): Promise<void> => {
        waits.push(seconds);
        return new Promise((resolve): void => {
          open = resolve;
        });
      },
    });
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject("f", source).create();
    const placed: Promise<void> = mounted.seek(9);
    await Promise.resolve();
    assert.deepEqual([waits, record.seeks], [[4], []]);
    open();
    await placed;
    assert.deepEqual(record.seeks, [4]);
    const shot: Promise<void> | undefined = mounted.seekShot?.("s", 7, 2);
    open();
    await shot;
    assert.deepEqual([waits, record.shotSeeks], [[4, 2], [["s", 7, 2]]]);
    // Between two pictures the host places without waiting.
    mounted.place?.(1);
    assert.deepEqual([waits.length, record.seeks], [2, [4, 1]]);
  });

  test("mounts the film's timing, a 1280x720 default raster and only the hooks the production supplies", async (): Promise<void> => {
    const bare: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film().film).create();
    assert.deepEqual(
      [bare.durationSeconds, bare.fps, bare.width, bare.height],
      [4, 24, 1280, 720],
    );
    for (const key of ["delivery", "sound", "voices", "cut", "sequence", "playedCues", "views", "shading", "beforeDraw"] as const)
      assert.equal(key in bare, false, key);
    const sized: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film({}, { width: 640, height: 360 }).film).create();
    assert.deepEqual([sized.width, sized.height], [640, 360]);
  });

  test("adds the mark kinds of its staged plays after the production's own", async (): Promise<void> => {
    const plain: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film({ markKinds: ["prop"] }).film).create();
    assert.deepEqual(plain.markKinds, ["prop"]);
    const production: IAutoMovieProductionReader = stageTestProduction(
      createTestProduction([{ shot: "yard", duration: 4 }]), { "play-0": { bodies: ["cart"] } });
    const full: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film({ markKinds: ["prop"], playback: { production } }).film).create();
    assert.deepEqual(full.markKinds, ["prop", "joint", "bone", "contact", "force"]);
  });

  test("draws the level of a surface at each placed frame beside the film's soft props", async (): Promise<void> => {
    const surface = (domain: string, step: number): IAutoMovieSoftBodySurface => ({
      domain, step,
      bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 0 } },
      mesh: { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2], skin: null },
    });
    const surfaces: IAutoMovieRenderSurfaces = {
      detail: { pixels: 1, lookahead: 0.5, promotions: 1, demotion: { seconds: 1, share: 0.5 } },
      interval: 0.5,
      sources: () => [{
        id: "sail",
        bounds: () => ({ min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 0 } }),
        levels: [{ id: "full", drift: 0, open: () => () => [{ subject: "sail", surface: surface("sail", 0), status: "derived" }] }],
      }],
    };
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film({
      playback: { production: createTestProduction([{ shot: "a", duration: 4 }]) },
      drawn: [
        AutoMovieRenderDrawnSource.softProps("flag", () => [{ subject: "flag", surface: surface("flag", 0), status: "derived" }]),
        AutoMovieRenderDrawnSource.surfaces("rigging", surfaces),
      ],
    }).film).create();
    const names = (): string[] => mounted.scene.children.map(({ name }: THREE.Object3D): string => name);
    await mounted.seek(1);
    assert.deepEqual(names(), ["soft:flag", "soft:sail"]);
    await mounted.seekShot?.("a", 2, 2);
    assert.deepEqual(names(), ["soft:flag", "soft:sail"]);
    mounted.dispose();

    const bare: ReturnType<typeof film> = film({ drawn: [AutoMovieRenderDrawnSource.surfaces("rigging", surfaces)] });
    const undressed: IAutoMovieRenderDrawScene = await selectFilmSubject("f", bare.film).create();
    assert.deepEqual(readDrawFaults(undressed.scene).map(({ code }) => code), ["surface-undrawn"]);
    undressed.dispose();
  });

  test("writes the bodies of a staged play after each placement and names one without a model", async (): Promise<void> => {
    const written: (readonly [string, number])[] = [];
    const production: IAutoMovieProductionReader = stageTestProduction(
      createTestProduction([{ shot: "yard", start: 1, duration: 3 }]), { "play-0": { bodies: ["cart", "horse"] } });
    const { film: source, record } = film({ playback: { production, bodies: () => ({
      cart: { write: (sample): void => {
        if (sample.type === "present") written.push([`after ${record.seeks.length + record.shotSeeks.length}`, sample.frames[0]!]);
      } },
    }) } });
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject("f", source).create();
    try {
      await mounted.seek(0.5);
      mounted.place?.(1);
      await mounted.seekShot?.("yard", 2.5, 1.5);
      assert.deepEqual(written, [["after 1", 1.5], ["after 2", 2], ["after 3", 2.5]]);
      const report = mounted.inspectPlaced?.({
        time: { filmTime: 1.5 }, scene: mounted.scene, camera: mounted.camera, width: 320, height: 180, mode: "viewer",
      });
      assert.deepEqual(report?.findings.filter(({ check }) => check === "staged-body").map(({ code, paths }) => [code, paths]),
        [["body-undrawn", ["horse"]]]);
    } finally {
      mounted.dispose();
    }
  });

  test("tells how far each bound actor of the shown play stands in its open sound", async (): Promise<void> => {
    const rig = {
      rig: { sounds: [{ id: "aa", values: [{ of: "jaw", value: 20 }] }, { id: "bark", values: [{ of: "jaw", value: 10 }] }] },
      links: [], coordinates: [{ of: "jaw", axis: null, rest: 0 }], shares: [],
    };
    const production: IAutoMovieProductionReader = stageTestProduction(
      createTestProduction([{ shot: "yard", duration: 4 }]), { "play-0": {
        bodies: ["ann", "rex", "cart", "gone"], gone: ["gone"], values: [5],
        motion: { bodies: [
          { id: "ann", rig }, { id: "rex", rig }, { id: "cart", rig: { ...rig, rig: {} } }, { id: "gone", rig },
        ] as unknown as IAutoMovieStagedMotion["bodies"] },
      } });
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film({ playback: { production }, sound: {
      lines: [], cues: [], speakers: [
        { speaker: "a", actor: "ann" }, { speaker: "b", actor: "rex", sound: "bark" },
        { speaker: "c", actor: "cart" }, { speaker: "d", actor: "gone" }, { speaker: "e", actor: "nobody" },
      ],
    } }).film).create();
    try {
      await mounted.seek(1);
      assert.deepEqual(mounted.voices?.(), [0.25, 0.5, null, null, null]);
    } finally {
      mounted.dispose();
    }
  });

  test("gives each mount its own production and forwards dispose", async (): Promise<void> => {
    const { film: source, record } = film();
    const subject = selectFilmSubject("f", source);
    const [a, b] = await Promise.all([subject.create(), subject.create()]);
    assert.notEqual(a.scene, b.scene);
    a.dispose();
    assert.equal(record.disposed, 1);
  });

  test("observes late inspection callbacks on consecutive draws at the same second", async (): Promise<void> => {
    const production = await film().film.create();
    const mounted = await selectFilmSubject("f", {
      durationSeconds: 4, fps: 24, create: async () => production,
    }).create();
    const calls: string[] = [];
    try {
      const observe = () => observePlacedInspection(mounted, 0.5, "capture", undefined, false, () => {});
      observe();
      production.inspectionLayers = () => { calls.push("layers"); return []; };
      production.inspectionChecks = () => { calls.push("checks"); return []; };
      production.inspectionCamera = () => { calls.push("camera"); return { targets: [] }; };
      production.inspectPlaced = (sample) => {
        calls.push("placed");
        return { time: sample.time, scope: "late", findings: [], coverage: [] };
      };
      observe();
      assert.deepEqual(calls.sort(), ["camera", "checks", "layers", "placed"]);
    } finally {
      mounted.dispose();
    }
  });

  test("leaves refused cues absent and reports their source while the production remains playable", async (): Promise<void> => {
    const playback: NonNullable<IAutoMovieRenderFilmProduction["playback"]> = {
      production: createTestProduction([{ shot: "q", duration: 4 }]),
    };
    const { film: source, record } = film({ playback });
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject(
      // A copy of a production has no retained events, so the film refuses it.
      "f", source, (compiler, reader) => compiler.events({ ...reader }),
    ).create();
    assert.equal(record.disposed, 0);
    assert.equal(mounted.playedCues, undefined);
    assert.equal(mounted.events, undefined);
    await mounted.seek(1);
    assert.deepEqual(record.seeks, [1]);
    const diagnostics = mounted.inspectPlaced?.({
      time: { filmTime: 1 }, scene: mounted.scene, camera: mounted.camera,
      width: mounted.width, height: mounted.height, mode: "viewer",
    });
    const finding = diagnostics?.findings.find((entry): boolean => entry.check === "playback-cue-admission");
    assert.ok(finding?.source?.path);
    assert.ok(finding.source.reason.length);
    mounted.dispose();
    assert.equal(record.disposed, 1);
  });

  test("reports an unavailable inspection play only during capture and delivery", async (): Promise<void> => {
    const { film: source, record } = film({
      playback: { production: createTestProduction([{ shot: "studio", duration: 4 }]) },
      inspectionAttention: { entryId: "absent", subjects: ["cart"], interval: { start: 0, end: 4 }, paths: {} },
    });
    const mounted = await selectFilmSubject("inspection", source).create();
    try {
      const sample = {
        time: { filmTime: 1 }, scene: mounted.scene, camera: mounted.camera,
        width: mounted.width, height: mounted.height,
      };
      const preview = mounted.inspectPlaced?.({ ...sample, mode: "viewer" });
      assert.ok(preview);
      assert.ok(!preview.findings.some(({ check }) => check === "attention-admission"));
      for (const mode of ["capture", "delivery"] as const) {
        const diagnostics = mounted.inspectPlaced?.({ ...sample, mode });
        const finding = diagnostics?.findings.find(({ check }) => check === "attention-admission");
        assert.ok(finding?.source);
        assert.equal(finding.source.domain, "compiler");
        assert.equal(finding.category, "error");
        assert.equal(finding.message, finding.source.reason);
      }
    } finally {
      mounted.dispose();
    }
    assert.equal(record.disposed, 1);
  });

  test("preserves a projection execution error alongside a disposal error", async (): Promise<void> => {
    const failing = film({
      playback: {
        get production(): IAutoMovieProductionReader {
          throw new Error("projection failed");
        },
      },
      dispose: (): void => { throw new Error("dispose failed"); },
    });
    await assert.rejects(selectFilmSubject("f", failing.film).create(), (error: unknown): boolean => {
      assert.ok(error instanceof AggregateError);
      assert.equal(error.message, "Played cue projection and film disposal both failed");
      assert.deepEqual(error.errors.map((entry: Error): string => entry.message), ["projection failed", "dispose failed"]);
      return true;
    });
  });

  test("lists every event its sequence plays, whatever happens at it, beside the production's own", async (): Promise<void> => {
    const production = createTestProduction([{ shot: "yard", start: 1, duration: 2, rate: 2 }]);
    const own: IAutoMovieRenderDrawScene.IEvent = { id: "slate", seconds: 0, label: "Slate" };
    const seen: IAutoMovieCompilerFilm.IEvent[] = [{
      id: "thunder", entryId: "play-0", shotId: "yard", shotSecond: 2,
      filmSecond: 2, productionSecond: 0.5, frame: 12,
    }];
    const mounted = await selectFilmSubject(
      "film", film({ playback: { production }, events: [own] }).film,
      (_compiler, reader) => {
        assert.equal(reader, production);
        return { success: true, value: seen };
      },
    ).create();
    try {
      assert.deepEqual(mounted.events, [
        own,
        { id: "thunder", seconds: 0.5, source: `${seen[0]!.entryId}/yard`, label: "thunder" },
      ]);
      assert.deepEqual(mounted.playedCues, []);
    } finally {
      mounted.dispose();
    }
  });

  test("projects staged events on the retained trim and 2x production clock", async (): Promise<void> => {
    const staged: IAutoMovieStagedEvent = {
      second: 2, statement: { path: ["offer"], passes: [] }, kind: "begin", bodies: Int32Array.of(0),
      relation: -1, normal: null, point: { x: 1, y: 2, z: 3 }, impulse: null, speed: null,
    };
    const production = createTestProduction([{ shot: "handoff", start: 1, duration: 2, rate: 2 }]);
    const discontinuities: readonly IAutoMovieClassifyPlaybackBoundary.IDiscontinuity[] =
      [{ shot: "handoff", seconds: 1.625 }];
    const mounted = await selectFilmSubject(
      "film", film({ playback: { production, discontinuities } }).film,
      () => ({ success: true, value: [{
        id: "offer", entryId: "play-0", shotId: "handoff", shotSecond: 2,
        filmSecond: 2, productionSecond: 0.5, frame: 12, staged,
      }] }),
    ).create();
    try {
      assert.deepEqual(mounted.playedCues, [
        {
          id: "offer", kind: "begin", bodies: ["ball"], point: { x: 1, y: 2, z: 3 }, normal: null, impulse: null, speed: null,
          entry: 0, shot: "handoff", shotTime: 2, globalTime: 0.5,
        },
      ]);
      assert.equal(mounted.production, production);
      assert.equal(mounted.trailDiscontinuities, discontinuities);
      assert.deepEqual(mounted.cut?.entries, [
        { entry: 0, shot: "handoff", start: 0, played: 1, offset: 1, playbackRate: 2 },
      ]);
    } finally {
      mounted.dispose();
    }
  });

  test("draws each declared shot's effects and water at its shot second, bit-exactly again at that second", async (): Promise<void> => {
    const effects: readonly IAutoMovieCompiledEffect[] = [{
      version: 1,
      id: "mist",
      zone: "yard",
      kind: "fog",
      bounds: { min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 1, z: 1 } },
      seed: 3,
      recipe: filmEffectRecipe(),
      start: 0,
      end: 2,
      intensity: { from: 1, to: 1 },
      fixedStepDuration: 1 / 24,
      digest: "mist",
    }];
    // A walled two-cell dam with one upward jet, flowing from step zero.
    const dam: IAutoMovieFluidDomain = {
      version: 1,
      id: "dam",
      units: "meter",
      grid: { columns: 2, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
      solver: { fixedStepDuration: 0.1, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 20 },
      boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
      bed: [0, 0],
      depth: [1, 0],
      solid: [false, false],
      sources: [],
      drains: [],
      emitters: [
        {
          id: "jet",
          column: 0,
          row: 0,
          rate: 10,
          lifetime: 1,
          speed: 1,
          direction: { x: 0, y: 1, z: 0 },
          spread: 0,
          size: 0.02,
          seed: 7,
        },
      ],
    };
    const pool: IAutoMovieFluidFeature = {
      id: "pool",
      environment: "house",
      space: "court",
      domain: "dam",
      mode: "simulated",
      boundaries: [],
      material: null,
    };
    // Film second s shows shot second 0.25 + 2 s.
    const playback: IAutoMovieRenderFilmProduction["playback"] = {
      production: createTestProduction([
        { shot: "pond", start: 0.25, duration: 1.75, rate: 2 },
        { shot: "other", duration: 1 },
      ]),
    };
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject(
      "f",
      film({ playback, drawn: [AutoMovieRenderDrawnSource.shotEffects("water", {
        pond: { effects, fluidDomains: [dam], fluidFeatures: [pool] },
      })] }).film,
    ).create();
    const group: THREE.Object3D | undefined = mounted.scene.getObjectByName("shot-effects");
    assert.ok(group !== undefined);
    const drawn = (): { name: string; visible: boolean; values: number[] }[] =>
      group.children.map((object: THREE.Object3D) => {
        const values: number[] = [];
        if (object instanceof THREE.InstancedMesh) {
          values.push(...object.instanceMatrix.array.slice(0, object.count * 16));
          // Only an effect's particles carry an opacity; a water drop does not.
          if (object.geometry.hasAttribute("automovieOpacity"))
            values.push(...object.geometry.getAttribute("automovieOpacity").array.slice(0, object.count));
        } else if (object instanceof THREE.Mesh || object instanceof THREE.Points)
          values.push(...object.geometry.getAttribute("position").array);
        return { name: object.name, visible: object.visible, values };
      });
    try {
      assert.deepEqual(
        group.children.map((object: THREE.Object3D): string => object.name),
        ["effect:yard:mist", "fluid:dam", "fluid-drops"],
      );
      await mounted.seekShot!("pond", 0.5, 0.125);
      const early = drawn();
      assert.deepEqual(
        early.filter((object) => !object.visible || object.values.length === 0).map((object) => object.name),
        [],
      );
      const water: THREE.Object3D | undefined = group.getObjectByName("fluid:dam");
      assert.ok(water instanceof THREE.Mesh);
      const bounds: THREE.Box3 | null = water.geometry.boundingBox;
      assert.ok(bounds !== null);
      assert.deepEqual([bounds.min.x, bounds.max.x, bounds.min.z, bounds.max.z], [0, 2, 0, 1]);
      await mounted.seekShot!("pond", 1, 0.375);
      assert.notDeepStrictEqual(drawn(), early);
      // The film second 0.125 shows the same shot second, replayed from zero.
      await mounted.seek(0.125);
      assert.deepStrictEqual(drawn(), early);
      // The second shot starts after 1.75 source seconds at double rate.
      await mounted.seekShot!("other", 0.5, 1.375);
      assert.ok(group.children.every((object: THREE.Object3D): boolean => !object.visible));
    } finally {
      mounted.dispose();
    }
    assert.equal(mounted.scene.getObjectByName("shot-effects"), undefined);
  });

  test("draws a film whose event sound lacks its playback and names that", async (): Promise<void> => {
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject("film", film({ eventSound: true }).film).create();
    assert.equal(mounted.prepareSoundEvents, undefined);
    assert.deepEqual(readDrawFaults(mounted.scene).map(({ code }) => code), ["event-sound-missing"]);
    mounted.dispose();
  });

  test("lowers the event its played shot realizes onto the film's frames, and the mix plays it with no cue", async (): Promise<void> => {
    const source = {
      shot: "shot:fixture",
      events: [
        { id: "early", seconds: 0.5 },
        {
          id: "knock", seconds: 2,
          sound: { source: { type: "graph", seconds: 0.05, node: { type: "oscillator", hz: 1000 } } },
        },
      ],
    } as const;
    const subject: IAutoMovieRenderDrawScene = await selectFilmSubject(
      "film",
      film({
        eventSound: true,
        playback: {
          production: compileTestProduction([{ ...source, start: 1, duration: 2, rate: 2 }]),
        },
      }).film,
    ).create();
    let lowered: IAutoMovieMixFilmSound.IEvents;
    try {
      const prepared: IAutoMovieMixFilmSound.IEventPreparation = subject.prepareSoundEvents!();
      assert.ok(prepared.success);
      lowered = prepared.value;
    } finally {
      subject.dispose();
    }
    // The trimmed entry plays shot second 1 onward at twice the rate from
    // film second zero, so shot second 2 sounds at film second 0.5: frame 12.
    assert.deepEqual(lowered.events.map(
        (event: IAutoMovieProductionSoundEvent): [string, number] => [event.id, event.frame],
      ), [["0:shot:fixture:knock", 12]]);
    // The camera stands 4 m from the ball.
    assert.ok(nclose(lowered.events[0]!.distanceMeters, 4, 1e-12));

    // The untrimmed occurrence includes both events.
    const whole: IAutoMovieRenderDrawScene = await selectFilmSubject(
      "film",
      film({
        eventSound: true,
        playback: { production: compileTestProduction([{ ...source, duration: 4 }]) },
      }).film,
    ).create();
    try {
      const prepared: IAutoMovieMixFilmSound.IEventPreparation = whole.prepareSoundEvents!();
      assert.ok(prepared.success);
      assert.deepEqual(prepared.value.events.map(
          (event: IAutoMovieProductionSoundEvent): number => event.frame,
        ), [12, 48]);
    } finally {
      whole.dispose();
    }

    const mixed: IAutoMovieMixFilmSound.IResult = requireVideoValue(await mixFilmSound({
      sound: { lines: [], cues: [], speakers: [] },
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 96,
      read: async (path: string): Promise<Uint8Array> => {
        throw new Error(`unexpected read of ${path}`);
      },
      events: lowered,
    }));
    assert.deepEqual(mixed.plan.events, lowered.events);
    assert.ok(mixed.analysis.samplePeak > 0, "the knock is audible in the mix");
  });

  test("bridges Film view instances and unmounted draws into scene once without duplicating existing draws (#8760)", async (): Promise<void> => {
    const baseModel: IAutoMovieModel = createModel();
    const existingDrawModel: IAutoMovieModel = { ...baseModel, id: "existing-prop" };
    const extraDrawModel: IAutoMovieModel = { ...baseModel, id: "extra-prop" };
    const redRestModel = {
      ...baseModel,
      archetype: "tree",
      id: "same-id",
      name: "red-pine",
      cells: new Map(),
      affordances: [],
      entity: null,
      materials: [{ ...baseModel.materials[0]!, baseColor: { r: 1, g: 0, b: 0, a: 1, hex: null } }],
      images: [],
      properties: null,
      masses: {},
      friction: null,
      kineticFriction: null,
      surfaces: {},
      frictions: {},
      yields: {},
      material: null,
      restitution: null,
      drag: null,
      contact: null,
      fractures: [],
      spans: [],
      stems: {},
      dimensions: {},
      provenance: { bands: {}, models: {}, figures: {}, units: {} },
    };
    const blueRestModel = {
      ...redRestModel,
      name: "blue-pine",
      materials: [{ ...baseModel.materials[0]!, baseColor: { r: 0, g: 0, b: 1, a: 1, hex: null } }],
    };
    const pubRed: IAutoMovieModelPublication = {
      key: "pub-red",
      model: redRestModel,
    };
    const pubBlue: IAutoMovieModelPublication = {
      key: "pub-blue",
      model: blueRestModel,
    };
    const plantedRed: IAutoMovieCompilerEnvironment.IInstances = {
      path: ["terrain", "grove"],
      frame: {
        position: { x: 4, y: 0, z: -2 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      prototypes: [{ id: "pine", model: pubRed }],
      transforms: Array.from({ length: 6 }, (_, i) => ({
        id: `plant-${i}`,
        prototype: "pine",
        translation: { x: i * 1.5, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      })),
    };
    const plantedBlue: IAutoMovieCompilerEnvironment.IInstances = {
      path: ["terrain", "north"],
      frame: {
        position: { x: -4, y: 0, z: -2 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      prototypes: [{ id: "pine", model: pubBlue }],
      transforms: Array.from({ length: 4 }, (_, i) => ({
        id: `plant-${i}`,
        prototype: "pine",
        translation: { x: -i * 1.5, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      })),
    };

    const plantedShotB: IAutoMovieCompilerEnvironment.IInstances = {
      path: ["terrain", "grove"],
      frame: {
        position: { x: 20, y: 0, z: -2 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      prototypes: [{ id: "pine", model: pubBlue }],
      transforms: [
        {
          id: "plant-0",
          prototype: "pine",
          translation: { x: 3, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      ],
    };

    const base = createTestProduction([
      { shot: "shot-a", start: 0, rate: 1, duration: 2 },
      { shot: "shot-b", start: 0, rate: 1, duration: 2 },
    ]);
    let layerCallsA: number = 0;
    let shotBRefusedOnce: boolean = false;
    const production: IAutoMovieProductionReader = Object.assign(
      Object.create(base) as IAutoMovieProductionReader,
      {
        layer(entryId: string, productionSecond: number) {
          if (entryId === "play-0") {
            ++layerCallsA;
            return {
              success: true as const,
              value: {
                type: "play" as const,
                entry: "play-0",
                shot: "shot-a",
                view: {
                  shotId: "shot-a",
                  shotSecond: productionSecond,
                  draws: [
                    { placement: "scene/existing-prop", model: existingDrawModel },
                    { placement: "scene/extra-prop", model: extraDrawModel },
                  ],
                  instances: [plantedRed, plantedBlue],
                },
              },
            };
          }
          // First read of shot-b refuses transiently; later valid second must NOT be poisoned!
          if (!shotBRefusedOnce) {
            shotBRefusedOnce = true;
            return {
              success: false as const,
              value: null,
              errors: [{
                domain: "compiler" as const,
                kind: "film" as const,
                severity: "error" as const,
                path: "play-1",
                value: productionSecond,
                expected: "valid shot-b sample",
                reason: "transient refusal",
                fix: "retry at valid time",
              }],
            };
          }
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entry: "play-1",
              shot: "shot-b",
              view: {
                shotId: "shot-b",
                shotSecond: productionSecond - 2,
                draws: [],
                instances: [plantedShotB],
              },
            },
          };
        },
      },
    );

    const scene: THREE.Scene = new THREE.Scene();
    const existingGroup: THREE.Group = new THREE.Group();
    existingGroup.name = "scene/existing-prop";
    SCENE_NODE_IDS.set(existingGroup, "scene/existing-prop");
    scene.add(existingGroup);

    const { film: source } = film({ scene, playback: { production } });
    const mounted: IAutoMovieRenderDrawScene = await AutoMovieRenderFilm.subject("planted-film", source).create();
    try {
      await mounted.seek(0.5);
      // Repeated seek in the same entry must not re-read layer or duplicate instances.
      await mounted.seek(1.0);
      assert.equal(layerCallsA, 1);

      const nodeMatches = (id: string, root: THREE.Object3D = mounted.scene): THREE.Object3D[] => {
        const found: THREE.Object3D[] = [];
        root.traverse((obj: THREE.Object3D): void => {
          if (SCENE_NODE_IDS.get(obj) === id) found.push(obj);
        });
        return found;
      };
      // Existing scene draw is never duplicated; unmounted draw and all 6 + 1 instances appear once.
      assert.equal(nodeMatches("scene/existing-prop").length, 1);
      assert.strictEqual(nodeMatches("scene/existing-prop")[0], existingGroup);
      assert.equal(nodeMatches("scene/extra-prop").length, 1);
      for (let i: number = 0; i < 6; ++i)
        assert.equal(nodeMatches(`terrain/grove/plant-${i}`).length, 1);
      assert.equal(nodeMatches("terrain/north/plant-0").length, 1);

      // Verify shared geometry across the 6 red pines, and distinct material color vs blue pine
      // despite identical prototype id ("pine") and model id ("same-id").
      const firstMesh = (obj: THREE.Object3D): THREE.Mesh => {
        let found: THREE.Mesh | undefined;
        obj.traverse((c: THREE.Object3D): void => {
          if (found === undefined && c instanceof THREE.Mesh) found = c;
        });
        assert.ok(found);
        return found;
      };
      const red0 = firstMesh(nodeMatches("terrain/grove/plant-0")[0]!);
      const red5 = firstMesh(nodeMatches("terrain/grove/plant-5")[0]!);
      const blue0 = firstMesh(nodeMatches("terrain/north/plant-0")[0]!);
      assert.strictEqual(red0.geometry, red5.geometry);
      assert.notStrictEqual(red0.geometry, blue0.geometry);
      assert.notDeepEqual(
        (red0.material as THREE.MeshStandardMaterial).color.toArray(),
        (blue0.material as THREE.MeshStandardMaterial).color.toArray(),
      );

      // Verify actual picking round trip on all 10 real shot addresses (6 red + 4 blue)
      // through AutoMovieRenderInspection.pick: every occurrence resolves its exact authored address.
      const tenAddresses: readonly string[] = [
        ...Array.from({ length: 6 }, (_, i) => `terrain/grove/plant-${i}`),
        ...Array.from({ length: 4 }, (_, i) => `terrain/north/plant-${i}`),
      ];
      mounted.scene.updateMatrixWorld(true);
      const pickCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
      for (const address of tenAddresses) {
        const targetObj = nodeMatches(address)[0]!;
        const box = new THREE.Box3().setFromObject(targetObj);
        const center = box.getCenter(new THREE.Vector3());
        pickCam.position.set(center.x, center.y, center.z + 5);
        pickCam.lookAt(center);
        pickCam.updateMatrixWorld(true);
        const picked = AutoMovieRenderInspection.pick({
          scene: mounted.scene,
          camera: pickCam,
          point: { u: 0.5, v: 0.5 },
        });
        assert.ok(picked.hits.length >= 1, `expected pick hit for ${address}`);
        const nodeAttr = picked.hits[0]!.attributes.find((a) => a.id === "node");
        assert.equal(nodeAttr?.value, address);
      }

      // Switching to shot-b: first seek hits transient refusal (hides shot-a, preserves
      // refusal findings in inspectPlaced diagnostics, and does not poison shot-b).
      await mounted.seek(2.2);
      const rootA = mounted.scene.getObjectByName("environment:draw-groups:play-0");
      assert.ok(rootA !== undefined && rootA.visible === false);
      const refusedDiag = mounted.inspectPlaced?.({
        time: { filmTime: 2.2 },
        scene: mounted.scene,
        camera: mounted.camera,
        width: 320,
        height: 320,
        mode: "capture",
        collisions: "frame",
      });
      assert.ok(
        refusedDiag?.findings.some(
          (f) => f.check === "environment-draw-groups" && f.message.includes("transient refusal"),
        ),
      );
      // Next valid seek in shot-b mounts shot-b's shared path "terrain/grove/plant-0" with its own transform!
      await mounted.seek(2.5);
      const rootB = mounted.scene.getObjectByName("environment:draw-groups:play-1");
      assert.ok(rootB !== undefined && rootB.visible === true);
      const bMatches = nodeMatches("terrain/grove/plant-0", rootB);
      assert.equal(bMatches.length, 1);
      bMatches[0]!.updateWorldMatrix(true, false);
      const bWorld = new THREE.Vector3().setFromMatrixPosition(bMatches[0]!.matrixWorld);
      assert.equal(bWorld.x, 23);

      // A/B/A return to shot-a restores shot-a visible and hides shot-b cleanly.
      await mounted.seek(0.75);
      assert.equal(rootA.visible, true);
      assert.equal(rootB.visible, false);
    } finally {
      mounted.dispose();
    }
    // Disposal cleans up all mounted environment draw groups while leaving caller's existing prop intact.
    assert.equal(mounted.scene.getObjectByName("environment:draw-groups:play-0"), undefined);
    assert.equal(mounted.scene.getObjectByName("environment:draw-groups:play-1"), undefined);
    assert.strictEqual(mounted.scene.getObjectByName("scene/existing-prop"), existingGroup);
  });

  test("automatically admits certified #8763 LOD and profitable #8764 baked image proxies from ordinary Film views without manual hooks, preserving picking, shadows and non-beauty passes", async (): Promise<void> => {
    // Build a dense welded planar mesh model (8x8 grid = 128 tris) for #8763 N/2N repeated instances,
    // and a high-triangle distant static mesh (32x32 curved sphere-like grid = 2048 tris) for #8764 proxy.
    const makeGridModel = (
      id: string,
      segments: number,
      size: number,
      curvedBump: number,
      rgb: { r: number; g: number; b: number },
      emissive: boolean = false,
    ): IAutoMovieModel => {
      const plane: THREE.PlaneGeometry = new THREE.PlaneGeometry(size, size, segments, segments);
      const posAttr = plane.getAttribute("position") as THREE.BufferAttribute;
      if (curvedBump !== 0) {
        for (let i: number = 0; i < posAttr.count; ++i) {
          const x: number = posAttr.getX(i);
          const y: number = posAttr.getY(i);
          posAttr.setZ(i, curvedBump * Math.sin(x * 3) * Math.cos(y * 3));
        }
      }
      plane.computeVertexNormals();
      const idx = plane.getIndex()!;
      const normAttr = plane.getAttribute("normal") as THREE.BufferAttribute;
      const uvAttr = plane.getAttribute("uv") as THREE.BufferAttribute;
      const base: IAutoMovieModel = createModel();
      const built: IAutoMovieModel = {
        ...base,
        id,
        materials: [
          {
            ...base.materials[0]!,
            roughness: 1,
            metallic: 0,
            baseColor: { ...rgb, a: 1, hex: null },
            emissive: emissive ? { ...rgb, a: 1, hex: null } : null,
          },
        ],
        parts: [
          {
            ...base.parts[0]!,
            id: `${id}-part`,
            geometry: {
              type: "mesh",
              mesh: {
                positions: Array.from(posAttr.array),
                normals: Array.from(normAttr.array),
                uvs: Array.from(uvAttr.array),
                indices: Array.from(idx.array),
                skin: null,
                targets: [],
              },
            },
          },
        ],
      };
      plane.dispose();
      return built;
    };

    const panelModel: IAutoMovieModel = makeGridModel("panel", 8, 2, 0, { r: 0.2, g: 0.6, b: 0.3 });
    const singleUseModel: IAutoMovieModel = makeGridModel("unique-panel", 8, 2, 0, { r: 0.7, g: 0.2, b: 0.2 });
    // Pure self-illuminated emissive statue matches Three.js MeshPhysicalMaterial output
    // bit-for-bit in an unlit scene; adding any live scene light invalidates immediately.
    const denseStatueModel: IAutoMovieModel = makeGridModel("statue", 32, 2, 0.25, { r: 0.3, g: 0.4, b: 0.8 }, true);

    const toRest = (m: IAutoMovieModel) => ({
      ...m,
      archetype: "prop",
      name: m.id,
      cells: new Map(),
      affordances: [],
      entity: null,
      images: [],
      properties: null,
      masses: {},
      friction: null,
      kineticFriction: null,
      surfaces: {},
      frictions: {},
      yields: {},
      material: null,
      restitution: null,
      drag: null,
      contact: null,
      fractures: [],
      spans: [],
      stems: {},
      dimensions: {},
      provenance: { bands: {}, models: {}, figures: {}, units: {} },
    });

    const panelPub: IAutoMovieModelPublication = {
      key: "pub:panel",
      model: toRest(panelModel),
    };
    const statuePub: IAutoMovieModelPublication = {
      key: "pub:statue",
      model: toRest(denseStatueModel),
    };

    // N/2N (8 and 16) repeated planted panels + 1 unique draw (one-use refusal) + 1 distant dense statue (proxy).
    const measuredByCount: Map<
      number,
      {
        readonly reductionAttempts: number;
        readonly lodRetainedBytes: number;
        readonly beautyPanelTris: number;
        readonly depthPanelTris: number;
      }
    > = new Map();

    for (const count of [8, 16]) {
      const panelInstances: IAutoMovieCompilerEnvironment.IInstances = {
        path: ["set", "panels"],
        frame: {
          position: { x: 0, y: 0, z: -45 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        prototypes: [{ id: "panel", model: panelPub }],
        transforms: Array.from({ length: count }, (_, i) => ({
          id: `p-${i}`,
          prototype: "panel",
          translation: { x: (i - count / 2) * 3, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        })),
      };
      const statueInstances: IAutoMovieCompilerEnvironment.IInstances = {
        path: ["set", "landmark"],
        frame: {
          position: { x: 0, y: 0, z: -35 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        prototypes: [{ id: "statue", model: statuePub }],
        transforms: [
          {
            id: "statue-0",
            prototype: "statue",
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        ],
      };

      const base = createTestProduction([
        { shot: "steady", start: 0, rate: 1, duration: 1 },
      ]);
      const production: IAutoMovieProductionReader = Object.assign(
        Object.create(base) as IAutoMovieProductionReader,
        {
          layer(entryId: string, productionSecond: number) {
            // Dynamic lighting change mid-shot after 0.6 s to prove automatic proxy invalidation.
            const relit: boolean = productionSecond >= 0.6;
            return {
              success: true as const,
              value: {
                type: "play" as const,
                entry: entryId,
                shot: "steady",
                view: {
                  shotId: "steady",
                  shotSecond: productionSecond,
                  lighting: {
                    emitters: relit
                      ? [{ id: "flash", intensity: 4 }]
                      : [],
                    image: null,
                  },
                  draws: [{ placement: "set/unique-one", model: singleUseModel }],
                  instances: [panelInstances, statueInstances],
                },
              },
            };
          },
          layerCamera() {
            return {
              success: true as const,
              value: {
                camera: {
                  position: { x: 0, y: 0, z: 0 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
                projection: {
                  left: -0.5,
                  right: 0.5,
                  bottom: -0.5,
                  top: 0.5,
                  near: 0.5,
                  far: 200,
                },
              },
            };
          },
        },
      );

      const { film: source } = film({ playback: { production } });
      const mounted: IAutoMovieRenderDrawScene = await AutoMovieRenderFilm.subject("auto-lod-proxy", source).create();
      let attachedLod: ICertifiedModelLod | undefined;
      let attachedProxy: IImageProxy | undefined;
      try {
        await mounted.seek(0.25);

        // 1. Verify #8763 automatic LOD: all N repeated panels share ONE prepared LOD set
        //    (1 template reduction regardless of N=8 vs N=16), while unique-one (expectedUses=1)
        //    has NO LOD attached!
        const lodSet: Set<ICertifiedModelLod> = new Set();
        const panelMeshes: THREE.Mesh[] = [];
        let uniqueMesh: THREE.Mesh | undefined;
        mounted.scene.traverse((obj: THREE.Object3D): void => {
          if (obj.userData.automovieImageProxy !== undefined && obj.name === "set/landmark/statue-0") {
            attachedProxy = obj.userData.automovieImageProxy as IImageProxy;
          }
          if (!(obj instanceof THREE.Mesh)) return;
          const attached = obj.userData.automovieCertifiedLod as
            | { readonly lod: ICertifiedModelLod }
            | undefined;
          let cur: THREE.Object3D | null = obj;
          while (cur !== null) {
            if (cur.name.startsWith("set/panels/p-")) {
              panelMeshes.push(obj);
              if (attached !== undefined) lodSet.add(attached.lod);
              break;
            }
            if (cur.name === "set/unique-one") {
              uniqueMesh = obj;
              assert.equal(attached, undefined);
              break;
            }
            cur = cur.parent;
          }
        });
        assert.equal(panelMeshes.length, count);
        assert.equal(lodSet.size, 1);
        attachedLod = [...lodSet][0]!;
        assert.ok(attachedLod.certifiedTiers >= 1);
        assert.ok(uniqueMesh !== undefined);

        // 2. Verify #8764 automatic cost-bounded proxy on the 2048-tri distant statue:
        //    admitted automatically with 0 bakes before first beauty draw and strictly
        //    cheaper total cost than both full and reduced meshes!
        assert.ok(attachedProxy !== undefined);
        assert.equal(attachedProxy.admitted, true);
        assert.ok(attachedProxy.plan.proxyTotalWork < attachedProxy.plan.bestMeshWork);
        assert.equal(attachedProxy.bakeCount, 0);
        assert.equal(attachedProxy.retainedBytes, 0);

        // 3. Real AutoMovieRenderScenePass.render:
        //    - Beauty pass draws reduced triangles on panels AND lazily bakes/draws 2-tri proxy on statue!
        //    - Second steady beauty pass reuses the single bake (still bakeCount === 1)!
        //    - Structural ("depth") pass draws exact full triangles on panels AND exact original statue!
        const viewCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.5, 200);
        viewCam.position.set(0, 0, 0);
        viewCam.lookAt(0, 0, -35);

        let beautyPanelTris: number = 0;
        let depthPanelTris: number = 0;
        let sawStatueOriginal: boolean = false;
        let sawStatueProxy: boolean = false;
        const makePassRenderer = (width: number, height: number, onRender: (s: THREE.Scene) => void) =>
          ({
            shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
            outputColorSpace: THREE.SRGBColorSpace,
            toneMapping: THREE.NoToneMapping,
            toneMappingExposure: 1,
            getCurrentViewport(target: THREE.Vector4): THREE.Vector4 {
              return target.set(0, 0, width, height);
            },
            render(renderedScene: THREE.Scene): void {
              onRender(renderedScene);
            },
          }) as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];

        // At 1280x720 the 64x64 automatic atlas cannot resolve the statue: verify
        // the refusal reason and exact original geometry before admission at 512x288.
        mounted.scene.updateMatrixWorld(true);
        viewCam.updateMatrixWorld(true);
        const refusal = attachedProxy.evaluateForView(viewCam, "beauty", {
          viewport: { width: 1280, height: 720 },
        });
        assert.deepEqual([refusal.useProxy, refusal.reason], [false, "atlas-resolution-exceeded"]);
        let refusalOriginal: boolean = false;
        let refusalProxy: boolean = false;
        AutoMovieRenderScenePass.render(
          makePassRenderer(1280, 720, (s) => {
            s.traverseVisible((obj: THREE.Object3D): void => {
              if (obj === attachedProxy!.original) refusalOriginal = true;
              if (obj === attachedProxy!.proxyMesh) refusalProxy = true;
            });
          }),
          mounted.scene,
          viewCam,
          null,
          "beauty",
        );
        assert.equal(refusalOriginal, true);
        assert.equal(refusalProxy, false);
        assert.equal(attachedProxy.bakeCount, 0);
        assert.equal(attachedProxy.retainedBytes, 0);

        const measurePass = (s: THREE.Scene): number => {
          sawStatueOriginal = false;
          sawStatueProxy = false;
          let panelTris: number = 0;
          s.traverseVisible((obj: THREE.Object3D): void => {
            if (obj === attachedProxy!.original) sawStatueOriginal = true;
            if (obj === attachedProxy!.proxyMesh) sawStatueProxy = true;
            if (obj instanceof THREE.Mesh && panelMeshes.includes(obj)) {
              const idx = obj.geometry.getIndex();
              panelTris += idx !== null ? Math.floor(idx.count / 3) : 0;
            }
          });
          return panelTris;
        };

        AutoMovieRenderScenePass.render(
          makePassRenderer(512, 288, (s) => {
            beautyPanelTris = measurePass(s);
          }),
          mounted.scene,
          viewCam,
          null,
          "beauty",
        );
        assert.ok(beautyPanelTris < count * 128);
        assert.equal(sawStatueProxy, true);
        assert.equal(sawStatueOriginal, false);
        assert.equal(attachedProxy.bakeCount, 1);
        assert.equal(attachedProxy.retainedBytes, 64 * 64 * 4);
        // Genuine non-uniform RGBA silhouette baked from statue mesh matching its
        // blue-dominant material { r: 0.3, g: 0.4, b: 0.8 } (not uniform synthetic fill):
        const bakedData = ((attachedProxy.proxyMesh!.material as THREE.MeshBasicMaterial)
          .map as THREE.DataTexture).image.data as Uint8Array;
        let opaquePixels: number = 0;
        let transparentPixels: number = 0;
        let blueDominantOpaque: number = 0;
        for (let i: number = 0; i < bakedData.length; i += 4) {
          if (bakedData[i + 3]! > 0) {
            ++opaquePixels;
            if (bakedData[i + 2]! > bakedData[i + 1]! && bakedData[i + 1]! > bakedData[i]!) {
              ++blueDominantOpaque;
            }
          } else {
            ++transparentPixels;
          }
        }
        assert.ok(opaquePixels > 0 && transparentPixels > 0);
        assert.equal(blueDominantOpaque, opaquePixels);

        // Second beauty draw reuses bake (bakeCount stays 1).
        AutoMovieRenderScenePass.render(
          makePassRenderer(512, 288, (s) => void measurePass(s)),
          mounted.scene,
          viewCam,
          null,
          "beauty",
        );
        assert.equal(attachedProxy.bakeCount, 1);
        assert.equal(attachedProxy.proxyDraws, 2);

        // Depth pass draws exact full triangles on panels AND exact original statue!
        AutoMovieRenderScenePass.render(
          makePassRenderer(512, 288, (s) => {
            depthPanelTris = measurePass(s);
          }),
          mounted.scene,
          viewCam,
          null,
          "depth",
        );
        assert.equal(depthPanelTris, count * 128);
        assert.equal(sawStatueOriginal, true);
        assert.equal(sawStatueProxy, false);

        // Shadow-enabled beauty pass preserves exact full geometry for shadow casters!
        for (const m of panelMeshes) m.castShadow = true;
        attachedProxy.original.traverse((o: THREE.Object3D): void => {
          if (o instanceof THREE.Mesh) o.castShadow = true;
        });
        let shadowBeautyPanelTris: number = 0;
        const shadowRenderer = {
          shadowMap: { enabled: true, type: THREE.PCFSoftShadowMap, needsUpdate: false },
          outputColorSpace: THREE.SRGBColorSpace,
          toneMapping: THREE.NoToneMapping,
          toneMappingExposure: 1,
          getRenderTarget: () => null,
          setRenderTarget: () => {},
          getCurrentViewport(target: THREE.Vector4): THREE.Vector4 {
            return target.set(0, 0, 512, 288);
          },
          render(renderedScene: THREE.Scene): void {
            shadowBeautyPanelTris = measurePass(renderedScene);
          },
        } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
        const shadowEnv = {
          image: null,
          background: null,
          intensity: 1,
          rotationDeg: 0,
          exposure: 1,
          toneMapping: "none" as const,
          shadows: { enabled: true, type: "soft" as const },
        };
        AutoMovieRenderScenePass.render(shadowRenderer, mounted.scene, viewCam, shadowEnv, "beauty");
        assert.equal(shadowBeautyPanelTris, count * 128);
        assert.equal(sawStatueOriginal, true);
        assert.equal(sawStatueProxy, false);
        for (const m of panelMeshes) m.castShadow = false;
        attachedProxy.original.traverse((o: THREE.Object3D): void => {
          if (o instanceof THREE.Mesh) o.castShadow = false;
        });

        measuredByCount.set(count, {
          reductionAttempts: attachedLod.reductionAttempts,
          lodRetainedBytes: attachedLod.retainedBytes,
          beautyPanelTris,
          depthPanelTris,
        });

        // 4. Dynamic Film lighting invalidation: seeking past 0.6 s changes view.lighting,
        //    which MUST immediately invalidate the baked proxy, drop retainedBytes to 0,
        //    and draw exact original statue on the next beauty pass!
        await mounted.seek(0.75);
        assert.equal(attachedProxy.valid, false);
        assert.equal(attachedProxy.retainedBytes, 0);
        AutoMovieRenderScenePass.render(
          makePassRenderer(512, 288, (s) => void measurePass(s)),
          mounted.scene,
          viewCam,
          null,
          "beauty",
        );
        assert.equal(sawStatueOriginal, true);
        assert.equal(sawStatueProxy, false);

        // 5. Full picking round trip preserves exact authored shot address on original geometry!
        mounted.scene.updateMatrixWorld(true);
        const picked = AutoMovieRenderInspection.pick({
          scene: mounted.scene,
          camera: viewCam,
          point: { u: 0.5, v: 0.5 },
        });
        assert.ok(picked.hits.length >= 1);
        assert.equal(
          picked.hits[0]!.attributes.find((a) => a.id === "node")?.value,
          "set/landmark/statue-0",
        );
      } finally {
        mounted.dispose();
      }
      // Disposal releases all LOD buffers and proxy atlas bytes to 0!
      assert.equal(attachedLod!.retainedBytes, 0);
      assert.equal(attachedProxy!.retainedBytes, 0);
    }

    // N/2N preparation work proof: 1 shared template & LOD reduction regardless of N=8 vs N=16,
    // while beauty drawn triangles stay strictly below full and double linearly with N.
    const m8 = measuredByCount.get(8)!;
    const m16 = measuredByCount.get(16)!;
    assert.equal(m8.reductionAttempts, m16.reductionAttempts);
    assert.equal(m8.lodRetainedBytes, m16.lodRetainedBytes);
    assert.equal(m16.beautyPanelTris, m8.beautyPanelTris * 2);
    assert.equal(m8.depthPanelTris, 8 * 128);
    assert.equal(m16.depthPanelTris, 16 * 128);

    // 6. Live scene THREE.Light mutation invalidation + full fallback controls (wide orbit,
    //    1-frame shot, and dynamic practical surface) without manual hooks:
    const makeControlMounted = async (opts: {
      readonly duration: number;
      readonly orbitRadPerSec?: number;
      readonly practicalOnStatue?: boolean;
    }): Promise<IAutoMovieRenderDrawScene> => {
      const statueSet: IAutoMovieCompilerEnvironment.IInstances = {
        path: ["set", "landmark"],
        frame: { position: { x: 0, y: 0, z: -35 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        prototypes: [{ id: "statue", model: statuePub }],
        transforms: [
          {
            id: "statue-0",
            prototype: "statue",
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        ],
      };
      const base = createTestProduction([
        { shot: "ctrl", start: 0, rate: 1, duration: opts.duration },
      ]);
      const prod: IAutoMovieProductionReader = Object.assign(
        Object.create(base) as IAutoMovieProductionReader,
        {
          layer(entryId: string, productionSecond: number) {
            return {
              success: true as const,
              value: {
                type: "play" as const,
                entry: entryId,
                shot: "ctrl",
                view: {
                  shotId: "ctrl",
                  shotSecond: productionSecond,
                  lighting: { emitters: [], image: null },
                  practicalSurfaces: opts.practicalOnStatue
                    ? [{ node: "set/landmark/statue-0", part: "statue-part", material: "lit" }]
                    : [],
                  draws: [],
                  instances: [statueSet],
                },
              },
            };
          },
          layerCamera(_entryId: string, t: number) {
            const angle: number = (opts.orbitRadPerSec ?? 0) * t;
            const radius: number = 35;
            return {
              success: true as const,
              value: {
                camera: {
                  position: {
                    x: Math.sin(angle) * radius,
                    y: 0,
                    z: -35 + Math.cos(angle) * radius,
                  },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
                projection: { left: -0.5, right: 0.5, bottom: -0.5, top: 0.5, near: 0.5, far: 200 },
              },
            };
          },
        },
      );
      const { film: src } = film({ playback: { production: prod } });
      return AutoMovieRenderFilm.subject("ctrl-subject", src).create();
    };

    const findStatueProxy = (s: THREE.Scene): IImageProxy | undefined => {
      let found: IImageProxy | undefined;
      s.traverse((o: THREE.Object3D): void => {
        if (o.name === "set/landmark/statue-0" && o.userData.automovieImageProxy !== undefined) {
          found = o.userData.automovieImageProxy as IImageProxy;
        }
      });
      return found;
    };

    // 6a. Adding a live THREE.DirectionalLight to the scene immediately invalidates a baked
    //     proxy during the beauty pass so GPU PBR draws exact original geometry!
    const liveLightMounted = await makeControlMounted({ duration: 1 });
    try {
      await liveLightMounted.seek(0.25);
      const liveProxy = findStatueProxy(liveLightMounted.scene);
      assert.ok(liveProxy !== undefined && liveProxy.admitted);
      const cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.5, 200);
      cam.position.set(0, 0, 0);
      cam.lookAt(0, 0, -35);
      let sawOrig: boolean = false;
      let sawPrx: boolean = false;
      const r = {
        shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
        outputColorSpace: THREE.SRGBColorSpace,
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        render(s: THREE.Scene): void {
          sawOrig = false;
          sawPrx = false;
          s.traverseVisible((o: THREE.Object3D): void => {
            if (o === liveProxy.original) sawOrig = true;
            if (o === liveProxy.proxyMesh) sawPrx = true;
          });
        },
      } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
      AutoMovieRenderScenePass.render(r, liveLightMounted.scene, cam, null, "beauty");
      assert.equal(sawPrx, true);
      assert.equal(liveProxy.bakeCount, 1);
      assert.equal(liveProxy.retainedBytes, 64 * 64 * 4);
      // Add live scene directional light -> immediate invalidation & full GPU PBR fallback!
      const keyLight: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 3.5);
      keyLight.position.set(0, 0, 10);
      liveLightMounted.scene.add(keyLight);
      AutoMovieRenderScenePass.render(r, liveLightMounted.scene, cam, null, "beauty");
      assert.equal(liveProxy.valid, false);
      assert.equal(liveProxy.retainedBytes, 0);
      assert.equal(sawOrig, true);
      assert.equal(sawPrx, false);
    } finally {
      liveLightMounted.dispose();
    }

    // 6a-ii. Mid-shot failed layer read MUST invalidate live proxies AND preserve findings!
    {
      const statueSet: IAutoMovieCompilerEnvironment.IInstances = {
        path: ["set", "landmark"],
        frame: { position: { x: 0, y: 0, z: -35 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        prototypes: [{ id: "statue", model: statuePub }],
        transforms: [
          {
            id: "statue-0",
            prototype: "statue",
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        ],
      };
      const base = createTestProduction([{ shot: "refuse-mid", start: 0, rate: 1, duration: 1 }]);
      const prod: IAutoMovieProductionReader = Object.assign(
        Object.create(base) as IAutoMovieProductionReader,
        {
          layer(entryId: string, productionSecond: number) {
            if (productionSecond >= 0.5) {
              return {
                success: false as const,
                value: null,
                errors: [{ path: ["layer"], reason: "mid-shot layer refused" }],
                warnings: [],
              };
            }
            return {
              success: true as const,
              value: {
                type: "play" as const,
                entry: entryId,
                shot: "refuse-mid",
                view: {
                  shotId: "refuse-mid",
                  shotSecond: productionSecond,
                  lighting: { emitters: [], image: null },
                  draws: [],
                  instances: [statueSet],
                },
              },
            };
          },
          layerCamera() {
            return {
              success: true as const,
              value: {
                camera: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                projection: { left: -0.5, right: 0.5, bottom: -0.5, top: 0.5, near: 0.5, far: 200 },
              },
            };
          },
        },
      );
      const { film: src } = film({ playback: { production: prod } });
      const m = await AutoMovieRenderFilm.subject("refuse-mid-subject", src).create();
      try {
        await m.seek(0.2);
        const prx = findStatueProxy(m.scene);
        assert.ok(prx !== undefined && prx.admitted);
        const cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.5, 200);
        cam.position.set(0, 0, 0);
        cam.lookAt(0, 0, -35);
        const r = {
          shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
          outputColorSpace: THREE.SRGBColorSpace,
          toneMapping: THREE.NoToneMapping,
          toneMappingExposure: 1,
          render(): void {},
        } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
        AutoMovieRenderScenePass.render(r, m.scene, cam, null, "beauty");
        assert.equal(prx.retainedBytes, 64 * 64 * 4);
        await m.seek(0.7);
        assert.equal(prx.valid, false);
        assert.equal(prx.retainedBytes, 0);
        const diag = m.inspectPlaced?.({
          time: { filmTime: 0.7 },
          scene: m.scene,
          camera: m.camera,
          width: 320,
          height: 320,
          mode: "capture",
          collisions: "frame",
        });
        assert.ok(
          diag?.findings.some(
            (f) => f.check === "environment-draw-groups" && f.message.includes("mid-shot layer refused"),
          ),
        );
      } finally {
        m.dispose();
      }
    }

    // 6b. Wide camera orbit (> 0.5 deg), 1-frame shot, and practical-surface statue ALL refuse proxy!
    for (const ctrlOpts of [
      { duration: 1, orbitRadPerSec: 0.4 },
      { duration: 0.02 },
      { duration: 1, practicalOnStatue: true },
    ]) {
      const m = await makeControlMounted(ctrlOpts);
      try {
        await m.seek(0.01);
        const prx = findStatueProxy(m.scene);
        assert.ok(prx === undefined || prx.admitted === false);
        assert.equal(prx?.bakeCount ?? 0, 0);
        assert.equal(prx?.retainedBytes ?? 0, 0);
      } finally {
        m.dispose();
      }
    }
  });

  interface IProxyDemand {
    readonly name: string;
    readonly metallic: number;
    /** Props with a practical cue before and after half a second. */
    readonly first: readonly string[];
    readonly late: readonly string[];
    readonly relit: boolean;
    readonly extinguished?: boolean;
    readonly reads: number;
    readonly valid: readonly (boolean | undefined)[];
  }
  test.each<IProxyDemand>([
    { name: "a changing but extinguished wick elsewhere", metallic: 0, first: [], late: [], relit: false, extinguished: true, reads: 16, valid: [true, true] },
    // 24 frames in one second give 16 samples, read once for both props.
    { name: "a late cue on one prop", metallic: 0, first: [], late: ["set/a"], relit: false, reads: 16, valid: [false, true] },
    { name: "another light before any draw", metallic: 0, first: [], late: [], relit: true, reads: 16, valid: [false, false] },
    { name: "metal, which no picture shows", metallic: 1, first: [], late: [], relit: false, reads: 0, valid: [undefined, undefined] },
    { name: "cues on both props from the start", metallic: 0, first: ["set/a", "set/b"], late: ["set/a", "set/b"], relit: false, reads: 0, valid: [undefined, undefined] },
  ])("reads the cameras of a play only where a picture can stand for a prop: $name", async ({ metallic, first, late, relit, extinguished, reads, valid }): Promise<void> => {
    const addresses: readonly string[] = ["set/a", "set/b"];
    // 128 triangles over 16 views cost 2048, and a picture 128 + 64 * 64 * 4 / 64 + 16 * 2 = 416.
    const draws: IAutoMovieCompilerEnvironment.IDraw[] = addresses.map((placement) => {
      const plane: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 2, 8, 8);
      const base: IAutoMovieModel = createModel();
      const model: IAutoMovieModel = {
        ...base,
        id: placement,
        materials: [{ ...base.materials[0]!, metallic }],
        parts: [{
          ...base.parts[0]!,
          geometry: {
            type: "mesh",
            mesh: {
              positions: Array.from(plane.getAttribute("position").array),
              normals: Array.from(plane.getAttribute("normal").array),
              uvs: Array.from(plane.getAttribute("uv").array),
              indices: Array.from(plane.getIndex()!.array),
              skin: null,
              targets: [],
            },
          },
        }],
      };
      plane.dispose();
      return { placement, model };
    });
    let cameraReads: number = 0;
    const production: IAutoMovieProductionReader = Object.assign(
      Object.create(createTestProduction([{ shot: "props", duration: 1 }])) as IAutoMovieProductionReader,
      {
        layer(entry: string, second: number) {
          const changed: boolean = second >= 0.5;
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entry,
              shot: "props",
              view: {
                shotId: "props",
                shotSecond: second,
                lighting: { emitters: relit && changed ? [{ id: "flash", intensity: 4 }] : [], image: null },
                flames: extinguished ? [{
                  id: "wick", node: "elsewhere", visible: false, translucent: true,
                  frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                  emission: { luminance: second, color: { r: 1, g: 1, b: 1, a: null, hex: null } },
                  get mesh(): never { throw new Error("extinguished wick read"); },
                }] : [],
                practicalSurfaces: (changed ? late : first).map((node) => ({ node, part: "part-1", material: "lit" })),
                draws,
                instances: [],
              },
            },
          };
        },
        layerCamera() {
          ++cameraReads;
          return {
            success: true as const,
            value: {
              camera: { position: { x: 0, y: 0, z: 35 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
              projection: { left: -0.5, right: 0.5, bottom: -0.5, top: 0.5, near: 0.5, far: 200 },
            },
          };
        },
      },
    );
    const mounted: IAutoMovieRenderDrawScene = await AutoMovieRenderFilm.subject(
      "proxy-demand",
      film({ playback: { production } }).film,
    ).create();
    try {
      const readValid = (): (boolean | undefined)[] => addresses.map((address) => {
        const handle: IImageProxy | undefined =
          mounted.scene.getObjectByName(address)?.userData.automovieImageProxy;
        return handle?.valid;
      });
      await mounted.seek(0.25);
      assert.equal(cameraReads, reads);
      assert.deepEqual(readValid(), reads === 0 ? [undefined, undefined] : [true, true]);
      await mounted.seek(0.75);
      assert.deepEqual(readValid(), valid);
      assert.equal(cameraReads, reads);
    } finally {
      mounted.dispose();
    }
  });

  function groveSequence(
    plantCount: number,
    repeated: boolean = false,
    hole?: { readonly x: number; readonly z: number },
  ): IAutoMovieSequence {
    const oakModel: IAutoMoviePartUse = {
      part: {
        type: "assembly",
        base: "root",
        uses: {
          root: {
            part: {
              type: "frame",
              ports: {
                base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
              },
            },
          },
          trunk: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 0.6, height: 2.0, depth: 0.6 },
                weight: { type: "measured", kg: 40 },
                color: "#778899",
                roughness: 0.5,
              },
              ports: {
                base: { frame: { xyz: [0, -1.0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                top: { frame: { xyz: [0, 1.0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
              },
            },
          },
          crown: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 1.6, height: 1.4, depth: 1.6 },
                weight: { type: "measured", kg: 20 },
                color: "#778899",
                roughness: 0.5,
              },
              ports: {
                base: { frame: { xyz: [0, -0.7, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
              },
            },
          },
        },
        joins: {
          trunk: { type: "fixed", from: { use: "root", name: "base" }, to: { use: "trunk", name: "base" } },
          crown: { type: "fixed", from: { use: "trunk", name: "top" }, to: { use: "crown", name: "base" } },
        },
      },
    };

    const makeStaging = (id: string): IAutoMovieStaging => ({
      type: "staging",
      id,
      tolerance: { distance: 0.005, angle: 0.5, time: 0.001 },
      gravity: { x: 0, y: -9.80665, z: 0 },
      clearance: null,
      end: { type: "instant", id: "stop" },
      bodies: [
        {
          id: "marker",
          fixed: true,
          start: {
            in: { type: "world" },
            place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
          rig: {
            type: "rig",
            id: "marker-rig",
            links: [{ id: "marker", mass: null, solids: [] }],
          },
        },
      ],
      statements: [{ type: "instant", id: "stop", at: { type: "second", second: 4 } }],
    });

    const parkEnv = {
      type: "environment",
      id: `park-${plantCount}`,
      seed: 17,
      entries: [
        {
          type: "place",
          id: "land",
          content: {
            type: "terrain",
            width: 80,
            depth: 80,
            tolerance: 0.01,
            finish: { color: "#778866" },
            relief: { type: "plane" },
            ...(hole ? {
              holes: [{
                id: "clearing",
                outline: { type: "rectangle" as const, x: hole.x - 0.5, z: hole.z - 0.5, width: 1, depth: 1 },
              }],
            } : {}),
            plantings: [
              {
                id: "grove",
                area: { type: "rectangle", x: 5, z: 5, width: 70, depth: 70 },
                spacing: 5,
                count: plantCount,
                variation: 0,
                species: [
                  {
                    id: "oak",
                    model: oakModel,
                    trunk: 0.6,
                    width: { least: 1, most: 1 },
                    height: { least: 1, most: 1 },
                  },
                ],
              },
            ],
          },
        },
      ],
    } satisfies IAutoMovieEnvironmentDeclaration;
    const environment: IAutoMovieEnvironmentDeclaration = repeated ? {
      type: "environment", id: "estate", seed: 17, entries: [],
      space: {
        type: "space", id: "grounds", places: [],
        children: [{
          name: "plot",
          space: { type: "space", id: "park", places: [], layout: parkEnv },
          repeat: {
            keys: ["west", "east"],
            relation: { type: "grid", columns: 2, stepX: 100, stepZ: 100 },
          },
        }],
      },
    } : parkEnv;

    const baseShot = (id: string, env: IAutoMovieEnvironmentDeclaration | null): IAutoMovieShot => ({
      type: "shot",
      id,
      name: null,
      scene: {
        type: "scene",
        id: `scene-${id}`,
        name: null,
        staging: makeStaging(`stage-${id}`),
        environment: env,
      },
      source: {
        start: { type: "second", seconds: 0 },
        end: { type: "second", seconds: 4 },
      },
      subjects: [],
      placement: {
        type: "fixed",
        frame: {
          position: { x: 40, y: 20, z: 95 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      solve: { type: "track" },
      lens: {
        focalLength: 35,
        sensorWidth: 36,
        sensorHeight: 24,
        shiftX: 0,
        shiftY: 0,
        near: 0.1,
        far: 200,
      },
      focus: { type: "distance", metres: 20 },
      exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      clearance: { type: "refuse", radius: 0.1 },
      lightSet: null,
    });

    return {
      type: "sequence",
      id: `d1-seq-${plantCount}`,
      name: null,
      rate: { numerator: 24, denominator: 1 },
      entries: [
        {
          type: "play",
          id: "play-grove",
          shot: baseShot("shot-grove", environment),
          playbackRate: 1,
          trim: { type: "seconds", start: 0, duration: 1 },
          transition: null,
        },
        {
          type: "play",
          id: "play-empty",
          shot: baseShot("shot-empty", null),
          playbackRate: 1,
          trim: { type: "seconds", start: 0, duration: 1 },
          transition: null,
        },
      ],
    };
  }

  test("keeps planting candidates and parent ordinals through a compiled terrain hole and a cut (#9384)", async (): Promise<void> => {
    using compiler = new AutoMovieCompiler();
    const compile = (hole?: { x: number; z: number }) => {
      const prepared = compiler.film.prepare(groveSequence(10, true, hole));
      if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
      const layer = prepared.value.layer("play-grove", 0.5);
      assert.ok(layer.success);
      const { instances, environment } = layer.value.view;
      assert.ok(environment && instances);
      const sets = compiler.environment.instances(environment);
      assert.ok(sets.success);
      for (const [ordinal, key] of ["west", "east"].entries()) {
        const path = ["plot", key, "land", "plantings", "grove"];
        const set: IAutoMovieCompilerEnvironment.IInstances | undefined =
          sets.value.find((row) => row.path[1] === key);
        assert.ok(set);
        assert.deepEqual(set.path, path);
        assert.equal(set.transforms.length, 10);
        const drawn: IAutoMovieCompilerEnvironment.IInstances | undefined =
          instances.find((row) => row.path[1] === key);
        assert.deepEqual(drawn?.path, path);
        assert.deepEqual(drawn?.transforms, set.transforms);
        const transforms: readonly IAutoMovieCompilerEnvironment.IInstance[] = set.transforms;
        for (const item of transforms) {
          const segments: string[] = [...path, item.id];
          const placement: IAutoMovieEnvironment.IPlacement | undefined =
            environment.placements.find((row) => row.id === segments.join("/"));
          assert.deepEqual(placement?.path, segments);
          assert.deepEqual(placement?.iterations, [ordinal]);
        }
      }
      return { production: prepared.value, east: instances.find((row) => row.path[1] === "east")! };
    };
    const original = structuredClone(compile().east.transforms);
    const removed = original[0]!;
    // A one-metre square around the first stem cannot touch another at five-metre spacing.
    // The next nine advance one slot and a new candidate fills the final slot.
    const { production, east } = compile(removed.translation);
    assert.equal(east.transforms.some(({ id }) => id === removed.id), false);
    assert.deepEqual(east.transforms.slice(0, 9), original.slice(1));
    const compact = east.transforms.slice(0, 9).findIndex(({ id }, i) => id !== String(i));
    assert.ok(compact >= 0);
    const tree = original[compact + 1]!;
    const address = "plot/east/land/plantings/grove/" + tree.id;
    const subject = await AutoMovieRenderFilm.subject(
      "compiled-clearing", film({ playback: { production } }).film,
    ).create();
    try {
      const scene = subject.scene;
      const eye = new THREE.PerspectiveCamera(45, 1, 0.05, 50);
      const { x, y, z } = tree.translation;
      // The second grid member stands 100 m east of the first.
      eye.position.set(100 + x, y + 1, z + 1.8);
      eye.lookAt(100 + x, y + 1, z);
      eye.updateMatrixWorld(true);
      for (const second of [0.75, 0.25]) {
        await subject.seek(second);
        scene.updateMatrixWorld(true);
        const node = scene.getObjectByName(address);
        assert.ok(node);
        assert.equal(scene.getObjectByName("plot/east/land/plantings/grove/" + removed.id), undefined);
        assert.equal(node.userData.automovieSlotId, tree.id);
        assert.equal(node.userData.automovieInstancePath, address);
        assert.equal(SCENE_NODE_IDS.get(node), address);
        const roots = maskRoots({
          scene,
          mask: {
            version: 3, protocol: "automovie.semantic-mask.v3", background: "#000000",
            unaddressed: [], digest: "fixture",
            entries: [{
              id: "node:" + address, kind: "node", label: null, nodes: [address],
              color: "#00FF00", owner: null, slot: null,
            }],
          },
        });
        assert.equal(roots.get(node)?.id, "node:" + address);
        const picked = AutoMovieRenderInspection.pick({ scene, camera: eye, point: { u: 0.5, v: 0.5 } });
        assert.equal(picked.hits.length, 1);
        assert.equal(picked.hits[0]?.attributes.find((a) => a.id === "node")?.value, address);
        await subject.seek(1.5);
        assert.equal(AutoMovieRenderInspection.pick({
          scene, camera: eye, point: { u: 0.5, v: 0.5 },
        }).hits.length, 0);
      }
    } finally {
      subject.dispose();
    }
    assert.deepEqual(compile().east.transforms, original);
  });

  test("draws and picks ten declared plants by their addresses", async (): Promise<void> => {
    const uniqueSpeciesGeometriesByCount: Map<number, number> = new Map();

    for (const plantCount of [10, 20]) {
      const compiler: AutoMovieCompiler = new AutoMovieCompiler();
      try {
        const sequence = groveSequence(plantCount);

        const prepared = compiler.film.prepare(sequence);
        if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
        const production: IAutoMovieProductionReader = prepared.value;

        // 1. Film view.instances comes directly from the compiled place (zero hand-written groups).
        const layerRead = production.layer("play-grove", 0.5);
        assert.ok(layerRead.success && layerRead.value !== null && layerRead.value.type === "play");
        const sets = layerRead.value.view.instances ?? [];
        assert.equal(sets.length, 1, JSON.stringify([prepared.warnings, layerRead.warnings]));
        const [groveSet] = sets;
        assert.deepEqual(groveSet!.path, ["land", "plantings", "grove"]);
        assert.equal(groveSet!.transforms.length, plantCount);
        const expectedAddresses: readonly string[] = groveSet!.transforms.map(
          (t) => `${groveSet!.path.join("/")}/${t.id}`,
        );
        assert.equal(new Set(expectedAddresses).size, plantCount);

        if (plantCount === 10) {
          // Remove earlier candidates at the Film boundary, leaving the last
          // candidate in compact slot zero with its original planting identity.
          const survivor = groveSet!.transforms[9]!;
          const address = "land/plantings/grove/" + survivor.id;
          const sparse = Object.assign(Object.create(production) as IAutoMovieProductionReader, {
            layer(entry: string, seconds: number): ReturnType<IAutoMovieProductionReader["layer"]> {
              const row = production.layer(entry, seconds);
              if (!row.success || entry !== "play-grove") return row;
              return {
                ...row,
                value: {
                  ...row.value,
                  view: { ...row.value.view, instances: [{ ...groveSet!, transforms: [survivor] }] },
                },
              };
            },
          });
          const subject = await AutoMovieRenderFilm.subject(
            "sparse-grove", film({ playback: { production: sparse } }).film,
          ).create();
          try {
            const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 50);
            const { x, y, z } = survivor.translation;
            camera.position.set(x, y + 1, z + 1.8);
            camera.lookAt(x, y + 1, z);
            camera.updateMatrixWorld(true);
            for (const seconds of [0.75, 0.25]) {
              await subject.seek(seconds);
              const scene = subject.scene;
              scene.updateMatrixWorld(true);
              const node = scene.getObjectByName(address);
              assert.ok(node);
              assert.equal(node.userData.automovieSlotId, survivor.id);
              assert.equal(node.userData.automovieInstancePath, address);
              assert.equal(SCENE_NODE_IDS.get(node), address);
              assert.equal(scene.getObjectByName(expectedAddresses[0]!), undefined);
              const roots = maskRoots({
                scene,
                mask: {
                  version: 3, protocol: "automovie.semantic-mask.v3", background: "#000000",
                  unaddressed: [], digest: "fixture",
                  entries: [{
                    id: "node:" + address, kind: "node", label: null, nodes: [address],
                    color: "#00FF00", owner: null, slot: null,
                  }],
                },
              });
              assert.equal(roots.get(node)?.id, "node:" + address);
              const pick = AutoMovieRenderInspection.pick({ scene, camera, point: { u: 0.5, v: 0.5 } });
              assert.equal(pick.hits[0]?.attributes.find((a) => a.id === "node")?.value, address);
              await subject.seek(1.5);
            }
          } finally {
            subject.dispose();
          }
        }

        // 2. Mount through public AutoMovieRenderFilm.subject without manually passing any draw groups!
        const standaloneProp: THREE.Mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1, 1, 1),
          new THREE.MeshStandardMaterial(),
        );
        standaloneProp.name = "standalone/crate";
        standaloneProp.position.set(-20, 0.5, -20);
        SCENE_NODE_IDS.set(standaloneProp, "standalone/crate");
        const { film: source } = film({
          playback: { production },
        });
        const mounted: IAutoMovieRenderDrawScene = await AutoMovieRenderFilm.subject(
          `d1-subject-${plantCount}`,
          source,
        ).create();
        mounted.scene.add(standaloneProp);
        try {
          const findOccurrences = (address: string): THREE.Object3D[] => {
            const hits: THREE.Object3D[] = [];
            mounted.scene.traverse((obj: THREE.Object3D): void => {
              if (obj.userData.automovieInstancePath === address) hits.push(obj);
            });
            return hits;
          };

          await mounted.seek(0.5);
          const groveRoot = mounted.scene.getObjectByName("environment:draw-groups:play-grove");
          assert.ok(groveRoot !== undefined && groveRoot.visible === true);
          for (const addr of expectedAddresses) {
            assert.equal(findOccurrences(addr).length, 1, `expected ${addr} once`);
          }

          // Count unique BufferGeometry meshes shared across all plantCount occurrences of species "oak".
          const speciesGeos: Set<THREE.BufferGeometry> = new Set();
          groveRoot.traverse((obj: THREE.Object3D): void => {
            if (obj instanceof THREE.Mesh) speciesGeos.add(obj.geometry);
          });
          uniqueSpeciesGeometriesByCount.set(plantCount, speciesGeos.size);

          // Cut to shot-empty and back to shot-grove: every plant still appears once!
          await mounted.seek(1.5);
          assert.equal(groveRoot.visible, false);
          await mounted.seek(0.75);
          assert.equal(groveRoot.visible, true);
          for (const addr of expectedAddresses) {
            assert.equal(findOccurrences(addr).length, 1, `expected ${addr} once after cut back`);
          }

          // 3. Pick all 10 declared trees by aiming directly at each unobstructed trunk
          //    (only run full 10-pick loop for N = 10; N = 20 verifies shared species mesh work).
          if (plantCount === 10) {
            mounted.scene.updateMatrixWorld(true);
            const pickCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.05, 50);
            for (const item of groveSet!.transforms) {
              const addr: string = `${groveSet!.path.join("/")}/${item.id}`;
              // Place pick camera 1.8m from the trunk center at y=1.0m (< spacing=5m) so nothing occludes it.
              const trunkCenter: THREE.Vector3 = new THREE.Vector3(
                item.translation.x,
                item.translation.y + 1.0,
                item.translation.z,
              );
              pickCam.position.set(trunkCenter.x, trunkCenter.y, trunkCenter.z + 1.8);
              pickCam.lookAt(trunkCenter);
              pickCam.updateMatrixWorld(true);
              const picked = AutoMovieRenderInspection.pick({
                scene: mounted.scene,
                camera: pickCam,
                point: { u: 0.5, v: 0.5 },
              });
              assert.ok(picked.hits.length >= 1, `expected pick hit for ${addr}`);
              const nodeAttr = picked.hits[0]!.attributes.find((a) => a.id === "node");
              assert.equal(nodeAttr?.value, addr);
              // Control: pick must NOT stop at the parent group around all plants.
              assert.notEqual(nodeAttr?.value, "land/plantings/grove");
            }

            // Standalone object in the scene keeps the exact name a pick gives it today.
            pickCam.position.set(-20, 0.5, -17);
            pickCam.lookAt(-20, 0.5, -20);
            pickCam.updateMatrixWorld(true);
            const standalonePick = AutoMovieRenderInspection.pick({
              scene: mounted.scene,
              camera: pickCam,
              point: { u: 0.5, v: 0.5 },
            });
            assert.equal(
              standalonePick.hits[0]?.attributes.find((a) => a.id === "node")?.value,
              "standalone/crate",
            );
          }
        } finally {
          mounted.dispose();
          standaloneProp.geometry.dispose();
          (standaloneProp.material as THREE.Material).dispose();
        }
      } finally {
        compiler.close();
      }
    }

    // Work proof: 1 shared mesh template per species part at N = 10 and 2N = 20 plants!
    const geos10: number = uniqueSpeciesGeometriesByCount.get(10)!;
    const geos20: number = uniqueSpeciesGeometriesByCount.get(20)!;
    assert.ok(geos10 >= 1);
    assert.equal(geos10, geos20);
  });

  test("syncs Film view.media to scene volumetric media across seeks and clears on surfacing and disposal (#8829, #8831)", async (): Promise<void> => {
    const base = createTestProduction([
      { shot: "dive", start: 0, rate: 1, duration: 2 },
    ]);
    const underwaterMedium = {
      scattering: 0.12,
      absorption: 0.25,
      anisotropy: 0.6,
    };
    const production: IAutoMovieProductionReader = Object.assign(
      Object.create(base) as IAutoMovieProductionReader,
      {
        layer(_entryId: string, productionSecond: number) {
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entryId: "play-0",
              view: {
                shotId: "dive",
                shotSecond: productionSecond,
                draws: [],
                instances: [],
                // Submerged for t >= 1.0, above water for t < 1.0.
                media: productionSecond >= 1.0 ? [underwaterMedium] : [],
              },
            },
          };
        },
      },
    );

    const scene = new THREE.Scene();
    const { film: source } = film({ scene, playback: { production } });
    const mounted = await AutoMovieRenderFilm.subject("dive-film", source).create();
    try {
      await mounted.seek(0.4);
      assert.deepEqual(readSceneMedia(mounted.scene), []);

      await mounted.seek(1.2);
      assert.deepEqual(readSceneMedia(mounted.scene), [underwaterMedium]);

      await mounted.seek(0.2);
      assert.deepEqual(readSceneMedia(mounted.scene), []);

      await mounted.seek(1.5);
      assert.deepEqual(readSceneMedia(mounted.scene), [underwaterMedium]);
    } finally {
      mounted.dispose();
    }
    assert.deepEqual(readSceneMedia(mounted.scene), []);
  });

  test("refreshes empty and populated set intervals", async (): Promise<void> => {
    const signModel: IAutoMovieModel = { ...createModel(), id: "sign-8920" };
    const crateModel: IAutoMovieModel = { ...createModel(), id: "crate-8920" };
    const cratePub: IAutoMovieModelPublication = {
      type: "model-publication",
      id: "pub:crate-8920",
      model: {
        id: crateModel.id,
        name: crateModel.name,
        parts: crateModel.parts,
        affordances: [],
        materials: crateModel.materials,
        images: [],
      },
    } as unknown as IAutoMovieModelPublication;
    const populatedInstances: IAutoMovieCompilerEnvironment.IInstances = {
      path: ["yard", "crates"],
      frame: { position: { x: 0, y: 0, z: -4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      prototypes: [{ id: "crate", model: cratePub }],
      transforms: [
        { id: "c-0", prototype: "crate", translation: { x: -2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 }, palette: "#00ff00" },
        { id: "c-1", prototype: "crate", translation: { x: 2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 }, palette: "#ff0000" },
      ],
    };

    const runOrder = async (startPopulated: boolean, until = 2): Promise<void> => {
      const base = createTestProduction([{ shot: "switch", duration: 3 }]);
      const production: IAutoMovieProductionReader = Object.assign(
        Object.create(base) as IAutoMovieProductionReader,
        {
          layer(_entryId: string, seconds: number) {
            const populated: boolean = startPopulated
              ? seconds < 1 || seconds >= until
              : seconds >= 1 && seconds < until;
            return {
              success: true as const,
              value: {
                type: "play" as const,
                entryId: "play-0",
                view: {
                  shotId: "switch",
                  shotSecond: seconds,
                  environment: {
                    id: "env-8920",
                    key: populated ? "populated" : "empty",
                    placements: populated
                      ? [{ id: "yard/sign", entryId: "yard/sign", path: ["yard", "sign"], iterations: [], frame: { position: { x: 0, y: 0, z: -2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, model: null, bounds: null, anchored: false, anchoredParts: [] }]
                      : [],
                    spaces: [],
                  },
                  draws: populated ? [{ placement: "yard/sign", model: signModel }] : [],
                  instances: populated ? [populatedInstances] : [],
                  surfaceGraphics: [],
                  practicalSurfaces: [],
                  flames: [],
                  fonts: [],
                },
              },
            };
          },
        },
      );
      const scene = new THREE.Scene();
      const callerObj = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial());
      callerObj.name = "caller/keep";
      SCENE_NODE_IDS.set(callerObj, "caller/keep");
      scene.add(callerObj);

      const { film: source } = film({ scene, playback: { production } });
      const mounted = await AutoMovieRenderFilm.subject(`set-switch-${startPopulated}`, source).create();
      const visiblePaths = (): string[] => {
        const paths: string[] = [];
        mounted.scene.traverseVisible((o: THREE.Object3D): void => {
          if (typeof o.userData.automovieInstancePath === "string") {
            paths.push(o.userData.automovieInstancePath);
          }
        });
        return paths.sort();
      };
      try {
        const expectedPopulated: string[] = ["yard/crates/c-0", "yard/crates/c-1", "yard/sign"];
        // Seek 0.25 -> 1.25 -> 0.25 -> 1.25
        await mounted.seek(0.25);
        assert.deepEqual(visiblePaths(), startPopulated ? expectedPopulated : []);
        assert.equal(callerObj.parent, mounted.scene);

        await mounted.seek(1.25);
        assert.deepEqual(visiblePaths(), startPopulated ? [] : expectedPopulated);
        assert.equal(callerObj.parent, mounted.scene);

        await mounted.seek(0.25);
        assert.deepEqual(visiblePaths(), startPopulated ? expectedPopulated : []);

        await mounted.seek(1.25);
        assert.deepEqual(visiblePaths(), startPopulated ? [] : expectedPopulated);
      } finally {
        mounted.dispose();
        callerObj.geometry.dispose();
        (callerObj.material as THREE.Material).dispose();
      }
      assert.equal(visiblePaths().length, 0);
    };

    await runOrder(false);
    await runOrder(true);
    // Both the midpoint and the end see the initial set.
    await runOrder(true, 1.375);
  });

  test("restores media on a return to the same second", async (): Promise<void> => {
    const hazyMedia = [{ scattering: 0.15, absorption: 0.05, anisotropy: 0.4 }];
    const base = createTestProduction([
      { shot: "hazy-a", duration: 1 },
      { shot: "clear-b", duration: 1 },
      { type: "gap", id: "gap-0", frames: 24, filler: { r: 0, g: 0, b: 0, a: 1, hex: null } },
    ]);
    let readsA: number = 0;
    let refuseA: boolean = false;
    const production: IAutoMovieProductionReader = Object.assign(
      Object.create(base) as IAutoMovieProductionReader,
      {
        layer(entryId: string, seconds: number) {
          if (entryId === "play-0") {
            ++readsA;
            if (refuseA) {
              return {
                success: false as const,
                value: null,
                errors: [{ path: ["layer"], reason: "refused-a" }],
                warnings: [],
              };
            }
            return {
              success: true as const,
              value: {
                type: "play" as const,
                entryId,
                view: {
                  shotId: "hazy-a",
                  shotSecond: seconds,
                  draws: [],
                  instances: [],
                  media: hazyMedia,
                  surfaceGraphics: [],
                  practicalSurfaces: [],
                  flames: [],
                  fonts: [],
                },
              },
            };
          }
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entryId,
              view: {
                shotId: "clear-b",
                shotSecond: seconds - 1,
                draws: [],
                instances: [],
                // Absent media on B MUST clear hazy A!
                surfaceGraphics: [],
                practicalSurfaces: [],
                flames: [],
                fonts: [],
              },
            },
          };
        },
      },
    );

    const scene = new THREE.Scene();
    const { film: source } = film({ scene, playback: { production } });
    const mounted = await AutoMovieRenderFilm.subject("media-restore-8996", source).create();
    try {
      await mounted.seek(0.5);
      assert.deepEqual(readSceneMedia(mounted.scene), hazyMedia);
      const readsAfterFirstA: number = readsA;

      await mounted.seek(1.5);
      assert.deepEqual(readSceneMedia(mounted.scene), []);

      // Return to entry A at the EXACT same 0.5 s: MUST restore hazyMedia WITHOUT re-reading layer A!
      await mounted.seek(0.5);
      assert.deepEqual(readSceneMedia(mounted.scene), hazyMedia);
      assert.equal(readsA, readsAfterFirstA, "must restore cached entry media without re-reading layer");

      // Gap clears media, return to A restores it.
      await mounted.seek(2.5);
      assert.deepEqual(readSceneMedia(mounted.scene), []);
      await mounted.seek(0.5);
      assert.deepEqual(readSceneMedia(mounted.scene), hazyMedia);

      // Refusal on a new second clears media cleanly.
      refuseA = true;
      await mounted.seek(0.75);
      assert.deepEqual(readSceneMedia(mounted.scene), []);
      const afterRefusal = readsA;
      await mounted.seek(0.5);
      assert.deepEqual(readSceneMedia(mounted.scene), hazyMedia);
      assert.equal(readsA, afterRefusal);
    } finally {
      mounted.dispose();
    }
    assert.deepEqual(readSceneMedia(mounted.scene), []);
  });

  test.each(["crowds", "graphics"])("projects only the current %s read over a static environment", async (reader) => {
    const base = createTestProduction([{ shot: "static", duration: 4 }]);
    const model: IAutoMovieModel = {
      ...createModel(),
      affordances: reader === "crowds" ? [] : [{
        id: "face", frame: { translation: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
        extent: null, width: 1, depth: 0.5,
      }],
    };
    const reads: number[] = [];
    const issue = (reason: string) => ({ path: ["layer"], reason });
    const production = Object.assign(Object.create(base) as IAutoMovieProductionReader, {
      layer(entryId: string, seconds: number) {
        reads.push(seconds);
        if (seconds === 2) return {
          success: false, value: null, errors: [issue("first"), issue("second")], warnings: [issue("extra")],
        };
        return {
          success: true, warnings: seconds === 3 ? [] : [issue(seconds === 0 ? "opening" : "late")],
          value: { type: "play", entryId, view: {
            shotId: "static", shotSecond: seconds, environmentChanges: false,
            draws: [{ placement: "panel", model }], instances: [], surfaceGraphics: [],
            ...(reader === "crowds" ? { populations: [] } : {}),
          } },
        };
      },
    });
    const source = film({ playback: { production } }).film;
    const run = async (times: number[]) => {
      const subject = await AutoMovieRenderFilm.subject("static", source).create();
      try {
        for (const second of times) {
          reads.length = 0;
          await subject.seek(second);
          const diagnostics = subject.inspectPlaced?.({
            time: { filmTime: second }, scene: subject.scene, camera: subject.camera,
            width: 320, height: 320, mode: "capture", collisions: "frame",
          });
          assert.deepEqual(reads, [second]);
          assert.deepEqual(diagnostics?.findings
            .filter((row) => row.check === "environment-draw-groups" || row.check === "film-populations")
            .map((row) => row.message),
          [["opening"], ["late"], ["first", "second", "extra"], []][second]);
        }
      } finally {
        subject.dispose();
      }
    };
    await run([0, 1, 2, 3, 2, 1, 0]);
    for (const second of [1, 2, 3]) await run([second]);
  });

  test("a fresh display after a refused seek replaces earlier empty graphics", async () => {
    const base = createTestProduction([{ shot: "sign", duration: 2 }]);
    const scene = new THREE.Scene();
    const panel = new THREE.Group();
    panel.name = "panel";
    scene.add(panel);
    const plain = { ...createModel(), affordances: [] };
    const display: IAutoMovieModel = {
      ...plain,
      affordances: [{ id: "face", frame: { translation: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
        extent: null, width: 1, depth: 0.5 }],
    };
    let refused = true;
    let shared = false;
    const reads: number[] = [];
    const reader: IAutoMovieProductionReader = Object.assign(Object.create(base) as IAutoMovieProductionReader, {
      layer(entryId: string, seconds: number) {
        reads.push(seconds);
        if (seconds === 0.75 && refused)
          return { success: false, value: null, errors: [{ reason: "refused", path: ["layer"] }] };
        return { success: true, value: { type: "play", entryId, view: {
          shotId: "sign", shotSecond: seconds, environmentChanges: false,
          draws: [{ placement: "panel", model: seconds === 0 ? plain : display }],
          surfaceGraphics: seconds === 0.75 ? [{
            node: "panel", surface: "face", key: 0,
            graphic: { emission: { kind: "emissive", luminance: 50 },
              background: { r: 1, g: 0, b: 0, a: null, hex: null }, layers: [] },
          }] : [],
          fonts: [],
        } } };
      },
    });
    const graphics = prepareFilmSurfaceGraphics({
      reader, scene, camera: new THREE.PerspectiveCamera(), placeAt: () => {},
      playAt: () => base.layout.entries[0]!, hasLayer: () => shared,
    });
    const visible = (): boolean => {
      let found = false;
      panel.traverseVisible((node) => { if (node.name.includes("face")) found = true; });
      return found;
    };
    try {
      await graphics.ready(0);
      await graphics.ready(0.25);
      assert.deepEqual(reads, [0]);
      shared = true;
      await graphics.ready(0.5);
      shared = false;
      await graphics.ready(0.75);
      await graphics.ready(0.5);
      assert.deepEqual(reads, [0, 0.5, 0.75]);
      assert.equal(visible(), false);
      refused = false;
      await graphics.ready(0.75);
      assert.equal(visible(), true);
      await graphics.ready(0.5);
      assert.equal(visible(), false);
      await graphics.ready(0.75);
      assert.equal(visible(), true);
      assert.deepEqual(reads, [0, 0.5, 0.75, 0.75, 0.5, 0.75]);
    } finally {
      graphics.dispose();
    }
  });

  test("skips static layer reads without graphic tracks", async (): Promise<void> => {
    const kitModel: IAutoMovieModel = { ...createModel(), id: "static-kit-8997" };
    for (const seeksCount of [8, 16]) {
      const base = createTestProduction([{ shot: "static-shot", duration: 4 }]);
      let layerReads: number = 0;
      const production: IAutoMovieProductionReader = Object.assign(
        Object.create(base) as IAutoMovieProductionReader,
        {
          layer(_entryId: string, seconds: number) {
            ++layerReads;
            return {
              success: true as const,
              value: {
                type: "play" as const,
                entryId: "play-0",
                view: {
                  shotId: "static-shot",
                  shotSecond: seconds,
                  draws: [{ placement: "kit/static", model: kitModel }],
                  instances: [],
                  // Real Film prepareShot shape: empty array, NOT undefined!
                  surfaceGraphics: [],
                  practicalSurfaces: [],
                  flames: [],
                  fonts: [],
                },
              },
            };
          },
        },
      );
      const { film: source } = film({ playback: { production } });
      const mounted = await AutoMovieRenderFilm.subject(`static-reads-${seeksCount}`, source).create();
      try {
        for (let i: number = 0; i < seeksCount; ++i) {
          await mounted.seek(0.1 + i * 0.2);
        }
        // Static shot without graphics must NOT re-read production.layer on every seek!
        assert.ok(layerReads <= 2, `expected <= 2 layer reads for ${seeksCount} static seeks, got ${layerReads}`);
      } finally {
        mounted.dispose();
      }
    }

    // Negative control: a graphic track appearing later (t >= 1) must NOT be suppressed by an initially empty sample!
    const signModel: IAutoMovieModel = {
      ...kitModel,
      id: "late-sign-8997",
      affordances: [{ id: "face", frame: { translation: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } }, extent: null, width: 1, depth: 0.5 }],
    };
    const baseLate = createTestProduction([{ shot: "late-shot", duration: 3 }]);
    const lateProd: IAutoMovieProductionReader = Object.assign(
      Object.create(baseLate) as IAutoMovieProductionReader,
      {
        layer(_entryId: string, seconds: number) {
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entryId: "play-0",
              view: {
                shotId: "late-shot",
                shotSecond: seconds,
                draws: [{ placement: "late/sign", model: signModel }],
                instances: [],
                surfaceGraphics:
                  seconds >= 1
                    ? [{
                        node: "late/sign",
                        surface: "face",
                        key: 0,
                        graphic: { emission: { kind: "emissive", luminance: 50 }, background: { r: 1, g: 0, b: 0, a: null, hex: null }, layers: [] },
                      }]
                    : [],
                practicalSurfaces: [],
                flames: [],
                fonts: [],
              },
            },
          };
        },
      },
    );
    const { film: lateSrc } = film({ playback: { production: lateProd } });
    const lateMounted = await AutoMovieRenderFilm.subject("late-graphic-8997", lateSrc).create();
    try {
      await lateMounted.seek(0.25);
      await lateMounted.seek(1.5);
      let visibleGraphicMeshes: number = 0;
      lateMounted.scene.traverseVisible((o: THREE.Object3D): void => {
        if (o.name.includes("late/sign") && o.name.includes("face")) ++visibleGraphicMeshes;
      });
      assert.ok(visibleGraphicMeshes >= 1, "late-starting graphic must still mount and show at t = 1.5");
    } finally {
      lateMounted.dispose();
    }
  });

  test("bounds retained scenery across camera cuts", async (): Promise<void> => {
    const sharedModel: IAutoMovieModel = { ...createModel(), id: "shared-kit-8998" };
    const distinctSameIdModel: IAutoMovieModel = {
      ...createModel(),
      id: "shared-kit-8998",
      materials: [{ ...sharedModel.materials[0]!, baseColor: { r: 0, g: 0, b: 1, a: 1, hex: null } }],
    };

    const retainedRootsByCount: Map<number, number> = new Map();
    const uniqueGeosByCount: Map<number, number> = new Map();
    for (const cutCount of [8, 16]) {
      const plays = Array.from({ length: cutCount }, (_, i) => ({
        shot: `cut-${i}`,
        duration: 1,
      }));
      const base = createTestProduction(plays);
      const production: IAutoMovieProductionReader = Object.assign(
        Object.create(base) as IAutoMovieProductionReader,
        {
          layer(entryId: string, seconds: number) {
            return {
              success: true as const,
              value: {
                type: "play" as const,
                entryId,
                view: {
                  shotId: entryId,
                  shotSecond: seconds,
                  draws: [
                    { placement: "set/shared", model: sharedModel },
                    // Last cut uses a distinct scoped model with the SAME string id!
                    ...(entryId === `play-${cutCount - 1}`
                      ? [{ placement: "set/distinct", model: distinctSameIdModel }]
                      : []),
                  ],
                  instances: [],
                  surfaceGraphics: [],
                  practicalSurfaces: [],
                  flames: [],
                  fonts: [],
                },
              },
            };
          },
        },
      );
      const { film: source } = film({ playback: { production } });
      const mounted = await AutoMovieRenderFilm.subject(`cuts-${cutCount}`, source).create();
      try {
        for (let i: number = 0; i < cutCount; ++i) {
          await mounted.seek(i + 0.5);
        }
        // Reverse seek back to first cut must still display cleanly!
        await mounted.seek(0.5);
        const roots = mounted.scene.children.filter((c) => c.name.startsWith("environment:draw-groups:"));
        const geos = new Set<THREE.BufferGeometry>();
        for (const r of roots) {
          r.traverse((o: THREE.Object3D): void => {
            if (o instanceof THREE.Mesh) geos.add(o.geometry);
          });
        }
        retainedRootsByCount.set(cutCount, roots.length);
        uniqueGeosByCount.set(cutCount, geos.size);
        // Retained roots must stay bounded (strictly less than 16 cuts when revisiting same set!).
        if (cutCount === 16) {
          assert.ok(roots.length < cutCount, `retained roots grew unbounded to ${roots.length} across ${cutCount} cuts`);
        }
      } finally {
        mounted.dispose();
      }
      assert.equal(
        mounted.scene.children.filter((c) => c.name.startsWith("environment:draw-groups:")).length,
        0,
      );
    }
    // Immutable templates/geometries are shared by object identity across cuts,
    // and retained roots stay bounded as cut count doubles from 8 to 16!
    assert.equal(uniqueGeosByCount.get(8), uniqueGeosByCount.get(16));
    assert.ok((retainedRootsByCount.get(16) ?? Infinity) <= (retainedRootsByCount.get(8) ?? 0) + 1);
  });

  test("switches an automatic panel at cue boundaries", async (): Promise<void> => {
    const baseModel = createModel();
    const panelModel: IAutoMovieModel = {
      ...baseModel,
      id: "status-panel-9000",
      materials: [
        { ...baseModel.materials[0]!, id: "red", baseColor: { r: 1, g: 0, b: 0, a: 1, hex: null } },
        { ...baseModel.materials[0]!, id: "green", baseColor: { r: 0, g: 1, b: 0, a: 1, hex: null } },
      ],
      parts: [{ ...baseModel.parts[0]!, id: "face", material: "red" }],
    };

    const base = createTestProduction([
      { shot: "tracked", duration: 3 },
      { shot: "untracked", duration: 1 },
    ]);
    const production: IAutoMovieProductionReader = Object.assign(
      Object.create(base) as IAutoMovieProductionReader,
      {
        layer(entryId: string, seconds: number) {
          const isTracked: boolean = entryId === "play-0";
          const cueMat: string = seconds >= 1 && seconds < 2 ? "green" : "red";
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entryId,
              view: {
                shotId: isTracked ? "tracked" : "untracked",
                shotSecond: isTracked ? seconds : seconds - 3,
                draws: [
                  { placement: "panel/a", model: panelModel },
                  { placement: "panel/b", model: panelModel },
                ],
                instances: [],
                surfaceGraphics: [],
                practicalSurfaces: isTracked
                  ? [
                      { node: "panel/a", part: "face", material: cueMat },
                      ...(seconds >= 2.5 ? [{ node: "panel/a", part: "face", material: "green", slot: 5 }] : []),
                    ]
                  : [],
                flames: [],
                fonts: [],
              },
            },
          };
        },
      },
    );

    const scene = new THREE.Scene();
    const { film: source } = film({ scene, playback: { production } });
    const mounted = await AutoMovieRenderFilm.subject("practical-panel-9000", source).create();
    const readFaceMaterial = (placement: string): THREE.MeshStandardMaterial => {
      const obj = mounted.scene.getObjectByName(placement);
      assert.ok(obj !== undefined, `expected ${placement} mounted`);
      let found: THREE.MeshStandardMaterial | undefined;
      obj.traverse((c: THREE.Object3D): void => {
        if (c instanceof THREE.Mesh && c.material instanceof THREE.MeshStandardMaterial) {
          found = c.material;
        }
      });
      assert.ok(found !== undefined);
      return found;
    };

    try {
      // First seek t = 0.25: panel/a is red, panel/b is red.
      await mounted.seek(0.25);
      const a0 = readFaceMaterial("panel/a");
      const b0 = readFaceMaterial("panel/b");
      assert.ok(a0.color.r > 0.5 && a0.color.g < 0.1);
      assert.ok(b0.color.r > 0.5 && b0.color.g < 0.1);

      // Cue boundary t = 1.25: panel/a switches to green; sibling panel/b stays red (unmutated shared material)!
      await mounted.seek(1.25);
      const a1 = readFaceMaterial("panel/a");
      const b1 = readFaceMaterial("panel/b");
      assert.ok(a1.color.g > 0.5 && a1.color.r < 0.1, `panel/a should be green, got ${a1.color.getHexString()}`);
      assert.ok(b1.color.r > 0.5 && b1.color.g < 0.1, `sibling panel/b must stay red, got ${b1.color.getHexString()}`);

      // Reverse back to t = 0.25: panel/a switches back to red.
      await mounted.seek(0.25);
      const aBack = readFaceMaterial("panel/a");
      assert.ok(aBack.color.r > 0.5 && aBack.color.g < 0.1);

      // Missing slot at t = 2.6 reports draw fault without breaking sibling.
      await mounted.seek(2.6);
      const panelAObj = mounted.scene.getObjectByName("panel/a")!;
      let hasSlotFault: boolean = false;
      panelAObj.traverse((o: THREE.Object3D): void => {
        if (readDrawFaults(o).some((f) => f.code === "surface-cue-unapplied")) hasSlotFault = true;
      });
      assert.equal(hasSlotFault, true, "missing slot cue must record surface-cue-unapplied fault");

      // Cut to untracked shot at t = 3.5 restores original panel materials.
      await mounted.seek(3.5);
      const aUntracked = readFaceMaterial("panel/a");
      assert.ok(aUntracked.color.r > 0.5 && aUntracked.color.g < 0.1);
      await mounted.seek(1.25);
      const active = readFaceMaterial("panel/a");
      let released: number = 0;
      active.addEventListener("dispose", (): void => { ++released; });
      mounted.dispose();
      assert.equal(released, 1);
    } finally {
      mounted.dispose();
    }
  });

  test("avoids flame mesh reads for an inactive proxy source", async (): Promise<void> => {
    const lampModel: IAutoMovieModel = { ...createModel(), id: "lamp-9047" };
    let meshGetterReads: number = 0;
    const makeFlame = (visible: boolean, luminance: number): IAutoMovieFilmView.IFlame => ({
      id: "wick",
      node: "room/lamp",
      visible,
      frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      emission: { color: { r: 1, g: 0.7, b: 0.2, a: null, hex: null }, luminance },
      translucent: true,
      get mesh() {
        ++meshGetterReads;
        return {
          positions: new Float32Array([0, 0, 0, 0.05, 0, 0, 0, 0.1, 0]),
          normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
          indices: new Uint16Array([0, 1, 2]),
          uvs: null,
          skin: null,
        };
      },
    });

    const base = createTestProduction([{ shot: "candle", duration: 3 }]);
    const production: IAutoMovieProductionReader = Object.assign(
      Object.create(base) as IAutoMovieProductionReader,
      {
        layer(_entryId: string, seconds: number) {
          const lit: boolean = seconds >= 1 && seconds < 2;
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entryId: "play-0",
              view: {
                shotId: "candle",
                shotSecond: seconds,
                draws: [{ placement: "room/lamp", model: lampModel }],
                instances: [],
                lighting: { lights: [], image: null },
                flames: [makeFlame(lit, lit ? 50 + seconds : 10 + seconds)],
                surfaceGraphics: [],
                practicalSurfaces: [],
                fonts: [],
              },
            },
          };
        },
      },
    );

    const { film: source } = film({ playback: { production } });
    const mounted = await AutoMovieRenderFilm.subject("flame-proxy-9047", source).create();
    try {
      // Flame is extinguished on [0, 1): seeking 0 then 0.3 MUST trigger ZERO flame.mesh getter reads!
      await mounted.seek(0);
      await mounted.seek(0.3);
      assert.equal(meshGetterReads, 0, `extinguished flame forced ${meshGetterReads} mesh getter reads`);
    } finally {
      mounted.dispose();
    }
  });

  test("binds a flame on the first automatic mount", async (): Promise<void> => {
    const lampModel: IAutoMovieModel = { ...createModel(), id: "auto-lamp-9048" };
    const flameMesh = {
      positions: new Float32Array([0, 0, 0, 0.05, 0, 0, 0, 0.12, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      indices: new Uint16Array([0, 1, 2]),
      uvs: null,
      skin: null,
    };
    const base = createTestProduction([{ shot: "lamp-shot", duration: 3 }]);
    const production: IAutoMovieProductionReader = Object.assign(
      Object.create(base) as IAutoMovieProductionReader,
      {
        layer(_entryId: string, seconds: number) {
          const visible: boolean = seconds < 1 || seconds >= 2;
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entryId: "play-0",
              view: {
                shotId: "lamp-shot",
                shotSecond: seconds,
                draws: [{ placement: "room/lamp", model: lampModel }],
                instances: [],
                flames: [
                  {
                    id: "wick",
                    node: "room/lamp",
                    visible,
                    frame: { position: { x: 0, y: 0.6, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                    emission: { color: { r: 1, g: 0.6, b: 0.1, a: null, hex: null }, luminance: visible ? 40 : 0 },
                    translucent: true,
                    mesh: flameMesh,
                  },
                ],
                surfaceGraphics: [],
                practicalSurfaces: [],
                fonts: [],
              },
            },
          };
        },
      },
    );

    const scene = new THREE.Scene();
    const { film: source } = film({ scene, playback: { production } });
    const mounted = await AutoMovieRenderFilm.subject("auto-flame-9048", source).create();
    const targetName: string = flameNodeName("room/lamp", "wick");
    const retired: string[] = [];
    try {
      // First seek on an empty scene mounts the lamp AND binds its lit flame immediately!
      await mounted.seek(0.25);
      const flameObj = mounted.scene.getObjectByName(targetName);
      assert.ok(flameObj instanceof THREE.Mesh, "expected flame mesh bound on first automatic mount");
      flameObj.addEventListener("removed", (): void => { retired.push("detach"); });
      flameObj.geometry.addEventListener("dispose", (): void => { retired.push("geometry"); });
      flameObj.material.addEventListener("dispose", (): void => { retired.push("material"); });
      assert.equal(flameObj.visible, true);

      // Extinction at t = 1.5 hides flame; re-ignition at t = 2.25 shows it again; reverse works.
      await mounted.seek(1.5);
      assert.equal(flameObj.visible, false);
      await mounted.seek(2.25);
      assert.equal(flameObj.visible, true);
      await mounted.seek(0.25);
      assert.equal(flameObj.visible, true);
    } finally {
      mounted.dispose();
    }
    assert.equal(mounted.scene.getObjectByName(targetName), undefined);
    assert.deepEqual(retired, ["detach", "geometry", "material"]);
  });

  test("switches a static crate draw to its staged body at timed pickup", async (): Promise<void> => {
    const crateModel: IAutoMovieModel = { ...createModel(), id: "crate-9052" };
    const restA = { position: { x: 0, y: 0, z: -3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const restB = { position: { x: 4, y: 0, z: -3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const base = createTestProduction([{ shot: "pickup", duration: 3 }]);
    const production: IAutoMovieProductionReader = Object.assign(
      Object.create(base) as IAutoMovieProductionReader,
      {
        layerStaged(_entryId: string, seconds: number) {
          const pickedUp: boolean = seconds >= 1;
          return {
            success: true as const,
            value: {
              motion: {
                staging: "st-pickup",
                tolerance: { distance: 0.01, angle: 0.1, time: 0.001 },
                duration: 3,
                bodies: [{ id: "crate-a", rig: { bones: [], coordinates: [], sounds: {} } }],
              },
              sample: {
                second: seconds,
                side: "right" as const,
                relations: new Int32Array(0),
                bodies: [
                  pickedUp
                    ? {
                        type: "present" as const,
                        frames: Float64Array.of(0, 0, -6, 0, 0, 0, 1),
                        values: new Float64Array(0),
                        velocities: null,
                        rates: null,
                        loose: [],
                        looseSpeeds: null,
                        cells: [],
                      }
                    : { type: "absent" as const },
                ],
              },
            },
          };
        },
        layer(_entryId: string, seconds: number) {
          const pickedUp: boolean = seconds >= 1;
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entryId: "play-0",
              view: {
                shotId: "pickup",
                shotSecond: seconds,
                environment: {
                  id: "env-9052",
                  key: pickedUp ? "after-pickup" : "before-pickup",
                  placements: [
                    ...(pickedUp ? [] : [{ id: "crate-a", entryId: "crate-a", path: ["crate-a"], iterations: [], frame: restA, model: null, bounds: null, anchored: false, anchoredParts: [] }]),
                    { id: "crate-b", entryId: "crate-b", path: ["crate-b"], iterations: [], frame: restB, model: null, bounds: null, anchored: false, anchoredParts: [] },
                  ],
                  spaces: [],
                },
                draws: [
                  ...(pickedUp ? [] : [{ placement: "crate-a", model: crateModel }]),
                  { placement: "crate-b", model: crateModel },
                ],
                instances: [],
                surfaceGraphics: [],
                practicalSurfaces: [],
                flames: [],
                fonts: [],
              },
            },
          };
        },
      },
    );

    const scene = new THREE.Scene();
    const stagedCrateMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    stagedCrateMesh.name = "staged:crate-a";
    SCENE_NODE_IDS.set(stagedCrateMesh, "crate-a");
    stagedCrateMesh.visible = false;
    scene.add(stagedCrateMesh);

    const { film: source } = film({
      scene,
      playback: {
        production,
        bodies: () => ({
          "crate-a": {
            object: stagedCrateMesh,
            write: (state): void => {
              if (state.type === "present") {
                stagedCrateMesh.visible = true;
                stagedCrateMesh.position.set(state.frames[0]!, state.frames[1]!, state.frames[2]!);
              } else {
                stagedCrateMesh.visible = false;
              }
            },
          },
        }),
      },
    });
    const mounted = await AutoMovieRenderFilm.subject("timed-pickup-9052", source).create();
    const visibleStaticCrate = (id: string): THREE.Object3D | undefined => {
      let found: THREE.Object3D | undefined;
      mounted.scene.traverseVisible((o: THREE.Object3D): void => {
        if (o.userData.automovieInstancePath === id) found = o;
      });
      return found;
    };
    try {
      // Before pickup (t = 0.5): static crate-a is mounted & visible at restA (0,0,-3) even though staged body shares node id!
      await mounted.seek(0.5);
      const staticBefore = visibleStaticCrate("crate-a");
      assert.ok(staticBefore !== undefined, "static crate-a must be visible before pickup");
      assert.equal(stagedCrateMesh.visible, false);
      assert.ok(visibleStaticCrate("crate-b") !== undefined);

      // After pickup (t = 1.5): static crate-a is hidden, staged crate-a is visible at (0,0,-6), sibling crate-b stays visible!
      await mounted.seek(1.5);
      assert.equal(visibleStaticCrate("crate-a"), undefined, "static crate-a must hide after pickup");
      assert.equal(stagedCrateMesh.visible, true);
      assert.deepEqual(stagedCrateMesh.position.toArray(), [0, 0, -6]);
      assert.ok(visibleStaticCrate("crate-b") !== undefined);

      // Reverse seek back before pickup (t = 0.5): static crate-a reappears, staged crate-a hides!
      await mounted.seek(0.5);
      assert.ok(visibleStaticCrate("crate-a") !== undefined, "static crate-a must return on reverse seek");
      assert.equal(stagedCrateMesh.visible, false);
      assert.ok(visibleStaticCrate("crate-b") !== undefined);
    } finally {
      mounted.dispose();
      stagedCrateMesh.geometry.dispose();
      (stagedCrateMesh.material as THREE.Material).dispose();
    }
  });
});
