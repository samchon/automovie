import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureCellComparison,
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureComparison,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieCaptureStorage,
  IAutoMovieCaptureSubject,
  IAutoMovieCompiledPopulation,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieModel,
  IAutoMovieRunCaptureProps,
} from "@automovie/interface";

import * as THREE from "three";

import { AutoMovieRenderPopulation } from "../../scene/formation/AutoMovieRenderPopulation";
import type { IAutoMovieRenderPopulationObject } from "../../scene/formation/IAutoMovieRenderPopulationObject";
import { readFramePicks } from "../draw-session/readFramePicks";
import { createModel } from "../test/engine/createModel";
import { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import { createCaptureMemory } from "../test/render/capture/createCaptureMemory";
import { createCaptureFolderPort } from "../capture-evidence/createCaptureFolderPort";
import type { ICaptureFolder } from "../capture-evidence/ICaptureFolder";
import { openCaptureFolder } from "../capture-evidence/openCaptureFolder";
import { parseCapturePlanRequest } from "./parseCapturePlanRequest";
import { planRenderCapture } from "./planRenderCapture";
import { run } from "./run";
import { requireVideoValue } from "../test/requireVideoValue";

type Draw = (cell: IAutoMovieCaptureCell) => Promise<IAutoMovieCaptureDrawing>;

/** One capture: the subject, the request text and how each cell is drawn. */
interface IScene {
  subject: IAutoMovieCaptureSubject;
  request: string;
  draw: Draw;
}

/** What a resumed run drew, reused and left. */
interface IResumed {
  drawn: string[];
  reused: string[];
  files: [string, string][];
}

/** A slab poured at the foundation stage and a post raised at the frame stage. */
const SHED: IAutoMovieCaptureSubject = {
  name: "shed",
  durationSeconds: 2,
  fps: 10,
  width: 32,
  height: 18,
  views: [],
  drawables: [
    { path: "slab", min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 0.2, z: 1 } },
    { path: "post", min: { x: 0, y: 0.2, z: 0 }, max: { x: 0.1, y: 2, z: 0.1 } },
  ],
  marks: [],
  buildup: {
    stages: [
      { id: "foundation", label: "foundation" },
      { id: "frame", label: "frame" },
    ],
    parts: [
      { pattern: "slab", enters: "foundation", leaves: null },
      { pattern: "post", enters: "frame", leaves: null },
    ],
  },
};

/** A subject of four seconds at 10 fps, drawn 64 by 36. */
const DUEL: IAutoMovieCaptureSubject = {
  name: "duel",
  durationSeconds: 4,
  fps: 10,
  width: 64,
  height: 36,
  views: [],
  drawables: [],
  marks: [],
};

const ROOT: string = "out";

/** The cells of four stills at whole seconds, in plan order. */
const CELLS: [string, string, string, string] = [
  "f0-film-beauty",
  "f10-film-beauty",
  "f20-film-beauty",
  "f30-film-beauty",
];

/** The two cells on adjacent native frames, so their findings form one episode. */
const PAIR: [string, string] = ["f0-film-beauty", "f1-film-beauty"];

const COVERED: IAutoMovieInspectionDiagnostics.ICoverage[] = [
  { check: "collision", key: "hero/prop", required: true, success: true },
];

/** A flat shed picture whose grey level follows the cell's index. */
async function drawShed(cell: IAutoMovieCaptureCell): Promise<IAutoMovieCaptureDrawing> {
  return {
    picture: { width: 32, height: 18, pixels: new Uint8ClampedArray(32 * 18 * 4).fill(40 * (cell.index + 1)) },
    labels: [],
    backend: "cpu",
    camera: "0,0,4:0,0,0",
  };
}

