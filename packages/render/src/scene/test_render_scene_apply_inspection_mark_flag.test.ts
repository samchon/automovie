import {
  AutoMovieRenderInspection,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { InspectionScene } from "../../../../tooling/test-runner/src/support/render/InspectionScene";

/**
 * A flagged mark is drawn in the flag colour and counted under a flag entry of
 * the legend that names its kind, while its kind's unflagged marks keep the
 * kind's colour and entry.
 *
 * Scenarios:
 *
 * 1. Two unflagged and one flagged `curve/axis` marks draw their segments in cyan,
 *    cyan and magenta, and the legend lists `axis curve` in cyan counting two,
 *    then `axis curve (flagged)` in magenta counting one.
 * 2. A kind whose only mark is flagged has only its flag entry, because its own
 *    colour is not in the picture.
 * 3. Without any flagged mark the legend has no flag entry.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names colored and flagged strokes and the tallies when either category has no drawn marks.
 * @evidence contracts/development/testing.md#behavioral-verification Applies supplied marks with explicitly assigned flag state, then reads their stroke colors and legend rows for mixed, flagged-only and unflagged-only pictures.
 * @evidence contracts/development/testing.md#independent-expectations Two unflagged axis marks and one flag require counts two and one, with cyan and the flag color respectively. A category with zero marks contributes no legend entry.
 */
export function test_render_scene_apply_inspection_mark_flag(): void {
  const stage: THREE.Scene = InspectionScene.scene(
    InspectionScene.quad("panel"),
  );
  function axis(path: string, flagged: boolean) {
    return InspectionScene.mark(
      path,
      "curve/axis",
      0x00e5ff,
      { type: "segments", points: [0, 0, 0, 0, 1, 0] },
      { label: "axis curve", flagged },
    );
  }

  // 1. Mixed.
  const mixed: IAutoMovieRenderInspectionHandle =
    AutoMovieRenderInspection.apply({
      scene: stage,
      request: InspectionScene.ask({ marks: ["curve"] }),
      marks: [
        axis("panel/a", false),
        axis("panel/b", true),
        axis("panel/c", false),
      ],
    });
  TestValidator.equals(
    "a flagged mark takes the flag colour",
    InspectionScene.colors(InspectionScene.strokes(stage)[0]!),
    [0x00e5ff, 0xff00ff, 0x00e5ff],
  );
  TestValidator.equals("the legend counts each colour", mixed.legend, [
    { label: "axis curve", color: 0x00e5ff, count: 2 },
    { label: "axis curve (flagged)", color: 0xff00ff, count: 1 },
  ]);
  mixed.restore();

  // 2. Only flagged.
  const only: IAutoMovieRenderInspectionHandle =
    AutoMovieRenderInspection.apply({
      scene: stage,
      request: InspectionScene.ask({ marks: ["curve"] }),
      marks: [axis("panel/b", true)],
    });
  TestValidator.equals(
    "a kind with only flagged marks has only its flag entry",
    only.legend,
    [{ label: "axis curve (flagged)", color: 0xff00ff, count: 1 }],
  );
  only.restore();

  // 3. None flagged.
  const plain: IAutoMovieRenderInspectionHandle =
    AutoMovieRenderInspection.apply({
      scene: stage,
      request: InspectionScene.ask({ marks: ["curve"] }),
      marks: [axis("panel/a", false)],
    });
  TestValidator.equals("no flag, no flag entry", plain.legend, [
    { label: "axis curve", color: 0x00e5ff, count: 1 },
  ]);
  plain.restore();
}
