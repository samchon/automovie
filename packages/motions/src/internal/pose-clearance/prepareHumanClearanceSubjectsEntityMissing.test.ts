import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanClearanceSubjectsEntityMissing } from "./prepareHumanClearanceSubjectsEntityMissing";

test("refuses a subject with no placed colliders by its id", () => {
  const refused: AutoMovieMotionHumanRefusal = prepareHumanClearanceSubjectsEntityMissing("lamp");
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "participant");
  assert.equal(refused.axis, "subjects");
  assert.equal(refused.value, "lamp");
  assert.equal(
    refused.reason,
    "lamp has no colliders the performance places, so no clearance to it can be measured",
  );
  assert.equal(refused.fix, "name a performer, or a prop that declares collider shapes");
});