/** A labelled duel picture, recording every cell drawn, with the given diagnostics. */
function drawDuel(
  drawn: string[],
  diagnose: (cell: IAutoMovieCaptureCell) => IAutoMovieInspectionDiagnostics,
): Draw {
  return async (cell: IAutoMovieCaptureCell): Promise<IAutoMovieCaptureDrawing> => {
    drawn.push(cell.name);
    const pixels: Uint8ClampedArray = new Uint8ClampedArray(64 * 36 * 4);
    for (let offset: number = 0; offset < pixels.length; offset += 4)
      pixels.set([40 * (cell.index + 1), 200, (offset / 4) % 251, 255], offset);
    return {
      picture: { width: 64, height: 36, pixels },
      labels: [{ text: cell.name.slice(0, 4), x: 4, y: 4 }],
      backend: "memory",
      camera: "0,1,4:0,1,0",
      diagnostics: diagnose(cell),
    };
  };
}

/** Four stills without findings. */
function four(drawn: string[]): IScene {
  return {
    subject: DUEL,
    request: "at=0,1,2,3&subject=duel",
    draw: drawDuel(drawn, (cell: IAutoMovieCaptureCell): IAutoMovieInspectionDiagnostics => ({
      scope: "shot/duel",
      time: { filmTime: cell.time.seconds },
      findings: [],
      coverage: COVERED,
    })),
  };
}

/**
 * Two adjacent stills seeing one finding, ranked `Infinity` with a `-0`
 * measurement on the first and 5 on the second.
 */
function pair(drawn: string[]): IScene {
  return {
    subject: DUEL,
    request: "at=0,0.1&subject=duel",
    draw: drawDuel(drawn, (cell: IAutoMovieCaptureCell): IAutoMovieInspectionDiagnostics => ({
      scope: "shot/duel",
      time: { filmTime: cell.time.seconds },
      findings: [
        {
          check: "collision",
          key: "hero/prop",
          code: "overlap",
          paths: ["hero", "prop"],
          category: "warning",
          confidence: "confirmed",
          message: `overlap at ${cell.name}`,
          witness: {
            rank: cell.index === 0 ? Infinity : 5,
            measurements: [{ name: "clearance", value: cell.index === 0 ? -0 : -0.25, unit: "m" }],
          },
        },
      ],
      coverage: COVERED,
    })),
  };
}

function planOf(scene: IScene): IAutoMovieCapturePlan {
  return requireVideoValue(planRenderCapture({
    request: parseCapturePlanRequest(new URLSearchParams(scene.request)),
    subject: scene.subject,
    cuts: [],
  }));
}

/** Plan the scene and run it into the root of the storage. */
async function capture(
  scene: IScene,
  storage: IAutoMovieCaptureStorage,
  resume?: IAutoMovieRunCaptureProps.IResume,
): Promise<IAutoMovieCaptureCompleteRecord> {
  const plan: IAutoMovieCapturePlan = planOf(scene);
  const folder: ICaptureFolder = await openCaptureFolder({
    storage,
    root: ROOT,
    round: plan.request.round,
    compare: plan.request.compare,
    ...(resume?.reuse === true ? { resume: true } : {}),
  });
  return run({
    plan,
    draw: scene.draw,
    folder: createCaptureFolderPort(folder),
    revision: "abc123",
    match: "cell",
    ...(resume === undefined ? {} : { resume }),
  }).then(requireVideoValue);
}

/** A journaled run of source `s1` killed while it writes the still `still`. */
async function interrupted(scene: IScene, still: string): Promise<createCaptureMemory.IMemory> {
  const memory: createCaptureMemory.IMemory = createCaptureMemory();
  const failing: IAutoMovieCaptureStorage = {
    ...memory.storage,
    writeFile: async (path: string, data: Uint8Array | string): Promise<void> => {
      if (path === `${ROOT}/${still}.png`) throw new Error("killed");
      await memory.storage.writeFile(path, data);
    },
  };
  await assert.rejects(capture(scene, failing, { source: "s1", reuse: false }), /killed/);
  return memory;
}

