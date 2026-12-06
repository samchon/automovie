import { Group } from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isObjectVisibleInHierarchy } from "./isObjectVisibleInHierarchy";

test("honors both a hidden ancestor and the object's own visible flag", () => {
  const parent = new Group();
  const child = new Group();
  parent.add(child);

  assert.equal(isObjectVisibleInHierarchy(child), true);
  parent.visible = false;
  assert.equal(isObjectVisibleInHierarchy(child), false);
  parent.visible = true;
  child.visible = false;
  assert.equal(isObjectVisibleInHierarchy(child), false);
  assert.equal(isObjectVisibleInHierarchy(parent), true);
});
