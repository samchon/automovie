import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieCaptureStorage,
  IAutoMovieCaptureSubject,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieRunCaptureProps,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderCaptureFolder,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

import { createCaptureMemory } from "../../../../test/src/support/render/capture/createCaptureMemory";

/** A subject of four seconds at 10 fps, drawn 64 by 36. */
const SUBJECT: IAutoMovieCaptureSubject = {
  name: "duel",
  durationSeconds: 4,
  fps: 10,
  width: 64,
  height: 36,
  views: [],
  drawables: [],
  marks: [],
};

const ROOT: string = "out/duel";

/** Four cells, at whole seconds. */
const REQUEST: string = "at=0,1,2,3&subject=duel";

/** Two cells on adjacent native frames, so their findings form one episode. */
const ADJACENT: string = "at=0,0.1&subject=duel";

/** The cell names of `REQUEST`, in plan order. */
const CELLS: string[] = [0, 1, 2, 3].map(
  (second: number): string => `t00${second}.000-film-beauty`,
);

/**
 * A resumed capture reuses exactly the stills an interrupted run of the same
 * capture proved, draws every other cell, and leaves a folder byte-identical to
 * an uninterrupted run's.
 *
 * Scenarios:
 *
 * 1. An uninterrupted journaled capture leaves the same bytes, file for file and
 *    including `record.json`, as one that journals nothing, so a complete
 *    folder holds no journal entry.
 * 2. A capture killed while writing its third still, then resumed, draws only the
 *    third and fourth cells, reports the first two as reused, and its folder is
 *    byte-identical to the uninterrupted one.
 * 3. A resume under another source digest draws every cell.
 * 4. A missing first still, an altered byte of the second still, and a truncated
 *    first entry each draw that cell again beside the missing ones; every
 *    result is byte-identical to the uninterrupted one.
 * 5. Two adjacent cells see one finding, ranked `Infinity` on the first and 5 on
 *    the second, with a `-0` measurement. A capture killed at the second still
 *    and resumed reuses the first, and its record still names the `Infinity`
 *    witness the worst, byte for byte as the uninterrupted record. Plain JSON
 *    would read that rank back as `null`, which ranks below 5.
 */
