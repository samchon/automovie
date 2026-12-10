import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineEditorial, AutoMovieEngineEffect } from "@automovie/engine";
import type {
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMovieCompiledEffect,
  IAutoMovieCut,
  IAutoMovieFilmOptics,
  IAutoMovieFluidDomain,
  IAutoMovieInteractionEvent,
  IAutoMovieShot,
  IAutoMovieWaterFeature,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { stockDrawInspectors } from "../draw-session/stockDrawInspectors";
import { filmEffectWorld } from "../test/engine/filmEffectWorld";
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

  test("mounts the film's timing, a 1280x720 default raster and only the hooks the production supplies", async (): Promise<void> => {
    const bare: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film().film).create();
    assert.deepEqual(
      [bare.durationSeconds, bare.fps, bare.width, bare.height],
      [4, 24, 1280, 720],
    );
    for (const key of ["delivery", "sound", "speak", "cut", "sequence", "playedCues", "views", "shading", "beforeDraw"] as const)
      assert.equal(key in bare, false, key);
    const sized: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film({}, { width: 640, height: 360 }).film).create();
    assert.deepEqual([sized.width, sized.height], [640, 360]);
  });

  test("adds the mark kinds a physical performance implies after the production's own", async (): Promise<void> => {
    const performance: NonNullable<IAutoMovieRenderFilmProduction["performance"]> = {
      bodies: [],
      frame: () => {
        throw new Error("never read");
      },
      contacts: [],
      metresPerNewton: 0.01,
    };
    const plain: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film({ markKinds: ["prop"] }).film).create();
    assert.deepEqual(plain.markKinds, ["prop"]);
    const full: IAutoMovieRenderDrawScene = await selectFilmSubject(
      "f",
      film({
        markKinds: ["prop"],
        performance: { ...performance, maximumArrowLength: 1, supports: { wrenches: [], interval: 1 } },
      }).film,
    ).create();
    assert.deepEqual(full.markKinds, [
      "prop",
      "joint",
      "bone",
      "contact",
      "contact/clamped",
      "support/allocated",
      "support/shortfall",
    ]);
  });

  test("gives each mount its own production and forwards dispose", async (): Promise<void> => {
    const { film: source, record } = film();
    const subject = selectFilmSubject("f", source);
    const [a, b] = await Promise.all([subject.create(), subject.create()]);
    assert.notEqual(a.scene, b.scene);
    a.dispose();
    assert.equal(record.disposed, 1);
  });

  test("lets the stock observer serve a second draw only without custom inspection", async (): Promise<void> => {
    const stock: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film().film).create();
    assert.equal(stockDrawInspectors.get(stock), stock.inspectPlaced);
    for (const extra of [
      { inspectPlaced: stock.inspectPlaced },
      { inspectionLayers: () => [] },
      { inspectionChecks: () => [] },
    ] satisfies Partial<IAutoMovieRenderFilmProduction>[]) {
      const custom: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film(extra).film).create();
      assert.equal(stockDrawInspectors.has(custom), false, Object.keys(extra)[0]);
    }
  });

  test("disposes the production and rethrows when the played cues cannot be projected", async (): Promise<void> => {
    const playback: NonNullable<IAutoMovieRenderFilmProduction["playback"]> = {
      sequence: { id: "q", name: null, shots: [], fps: 24 },
      timeline: { entries: [], runtime: 0 },
      shots: [],
    };
    const { film: source, record } = film({ playback });
    await assert.rejects(selectFilmSubject("f", source).create(), /sequence "q" must contain at least one shot/);
    assert.equal(record.disposed, 1);
    const failing = film({
      playback,
      dispose: (): void => {
        throw new Error("dispose failed");
      },
    });
    await assert.rejects(selectFilmSubject("f", failing.film).create(), (error: unknown): boolean => {
      assert.ok(error instanceof AggregateError);
      assert.equal(error.message, "Played cue projection and film disposal both failed");
      assert.deepEqual(
        error.errors.map((entry: Error): string => entry.message),
        ['sequence "q" must contain at least one shot', "dispose failed"],
      );
      return true;
    });
  });

  test("projects played cues through a trim and 2x playback only when playback carries its shots", async (): Promise<void> => {
    const cue: IAutoMovieInteractionEvent = {
      id: "offer",
      kind: "attach",
      source: "scriptedCue",
      time: 2,
      actor: "giver",
      target: "giver",
      object: "bottle",
      point: null,
      actionIndex: 0,
      reaction: null,
    };
    const shot: IAutoMovieShot = {
      id: "handoff",
      name: null,
      scene: "table",
      camera: "main",
      cameraMotion: null,
      performances: [],
      objectMotions: [],
      duration: 4,
      events: [{ ...cue, id: "before-trim", time: 0.5 }, cue],
    };
    const cut: IAutoMovieCut = AutoMovieEngineEditorial.cutSequence(
      {
        sequence: { id: "cut", name: "Handoff" },
        fps: 24,
        entries: [
          {
            shot: shot.id,
            trim: { start: 1, duration: 2 },
            playbackRate: 2,
            transition: null,
          },
        ],
        requiredEvents: [{ entry: 0, event: cue.id }],
        pacing: "Lead with the offer.",
        continuity: "Keep the same object in view.",
      },
      [shot],
    );
    if (!cut.success) throw new Error("Expected the cue cut to be admitted");
    const discontinuities: readonly IAutoMovieClassifyPlaybackBoundary.IDiscontinuity[] =
      [{ shot: shot.id, seconds: 1.625 }];
    const playback: IAutoMovieRenderFilmProduction["playback"] = {
      sequence: cut.sequence,
      timeline: AutoMovieEngineEditorial.sequenceTimeline(cut.sequence, [shot]),
      discontinuities,
    };
    const withShots: IAutoMovieRenderDrawScene =
      await selectFilmSubject(
        "film",
        film({ playback: { ...playback, shots: [shot] } }).film,
      ).create();
    try {
      assert.deepEqual(withShots.playedCues, [
        { ...cue, entry: 0, shot: "handoff", shotTime: 2, globalTime: 0.5 },
      ]);
    } finally {
      withShots.dispose();
    }
    const withoutShots: IAutoMovieRenderDrawScene =
      await selectFilmSubject("film", film({ playback }).film).create();
    try {
      assert.deepEqual(withoutShots.cut,
        playback.timeline,
      );
      assert.deepEqual(withoutShots.playedCues,
        undefined,
      );
      assert.ok(withoutShots.trailDiscontinuities === discontinuities,
      );
    } finally {
      withoutShots.dispose();
    }
  });

  test("draws each declared shot's effects and water at its shot second, bit-exactly again at that second", async (): Promise<void> => {
    const effects: IAutoMovieCompiledEffect[] = AutoMovieEngineEffect.materializeCompiledEffects({
      type: "shot",
      contract: {
        id: "pond",
        beat: "beat",
        source: { module: "test", export: "pond" },
        durationSeconds: 2,
        participants: [],
        opening: [],
        closing: [],
        camera: { intent: "frame", requiredSubjects: [], maxOcclusionRatio: 1 },
        events: [],
        reviewFrames: [],
      },
      world: filmEffectWorld(),
      fixedStepSeconds: 1 / 24,
      cues: [{ id: "mist", zone: "yard", start: 0, end: 2, intensity: { from: 1, to: 1 } }],
    });
    // A walled two-by-two dam, deeper in its west column, with one upward jet,
    // flowing from step zero. The surface joins cell centres, so it needs a
    // wet two-by-two block of cells to draw one quad.
    const dam: IAutoMovieFluidDomain = {
      version: 1,
      id: "dam",
      units: "meter",
      grid: { columns: 2, rows: 2, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
      solver: { fixedStepDuration: 0.1, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 20 },
      boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
      bed: [0, 0, 0, 0],
      depth: [1, 0.5, 1, 0.5],
      solid: [false, false, false, false],
      sources: [],
      drains: [],
      sprays: [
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
          maxParticles: 4,
          lodDistance: 1,
        },
      ],
    };
    const pool: IAutoMovieWaterFeature = {
      id: "pool",
      environment: "house",
      space: "court",
      domain: "dam",
      kind: "pond",
      mode: "flowing",
      boundaries: [],
      material: null,
    };
    // Film second s shows shot second 0.25 + 2 s.
    const playback: IAutoMovieRenderFilmProduction["playback"] = {
      sequence: { id: "q", name: null, shots: [], fps: 24 },
      timeline: {
        entries: [{ entry: 0, shot: "pond", start: 0, played: 0.875, offset: 0.25, playbackRate: 2 }],
        runtime: 0.875,
      },
    };
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject(
      "f",
      film({ playback, shotEffects: { pond: { effects, fluidDomains: [dam], waterFeatures: [pool] } } }).film,
    ).create();
    const group: THREE.Object3D | undefined = mounted.scene.getObjectByName("shot-effects");
    assert.ok(group !== undefined);
    const drawn = (): { name: string; visible: boolean; values: number[] }[] =>
      group.children.map((object: THREE.Object3D) => {
        const values: number[] = [];
        if (object instanceof THREE.InstancedMesh) {
          values.push(...object.instanceMatrix.array.slice(0, object.count * 16));
          values.push(...object.geometry.getAttribute("automovieOpacity").array.slice(0, object.count));
        } else if (object instanceof THREE.Mesh || object instanceof THREE.Points)
          values.push(...object.geometry.getAttribute("position").array);
        return { name: object.name, visible: object.visible, values };
      });
    try {
      assert.deepEqual(
        group.children.map((object: THREE.Object3D): string => object.name),
        ["effect:yard:mist", "water:dam", "water-spray"],
      );
      await mounted.seekShot!("pond", 0.5, 0.125);
      const early = drawn();
      assert.deepEqual(
        early.filter((object) => !object.visible || object.values.length === 0).map((object) => object.name),
        [],
      );
      await mounted.seekShot!("pond", 1, 0.375);
      assert.notDeepStrictEqual(drawn(), early);
      // The film second 0.125 shows the same shot second, replayed from zero.
      await mounted.seek(0.125);
      assert.deepStrictEqual(drawn(), early);
      await mounted.seekShot!("other", 0.5, 0.125);
      assert.ok(group.children.every((object: THREE.Object3D): boolean => !object.visible));
    } finally {
      mounted.dispose();
    }
    assert.equal(mounted.scene.getObjectByName("shot-effects"), undefined);
  });
});
