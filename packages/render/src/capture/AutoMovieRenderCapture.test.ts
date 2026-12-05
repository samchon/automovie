import type {
  IAutoMovieCaptureCell,
  IAutoMovieCapturePlan,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureRequestEntry,
  IAutoMovieCaptureSubject,
} from "@automovie/interface";

import {
  throwsError,
} from "../../../../test/src/features/internal/throwsError";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderCapture } from "../index";

describe("capture request text", () => {
  test("writes an explicit subject, sampling, views and stroke", () => {
    const request: IAutoMovieCapturePlanRequest = {
      subject: "hero",
      sampling: { kind: "at", seconds: [1, 2.5] },
      events: [],
      window: 3,
      threshold: 10,
      views: ["front", "top"],
      passes: ["beauty"],
      sweep: null,
      margin: 0,
      budget: { longest: 1568, smallest: 200, reduction: "area" },
      round: null,
      compare: null,
      tolerance: 0,
      inspection: {
        parts: [], hide: [], shade: "beauty", surface: true, marks: [],
        sliver: null, section: null, xray: false, stroke: 4, label: [],
        color: [], trail: [], reach: 1, ticks: 5, grid: null, underlay: null, pick: [],
      },
    };
    const expected: IAutoMovieCaptureRequestEntry[] = [
      ["subject", "hero"], ["at", "1,2.5"], ["views", "front;top"], ["stroke", "4"],
    ];
    assert.deepEqual(AutoMovieRenderCapture.formatPlanRequest(request), expected);
    assert.deepEqual(AutoMovieRenderCapture.parsePlanRequest(new Map(expected)), request);
  });

  test("identifies individual malformed values by key and spelling", () => {
    const invalid: readonly [string, string][] = [
      ["from", "soon"], ["from", "-1"], ["to", "x"], ["rate", "0"],
      ["at", "1,later"], ["at", ""], ["events", "-2"], ["window", "-1"],
      ["threshold", "101"], ["longest", "0"], ["reduction", "bicubic"],
      ["round", "a/b"], ["compare", ".hidden"], ["views", ";"],
      ["passes", "sepia"], ["passes", "clay,clay"], ["views", "front;front"],
      ["sweep", " "], ["subject", " "],
    ];
    for (const [key, text] of invalid)
      assert.throws(
        () => AutoMovieRenderCapture.parsePlanRequest(new Map([[key, text]])),
        (error: unknown): boolean =>
          error instanceof Error && error.message.startsWith(`Capture ${key} "${text}"`),
      );
  });

  test("refuses invalid relationships, out-of-range values and unknown inspection shades", () => {
    const cases: readonly [string, RegExp][] = [
      ["from=3&to=2", /to "2".*after from/u],
      ["longest=300&smallest=400", /smallest "400".*at most longest/u],
      ["views=1,2:3,4,5", /views "1,2:3,4,5"/u],
      ["compare=before&tolerance=256", /tolerance "256"/u],
      ["at=1&rate=5", /at excludes .*rate/u],
      ["passes=clay&shade=depth", /passes and shade/u],
      ["margin=0.1", /margin applies only with sweep/u],
      ["tolerance=1", /tolerance applies only with compare/u],
      ["round=r1&compare=r1", /round "r1".*itself/u],
      ["shade=sepia", /shade "sepia"/u],
    ];
    for (const [text, message] of cases)
      assert.throws(
        () => AutoMovieRenderCapture.parsePlanRequest(new URLSearchParams(text)),
        message,
      );
  });

  test("accepts zero origins and margins, equal size limits and maximum tolerance", () => {
    const request: IAutoMovieCapturePlanRequest =
      AutoMovieRenderCapture.parsePlanRequest(new URLSearchParams(
        "from=0&window=0&compare=b&tolerance=255&longest=300&smallest=300&sweep=a&margin=0",
      ));
    assert.deepEqual(request.sampling, { kind: "even", from: 0, to: null, rate: 5 });
    assert.deepEqual(request.budget, { longest: 300, smallest: 300, reduction: "area" });
    assert.equal(request.window, 0);
    assert.equal(request.margin, 0);
    assert.equal(request.tolerance, 255);
  });
});

