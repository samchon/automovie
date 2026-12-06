import type {
  IAutoMovieBuildup,
  IAutoMovieCaptureSubject,
  IAutoMovieInspectionColorAssignment,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { INSPECTION_PALETTE } from "../inspection-identity/INSPECTION_PALETTE";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import type { ICaptureStage } from "./ICaptureStage";
import { planCaptureStage } from "./planCaptureStage";

describe("planCaptureStage", (): void => {
  /** The first two stage colours: blue and orange. */
  const BLUE: number = 0x4e79a7;
  const ORANGE: number = 0xf28e2b;

  /** A shed raised in two stages over ground that stands throughout. */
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
      {
        path: "Garden shed/Post",
        identities: ["shed/post"],
        min: { x: -1, y: 0.2, z: -1 },
        max: { x: -0.9, y: 2, z: -0.9 },
      },
    ],
    marks: [],
    buildup: {
      stages: [
        { id: "foundation", label: "foundation" },
        { id: "frame", label: "frame" },
      ],
      parts: [
        { pattern: "ground", enters: null, leaves: null },
        { pattern: "slab", enters: "foundation", leaves: null },
        { pattern: "shed/post", enters: "frame", leaves: null },
      ],
    },
  };

  /** The default inspection hiding the site and colouring the post white. */
  const INSPECTION: IAutoMovieInspectionRequest = {
    ...parseInspectionRequest((): undefined => undefined),
    hide: ["site"],
    color: [{ pattern: "post", color: 0xffffff }],
  };

  /** Each stage's hides, colours and legend. */
  function controls(
    stages: ICaptureStage[],
  ): [string[], [string, number][], string][] {
    return stages.map((stage: ICaptureStage): [string[], [string, number][], string] => [
      stage.hide,
      stage.color.map(
        (entry: IAutoMovieInspectionColorAssignment): [string, number] => [
          entry.pattern,
          entry.color,
        ],
      ),
      stage.legend,
    ]);
  }

  test("colours present parts by the stage they enter, before the request's colours", (): void => {
    assert.deepEqual(controls(planCaptureStage("color", SHED, INSPECTION, true)), [
      [["site", "shed/post"], [["slab", BLUE], ["post", 0xffffff]], "foundation blue"],
      [
        ["site"],
        [["slab", BLUE], ["shed/post", ORANGE], ["post", 0xffffff]],
        "foundation blue / frame orange",
      ],
    ]);
  });

  test("only hides under plain stages or a pass that draws no colours", (): void => {
    const expected: [string[], [string, number][], string][] = [
      [["site", "shed/post"], [["post", 0xffffff]], ""],
      [["site"], [["post", 0xffffff]], ""],
    ];
    assert.deepEqual(controls(planCaptureStage("plain", SHED, INSPECTION, true)), expected);
    assert.deepEqual(controls(planCaptureStage("color", SHED, INSPECTION, false)), expected);
  });

  test("refuses a subject without a build-up or with an empty one", (): void => {
    const { buildup: _buildup, ...bare }: IAutoMovieCaptureSubject = SHED;
    assert.throws(
      (): unknown => planCaptureStage("plain", bare, INSPECTION, true),
      { message: "Capture stages=plain needs a build-up, and subject shed declares none" },
    );
    assert.throws(
      (): unknown =>
        planCaptureStage("plain", { ...SHED, buildup: { stages: [], parts: [] } }, INSPECTION, true),
      { message: "Subject shed's build-up declares no stage" },
    );
  });

  test("refuses build-up parts that match no drawn object", (): void => {
    const parts: IAutoMovieBuildup.IPart[] = [
      ...(SHED.buildup?.parts ?? []),
      { pattern: "door", enters: "frame", leaves: null },
      { pattern: "shed/gutter", enters: "frame", leaves: null },
    ];
    assert.throws(
      (): unknown =>
        planCaptureStage(
          "plain",
          { ...SHED, buildup: { stages: SHED.buildup?.stages ?? [], parts } },
          INSPECTION,
          true,
        ),
      { message: "Build-up parts of subject shed match no drawn object: door, shed/gutter" },
    );
  });

  test("refuses more coloured stages than the palette has colours", (): void => {
    const stages: IAutoMovieBuildup.IStage[] = Array.from(
      { length: INSPECTION_PALETTE.stage.length + 1 },
      (_: unknown, index: number): IAutoMovieBuildup.IStage => ({
        id: `s${index}`,
        label: `s${index}`,
      }),
    );
    assert.throws(
      (): unknown =>
        planCaptureStage("color", { ...SHED, buildup: { stages, parts: [] } }, INSPECTION, true),
      {
        message: `Subject shed's build-up has ${stages.length} stages, but stages=color has ${INSPECTION_PALETTE.stage.length} distinct stage colours; group stages or use stages=plain`,
      },
    );
    assert.equal(
      planCaptureStage("plain", { ...SHED, buildup: { stages, parts: [] } }, INSPECTION, true)
        .length,
      stages.length,
    );
  });
});
