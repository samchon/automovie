import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieBuildup,
  IAutoMovieCaptureSubject,
  IAutoMovieInspectionColorAssignment,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import { INSPECTION_PALETTE } from "../inspection-identity/INSPECTION_PALETTE";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { captureRefusalReason } from "../test/captureRefusalReason";
import { requireVideoValue } from "../test/requireVideoValue";
import type { ICaptureStage } from "./ICaptureStage";
import { planCaptureStage } from "./planCaptureStage";

describe("planCaptureStage", (): void => {
  const [FIRST, SECOND] = [INSPECTION_PALETTE.stage(0), INSPECTION_PALETTE.stage(1)];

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
    assert.deepEqual(controls(requireVideoValue(planCaptureStage("color", SHED, INSPECTION, true))), [
      [["site", "shed/post"], [["slab", FIRST.color], ["post", 0xffffff]], `1 foundation ${FIRST.name}`],
      [
        ["site"],
        [["slab", FIRST.color], ["shed/post", SECOND.color], ["post", 0xffffff]],
        `1 foundation ${FIRST.name} / 2 frame ${SECOND.name}`,
      ],
    ]);
  });

  test("only hides under plain stages or a pass that draws no colours", (): void => {
    const expected: [string[], [string, number][], string][] = [
      [["site", "shed/post"], [["post", 0xffffff]], ""],
      [["site"], [["post", 0xffffff]], ""],
    ];
    assert.deepEqual(controls(requireVideoValue(planCaptureStage("plain", SHED, INSPECTION, true))), expected);
    assert.deepEqual(controls(requireVideoValue(planCaptureStage("color", SHED, INSPECTION, false))), expected);
  });

  test("refuses a subject without a build-up or with an empty one", (): void => {
    const { buildup: _buildup, ...bare }: IAutoMovieCaptureSubject = SHED;
    assert.equal(
      captureRefusalReason(planCaptureStage("plain", bare, INSPECTION, true)),
      "Capture stages=plain needs a build-up, and subject shed declares none",
    );
    assert.equal(
      captureRefusalReason(planCaptureStage("plain", { ...SHED, buildup: { stages: [], parts: [] } }, INSPECTION, true)),
      "Subject shed's build-up declares no stage",
    );
  });

  test("refuses build-up parts that match no drawn object", (): void => {
    const parts: IAutoMovieBuildup.IPart[] = [
      ...(SHED.buildup?.parts ?? []),
      { pattern: "door", enters: "frame", leaves: null },
      { pattern: "shed/gutter", enters: "frame", leaves: null },
    ];
    assert.equal(
      captureRefusalReason(
        planCaptureStage(
          "plain",
          { ...SHED, buildup: { stages: SHED.buildup?.stages ?? [], parts } },
          INSPECTION,
          true,
        ),
      ),
      "Build-up parts of subject shed match no drawn object: door, shed/gutter",
    );
  });

  test("colours and lists forty stages", (): void => {
    const stages: IAutoMovieBuildup.IStage[] = Array.from(
      { length: 40 },
      (_: unknown, index: number): IAutoMovieBuildup.IStage => ({
        id: `s${index}`,
        label: `s${index}`,
      }),
    );
    const parts: IAutoMovieBuildup.IPart[] = stages.map(
      ({ id }: IAutoMovieBuildup.IStage): IAutoMovieBuildup.IPart => ({ pattern: "slab", enters: id, leaves: null }),
    );
    const last: ICaptureStage = requireVideoValue(
      planCaptureStage("color", { ...SHED, buildup: { stages, parts } }, { ...INSPECTION, color: [] }, true),
    ).at(-1)!;
    assert.equal(new Set(last.color.map((entry: IAutoMovieInspectionColorAssignment): number => entry.color)).size, 40);
    assert.equal(last.legend.split(" / ").length, 40);
  });
});