describe("capture arguments", () => {
  test("reads inline values, following values and a standalone switch", () => {
    const expected: IAutoMovieCaptureRequestEntry[] = [
      ["at", "1"], ["subject", "hero"], ["xray", ""], ["views", "front"],
    ];
    assert.deepEqual(
      [...AutoMovieRenderCapture.readArguments(["--at=1", "--subject", "hero", "--xray", "--views", "front"])],
      expected,
    );
  });

  test("refuses duplicate keys, bare values and empty option names", () => {
    const invalid: readonly [readonly string[], RegExp][] = [
      [["--at=1", "--at", "2"], /--at is given twice/u],
      [["at=1"], /"at=1" is not an option/u],
      [["--"], /"--" is not an option/u],
    ];
    for (const [argv, message] of invalid)
      assert.throws(() => AutoMovieRenderCapture.readArguments(argv), message);
  });
});

test("plans deterministic capture cells by time, view and pass", (): void => {
  /**
   * A subject of four seconds at 30 fps, 1280 by 720, with two named views, three
   * objects and one mark kind.
   */
  const SUBJECT: IAutoMovieCaptureSubject = {
    name: "duel",
    durationSeconds: 4,
    fps: 30,
    width: 1280,
    height: 720,
    views: ["front", "top"],
    drawables: [
      {
        path: "hero/arm",
        min: { x: 0, y: 1, z: 0 },
        max: { x: 0.5, y: 1.5, z: 0.2 },
      },
      {
        path: "hero/torso",
        min: { x: 0.5, y: 1, z: 0 },
        max: { x: 1, y: 1.8, z: 0.3 },
      },
      { path: "lamp", min: { x: 9, y: 0, z: 9 }, max: { x: 10, y: 2, z: 10 } },
    ],
    marks: ["curve/section"],
  };

  function plan(text: string): IAutoMovieCapturePlan {
    return AutoMovieRenderCapture.plan({
      request: AutoMovieRenderCapture.parsePlanRequest(
        new URLSearchParams(text),
      ),
      subject: SUBJECT,
      cuts: [],
    });
  }

  // Two times, two views, two passes.
  const eight: IAutoMovieCapturePlan = plan(
    "at=1,2&views=front;top&passes=clay,depth",
  );
  assert.deepEqual(
    eight.cells.map((cell: IAutoMovieCaptureCell): string => cell.name),
    [
      "t001.000-front-clay",
      "t001.000-front-depth",
      "t001.000-top-clay",
      "t001.000-top-depth",
      "t002.000-front-clay",
      "t002.000-front-depth",
      "t002.000-top-clay",
      "t002.000-top-depth",
    ],
    "eight cells by time, view and pass",
  );
  assert.deepEqual(
    eight.cells
      .slice(0, 2)
      .map((cell: IAutoMovieCaptureCell): unknown[] => [
        cell.index,
        cell.time,
        cell.view,
        cell.pass,
        cell.request.shade,
        cell.caption,
      ]),
    [
      [
        0,
        { seconds: 1, frame: 30 },
        "front",
        "clay",
        "clay",
        "f30 1.000s front clay",
      ],
      [
        1,
        { seconds: 1, frame: 30 },
        "front",
        "depth",
        "depth",
        "f30 1.000s front depth",
      ],
    ],
    "each cell is fixed by its own values",
  );

  // Stable names.
  assert.deepEqual(
    plan("at=1,2&views=front;top&passes=clay,depth").cells.map(
      (cell: IAutoMovieCaptureCell): string => cell.name,
    ),
    eight.cells.map((cell: IAutoMovieCaptureCell): string => cell.name),
    "the same request gives the same names",
  );

  // One view and pass.
  const one: IAutoMovieCapturePlan = plan("at=0.5&views=front@ortho");
  assert.deepEqual(
    [one.cells[0]!.name, one.cells[0]!.caption],
    ["t000.500-front_ortho-beauty", "f15 0.500s"],
    "a single view and pass name only the time in the caption",
  );
  const between: IAutoMovieCapturePlan = plan("at=0.6202217844988447");
  assert.deepEqual(
    [between.cells[0]!.name, between.cells[0]!.caption],
    ["t000.620-film-beauty", "0.620s"],
    "a second between frames is captioned to the millisecond, as named",
  );

  // A sweep.
  const swept: IAutoMovieCapturePlan = plan("at=1&sweep=hero/*&margin=0");
  assert.deepEqual(
    swept.cells.map((cell: IAutoMovieCaptureCell): [string, string[]] => [
      cell.name,
      cell.request.parts,
    ]),
    [
      ["t001.000-film-beauty-alone-hero_arm", ["hero/arm"]],
      ["t001.000-film-beauty-neighbours-hero_arm", ["hero/arm", "hero/torso"]],
      ["t001.000-film-beauty-alone-hero_torso", ["hero/torso"]],
      [
        "t001.000-film-beauty-neighbours-hero_torso",
        ["hero/torso", "hero/arm"],
      ],
    ],
    "each unit alone and with its neighbours",
  );
  assert.deepEqual(
    plan("at=1&sweep=lamp").cells.map(
      (cell: IAutoMovieCaptureCell): string => cell.name,
    ),
    ["t001.000-film-beauty-alone-lamp"],
    "a unit with no neighbour is drawn once",
  );

  // One row per time.
  assert.deepEqual(
    eight.layout.columns % 4,
    0,
    "a row holds one time's four cells",
  );
});

