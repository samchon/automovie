import assert from "node:assert/strict";
import { describe, onTestFinished, test } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMovieCompiledEffect,
  IAutoMovieCompilerFilm,
  IAutoMovieProductionReader,
  IAutoMovieFilmOptics,
  IAutoMovieFluidDomain,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInteractionEvent,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundEvent,
  IAutoMovieSoftBodySurface,
  IAutoMovieWaterFeature,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawSubject } from "../../draw/IAutoMovieRenderDrawSubject";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { mixFilmSound } from "../dialogue-audio/mixFilmSound";
import { requireVideoValue } from "../test/requireVideoValue";
import { stockDrawInspectors } from "../draw-session/stockDrawInspectors";
import { filmEffectWorld } from "../test/engine/filmEffectWorld";
import { createTestProduction } from "../test/engine/createTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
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
          time: { filmTime: 0 }, mode: "delivery",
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

  test("draws the garment level of each placed frame beside the film's soft props", async (): Promise<void> => {
    const surface = (domain: string, step: number): IAutoMovieSoftBodySurface => ({
      domain, step,
      bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 0 } },
      mesh: { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2], skin: null },
    });
    const garments: IAutoMovieRenderFilmProduction.IGarments = {
      detail: { pixels: 1, lookahead: 0.5, promotions: 1, demotion: { seconds: 1, share: 0.5 } },
      interval: 0.5,
      wearers: () => [{
        actor: "hero",
        positions: () => [[0, 0, 0, 1, 0, 0, 0, 1, 0]],
        levels: [{
          id: "full", drift: 0,
          layers: () => [{
            finish: { id: "wool", baseColor: { r: 1, g: 1, b: 1, a: 1, hex: null }, metallic: 0, roughness: 1 },
            history: {
              subject: "coat", item: "coat", cut: "m", material: "wool", start: 0, end: 8,
              sample: (time: number) => ({ support: "hero", time, surface: surface("coat", 0) }),
            },
          }],
        }],
      }],
    };
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject("f", film({
      playback: { production: createTestProduction([{ shot: "a", duration: 4 }]) },
      softPropsAt: () => [{ subject: "flag", surface: surface("flag", 0), status: "derived" }],
      garments,
    }).film).create();
    const names = (): string[] => mounted.scene.children.map(({ name }: THREE.Object3D): string => name);
    await mounted.seek(1);
    assert.deepEqual(names(), ["soft:flag", "soft:coat"]);
    await mounted.seekShot?.("a", 2, 2);
    assert.deepEqual(names(), ["soft:flag", "soft:coat"]);
    mounted.dispose();

    const bare: ReturnType<typeof film> = film({ garments });
    const undressed: IAutoMovieRenderDrawScene = await selectFilmSubject("f", bare.film).create();
    assert.deepEqual(readDrawFaults(undressed.scene).map(({ code }) => code), ["garment-undrawn"]);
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

  test("leaves refused cues absent and reports their source while the production remains playable", async (): Promise<void> => {
    const playback: NonNullable<IAutoMovieRenderFilmProduction["playback"]> = {
      production: createTestProduction([{ shot: "q", duration: 4 }]),
    };
    const { film: source, record } = film({ playback });
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject(
      "f", source, undefined, undefined, (compiler) => compiler.events("missing"),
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
      inspectionPerformance: { source: { entryId: "absent" }, paths: {} },
    });
    const mounted = await selectFilmSubject("inspection", source).create();
    try {
      const sample = {
        time: { filmTime: 1 }, scene: mounted.scene, camera: mounted.camera,
        width: mounted.width, height: mounted.height,
      };
      const preview = mounted.inspectPlaced?.({ ...sample, mode: "viewer" });
      assert.ok(preview);
      assert.ok(!preview.findings.some(({ check }) => check === "performance-admission"));
      for (const mode of ["capture", "delivery"] as const) {
        const diagnostics = mounted.inspectPlaced?.({ ...sample, mode });
        const finding = diagnostics?.findings.find(({ check }) => check === "performance-admission");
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
    const production = createTestProduction([{
      shot: "yard", start: 1, duration: 2, rate: 2,
      events: [{ id: "before-trim", seconds: 0.5 }, { id: "thunder", seconds: 2 }],
    }]);
    const own: IAutoMovieRenderDrawScene.IEvent = { id: "slate", seconds: 0, label: "Slate" };
    let seen: IAutoMovieCompilerFilm.IEvent[] = [];
    const mounted = await selectFilmSubject(
      "film", film({ playback: { production }, events: [own] }).film,
      undefined, undefined, (compiler, reader) => {
        const events = compiler.events(reader);
        if (events.success) seen = [...events.value];
        return events;
      },
    ).create();
    try {
      assert.deepEqual(seen.map(({ id, interaction }) => [id, interaction]), [["thunder", null]]);
      assert.deepEqual(mounted.events, [
        own,
        { id: "thunder", seconds: 0.5, source: `${seen[0]!.entryId}/yard`, label: "thunder" },
      ]);
      assert.deepEqual(mounted.playedCues, []);
    } finally {
      mounted.dispose();
    }
  });

  test("projects interactions on the retained trim and 2x production clock", async (): Promise<void> => {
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
    const production = createTestProduction([{
      shot: "handoff", start: 1, duration: 2, rate: 2,
      events: [{ id: "before-trim", seconds: 0.5 }, { id: cue.id, seconds: cue.time }],
    }]);
    const discontinuities: readonly IAutoMovieClassifyPlaybackBoundary.IDiscontinuity[] =
      [{ shot: "handoff", seconds: 1.625 }];
    const mounted = await selectFilmSubject(
      "film", film({ playback: { production, discontinuities } }).film,
      undefined, undefined, (compiler, reader) => {
        const events = compiler.events(reader);
        if (!events.success) return events;
        assert.deepEqual(events.value.map((event) => event.id), ["offer"]);
        const { time, ...interaction } = cue;
        return { success: true, value: events.value.map((event) => ({
          ...event, interaction: {
            ...interaction, filmSecond: time, occurrence: null, velocity: null,
            normal: null, impulse: null, exit: null, force: null,
          },
        })) };
      },
    ).create();
    try {
      assert.deepEqual(mounted.playedCues, [
        { ...cue, entry: 0, shot: "handoff", shotTime: 2, globalTime: 0.5 },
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
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    onTestFinished((): void => compiler.close());
    const result: ReturnType<typeof compiler.motion.physics.effects> = compiler.motion.physics.effects({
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
    assert.ok(result.success);
    const effects: readonly IAutoMovieCompiledEffect[] = result.value;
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
      production: createTestProduction([{ shot: "pond", start: 0.25, duration: 1.75, rate: 2 }]),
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
        ["effect:yard:mist", "water:dam", "water-spray"],
      );
      await mounted.seekShot!("pond", 0.5, 0.125);
      const early = drawn();
      assert.deepEqual(
        early.filter((object) => !object.visible || object.values.length === 0).map((object) => object.name),
        [],
      );
      const water: THREE.Object3D | undefined = group.getObjectByName("water:dam");
      assert.ok(water instanceof THREE.Mesh);
      const bounds: THREE.Box3 | null = water.geometry.boundingBox;
      assert.ok(bounds !== null);
      assert.deepEqual([bounds.min.x, bounds.max.x, bounds.min.z, bounds.max.z], [0, 2, 0, 1]);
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

  test("draws a film whose event sound lacks its playback and names that", async (): Promise<void> => {
    const mounted: IAutoMovieRenderDrawScene = await selectFilmSubject("film", film({ eventSound: true }).film).create();
    assert.equal(mounted.prepareSoundEvents, undefined);
    assert.deepEqual(readDrawFaults(mounted.scene).map(({ code }) => code), ["event-sound-missing"]);
    mounted.dispose();
  });

  test("lowers the contact its played shot realizes onto the film's frames, and the mix plays it with no cue", async (): Promise<void> => {
    const source = {
      shot: "shot:fixture", wooden: true,
      events: [
        { id: "early", kind: "contact", seconds: 0.5 },
        { id: "knock", kind: "contact", seconds: 2 },
      ],
    } as const;
    const subject: IAutoMovieRenderDrawScene = await selectFilmSubject(
      "film",
      film({
        eventSound: true,
        playback: {
          production: createTestProduction([{ ...source, start: 1, duration: 2, rate: 2 }]),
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
        (event: IAutoMovieProductionSoundEvent): [
          string, number, IAutoMovieProductionSoundEvent.IContactParticipant["material"][],
        ] => [
          event.id,
          event.frame,
          event.contact!.participants.map(
            (
              participant: IAutoMovieProductionSoundEvent.IContactParticipant,
            ): IAutoMovieProductionSoundEvent.IContactParticipant["material"] => participant.material,
          ),
        ],
      ), [["0:shot:fixture:knock", 12, ["wood"]]]);
    assert.ok(nclose(lowered.events[0]!.distanceMeters, 3, 1e-12));

    // The untrimmed occurrence includes both contacts.
    const whole: IAutoMovieRenderDrawScene = await selectFilmSubject(
      "film",
      film({
        eventSound: true,
        playback: { production: createTestProduction([{ ...source, duration: 4 }]) },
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
});
