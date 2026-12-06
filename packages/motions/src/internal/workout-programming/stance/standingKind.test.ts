import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { standingKind } from "./standingKind";

describe("standingKind", () => {
  test("retains authored supports and a deferred route on the standing base", (): void => {
    const pins: readonly AutoMovieHumanoidBone[] = ["leftFoot"];
    const supports: readonly IAutoMovieMotionHumanWorkoutKind.ISupport[] = [
      { part: "leftFoot", kind: "plant" },
    ];
    let reads: number = 0;
    const route: IAutoMovieMotionHumanWorkoutKind["route"] = () => {
      ++reads;
      return [];
    };
    const workout = standingKind(pins, supports, 0.25, 3, route);

    assert.equal(reads, 0);
    assert.equal(workout.base, "standing");
    assert.equal(workout.anchor, "stance");
    assert.equal(workout.pin, pins);
    assert.equal(workout.supports, supports);
    assert.equal(workout.route, route);
    assert.equal(workout.enter, 0.25);
    assert.equal(workout.count, 3);
    assert.equal(workout.alternate, false);
    assert.equal(workout.strides, false);

    const asymmetric = standingKind(pins, supports, 0.25, 3, route, true, true);
    assert.equal(asymmetric.alternate, true);
    assert.equal(asymmetric.strides, true);
    assert.equal(reads, 0);
  });
});
