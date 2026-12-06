import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureCellComparison,
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieCaptureRecord,
  IAutoMovieCaptureSubject,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderCaptureFolder,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

import { createCaptureMemory } from "../../../../test/src/support/render/capture/createCaptureMemory";

/** A slab poured at the foundation stage and a post raised at the frame stage. */
const SUBJECT: IAutoMovieCaptureSubject = {
  name: "shed",
  durationSeconds: 2,
  fps: 10,
  width: 32,
  height: 18,
  views: [],
  drawables: [
    { path: "slab", min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 0.2, z: 1 } },
    {
      path: "post",
      min: { x: 0, y: 0.2, z: 0 },
      max: { x: 0.1, y: 2, z: 0.1 },
    },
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

/**
 * The record rows of a staged capture carry each cell's stage id, and a round
 * comparison pairs each stage's cell with the same stage's cell of the earlier
 * round.
 *
 * Scenarios:
 *
 * 1. `stages=plain` at one second records one row per stage, each carrying its
 *    stage id.
 * 2. A second round compared with the first, whose record the folder reads back
 *    from storage, pairs the foundation cells and the frame cells. The stage is
 *    the only field that tells the two cells of a round apart, so without it
 *    both pairs would be ambiguous.
 */
export async function test_capture_run_stages(): Promise<void> {
  const memory: createCaptureMemory.IMemory = createCaptureMemory();
  async function capture(
    text: string,
  ): Promise<Extract<IAutoMovieCaptureRecord, { state: "complete" }>> {
    const plan: IAutoMovieCapturePlan = AutoMovieRenderCapture.plan({
      request: AutoMovieRenderCapture.parsePlanRequest(
        new URLSearchParams(text),
      ),
      subject: SUBJECT,
      cuts: [],
    });
    return AutoMovieRenderCapture.run({
      plan,
      draw: async (
        cell: IAutoMovieCaptureCell,
      ): Promise<IAutoMovieCaptureDrawing> => ({
        picture: {
          width: 32,
          height: 18,
          pixels: new Uint8ClampedArray(32 * 18 * 4).fill(
            40 * (cell.index + 1),
          ),
        },
        labels: [],
        backend: "cpu",
        camera: "0,0,4:0,0,0",
      }),
      folder: await AutoMovieRenderCaptureFolder.open({
        storage: memory.storage,
        root: "out",
        round: plan.request.round,
        compare: plan.request.compare,
      }),
      revision: "r",
      match: "cell",
    });
  }

  // 1. Rows carry their stage.
  const before: Extract<IAutoMovieCaptureRecord, { state: "complete" }> =
    await capture("at=1&stages=plain&round=before");
  const stages: [string, string | undefined][] = before.rows.map(
    (row: IAutoMovieCaptureCellRecord): [string, string | undefined] => [
      row.name,
      row.stage,
    ],
  );
  TestValidator.equals("each row carries its stage", stages, [
    ["t001.000-film-beauty-stage-foundation", "foundation"],
    ["t001.000-film-beauty-stage-frame", "frame"],
  ]);

  // 2. Rounds pair by stage.
  const after: Extract<IAutoMovieCaptureRecord, { state: "complete" }> =
    await capture("at=1&stages=plain&round=after&compare=before");
  TestValidator.equals(
    "each stage pairs with its own stage",
    after.comparison!.entries.map(
      (
        entry: IAutoMovieCaptureCellComparison,
      ): [string, string | null, string | null] => [
        entry.state,
        entry.current,
        entry.earlier,
      ],
    ),
    [
      [
        "paired",
        "t001.000-film-beauty-stage-foundation",
        "t001.000-film-beauty-stage-foundation",
      ],
      [
        "paired",
        "t001.000-film-beauty-stage-frame",
        "t001.000-film-beauty-stage-frame",
      ],
    ],
  );
}