test("refuses invalid capture options and sample addresses", (): void => {
  /**
   * A subject of four seconds at 30 fps with one named view, one object and one
   * mark kind.
   */
  const SUBJECT: IAutoMovieCaptureSubject = {
    name: "duel",
    durationSeconds: 4,
    fps: 30,
    width: 640,
    height: 360,
    views: ["front"],
    drawables: [
      { path: "hero", min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 2, z: 1 } },
    ],
    marks: ["curve/section", "defect/open"],
  };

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
  function refuses(
    text: string,
    fragments: string[],
    subject?: IAutoMovieCaptureSubject,
  ): boolean {
    return throwsError((): unknown => plan(text, subject), fragments);
  }

  // Views the subject does not name.
  assert.equal(
    refuses("at=1&views=side", ['"side"', "front"]),
    true,
    "an unknown view is refused",
  );
  assert.equal(
    refuses("at=1&views=front;back@ortho", ['"back"']),
    true,
    "an unknown view with switches is refused",
  );

  // Views every subject can be drawn through.
  assert.deepEqual(
    plan("at=1&views=film;0,1,4:0,1,0;front@focus=hero").cells.length,
    3,
    "film, coordinates and an offered name are planned",
  );

  // Mark kinds.
  assert.equal(
    refuses("at=1&marks=joint/**", ['"joint/**"', "curve/section"]),
    true,
    "a mark pattern matching no kind is refused",
  );
  assert.deepEqual(
    plan("at=1&marks=curve/**,defect").cells.length,
    1,
    "matching mark patterns are planned",
  );

  // Sweeps.
  assert.equal(
    refuses("at=1&sweep=lamp", ['"lamp"']),
    true,
    "a sweep matching nothing is refused",
  );

  // Times.
  assert.equal(
    refuses("from=1&to=5", ["5"]),
    true,
    "a sampling past the end is refused",
  );
  assert.equal(
    refuses("at=4.5", ["4.5"]),
    true,
    "a second past the end is refused",
  );
  assert.equal(
    refuses("events=4.01", ["4.01"]),
    true,
    "an event past the end is refused",
  );
  assert.deepEqual(plan("at=4").cells.length, 1, "the last second is planned");

  // Subjects.
  assert.equal(
    refuses("at=1", ["name"], { ...SUBJECT, name: " " }),
    true,
    "a subject without a name is refused",
  );
  assert.equal(
    refuses("at=1", ["0x360"], { ...SUBJECT, width: 0 }),
    true,
    "a zero raster is refused",
  );

  const views: IAutoMovieCaptureSubject = {
    ...SUBJECT,
    views: ["Front", "front"],
  };
  assert.deepEqual(
    plan("at=1&views=Front", views).cells[0]?.name,
    "t001.000-Front-beauty",
    "a single view keeps its case in the file name",
  );
  assert.equal(
    refuses(
      "at=1&views=Front;front",
      ["t001.000-Front-beauty", "t001.000-front-beauty", "same PNG"],
      views,
    ),
    true,
    "two file names differing only in case are refused",
  );
});