/** Resume the scene in the memory under the source. */
async function resume(
  memory: createCaptureMemory.IMemory,
  source: string,
  scene: (drawn: string[]) => IScene = four,
): Promise<IResumed> {
  const drawn: string[] = [];
  const reused: string[] = [];
  await capture(scene(drawn), memory.storage, {
    source,
    reuse: true,
    reused: (cell: IAutoMovieCaptureCell): void => {
      reused.push(cell.name);
    },
  });
  return { drawn, reused, files: snapshot(memory) };
}

/** Every file of the memory with its bytes, in path order. */
function snapshot(memory: createCaptureMemory.IMemory): [string, string][] {
  return [...memory.files.entries()]
    .map(([path, bytes]: [string, Uint8Array]): [string, string] => [path, bytes.join(",")])
    .sort((a: [string, string], b: [string, string]): number => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

/** A stored file's bytes; it fails when the file is missing. */
function fileOf(memory: createCaptureMemory.IMemory, path: string): Uint8Array {
  const bytes: Uint8Array | undefined = memory.files.get(path);
  if (bytes === undefined) assert.fail(`${path} is missing`);
  return bytes;
}

/** The folder an uninterrupted, unjournaled run of four stills leaves. */
async function reference(): Promise<[string, string][]> {
  const memory: createCaptureMemory.IMemory = createCaptureMemory();
  await capture(four([]), memory.storage);
  return snapshot(memory);
}

describe("run", (): void => {
  test("retains picked part inputs through merge reorder and equal-pixel geometry changes", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory();
    // Two boxes side by side; the picked point lies on the one at the centre.
    const boxes: IAutoMovieCompiledPopulation =
      AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
        projectionRadii: new Map([["box", 0.5]]),
        population: {
          id: "boxes",
          model: "box",
          count: 2,
          anchor: { x: 0, y: 0, z: 0 },
          facingDeg: 0,
          seed: 7,
          variation: { scale: { min: 1, max: 1 }, palette: ["#ff0000"], traits: [] },
          layout: {
            kind: "explicit",
            transforms: ["centre", "side"].map((id: string, index: number) => ({
              id,
              translation: { x: 2 * index, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            })),
          },
        },
      });
    const runtimeModel: string = boxes.prototypes[0]!.lod[0]!.runtimeModel;
    const path: string = "population:boxes/member/centre/part/part-1";
    async function sample(round: string, reorder: boolean, width: number): Promise<IAutoMovieCaptureCompleteRecord> {
      const plain: IAutoMovieModel = createModel(null);
      const box: IAutoMovieModel["parts"][number] = { ...plain.parts[0]!, name: "same display name" };
      const parts: IAutoMovieModel["parts"] = [
        {
          ...box,
          geometry: { type: "primitive", shape: { type: "box", width, height: 0.6, depth: 0.2 } },
        },
        { ...box, id: "part-2" },
        { ...box, id: "part-3", material: "mat-2" },
      ];
      const model: IAutoMovieModel = {
        ...plain,
        id: runtimeModel,
        materials: [plain.materials[0]!, { ...plain.materials[0]!, id: "mat-2" }],
        parts: reorder ? [...parts].reverse() : parts,
      };
      const runtime: IAutoMovieRenderPopulationObject =
        AutoMovieRenderPopulation.buildPopulation({
          population: boxes,
          models: new Map([[runtimeModel, model]]),
        });
      const scene: THREE.Scene = new THREE.Scene();
      const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
      camera.position.z = 10;
      scene.add(runtime.object);
      try {
        runtime.update(camera, 720);
        return await capture({
          subject: DUEL,
          request: "at=0&subject=duel&round=" + round,
          draw: async (): Promise<IAutoMovieCaptureDrawing> => ({
            picture: { width: 64, height: 36, pixels: new Uint8ClampedArray(64 * 36 * 4) },
            labels: [],
            backend: "memory",
            camera: "0,0,10:0,0,0",
            ...readFramePicks(scene, camera, [{ u: 0.5, v: 0.5 }], "boxes"),
          }),
        }, memory.storage);
      } finally {
        runtime.dispose();
      }
    }
    const before: IAutoMovieCaptureCompleteRecord = await sample("before", false, 0.4);
    const reordered: IAutoMovieCaptureCompleteRecord = await sample("reordered&compare=before", true, 0.4);
    const changed: IAutoMovieCaptureCompleteRecord = await sample("changed&compare=reordered", true, 0.8);
    const detail: IAutoMovieCaptureComparison.IDetail | null =
      AutoMovieRenderCapture.inspectPart(before, PAIR[0], path);
    assert.match(detail?.part?.inputs.restSurface ?? "", /^sha256:[0-9a-f]{64}$/);
    assert.equal(detail?.part?.inputs.material, null);
    assert.equal(detail?.coverage, null);
    assert.equal(detail?.episodes, null);
    const same: IAutoMovieCaptureComparison.ICell = reordered.comparison!.inspection.cells[0]!;
    assert.equal(same.earlierPose, same.currentPose);
    assert.equal(same.model, "partial");
    assert.deepEqual(same.parts.map(({ changed, unknown }) => [changed, unknown]), [
      [[], ["material"]], [[], ["material"]], [[], ["material"]],
    ]);
    const delta: IAutoMovieCaptureComparison.ICell = changed.comparison!.inspection.cells[0]!;
    assert.equal(delta.pixels, "unchanged");
    assert.equal(delta.model, "partial");
    assert.deepEqual(delta.parts.filter((part) => part.changed.length !== 0), [
      { path, missing: null, changed: ["restSurface"], unknown: ["material"] },
    ]);
  });

  test("joins retained evidence by scoped path, preserving pose and audit clocks through a reopen", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory();
    function scene(round: string, transform: string): IScene {
      return {
        subject: DUEL,
        request: "at=0,0.1,1&subject=duel&round=" + round,
        draw: drawDuel([], (cell: IAutoMovieCaptureCell): IAutoMovieInspectionDiagnostics => ({
          scope: "set",
          time: { filmTime: cell.time.seconds },
          model: {
            pose: "turn-" + cell.index,
            parts: [{ path: "set/wheel", inputs: { transform } }],
          },
          findings: cell.index === 2 ? [] : [{
            check: "clearance", key: "wheel", code: "gap",
            paths: ["set/wheel"], category: "warning", confidence: "confirmed",
            message: "wheel gap", witness: { rank: cell.index },
          }],
          coverage: [{
            check: "clearance", key: "wheel", required: true, success: true,
            paths: ["set/wheel"],
          }],
        })),
      };
    }
    const original: IAutoMovieCaptureCompleteRecord =
      await capture(scene("before", "left"), memory.storage);
    const originalBytes: Uint8Array =
      fileOf(memory, ROOT + "/rounds/before/" + PAIR[0] + ".png").slice();
    const after: IAutoMovieCaptureCompleteRecord =
      await capture(scene("after&compare=before", "right"), memory.storage);
    assert.equal(after.comparison?.inspection.earlier, "abc123");
    assert.equal(after.comparison?.inspection.current, "abc123");
    assert.deepEqual(after.comparison?.inspection.cells.map(
      ({ model, pixels, earlierPose, currentPose, parts }) =>
        [model, pixels, earlierPose, currentPose, parts[0]?.changed],
    ), [
      ["changed", "unchanged", "turn-0", "turn-0", ["transform"]],
      ["changed", "unchanged", "turn-1", "turn-1", ["transform"]],
      ["changed", "unchanged", "turn-2", "turn-2", ["transform"]],
    ]);
    const item: IAutoMovieCaptureComparison.IDetail | null =
      AutoMovieRenderCapture.inspectPart(original, PAIR[1], "set/wheel");
    assert.equal(item?.part?.inputs.transform, "left");
    assert.equal(item?.episodes?.[0]?.worst.time.outputFrame, 1);
    assert.equal(item?.coverage?.[0]?.samples, 2);
    assert.deepEqual(
      AutoMovieRenderCapture.inspectPart(after, CELLS[1], "set/wheel")?.episodes,
      [],
    );
    assert.equal(
      AutoMovieRenderCapture.inspectPart(after, PAIR[1], "set/wheel")?.part?.inputs.transform,
      "right",
    );
    assert.equal(AutoMovieRenderCapture.inspectPart(after, "absent", "set/wheel"), null);
    assert.equal(
      AutoMovieRenderCapture.inspectPart({ rows: [...after.rows, after.rows[0]!] }, PAIR[0], "set/wheel"),
      null,
    );
    assert.deepEqual(
      fileOf(memory, ROOT + "/rounds/before/" + PAIR[0] + ".png"),
      originalBytes,
    );
  });

  test("records the SHA-256 of each encoded still after labelling and journal reuse", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = await interrupted(four([]), CELLS[2]);
    const drawn: string[] = [];
    const record: IAutoMovieCaptureCompleteRecord = await capture(
      four(drawn), memory.storage, { source: "s1", reuse: true },
    );
    assert.deepEqual(drawn, CELLS.slice(2));
    assert.equal(record.rows.length, CELLS.length);
    for (const row of record.rows) {
      assert.ok(row.success);
      const png: Uint8Array = fileOf(memory, `${ROOT}/${row.file}`);
      const digest: ArrayBuffer = await crypto.subtle.digest("SHA-256", new Uint8Array(png));
      const expected: string = Array.from(new Uint8Array(digest), (byte: number): string =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
      assert.equal(row.fileSha256, expected, row.name);
    }
  });

  test("records one row per stage, each carrying its stage id", async (): Promise<void> => {
    const record: IAutoMovieCaptureCompleteRecord = await capture(
      { subject: SHED, request: "at=1&stages=plain&round=before", draw: drawShed },
      createCaptureMemory().storage,
    );
    assert.deepEqual(
      record.rows.map((row: IAutoMovieCaptureCellRecord): [string, string | undefined] => [row.name, row.stage]),
      [
        ["f10-film-beauty-stage-foundation", "foundation"],
        ["f10-film-beauty-stage-frame", "frame"],
      ],
    );
  });

  test("pairs each stage's cell with the same stage's cell of the compared round", async (): Promise<void> => {
    // The stage alone tells the two cells of a round apart.
    const memory: createCaptureMemory.IMemory = createCaptureMemory();
    await capture({ subject: SHED, request: "at=1&stages=plain&round=before", draw: drawShed }, memory.storage);
    const after: IAutoMovieCaptureCompleteRecord = await capture(
      { subject: SHED, request: "at=1&stages=plain&round=after&compare=before", draw: drawShed },
      memory.storage,
    );
    assert.deepEqual(
      after.comparison?.entries.map((entry: IAutoMovieCaptureCellComparison): [string, string | null, string | null] => [
        entry.state,
        entry.current,
        entry.earlier,
      ]),
      [
        ["paired", "f10-film-beauty-stage-foundation", "f10-film-beauty-stage-foundation"],
        ["paired", "f10-film-beauty-stage-frame", "f10-film-beauty-stage-frame"],
      ],
    );
  });

  test("leaves the same bytes journaled or not, with no journal entry in a complete folder", async (): Promise<void> => {
    const journaled: createCaptureMemory.IMemory = createCaptureMemory();
    await capture(four([]), journaled.storage, { source: "s1", reuse: false });
    const expected: [string, string][] = await reference();
    assert.deepEqual(snapshot(journaled), expected);
    assert.deepEqual(
      expected.map(([path]: [string, string]): string => path),
      [`${ROOT}/record.json`, `${ROOT}/sheet-1.png`, ...CELLS.map((name: string): string => `${ROOT}/${name}.png`)].sort(),
    );
  });

  test("keeps a deeper file as the still, or beside a still that is a view of it", async (): Promise<void> => {
    const deep: Uint8Array = Uint8Array.of(1, 2, 3);
    for (const curve of [null, "a curve"]) {
      const memory: createCaptureMemory.IMemory = createCaptureMemory();
      const draw: Draw = async (cell: IAutoMovieCaptureCell): Promise<IAutoMovieCaptureDrawing> => ({
        ...(await four([]).draw(cell)),
        labels: [],
        source: { bytes: deep, curve },
      });
      const record: IAutoMovieCaptureCompleteRecord = await capture({ ...four([]), draw }, memory.storage);
      const row: IAutoMovieCaptureCellRecord = record.rows[0]!;
      assert.ok(row.success);
      const file: string = curve === null ? row.file : `${CELLS[0]}.source.png`;
      assert.deepEqual(await memory.storage.readFile(`${ROOT}/${file}`), deep);
      assert.ok(record.files.includes(file));
      assert.deepEqual([row.source?.file, row.source?.curve], curve === null ? [undefined, undefined] : [file, curve]);
      if (curve !== null) assert.notDeepEqual(await memory.storage.readFile(`${ROOT}/${row.file}`), deep);
    }
  });

  test("asks for two cells ahead of the still it writes, and writes in plan order", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory();
    const events: string[] = [];
    const storage: IAutoMovieCaptureStorage = {
      ...memory.storage,
      writeFile: async (path: string, data: Uint8Array | string): Promise<void> => {
        await memory.storage.writeFile(path, data);
        if (path.endsWith(".png")) events.push(`write ${path.slice(ROOT.length + 1, -".png".length)}`);
      },
    };
    const inner: Draw = four([]).draw;
    const gates: Map<string, () => void> = new Map();
    const arrived: Map<string, () => void> = new Map();
    const waitForDraw = (name: string): Promise<void> =>
      gates.has(name)
        ? Promise.resolve()
        : new Promise<void>((resolve: () => void): void => {
            arrived.set(name, resolve);
          });
    const draw: Draw = async (cell: IAutoMovieCaptureCell): Promise<IAutoMovieCaptureDrawing> => {
      events.push(`draw ${cell.name}`);
      await new Promise<void>((resolve: () => void): void => {
        gates.set(cell.name, resolve);
        arrived.get(cell.name)?.();
      });
      return inner(cell);
    };
    async function settle(): Promise<void> {
      await new Promise<void>((resolve: () => void): void => {
        setImmediate(resolve);
      });
    }

    const running: Promise<IAutoMovieCaptureCompleteRecord> = capture({ ...four([]), draw }, storage);
    await waitForDraw(CELLS[2]);
    await settle();
    assert.deepEqual(events, CELLS.slice(0, 3).map((name: string): string => `draw ${name}`));
    gates.get(CELLS[0])!();
    await waitForDraw(CELLS[3]);
    await settle();
    assert.deepEqual(events.slice(3), [`write ${CELLS[0]}`, `draw ${CELLS[3]}`]);
    for (const name of CELLS.slice(1)) gates.get(name)!();
    await running;
    assert.deepEqual(events.slice(5), [...CELLS.slice(1).map((name: string): string => `write ${name}`), "write sheet-1"]);
    assert.deepEqual(snapshot(memory), await reference());
  });

  test("asks for no draw once a write fails, and settles the draws in flight before it rejects", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory();
    let releaseInFlight!: () => void;
    const inFlightGate: Promise<void> = new Promise<void>((resolve: () => void): void => {
      releaseInFlight = resolve;
    });
    const storage: IAutoMovieCaptureStorage = {
      ...memory.storage,
      writeFile: async (path: string, data: Uint8Array | string): Promise<void> => {
        if (path === `${ROOT}/${CELLS[0]}.png`) {
          setImmediate(releaseInFlight);
          throw new Error("full");
        }
        await memory.storage.writeFile(path, data);
      },
    };
    const events: string[] = [];
    const inner: Draw = four([]).draw;
    const draw: Draw = async (cell: IAutoMovieCaptureCell): Promise<IAutoMovieCaptureDrawing> => {
      events.push(`draw ${cell.name}`);
      const drawing: IAutoMovieCaptureDrawing = await inner(cell);
      // Keep the lookahead draws in flight until the first write fails, then
      // let them finish so the test proves run waits for them before rejecting.
      if (cell.index !== 0) await inFlightGate;
      events.push(`settled ${cell.name}`);
      return drawing;
    };
    await assert.rejects(capture({ ...four([]), draw }, storage), /full/);
    events.push("rejected");
    // A draw asked after the failure would be asked within this turn.
    await new Promise<void>((resolve: () => void): void => {
      setImmediate(resolve);
    });
    assert.deepEqual(
      events.filter((event: string): boolean => event.startsWith("draw ")),
      CELLS.slice(0, 3).map((name: string): string => `draw ${name}`),
    );
    assert.deepEqual(events.slice(-3), [`settled ${CELLS[1]}`, `settled ${CELLS[2]}`, "rejected"]);
  });

  test("resumes a killed run by drawing only the stills it did not prove", async (): Promise<void> => {
    const killed: createCaptureMemory.IMemory = await interrupted(four([]), CELLS[2]);
    assert.deepEqual(
      [killed.files.has(`${ROOT}/${CELLS[1]}.resume.json`), killed.files.has(`${ROOT}/${CELLS[2]}.resume.json`)],
      [true, false],
    );
    assert.deepEqual(await resume(killed, "s1"), {
      drawn: CELLS.slice(2),
      reused: CELLS.slice(0, 2),
      files: await reference(),
    });
  });

  test("draws every cell again under another source digest", async (): Promise<void> => {
    assert.deepEqual(await resume(await interrupted(four([]), CELLS[2]), "s2"), {
      drawn: CELLS,
      reused: [],
      files: await reference(),
    });
  });

  test("draws again a missing still, an altered still and a truncated entry", async (): Promise<void> => {
    const expected: [string, string][] = await reference();
    const missing: createCaptureMemory.IMemory = await interrupted(four([]), CELLS[2]);
    missing.files.delete(`${ROOT}/${CELLS[0]}.png`);
    assert.deepEqual(await resume(missing, "s1"), {
      drawn: [CELLS[0], ...CELLS.slice(2)],
      reused: [CELLS[1]],
      files: expected,
    });

    const altered: createCaptureMemory.IMemory = await interrupted(four([]), CELLS[2]);
    const still: Uint8Array = fileOf(altered, `${ROOT}/${CELLS[1]}.png`);
    still.set([(still[still.length - 20] ?? 0) ^ 1], still.length - 20);
    assert.deepEqual(await resume(altered, "s1"), { drawn: CELLS.slice(1), reused: CELLS.slice(0, 1), files: expected });

    const truncated: createCaptureMemory.IMemory = await interrupted(four([]), CELLS[2]);
    const entry: string = `${ROOT}/${CELLS[0]}.resume.json`;
    truncated.files.set(entry, fileOf(truncated, entry).subarray(0, 40));
    assert.deepEqual(await resume(truncated, "s1"), {
      drawn: [CELLS[0], ...CELLS.slice(2)],
      reused: [CELLS[1]],
      files: expected,
    });
  });

  test("keeps an Infinity witness the worst across a resume, as plain JSON could not", async (): Promise<void> => {
    // Plain JSON reads Infinity back as null, which ranks below 5.
    const whole: createCaptureMemory.IMemory = createCaptureMemory();
    await capture(pair([]), whole.storage);
    const audit: IAutoMovieInspectionDiagnostics.IAudit = JSON.parse(whole.text(`${ROOT}/record.json`)).diagnostics;
    assert.deepEqual([audit.episodes.length, audit.episodes[0]?.worst.finding.message], [1, `overlap at ${PAIR[0]}`]);
    assert.deepEqual(await resume(await interrupted(pair([]), PAIR[1]), "s1", pair), {
      drawn: [PAIR[1]],
      reused: [PAIR[0]],
      files: snapshot(whole),
    });
  });
});
