import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanRangeLimit } from "../reach-range/prepareHumanRangeLimit";
import { prepareHumanRepeatJointOrbit } from "./prepareHumanRepeatJointOrbit";

describe("prepareHumanRepeatJointOrbit", () => {
  test("scales each bone's clinical flexion and abduction limits by the signed excursion shares", () => {
    const neckFlex = prepareHumanRangeLimit("neck")("flexion")!;
    const neckAbd = prepareHumanRangeLimit("neck")("abduction")!;

    const joint = prepareHumanRepeatJointOrbit({
      bones: ["neck"],
      flexion: 0.5,
      abduction: -0.25,
    });

    assert.equal(joint.type, "joint");
    assert.ok(nclose(joint.angles.neck![0], 0.5 * neckFlex, 1e-12));
    assert.equal(joint.angles.neck![1], 0);
    assert.equal(joint.angles.neck![2], 0);
    assert.equal(joint.orbit!.neck![0], 0);
    assert.ok(nclose(joint.orbit!.neck![1], -0.25 * neckAbd, 1e-12));
    assert.equal(joint.orbit!.neck![2], 0);
  });

  test("refuses flexion or abduction shares outside [-1, 1]", () => {
    assert.throws(
      () =>
        prepareHumanRepeatJointOrbit({
          bones: ["neck"],
          flexion: 1.2,
          abduction: 0,
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "flexion",
    );
    assert.throws(
      () =>
        prepareHumanRepeatJointOrbit({
          bones: ["neck"],
          flexion: 0,
          abduction: -1.1,
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "abduction",
    );
  });
});
