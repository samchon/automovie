import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieFilmOperations } from "@automovie/film";
import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureSubject,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieFilmSound,
  IAutoMovieInspectionDrawable,
  IAutoMovieMixFilmSound,
  IAutoMovieModel,
  IAutoMovieProductionReader,
  IAutoMovieStagedMotion,
  IAutoMovieTransform,
} from "@automovie/interface";
import * as THREE from "three";

import {
  AutoMovieRenderCapture,
  AutoMovieRenderFilm,
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionPalette,
  AutoMovieRenderSceneLayout,
  AutoMovieRenderThreeKind,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
  type IAutoMovieRenderModelObject,
} from "../../index";
import { InspectionScene } from "../test/render/InspectionScene";
import { createModel } from "../test/engine/createModel";
import { primitivePart } from "../test/engine/primitivePart";
import { singleMaterial } from "../test/render/singleMaterial";
import { prepareMarkFilmProduction } from "../production-admission/prepareMarkFilmProduction";
import { describeDrawScene } from "./describeDrawScene";
import { requireVideoValue } from "../test/requireVideoValue";
import { captureRefusalReason } from "../test/captureRefusalReason";

/**
 * Capture can request declared kinds that appear after an empty opening,
 * without changing the subject's time or fabricating initial geometry.
 *
 * Scenarios:
 *
 * 1. An empty first state declares joint and contact kinds; metadata admits them
 *    while preserving the existing measured kinds and avoiding seek.
 * 2. A kind supplied at zero remains available with no declaration, and a
 *    duplicate declared/supplied kind is listed once.
 * 3. Actual later marks retain their own time and position; declaring a kind does
 *    not manufacture a mark at zero.
 * 4. An authored route kind is accepted by the capture planner when the subject
 *    provides the source. Neither description nor planning samples the source.
 * 5. A request that sets a grid and asks `marks=grid` is planned on a subject that
 *    supplies no grid, since the instrument measures the grid kinds.
 *
 */
test("admits kinds declared before they appear without seeking or inventing marks", (): void => {
  const reads: number[] = [];
  let seeks: number = 0;
  const scene: IAutoMovieRenderDrawScene = {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    durationSeconds: 3,
    fps: 30,
    width: 1280,
    height: 720,
    markKinds: ["joint", "contact", "joint"],
    marks: (seconds) => {
      reads.push(seconds);
      return seconds < 2
        ? []
        : [
            {
              path: "actor/knee",
              kind: "joint",
              label: "joint",
              color: 0xff7eb6,
              shape: { type: "points", points: [1, 2, 3] },
              flagged: false,
              anchor: null,
            },
          ];
    },
    seek: async () => {
      seeks++;
    },
    dispose: () => {},
  };
  const late: ReturnType<typeof describeDrawScene> = describeDrawScene(
    "late",
    scene,
  );
  assert.equal(late.marks.filter((kind) => kind === "joint").length, 1);
  assert.ok(late.marks.includes("contact") && late.marks.includes("edge"));
  assert.equal(seeks, 0);
  assert.deepEqual(reads, [0]);
  assert.deepEqual(scene.marks!(0), []);
  assert.equal(scene.marks!(2)[0]?.kind, "joint");
  const initial: IAutoMovieRenderDrawScene = {
    ...scene,
    marks: () => [
      {
        path: "curve",
        kind: "curve",
        label: "curve",
        color: 0x00ff00,
        shape: { type: "points", points: [0, 0, 0] },
        flagged: false,
        anchor: null,
      },
    ],
  };
  delete initial.markKinds;
  const undeclared = describeDrawScene("undeclared", initial);
  assert.ok(undeclared.marks.includes("curve"));
  const mixed: ReturnType<typeof describeDrawScene> = describeDrawScene(
    "mixed",
    {
      ...initial,
      markKinds: ["curve", "joint"],
    },
  );
  assert.equal(mixed.marks.filter((kind) => kind === "curve").length, 1);
  assert.ok(mixed.marks.includes("joint"));

  let sourceReads: number = 0;
  const authored = describeDrawScene("authored", {
    ...initial,
    markKinds: ["trail/route"],
    motionTrails: {
      continuity: () => {
        ++sourceReads;
        return undefined;
      },
    },
  });
  assert.deepEqual(
    authored.marks.filter((kind) => kind !== "trail/route"),
    undeclared.marks,
  );
  assert.equal(
    authored.marks.filter((kind) => kind === "trail/route").length,
    1,
  );
  const request = AutoMovieRenderCapture.parsePlanRequest(
    new URLSearchParams("at=1&trail=actor&marks=trail/route"),
  );
  assert.equal(
    requireVideoValue(AutoMovieRenderCapture.plan({ request, subject: authored, cuts: [] })).cells
      .length,
    1,
  );
  assert.match(
    captureRefusalReason(AutoMovieRenderCapture.plan({ request, subject: undeclared, cuts: [] })),
    /Mark pattern "trail\/route"/u,
  );
  assert.deepEqual([seeks, sourceReads], [0, 0]);

  // A grid capture is planned on any subject: the instrument measures its kinds.
  assert.equal(
    requireVideoValue(AutoMovieRenderCapture.plan({
      request: AutoMovieRenderCapture.parsePlanRequest(
        new URLSearchParams("at=1&grid=-1,-1,1,1&marks=grid"),
      ),
      subject: undeclared,
      cuts: [],
    })).cells.length,
    1,
  );
});

