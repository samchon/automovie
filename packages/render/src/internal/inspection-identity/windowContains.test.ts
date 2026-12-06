import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { windowContains } from "./windowContains";
import { joinInspectionPath } from "./joinInspectionPath";
import { switchKey } from "./switchKey";
import { formatInspectionTriple } from "./formatInspectionTriple";

test("a window holds its start and not its end", () => {
  assert.equal(windowContains({ from: 1, to: 2 }, 1), true);
  assert.equal(windowContains({ from: 1, to: 2 }, 1.999), true);
  assert.equal(windowContains({ from: 1, to: 2 }, 2), false);
  assert.equal(windowContains({ from: 1, to: 2 }, 0.5), false);
});

test("joins inspection path segments and reads a switch's key", () => {
  assert.equal(joinInspectionPath("", "actor"), "actor");
  assert.equal(joinInspectionPath("scene/actor", "hand"), "scene/actor/hand");
  assert.equal(switchKey("stroke=2"), "stroke");
  assert.equal(switchKey("xray"), "xray");
  assert.equal(formatInspectionTriple({ x: 1, y: -0.5, z: 2e-7 }), "1,-0.5,2e-7");
});
