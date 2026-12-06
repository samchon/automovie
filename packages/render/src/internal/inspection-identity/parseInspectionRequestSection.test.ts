import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { parseInspectionRequestSection } from "./parseInspectionRequestSection";

describe("parseInspectionRequestSection", (): void => {
  test("returns null for absent text and parses signed axis cuts", (): void => {
    assert.equal(parseInspectionRequestSection(null), null);
    assert.equal(parseInspectionRequestSection(undefined), null);
    assert.deepEqual(parseInspectionRequestSection("y:1.2"), {
      point: { x: 0, y: 1.2, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
    });
    assert.deepEqual(parseInspectionRequestSection("-x:0.5"), {
      point: { x: 0.5, y: 0, z: 0 },
      normal: { x: -1, y: 0, z: 0 },
    });
    assert.deepEqual(parseInspectionRequestSection("+z:-2"), {
      point: { x: 0, y: 0, z: -2 },
      normal: { x: 0, y: 0, z: 1 },
    });
  });

  test("parses general point:normal cuts and refuses zero normals or malformed strings", (): void => {
    assert.deepEqual(parseInspectionRequestSection("1,2,3:0,1,0"), {
      point: { x: 1, y: 2, z: 3 },
      normal: { x: 0, y: 1, z: 0 },
    });
    assert.throws(() => parseInspectionRequestSection("1,2,3:0,0,0"), /Inspection section/u);
    assert.throws(() => parseInspectionRequestSection("bad"), /Inspection section/u);
    assert.throws(() => parseInspectionRequestSection("y:notanumber"), /Inspection section/u);
  });
});