describe("stable identities", (): void => {
  /** Two metres up, unrotated and unscaled. */
  const RAISED: IAutoMovieTransform = {
    translation: { x: 0, y: 2, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };

  /**
   * A staged model given display names still matches the stable ids its build-up
   * names it by, as a lineage subject id names it.
   *
   * Scenarios:
   *
   * 1. A model `shed` named `Garden shed`, with a part `slab` named `Concrete slab`
   *    and an unnamed part `roof`, is described with one drawable per drawn part
   *    at its display path, each listing the identity path the ids give it.
   * 2. A build-up naming `shed/slab` and `shed/roof` is planned under
   *    `stages=color`: the foundation cell hides `shed/roof` and colours
   *    `shed/slab` in the first stage colour. The same subject without the
   *    identity paths is refused for parts matching no drawn object.
   * 3. That cell's request, applied to the built scene, hides the roof mesh and
   *    colours the slab mesh, so the ids reach the drawn objects.
   * 4. Display-name patterns keep their meaning, `hide=Garden shed/roof` and
   *    `hide=Concrete slab` each hide their mesh, and a pattern matching neither
   *    a name nor an id is still refused.
   */
  test("describes display-named parts with the identity paths a staged capture matches them by", (): void => {
    const model: IAutoMovieModel = {
      ...createModel(null),
      id: "shed",
      name: "Garden shed",
      parts: [
        {
          ...primitivePart("slab", {
            type: "box",
            width: 2,
            height: 0.2,
            depth: 2,
          }),
          name: "Concrete slab",
        },
        primitivePart(
          "roof",
          { type: "box", width: 2.4, height: 0.4, depth: 2.4 },
          RAISED,
        ),
      ],
    };
    const built: IAutoMovieRenderModelObject =
      AutoMovieRenderSceneLayout.buildModel(model);
    const slab: THREE.Mesh = built.parts.get("slab")! as THREE.Mesh;
    const roof: THREE.Mesh = built.parts.get("roof")! as THREE.Mesh;
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(built.object);
    scene.updateMatrixWorld(true);
    const draw: IAutoMovieRenderDrawScene = {
      scene,
      camera: new THREE.PerspectiveCamera(),
      durationSeconds: 2,
      fps: 30,
      width: 32,
      height: 18,
      buildup: {
        stages: [
          { id: "foundation", label: "foundation" },
          { id: "roof", label: "roof" },
        ],
        parts: [
          { pattern: "shed/slab", enters: "foundation", leaves: null },
          { pattern: "shed/roof", enters: "roof", leaves: null },
        ],
      },
      seek: async (): Promise<void> => {},
      dispose: (): void => {},
    };

    // 1. Drawables at display paths with their identity paths.
    const subject: IAutoMovieCaptureSubject = describeDrawScene("shed", draw);
    assert.deepEqual(subject.drawables.map(
        (drawable: IAutoMovieInspectionDrawable): [string, string[] | null] => [
          drawable.path,
          drawable.identities ?? null,
        ],
      ),
      [
        ["Garden shed/Concrete slab", ["shed/slab"]],
        ["Garden shed/roof", ["shed/roof"]],
      ],
    );

    // 2. The build-up is admitted by identity and staged.
    function plan(of: IAutoMovieCaptureSubject): ReturnType<typeof AutoMovieRenderCapture.plan> {
      return AutoMovieRenderCapture.plan({
        request: AutoMovieRenderCapture.parsePlanRequest(
          new URLSearchParams("at=1&shade=clay&stages=color"),
        ),
        subject: of,
        cuts: [],
      });
    }
    const first: number = AutoMovieRenderInspectionPalette.stage(0).color;
    const foundation: IAutoMovieCaptureCell = requireVideoValue(plan(subject)).cells[0]!;
    assert.deepEqual([foundation.stage?.id, foundation.request.hide, foundation.request.color],
      ["foundation", ["shed/roof"], [{ pattern: "shed/slab", color: first }]],
    );
    assert.match(
      captureRefusalReason(
        plan({
            ...subject,
            drawables: subject.drawables.map(
              ({
                identities: _identities,
                ...drawable
              }: IAutoMovieInspectionDrawable): IAutoMovieInspectionDrawable =>
                drawable,
            ),
        }),
      ),
      /match no drawn object: shed\/slab, shed\/roof/u,
    );

    // 3. The cell's request reaches the drawn meshes.
    const staged: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({ scene, request: foundation.request });
    const material: THREE.Material = singleMaterial(slab.material);
    assert.deepEqual([
        roof.layers.mask,
        slab.layers.mask !== 0,
        AutoMovieRenderThreeKind.isMeshLambertMaterial(material)
          ? material.color.getHex()
          : null,
      ],
      [0, true, first],
    );
    staged.restore();

    // 4. Display names keep their meaning.
    function hides(pattern: string, mesh: THREE.Mesh): boolean {
      const handle: IAutoMovieRenderInspectionHandle =
        AutoMovieRenderInspection.apply({
          scene,
          request: InspectionScene.ask({ hide: [pattern] }),
        });
      const hidden: boolean = mesh.layers.mask === 0;
      handle.restore();
      return hidden;
    }
    assert.deepEqual([hides("Garden shed/roof", roof), hides("Concrete slab", slab)],
      [true, true],
    );
    assert.throws((): void => {
      AutoMovieRenderInspection.apply({
        scene,
        request: InspectionScene.ask({ hide: ["shed/door"] }),
      });
    });
  });

  /**
   * A declared kind may need an object that only a placement adds to the scene,
   * so the description takes the declared kinds without asking for their marks,
   * and still finds a kind that nobody declared.
   */
  test("describes the marks of an object before the object is placed", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const others: NonNullable<IAutoMovieRenderDrawScene["prepareMarks"]> = prepareMarkFilmProduction({
      scene, camera: new THREE.PerspectiveCamera(), marks: () => [{
        path: "curve", kind: "curve", label: "curve", color: 0x00ff00,
        shape: { type: "points", points: [0, 0, 0] }, flagged: false, anchor: null,
      }],
    });
    const prepareMarks: typeof others = (asks, report) => {
      if (asks("coat")) throw new Error("The coat is not placed");
      return others(asks, report);
    };
    const subject: IAutoMovieRenderDrawScene = {
      scene, camera: new THREE.PerspectiveCamera(),
      durationSeconds: 1, fps: 24, width: 16, height: 9,
      markKinds: ["coat"],
      marks: (seconds) => prepareMarks((): boolean => true)(seconds),
      prepareMarks,
      seek: async () => assert.fail("A description seeks no second"),
      dispose: () => {},
    };
    assert.deepEqual(describeDrawScene("film", subject).marks.slice(0, 2), ["coat", "curve"]);
  });

  test("describes the sound events its subject lowers, lowering them once", (): void => {
    let lowered: number = 0;
    const events: IAutoMovieMixFilmSound.IEvents = { events: [] };
    const silent: IAutoMovieRenderDrawScene = {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      durationSeconds: 1,
      fps: 24,
      width: 4,
      height: 4,
      sound: { lines: [], cues: [], speakers: [] },
      seek: async (): Promise<void> => {},
      dispose: (): void => {},
    };
    const subject: IAutoMovieRenderDrawScene = {
      ...silent,
      soundEvents: (): IAutoMovieMixFilmSound.IEvents => {
        ++lowered;
        return events;
      },
    };
    assert.equal(describeDrawScene("film", subject).soundEvents, events);
    assert.equal(lowered, 1);
    assert.equal("soundEvents" in describeDrawScene("film", silent), false);
    const prepared: IAutoMovieMixFilmSound.IEventPreparation = {
      success: false, value: events, errors: [{
        domain: "constraint", kind: "coverage", severity: "error",
        path: '$input.shots["missing"]', value: "missing",
        expected: "A source for the played shot", reason: "The shot has no sound source",
        fix: "Supply the sound source.",
      }],
    };
    const described: ReturnType<typeof describeDrawScene> = describeDrawScene("film", {
      ...silent,
      prepareSoundEvents: (): IAutoMovieMixFilmSound.IEventPreparation => {
        ++lowered;
        return prepared;
      },
    });
    assert.equal(described.soundEventPreparation, prepared);
    assert.equal(lowered, 2);
  });

  test("preserves schedule.frameDependencies for pure compiler-driven film subjects and downgrades custom hooks or non-production scenes to incomplete (#8001)", async (): Promise<void> => {
    const emptyMotion: IAutoMovieStagedMotion = {
      type: "staged-motion",
      staging: "st",
      digest: "",
      interval: { start: 0, end: 2 },
      relations: [],
      events: [],
      instants: [],
      curves: [],
      orders: [{ interval: { start: 0, end: 2 }, bodies: Int32Array.of() }],
      bodies: [],
    };
    const makeShot = (id: string, fontAsset?: string) => ({
      type: "shot",
      id,
      name: null,
      scene: { type: "reference", target: "scene", id: "sc" },
      subjects: [],
      source: {
        start: { type: "second", seconds: 0 },
        end: { type: "second", seconds: 1 },
      },
      ...(fontAsset
        ? { fonts: [{ kind: "asset", id: "f1", asset: fontAsset }] }
        : {}),
      placement: {
        type: "fixed",
        frame: {
          position: { x: 0, y: 1, z: 4 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      solve: { type: "track" },
      lens: {
        focalLength: 50,
        sensorWidth: 36,
        sensorHeight: 24,
        shiftX: 0,
        shiftY: 0,
        near: 0.1,
        far: 100,
      },
      focus: { type: "distance", metres: 4 },
      exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      clearance: { type: "refuse", radius: 0.1 },
      lightSet: null,
    });
    const members: Record<string, unknown>[] = [
      { type: "staging", id: "st", bodies: [], tolerance: { distance: 0.01, angle: 0.1, time: 0.001 } },
      {
        type: "scene",
        id: "sc",
        name: null,
        staging: { type: "reference", target: "staging", id: "st" },
        environment: null,
      },
      makeShot("a", "fonts/title.ttf"),
      makeShot("b"),
      {
        type: "sequence",
        id: "seq",
        name: "seq",
        rate: { numerator: 24, denominator: 1 },
        entries: [
          { type: "play", id: "p0", shot: { type: "reference", target: "shot", id: "a" }, trim: null, playbackRate: 1, transition: null },
          { type: "play", id: "p1", shot: { type: "reference", target: "shot", id: "b" }, trim: null, playbackRate: 1, transition: null },
        ],
      },
    ];
    let traceSeq: number = 0;
    const request: IAutoMovieCompilerRequest = {
      trace: <V>(op: (req: IAutoMovieCompilerRequest) => V) => ({
        value: op(request),
        dependency: {
          complete: true,
          digest: `sha256:${String(++traceSeq).padStart(64, "0")}`,
        },
      }),
      run: (_site: unknown, evaluate: (ctx: unknown) => unknown) =>
        evaluate({
          index: () => [],
          service: (_name: string, fn: (input: unknown) => unknown, input: unknown) =>
            fn(input),
          member: (target: string, id: string) => {
            const hit = members.find((m) => m.type === target && m.id === id);
            return hit ? { id: hit.id, field: (name: string) => ({ value: hit[name] }) } : undefined;
          },
        }),
      with: (): IAutoMovieCompilerRequest => request,
      environment: {
        compile: () => ({ success: true, value: null }),
        display: () => ({ success: true, value: [] }),
        lights: () => ({ success: true, value: null }),
        lightSets: () => ({ success: true, value: [] }),
      },
      staging: {
        compile: () => ({ success: true, value: { motion: emptyMotion, report: { statements: [] } } }),
      },
    } as unknown as IAutoMovieCompilerRequest;
    const registry: IAutoMovieCompilerRegistry = {
      register: ({
        execute,
      }: {
        execute: (ctx: unknown, key: unknown) => unknown;
      }) => (ctx: unknown, key: unknown) => execute(ctx, key),
    } as unknown as IAutoMovieCompilerRegistry;
    const prepared = AutoMovieFilmOperations.install(registry)(request).prepare("seq");
    assert.ok(prepared.success && prepared.value !== null);
    const prod = prepared.value;

    // 1. Pure compiler-driven selectFilmSubject preserves real Film frameDependencies intact.
    const pureScene = await AutoMovieRenderFilm.subject("pure-film", {
      durationSeconds: 2,
      fps: 24,
      create: async () => ({
        scene: new THREE.Scene(),
        camera: new THREE.PerspectiveCamera(),
        playback: { production: prod },
        seek: (): void => undefined,
        dispose: (): void => undefined,
      }),
    }).create();
    try {
      const pureSubject = describeDrawScene("pure-film", pureScene);
      const deps = pureSubject.schedule?.frameDependencies;
      assert.ok(deps !== undefined && deps.length === 2);
      assert.equal(deps[0]!.startFrame, 0);
      assert.equal(deps[0]!.endFrame, 24);
      assert.equal(deps[0]!.complete, true);
      assert.match(deps[0]!.identity ?? "", /^sha256:[0-9a-f]{64}$/u);
      assert.deepEqual(deps[0]!.files, ["fonts/title.ttf"]);
      assert.equal(deps[1]!.startFrame, 24);
      assert.equal(deps[1]!.endFrame, 48);
      assert.equal(deps[1]!.complete, true);
      assert.deepEqual(deps[1]!.files, []);
    } finally {
      pureScene.dispose();
    }

    // 2. Film subject with custom beforeDraw hook downgrades all spans to complete: false, identity: null, files: [].
    const customBeforeDrawScene = await AutoMovieRenderFilm.subject("custom-before-draw", {
      durationSeconds: 2,
      fps: 24,
      create: async () => ({
        scene: new THREE.Scene(),
        camera: new THREE.PerspectiveCamera(),
        playback: { production: prod },
        beforeDraw: (): void => undefined,
        seek: (): void => undefined,
        dispose: (): void => undefined,
      }),
    }).create();
    try {
      const customSubject = describeDrawScene("custom-before-draw", customBeforeDrawScene);
      assert.deepEqual(customSubject.schedule?.frameDependencies, [
        { startFrame: 0, endFrame: 24, complete: false, identity: null, files: [] },
        { startFrame: 24, endFrame: 48, complete: false, identity: null, files: [] },
      ]);
    } finally {
      customBeforeDrawScene.dispose();
    }

    // 3. Direct non-selectFilmSubject draw scene with production attached also fails closed.
    const rawDrawScene: IAutoMovieRenderDrawScene = {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      durationSeconds: 2,
      fps: 24,
      width: 64,
      height: 64,
      production: prod,
      seek: async (): Promise<void> => {},
      dispose: (): void => {},
    };
    const rawDescribed = describeDrawScene("raw-scene", rawDrawScene);
    assert.deepEqual(rawDescribed.schedule?.frameDependencies, [
      { startFrame: 0, endFrame: 24, complete: false, identity: null, files: [] },
      { startFrame: 24, endFrame: 48, complete: false, identity: null, files: [] },
    ]);
  });

  test("prepares JSON-serializable soundSourcePreparation only when sound declares unresolved sources (#8847, #9001)", (): void => {
    const emptyMotion: IAutoMovieStagedMotion = {
      type: "staged-motion",
      staging: "st-9001",
      digest: "",
      interval: { start: 0, end: 1 },
      relations: [],
      events: [],
      instants: [],
      curves: [],
      orders: [{ interval: { start: 0, end: 1 }, bodies: Int32Array.of() }],
      bodies: [],
    };
    const makeShot = (id: string, duration: number, yaw180: boolean) => ({
      type: "shot",
      id,
      name: null,
      scene: { type: "reference", target: "scene", id: "sc" },
      subjects: [],
      source: {
        start: { type: "second", seconds: 0 },
        end: { type: "second", seconds: duration },
      },
      placement: {
        type: "fixed",
        frame: {
          position: { x: 0, y: 0, z: 0 },
          rotation: yaw180
            ? { x: 0, y: 1, z: 0, w: 0 }
            : { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      solve: { type: "track" },
      lens: {
        focalLength: 50,
        sensorWidth: 36,
        sensorHeight: 24,
        shiftX: 0,
        shiftY: 0,
        near: 0.1,
        far: 100,
      },
      focus: { type: "distance", metres: 4 },
      exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      clearance: { type: "refuse", radius: 0.1 },
      lightSet: null,
    });
    const members: Record<string, unknown>[] = [
      { type: "staging", id: "st-9001", bodies: [], tolerance: { distance: 0.01, angle: 0.1, time: 0.001 } },
      {
        type: "scene",
        id: "sc",
        name: null,
        staging: { type: "reference", target: "staging", id: "st-9001" },
        environment: null,
      },
      makeShot("shot-a", 0.5, false),
      makeShot("shot-b", 0.5, true),
      {
        type: "sequence",
        id: "seq-describe-9001",
        name: "seq-describe-9001",
        rate: { numerator: 24, denominator: 1 },
        entries: [
          { type: "play", id: "play-0", shot: { type: "reference", target: "shot", id: "shot-a" }, trim: null, playbackRate: 1, transition: null },
          { type: "play", id: "play-1", shot: { type: "reference", target: "shot", id: "shot-b" }, trim: null, playbackRate: 1, transition: null },
        ],
      },
    ];
    let traceSeq: number = 0;
    const request: IAutoMovieCompilerRequest = {
      trace: <V>(op: (req: IAutoMovieCompilerRequest) => V) => ({
        value: op(request),
        dependency: {
          complete: true,
          digest: `sha256:${String(++traceSeq).padStart(64, "0")}`,
        },
      }),
      run: (_site: unknown, evaluate: (ctx: unknown) => unknown) =>
        evaluate({
          index: () => [],
          service: (_name: string, fn: (input: unknown) => unknown, input: unknown) =>
            fn(input),
          member: (target: string, id: string) => {
            const hit = members.find((m) => m.type === target && m.id === id);
            return hit ? { id: hit.id, field: (name: string) => ({ value: hit[name] }) } : undefined;
          },
        }),
      with: (): IAutoMovieCompilerRequest => request,
      environment: {
        compile: () => ({ success: true, value: null }),
        display: () => ({ success: true, value: [] }),
        lights: () => ({ success: true, value: null }),
        lightSets: () => ({ success: true, value: [] }),
      },
      staging: {
        compile: () => ({ success: true, value: { motion: emptyMotion, report: { statements: [] } } }),
      },
    } as unknown as IAutoMovieCompilerRequest;
    const registry: IAutoMovieCompilerRegistry = {
      register: ({
        execute,
      }: {
        execute: (ctx: unknown, key: unknown) => unknown;
      }) => (ctx: unknown, key: unknown) => execute(ctx, key),
    } as unknown as IAutoMovieCompilerRegistry;
    const prepared = AutoMovieFilmOperations.install(registry)(request).prepare("seq-describe-9001");
    assert.ok(prepared.success && prepared.value !== null);
    const trackedProd: IAutoMovieProductionReader = prepared.value;

    let cameraReads: number = 0;
    let stagedReads: number = 0;
    let layerReads: number = 0;
    const origLayerCamera = trackedProd.layerCamera.bind(trackedProd);
    const origLayer = trackedProd.layer.bind(trackedProd);
    Object.defineProperties(trackedProd, {
      layerCamera: {
        configurable: true,
        value: (entryId: string, second: number) => {
          ++cameraReads;
          return origLayerCamera(entryId, second);
        },
      },
      layerStaged: {
        configurable: true,
        value: (_entryId: string, second: number) => {
          ++stagedReads;
          return {
            success: true as const,
            value: {
              motion: { bodies: [{ id: "ball" }] },
              sample: {
                second,
                side: "right" as const,
                bodies: [
                  {
                    type: "present" as const,
                    frames: Float64Array.of(3, 0, -2, 0, 0, 0, 1),
                    values: Float64Array.of(),
                    loose: [],
                  },
                ],
              },
            },
          };
        },
      },
      layer: {
        configurable: true,
        value: (entryId: string, second: number) => {
          ++layerReads;
          return origLayer(entryId, second);
        },
      },
    });

    const baseScene: IAutoMovieRenderDrawScene = {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      durationSeconds: 1,
      fps: 24,
      width: 64,
      height: 64,
      production: trackedProd,
      seek: async (): Promise<void> => {},
      dispose: (): void => {},
    };

    // 1. No sound, narration without source, and explicit place overriding source:
    //    omit soundSourcePreparation with zero production sampling reads.
    const noSoundSubject = describeDrawScene("no-sound", baseScene);
    assert.equal(noSoundSubject.soundSourcePreparation, undefined);

    const narrationSound: IAutoMovieFilmSound = {
      lines: [{ id: "l1", text: "hi", language: "en", startFrame: 0, pcm: "l1.pcm", receipt: "l1.json" }],
      cues: [],
      speakers: [],
    };
    assert.equal(
      describeDrawScene("narration", { ...baseScene, sound: narrationSound }).soundSourcePreparation,
      undefined,
    );

    const explicitPlaceSound: IAutoMovieFilmSound = {
      lines: [
        {
          id: "l1",
          text: "hi",
          language: "en",
          startFrame: 0,
          pcm: "l1.pcm",
          receipt: "l1.json",
          place: { keys: [{ frame: 0, position: { x: 1, y: 0, z: -2 } }] },
          source: { type: "body", path: ["ball"] },
        },
      ],
      cues: [],
      speakers: [],
    };
    assert.equal(
      describeDrawScene("explicit-place", { ...baseScene, sound: explicitPlaceSound })
        .soundSourcePreparation,
      undefined,
    );
    assert.equal(cameraReads, 0);
    assert.equal(stagedReads, 0);
    assert.equal(layerReads, 0);

    // 2. Unresolved body source: prepares pure JSON soundSourcePreparation surviving CDP JSON round-trip,
    //    without mutating scene.sound.
    const sourcedSound: IAutoMovieFilmSound = {
      lines: [
        {
          id: "l1",
          text: "hi",
          language: "en",
          startFrame: 0,
          pcm: "l1.pcm",
          receipt: "l1.json",
          source: { type: "body", path: ["ball"] },
        },
      ],
      cues: [],
      speakers: [],
    };
    const described = describeDrawScene("sourced", { ...baseScene, sound: sourcedSound });
    assert.ok(described.soundSourcePreparation !== undefined);
    assert.ok((described.soundSourcePreparation.lines?.l1?.place?.keys.length ?? 0) > 0);
    assert.equal(sourcedSound.lines[0]?.place, undefined);
    assert.ok(cameraReads > 0 && stagedReads > 0);
    const roundTripped = JSON.parse(JSON.stringify(described)) as IAutoMovieCaptureSubject;
    assert.equal(
      JSON.stringify(roundTripped.soundSourcePreparation),
      JSON.stringify(described.soundSourcePreparation),
    );
    assert.deepEqual(
      roundTripped.soundSourcePreparation?.lines?.l1,
      described.soundSourcePreparation?.lines?.l1,
    );
  });
});
