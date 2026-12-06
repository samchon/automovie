import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareMeasuredPartSelectHumanClearanceSubject } from "./prepareMeasuredPartSelectHumanClearanceSubject";

test("keeps the body's collider segments on the named bones, in the body's order", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const selected: readonly IAutoMovieMotionHumanColliders.ISegment[] =
    prepareMeasuredPartSelectHumanClearanceSubject(body, ["leftLowerArm", "leftHand"]);
  assert.deepEqual(
    selected,
    body.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        segment.bone === "leftLowerArm" || segment.bone === "leftHand",
    ),
  );
  assert.ok(selected.length > 0);
  assert.deepEqual(prepareMeasuredPartSelectHumanClearanceSubject(body, []), []);
});
