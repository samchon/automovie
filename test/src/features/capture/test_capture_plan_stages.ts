import type {
  IAutoMovieBuildup,
  IAutoMovieCaptureCell,
  IAutoMovieCapturePlan,
  IAutoMovieCaptureSubject,
  IAutoMovieInspectionColorAssignment,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderInspectionPalette,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../internal/throwsError";

/** A shed raised in three stages over ground that stands throughout. */
const SUBJECT: IAutoMovieCaptureSubject = {
  name: "shed",
  durationSeconds: 2,
  fps: 30,
  width: 32,
  height: 18,
  views: [],
  drawables: [
    {
      path: "site/ground",
      min: { x: -5, y: -0.1, z: -5 },
      max: { x: 5, y: 0, z: 5 },
    },
    {
      path: "shed/slab",
      min: { x: -1, y: 0, z: -1 },
      max: { x: 1, y: 0.2, z: 1 },
    },
    {
      path: "shed/post",
      min: { x: -1, y: 0.2, z: -1 },
      max: { x: -0.9, y: 2, z: -0.9 },
    },
    {
      path: "shed/roof",
      min: { x: -1.2, y: 2, z: -1.2 },
      max: { x: 1.2, y: 2.4, z: 1.2 },
    },
    {
      path: "shed/brace",
      min: { x: -1, y: 0.2, z: -1 },
      max: { x: 1, y: 2, z: -0.9 },
    },
  ],
  marks: [],
  buildup: {
    stages: [
      { id: "foundation", label: "foundation" },
      { id: "frame", label: "frame" },
      { id: "roof", label: "roof" },
    ],
    parts: [
      { pattern: "ground", enters: null, leaves: null },
      { pattern: "slab", enters: "foundation", leaves: null },
      { pattern: "post", enters: "frame", leaves: null },
      { pattern: "brace", enters: "frame", leaves: "roof" },
      { pattern: "roof", enters: "roof", leaves: null },
    ],
  },
};

/**
 * A capture with `stages` draws every cell once per stage of the subject's
 * build-up, hiding what is absent at the stage and, under `color`, shading what
 * stands by the stage it entered.
 *
 * Scenarios:
 *
 * 1. `stages=color` at one second through two passes plans six cells, stage first,
 *    each named with `stage-<id>`, captioned with its pass and stage label
 *    followed by the legend of every stage so far as label and colour name, and
 *    carrying its stage.
 * 2. Each stage cell hides the parts absent at its stage after the request's own
 *    hide, and colours each present part that entered at a stage in that
 *    stage's palette colour, before the request's own colour entry; the ground,
 *    standing before the first stage, takes no stage colour.
 * 3. `stages=plain` hides the same parts and adds no stage colour or legend.
 * 4. A request without `stages` plans no stage and leaves the request as asked.
 * 5. A subject without a build-up, a part matching no drawable, and `color` over
 *    more stages than the palette has colours are refused.
 */
export function test_capture_plan_stages(): void {
  function plan(
    text: string,
    subject: IAutoMovieCaptureSubject = SUBJECT,
  ): IAutoMovieCapturePlan {
    return AutoMovieRenderCapture.plan({
      request: AutoMovieRenderCapture.parsePlanRequest(
        new URLSearchParams(text),
      ),
      subject,
      cuts: [],
    });
  }
  const palette: readonly number[] = AutoMovieRenderInspectionPalette.stage.map(
    (entry: AutoMovieRenderInspectionPalette.IStageColor): number =>
      entry.color,
  );
  const blue: number = palette[0]!;
  const orange: number = palette[1]!;
  const red: number = palette[2]!;

  // 1. Cells per stage and pass, each colour caption ending with the legend so far.
  const colored: IAutoMovieCapturePlan = plan(
    "at=1&passes=beauty,clay&stages=color&hide=site&color=roof=ffffff",
  );
  TestValidator.equals(
    "names, captions and stages",
    colored.cells.map(
      (cell: IAutoMovieCaptureCell): [string, string, string | undefined] => [
        cell.name,
        cell.caption,
        cell.stage?.id,
      ],
    ),
    [
      [
        "t001.000-film-beauty-stage-foundation",
        "f30 1.000s beauty stage foundation - foundation blue",
        "foundation",
      ],
      [
        "t001.000-film-clay-stage-foundation",
        "f30 1.000s clay stage foundation - foundation blue",
        "foundation",
      ],
      [
        "t001.000-film-beauty-stage-frame",
        "f30 1.000s beauty stage frame - foundation blue / frame orange",
        "frame",
      ],
      [
        "t001.000-film-clay-stage-frame",
        "f30 1.000s clay stage frame - foundation blue / frame orange",
        "frame",
      ],
      [
        "t001.000-film-beauty-stage-roof",
        "f30 1.000s beauty stage roof - foundation blue / frame orange / roof red",
        "roof",
      ],
      [
        "t001.000-film-clay-stage-roof",
        "f30 1.000s clay stage roof - foundation blue / frame orange / roof red",
        "roof",
      ],
    ],
  );

  // 2. Hiding and colouring per stage.
  function stageControls(
    cells: readonly IAutoMovieCaptureCell[],
  ): [string[], [string, number][]][] {
    return cells
      .filter((cell: IAutoMovieCaptureCell): boolean => cell.pass === "clay")
      .map((cell: IAutoMovieCaptureCell): [string[], [string, number][]] => [
        cell.request.hide,
        cell.request.color.map(
          (entry: IAutoMovieInspectionColorAssignment): [string, number] => [
            entry.pattern,
            entry.color,
          ],
        ),
      ]);
  }
  TestValidator.equals(
    "stage hides and colours",
    stageControls(colored.cells),
    [
      [
        ["site", "post", "brace", "roof"],
        [
          ["slab", blue],
          ["roof", 0xffffff],
        ],
      ],
      [
        ["site", "roof"],
        [
          ["slab", blue],
          ["post", orange],
          ["brace", orange],
          ["roof", 0xffffff],
        ],
      ],
      [
        ["site", "brace"],
        [
          ["slab", blue],
          ["post", orange],
          ["roof", red],
          ["roof", 0xffffff],
        ],
      ],
    ],
  );

  // 3. Plain stages hide without colouring.
  const plain: IAutoMovieCapturePlan = plan(
    "at=1&passes=beauty,clay&stages=plain&hide=site",
  );
  TestValidator.equals("plain stages", stageControls(plain.cells), [
    [["site", "post", "brace", "roof"], []],
    [["site", "roof"], []],
    [["site", "brace"], []],
  ]);
  TestValidator.equals(
    "plain captions carry no legend",
    plain.cells[2]!.caption,
    "f30 1.000s beauty stage frame",
  );

  // 4. No stages asked.
  const unstaged: IAutoMovieCapturePlan = plan("at=1&shade=clay&hide=site");
  TestValidator.equals(
    "an unstaged plan",
    unstaged.cells.map(
      (cell: IAutoMovieCaptureCell): [string, boolean, string[]] => [
        cell.name,
        cell.stage !== undefined,
        cell.request.hide,
      ],
    ),
    [["t001.000-film-clay", false, ["site"]]],
  );

  // 5. Refusals.
  const bare: IAutoMovieCaptureSubject = { ...SUBJECT };
  delete bare.buildup;
  TestValidator.predicate(
    "a subject without a build-up",
    throwsError(
      () => plan("at=1&stages=plain", bare),
      "subject shed declares none",
    ),
  );
  TestValidator.predicate(
    "a part the scene does not draw",
    throwsError(
      () =>
        plan("at=1&stages=plain", {
          ...SUBJECT,
          buildup: {
            ...SUBJECT.buildup!,
            parts: [
              ...SUBJECT.buildup!.parts,
              { pattern: "door", enters: "frame", leaves: null },
              { pattern: "shed/gutter", enters: "roof", leaves: null },
            ],
          },
        }),
      "match no drawn object: door, shed/gutter",
    ),
  );
  TestValidator.predicate(
    "more stages than stage colours",
    throwsError(
      () =>
        plan("at=1&stages=color", {
          ...SUBJECT,
          buildup: {
            stages: Array.from(
              { length: AutoMovieRenderInspectionPalette.stage.length + 1 },
              (_: unknown, index: number): IAutoMovieBuildup.IStage => ({
                id: `s${index}`,
                label: `s${index}`,
              }),
            ),
            parts: [],
          },
        }),
      "distinct stage colours",
    ),
  );
}
