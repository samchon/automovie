import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";
import { selectTrailChannels } from "./selectTrailChannels";

describe("selectTrailChannels", (): void => {
  const channel = (
    path: string,
    id: string,
    owner: string,
  ): IAutoMovieRenderTrailChannel => ({
    owner,
    path,
    id,
    label: id,
    unit: "cycle",
    type: "scalar",
    read: (): number => 0,
  });

  test("takes the channels of the path in their order", (): void => {
    const legs: IAutoMovieRenderTrailChannel[] = [
      channel("horse", "left fore", "walk"),
      channel("rider", "left fore", "walk"),
      channel("horse", "right hind", "walk"),
    ];
    assert.deepEqual(selectTrailChannels(legs, "horse"), [legs[0], legs[2]]);
    assert.deepEqual(selectTrailChannels(legs, "ball"), []);
  });

  test("refuses one id from two owners and names both", (): void => {
    assert.throws(
      () =>
        selectTrailChannels(
          [channel("door", "angle", "the hinge"), channel("door", "angle", "the check")],
          "door",
        ),
      /"angle" of "door".*the hinge.*the check/u,
    );
    assert.throws(
      () => selectTrailChannels([channel("door", " ", "the hinge")], "door"),
      /the hinge has no id/u,
    );
  });
});
