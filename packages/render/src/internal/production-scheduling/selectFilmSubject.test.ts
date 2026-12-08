import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineEditorial } from "@automovie/engine";
import type {
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMovieCut,
  IAutoMovieFilmOptics,
  IAutoMovieInteractionEvent,
  IAutoMovieShot,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { stockDrawInspectors } from "../draw-session/stockDrawInspectors";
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
});
