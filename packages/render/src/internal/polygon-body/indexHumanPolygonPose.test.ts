import type { IAutoMovieHumanBonePlacement } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexHumanPolygonPose } from "./indexHumanPolygonPose";

function at(bone: string): IAutoMovieHumanBonePlacement {
  return { bone, position: [0, 0, 0], rotation: [0, 0, 0, 1] };
}

describe("indexHumanPolygonPose", (): void => {
  test("indexes every placement by name, extra joints included", (): void => {
    const hips: IAutoMovieHumanBonePlacement = at("hips");
    const extra: IAutoMovieHumanBonePlacement = at("prop");
    const index: ReadonlyMap<string, IAutoMovieHumanBonePlacement> = indexHumanPolygonPose([extra, hips], ["hips"]);
    assert.deepEqual([...index], [["prop", extra], ["hips", hips]]);
  });

  test("refuses a repeated or non-unit placement and a missing required joint", (): void => {
    assert.throws((): unknown => indexHumanPolygonPose([at("hips"), at("hips")], ["hips"]), /Invalid or duplicate polygon placement: hips/u);
    assert.throws((): unknown => indexHumanPolygonPose([{ ...at("hips"), rotation: [0, 0, 0, 0.5] }], ["hips"]), /Invalid or duplicate polygon placement: hips/u);
    assert.throws((): unknown => indexHumanPolygonPose([at("hips")], ["hips", "head"]), /Missing polygon placement: head/u);
  });
});
