import { assert, test } from "../../../../../test/src/support/unit";

import { admitDrawControlPasses } from "./admitDrawControlPasses";

void test("keeps the requested guide order in a new list", () => {
  const configured = ["depth", "mask", "albedo"] as const;
  const admitted = admitDrawControlPasses(configured);
  assert.deepEqual(admitted, ["depth", "mask", "albedo"]);
  assert.notEqual(admitted, configured);
  assert.deepEqual(admitDrawControlPasses([]), []);
});

void test("names duplicate, unknown and beauty passes independently", () => {
  assert.throws(() => admitDrawControlPasses(["mask", "mask"]), /"mask" is named twice/u);
  assert.throws(() => admitDrawControlPasses(["faces"]), /"faces" is not a guide pass/u);
  assert.throws(() => admitDrawControlPasses(["pose", "beauty"]), /"beauty" is the film itself/u);
});