export async function test_capture_run_resume(): Promise<void> {
  const drawn: string[] = [];
  function draw(
    diagnose: (cell: IAutoMovieCaptureCell) => IAutoMovieInspectionDiagnostics,
  ): (cell: IAutoMovieCaptureCell) => Promise<IAutoMovieCaptureDrawing> {
    return async (
      cell: IAutoMovieCaptureCell,
    ): Promise<IAutoMovieCaptureDrawing> => {
      drawn.push(cell.name);
      const pixels: Uint8ClampedArray = new Uint8ClampedArray(64 * 36 * 4);
      for (let offset: number = 0; offset < pixels.length; offset += 4)
        pixels.set(
          [40 * (cell.index + 1), 200, (offset / 4) % 251, 255],
          offset,
        );
      return {
        picture: { width: 64, height: 36, pixels },
        labels: [{ text: cell.name.slice(0, 4), x: 4, y: 4 }],
        backend: "memory",
        camera: "0,1,4:0,1,0",
        diagnostics: diagnose(cell),
      };
    };
  }
  const covered: IAutoMovieInspectionDiagnostics.ICoverage[] = [
    {
      check: "collision",
      key: "hero/prop",
      required: true,
      success: true,
    },
  ];
  const plain: (
    cell: IAutoMovieCaptureCell,
  ) => Promise<IAutoMovieCaptureDrawing> = draw(
    (cell: IAutoMovieCaptureCell): IAutoMovieInspectionDiagnostics => ({
      scope: "shot/duel",
      time: { filmTime: cell.time.seconds },
      findings: [],
      coverage: covered,
    }),
  );
  const ranked: (
    cell: IAutoMovieCaptureCell,
  ) => Promise<IAutoMovieCaptureDrawing> = draw(
    (cell: IAutoMovieCaptureCell): IAutoMovieInspectionDiagnostics => ({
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
            measurements: [
              {
                name: "clearance",
                value: cell.index === 0 ? -0 : -0.25,
                unit: "m",
              },
            ],
          },
        },
      ],
      coverage: covered,
    }),
  );
  interface IScene {
    request: string;
    draw: (cell: IAutoMovieCaptureCell) => Promise<IAutoMovieCaptureDrawing>;
  }
  const FOUR: IScene = { request: REQUEST, draw: plain };
  const PAIR: IScene = { request: ADJACENT, draw: ranked };
  function planOf(scene: IScene): IAutoMovieCapturePlan {
    return AutoMovieRenderCapture.plan({
      request: AutoMovieRenderCapture.parsePlanRequest(
        new URLSearchParams(scene.request),
      ),
      subject: SUBJECT,
      cuts: [],
    });
  }
  async function capture(
    scene: IScene,
    storage: IAutoMovieCaptureStorage,
    resume: IAutoMovieRunCaptureProps.IResume | undefined,
  ): Promise<void> {
    await AutoMovieRenderCapture.run({
      plan: planOf(scene),
      draw: scene.draw,
      folder: await AutoMovieRenderCaptureFolder.open({
        storage,
        root: ROOT,
        round: null,
        compare: null,
        ...(resume?.reuse === true ? { resume: true } : {}),
      }),
      revision: "abc123",
      match: "cell",
      ...(resume === undefined ? {} : { resume }),
    });
  }
  // A kill while a still is written: the write rejects and the run stops.
  async function interrupted(
    scene: IScene,
    still: string,
  ): Promise<createCaptureMemory.IMemory> {
    const memory: createCaptureMemory.IMemory = createCaptureMemory();
    const failing: IAutoMovieCaptureStorage = {
      ...memory.storage,
      writeFile: async (
        path: string,
        data: Uint8Array | string,
      ): Promise<void> => {
        if (path === `${ROOT}/${still}.png`) throw new Error("killed");
        await memory.storage.writeFile(path, data);
      },
    };
    await TestValidator.error("the interrupted run stops", (): Promise<void> =>
      capture(scene, failing, { source: "s1", reuse: false }),
    );
    return memory;
  }
  async function resume(
    memory: createCaptureMemory.IMemory,
    source: string,
    scene: IScene = FOUR,
  ): Promise<IResumed> {
    drawn.length = 0;
    const reused: string[] = [];
    await capture(scene, memory.storage, {
      source,
      reuse: true,
      reused: (cell: IAutoMovieCaptureCell): void => {
        reused.push(cell.name);
      },
    });
    return { drawn: [...drawn], reused, files: snapshot(memory) };
  }

  // 1. The uninterrupted folder, journaled or not.
  const unjournaled: createCaptureMemory.IMemory = createCaptureMemory();
  await capture(FOUR, unjournaled.storage, undefined);
  const journaled: createCaptureMemory.IMemory = createCaptureMemory();
  await capture(FOUR, journaled.storage, { source: "s1", reuse: false });
  const reference: [string, string][] = snapshot(unjournaled);
  TestValidator.equals(
    "a journaled capture ends as an unjournaled one",
    snapshot(journaled),
    reference,
  );
  TestValidator.equals(
    "the reference holds the stills, the sheet and the record",
    reference.map(([path]: [string, string]): string => path),
    [
      `${ROOT}/record.json`,
      `${ROOT}/sheet-001.png`,
      ...CELLS.map((name: string): string => `${ROOT}/${name}.png`),
    ],
  );

  // 2. Resume after the kill.
  const killed: createCaptureMemory.IMemory = await interrupted(
    FOUR,
    CELLS[2]!,
  );
  TestValidator.predicate(
    "the kill leaves two journaled stills",
    killed.files.has(`${ROOT}/${CELLS[1]}.resume.json`) &&
      !killed.files.has(`${ROOT}/${CELLS[2]}.resume.json`),
  );
  TestValidator.equals(
    "a resume draws only what is missing",
    await resume(killed, "s1"),
    { drawn: CELLS.slice(2), reused: CELLS.slice(0, 2), files: reference },
  );

  // 3. Another source.
  TestValidator.equals(
    "another source draws every cell",
    await resume(await interrupted(FOUR, CELLS[2]!), "s2"),
    { drawn: CELLS, reused: [], files: reference },
  );

  // 4. Missing, altered and truncated.
  const missing: createCaptureMemory.IMemory = await interrupted(
    FOUR,
    CELLS[2]!,
  );
  missing.files.delete(`${ROOT}/${CELLS[0]}.png`);
  TestValidator.equals(
    "a missing still is drawn again",
    await resume(missing, "s1"),
    {
      drawn: [CELLS[0]!, ...CELLS.slice(2)],
      reused: [CELLS[1]!],
      files: reference,
    },
  );
  const altered: createCaptureMemory.IMemory = await interrupted(
    FOUR,
    CELLS[2]!,
  );
  const still: Uint8Array = altered.files.get(`${ROOT}/${CELLS[1]}.png`)!;
  still[still.length - 20] = still[still.length - 20]! ^ 1;
  TestValidator.equals(
    "an altered still is drawn again",
    await resume(altered, "s1"),
    { drawn: CELLS.slice(1), reused: [CELLS[0]!], files: reference },
  );
  const truncated: createCaptureMemory.IMemory = await interrupted(
    FOUR,
    CELLS[2]!,
  );
  const entry: string = `${ROOT}/${CELLS[0]}.resume.json`;
  truncated.files.set(entry, truncated.files.get(entry)!.subarray(0, 40));
  TestValidator.equals(
    "a truncated entry is drawn again",
    await resume(truncated, "s1"),
    {
      drawn: [CELLS[0]!, ...CELLS.slice(2)],
      reused: [CELLS[1]!],
      files: reference,
    },
  );

  // 5. Diagnostics JSON cannot spell.
  const pair: string[] = planOf(PAIR).cells.map(
    (cell: IAutoMovieCaptureCell): string => cell.name,
  );
  const whole: createCaptureMemory.IMemory = createCaptureMemory();
  await capture(PAIR, whole.storage, undefined);
  const audit: IAutoMovieInspectionDiagnostics.IAudit = JSON.parse(
    whole.text(`${ROOT}/record.json`),
  ).diagnostics;
  TestValidator.equals(
    "the uninterrupted record names the first witness the worst",
    [audit.episodes.length, audit.episodes[0]?.worst.finding.message],
    [1, `overlap at ${pair[0]}`],
  );
  TestValidator.equals(
    "a resumed record repeats the Infinity witness",
    await resume(await interrupted(PAIR, pair[1]!), "s1", PAIR),
    { drawn: [pair[1]!], reused: [pair[0]!], files: snapshot(whole) },
  );
}

/** What a resumed run drew, reused and left. */
interface IResumed {
  drawn: string[];
  reused: string[];
  files: [string, string][];
}

/** Every file of the memory with its bytes in base64, in path order. */
function snapshot(memory: createCaptureMemory.IMemory): [string, string][] {
  return [...memory.files.entries()]
    .map(([path, bytes]: [string, Uint8Array]): [string, string] => [
      path,
      Buffer.from(bytes).toString("base64"),
    ])
    .sort((a: [string, string], b: [string, string]): number =>
      a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0,
    );
}
