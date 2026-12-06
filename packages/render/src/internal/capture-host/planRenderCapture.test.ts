import type {
  IAutoMovieBuildup,
  IAutoMovieCaptureCell,
  IAutoMovieCapturePlan,
  IAutoMovieCaptureSubject,
  IAutoMovieInspectionColorAssignment,
  IAutoMovieInspectionDrawable,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { INSPECTION_PALETTE } from "../inspection-identity/INSPECTION_PALETTE";
import { parseCapturePlanRequest } from "./parseCapturePlanRequest";
import { planRenderCapture } from "./planRenderCapture";

/** The first three stage colours: blue, orange and red. */
const BLUE: number = 0x4e79a7;
const ORANGE: number = 0xf28e2b;
const RED: number = 0xe15759;

/** A shed raised in three stages over ground that stands throughout. */
const SHED: IAutoMovieCaptureSubject = {
  name: "shed",
  durationSeconds: 2,
  fps: 30,
  width: 32,
  height: 18,
  views: [],
  drawables: [
    { path: "site/ground", min: { x: -5, y: -0.1, z: -5 }, max: { x: 5, y: 0, z: 5 } },
    { path: "shed/slab", min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 0.2, z: 1 } },
    { path: "shed/post", min: { x: -1, y: 0.2, z: -1 }, max: { x: -0.9, y: 2, z: -0.9 } },
    { path: "shed/roof", min: { x: -1.2, y: 2, z: -1.2 }, max: { x: 1.2, y: 2.4, z: 1.2 } },
    { path: "shed/brace", min: { x: -1, y: 0.2, z: -1 }, max: { x: 1, y: 2, z: -0.9 } },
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
 * A model drawn under display names: `Garden shed` with the part `Concrete
 * slab` and the unnamed part `roof`, each listing the identity path its ids
 * give it, and a build-up naming the ids.
 */
const NAMED: IAutoMovieCaptureSubject = {
  name: "shed",
  durationSeconds: 2,
  fps: 30,
  width: 32,
  height: 18,
  views: [],
  drawables: [
    {
      path: "Garden shed/Concrete slab",
      identities: ["shed/slab"],
      min: { x: -1, y: -0.1, z: -1 },
      max: { x: 1, y: 0.1, z: 1 },
    },
    {
      path: "Garden shed/roof",
      identities: ["shed/roof"],
      min: { x: -1.2, y: 1.8, z: -1.2 },
      max: { x: 1.2, y: 2.2, z: 1.2 },
    },
  ],
  marks: [],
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
};

function plan(text: string, subject: IAutoMovieCaptureSubject = SHED): IAutoMovieCapturePlan {
  return planRenderCapture({
    request: parseCapturePlanRequest(new URLSearchParams(text)),
    subject,
    cuts: [],
  });
}

/** Each clay cell's hide list and colour entries. */
function clayControls(cells: readonly IAutoMovieCaptureCell[]): [string[], [string, number][]][] {
  return cells
    .filter((cell: IAutoMovieCaptureCell): boolean => cell.pass === "clay")
    .map((cell: IAutoMovieCaptureCell): [string[], [string, number][]] => [
      cell.request.hide,
      cell.request.color.map((entry: IAutoMovieInspectionColorAssignment): [string, number] => [
        entry.pattern,
        entry.color,
      ]),
    ]);
}

describe("planRenderCapture", (): void => {
  test("plans each pass once per stage, stage first, captioned with the legend so far", (): void => {
    const colored: IAutoMovieCapturePlan = plan("at=1&passes=beauty,clay&stages=color&hide=site&color=roof=ffffff");
    assert.deepEqual(
      colored.cells.map((cell: IAutoMovieCaptureCell): [string, string, string | undefined] => [
        cell.name,
        cell.caption,
        cell.stage?.id,
      ]),
      [
        ["t001.000-film-beauty-stage-foundation", "f30 1.000s beauty stage foundation - foundation blue", "foundation"],
        ["t001.000-film-clay-stage-foundation", "f30 1.000s clay stage foundation - foundation blue", "foundation"],
        ["t001.000-film-beauty-stage-frame", "f30 1.000s beauty stage frame - foundation blue / frame orange", "frame"],
        ["t001.000-film-clay-stage-frame", "f30 1.000s clay stage frame - foundation blue / frame orange", "frame"],
        ["t001.000-film-beauty-stage-roof", "f30 1.000s beauty stage roof - foundation blue / frame orange / roof red", "roof"],
        ["t001.000-film-clay-stage-roof", "f30 1.000s clay stage roof - foundation blue / frame orange / roof red", "roof"],
      ],
    );
  });

  test("hides absent parts after the request's own and colours present ones before its own colour", (): void => {
    // The ground stands before the first stage and takes no stage colour; the
    // brace leaves at the roof stage.
    const colored: IAutoMovieCapturePlan = plan("at=1&passes=beauty,clay&stages=color&hide=site&color=roof=ffffff");
    assert.deepEqual(clayControls(colored.cells), [
      [["site", "post", "brace", "roof"], [["slab", BLUE], ["roof", 0xffffff]]],
      [["site", "roof"], [["slab", BLUE], ["post", ORANGE], ["brace", ORANGE], ["roof", 0xffffff]]],
      [["site", "brace"], [["slab", BLUE], ["post", ORANGE], ["roof", RED], ["roof", 0xffffff]]],
    ]);
  });

  test("hides the same parts under plain stages without a stage colour or legend", (): void => {
    const plain: IAutoMovieCapturePlan = plan("at=1&passes=beauty,clay&stages=plain&hide=site");
    assert.deepEqual(clayControls(plain.cells), [
      [["site", "post", "brace", "roof"], []],
      [["site", "roof"], []],
      [["site", "brace"], []],
    ]);
    assert.equal(plain.cells[2]?.caption, "f30 1.000s beauty stage frame");
  });

  test("leaves a request without stages unstaged and as asked", (): void => {
    assert.deepEqual(
      plan("at=1&shade=clay&hide=site").cells.map((cell: IAutoMovieCaptureCell): [string, boolean, string[]] => [
        cell.name,
        cell.stage !== undefined,
        cell.request.hide,
      ]),
      [["t001.000-film-clay", false, ["site"]]],
    );
  });

  test("matches a build-up part by a drawable's identity path under its display name", (): void => {
    const foundation: IAutoMovieCaptureCell | undefined = plan("at=1&shade=clay&stages=color", NAMED).cells[0];
    assert.deepEqual(
      [foundation?.stage?.id, foundation?.request.hide, foundation?.request.color],
      ["foundation", ["shed/roof"], [{ pattern: "shed/slab", color: BLUE }]],
    );
    const anonymous: IAutoMovieCaptureSubject = {
      ...NAMED,
      drawables: NAMED.drawables.map(
        ({ identities: _identities, ...drawable }: IAutoMovieInspectionDrawable): IAutoMovieInspectionDrawable => drawable,
      ),
    };
    assert.throws(() => plan("at=1&shade=clay&stages=color", anonymous), /match no drawn object: shed\/slab, shed\/roof/);
  });

  test("refuses stages without a build-up, a part matching no drawable, and more stages than colours", (): void => {
    const { buildup: _buildup, ...bare } = SHED;
    assert.throws(() => plan("at=1&stages=plain", bare), /subject shed declares none/);
    const parts: IAutoMovieBuildup.IPart[] = [
      ...(SHED.buildup?.parts ?? []),
      { pattern: "door", enters: "frame", leaves: null },
      { pattern: "shed/gutter", enters: "roof", leaves: null },
    ];
    assert.throws(
      () => plan("at=1&stages=plain", { ...SHED, buildup: { stages: SHED.buildup?.stages ?? [], parts } }),
      /match no drawn object: door, shed\/gutter/,
    );
    const stages: IAutoMovieBuildup.IStage[] = Array.from(
      { length: INSPECTION_PALETTE.stage.length + 1 },
      (_: unknown, index: number): IAutoMovieBuildup.IStage => ({ id: `s${index}`, label: `s${index}` }),
    );
    assert.throws(() => plan("at=1&stages=color", { ...SHED, buildup: { stages, parts: [] } }), /distinct stage colours/);
  });
});
