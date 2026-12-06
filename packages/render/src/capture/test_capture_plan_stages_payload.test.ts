import type {
  IAutoMovieBuildup,
  IAutoMovieCaptureCell,
  IAutoMovieCapturePlan,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureSubject,
} from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

import { captureStageSubject } from "../../../../tooling/test-runner/src/support/render/captureStageSubject";

/**
 * Prepare fixed stage patterns once while giving each still its own controls.
 *
 * Scenarios:
 *
 * 1. Adding another sample time doubles the cells with the same pattern reads.
 * 2. Mutating one cell leaves the other cells' controls intact.
 * 3. Replanning uses the updated hide list without changing the earlier plan.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers repeating stage controls over time, independent cell arrays and fresh preparation on replan.
 * @evidence contracts/development/testing.md#behavioral-verification Calls capture planning with a typed subject whose part pattern accessors count the actual preparation reads.
 * @evidence contracts/development/testing.md#independent-expectations The shed has five admitted parts, seven stage colour assignments and five absent part patterns across its three stages. A second time adds six cells without adding any stage pattern reads.
 */
export function test_capture_plan_stages_payload(): void {
  const buildup: IAutoMovieBuildup = captureStageSubject.buildup!;
  let reads: number = 0;
  const subject: IAutoMovieCaptureSubject = {
    ...captureStageSubject,
    buildup: {
      ...buildup,
      parts: buildup.parts.map(
        (part: IAutoMovieBuildup.IPart): IAutoMovieBuildup.IPart => ({
          ...part,
          get pattern(): string {
            ++reads;
            return part.pattern;
          },
        }),
      ),
    },
  };
  const request: IAutoMovieCapturePlanRequest =
    AutoMovieRenderCapture.parsePlanRequest(
      new URLSearchParams(
        "at=1&passes=beauty,clay&stages=color&hide=site&color=roof=ffffff",
      ),
    );
  const single: IAutoMovieCapturePlan = AutoMovieRenderCapture.plan({
    request,
    subject,
    cuts: [],
  });
  const singleReads: number = reads;
  reads = 0;
  request.sampling = { kind: "at", seconds: [1, 1.5] };
  const repeated: IAutoMovieCapturePlan = AutoMovieRenderCapture.plan({
    request,
    subject,
    cuts: [],
  });
  TestValidator.equals(
    "stage reads for six and twelve cells",
    [single.cells.length, repeated.cells.length, singleReads, reads],
    [6, 12, 17, 17],
  );

  const earlier: IAutoMovieCaptureCell = repeated.cells[0]!;
  const later: IAutoMovieCaptureCell = repeated.cells[2]!;
  earlier.request.hide.length = 0;
  earlier.request.color.length = 0;
  TestValidator.equals(
    "changing one cell's controls leaves a later cell intact",
    [later.request.hide, later.request.color],
    [single.cells[0]!.request.hide, single.cells[0]!.request.color],
  );

  request.inspection.hide.push("shed/slab");
  const refreshed: IAutoMovieCapturePlan = AutoMovieRenderCapture.plan({
    request,
    subject,
    cuts: [],
  });
  TestValidator.equals(
    "a new plan takes updated input without changing an earlier plan",
    [later.request.hide, refreshed.cells[2]!.request.hide],
    [
      ["site", "post", "brace", "roof"],
      ["site", "shed/slab", "post", "brace", "roof"],
    ],
  );
}
