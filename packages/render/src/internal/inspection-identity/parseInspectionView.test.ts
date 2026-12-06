import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { parseInspectionView } from "./parseInspectionView";

describe("parseInspectionView", (): void => {
  test("parses film, named and fixed camera views with switches", (): void => {
    assert.deepEqual(parseInspectionView("film"), { type: "film" });
    assert.deepEqual(parseInspectionView("front@ortho@follow"), {
      type: "named",
      name: "front",
      orthographic: true,
      follow: true,
      focus: null,
    });
    assert.deepEqual(parseInspectionView("0,4,0:0,0,0@ortho=0.004@up=0,0,-1"), {
      type: "fixed",
      position: { x: 0, y: 4, z: 0 },
      target: { x: 0, y: 0, z: 0 },
      up: { x: 0, y: 0, z: -1 },
      scale: 0.004,
    });
  });

  test("refuses empty views, switches on film, coincident fixed cameras, collinear up and invalid combinations", (): void => {
    assert.throws(() => parseInspectionView(""), /view/iu);
    assert.throws(() => parseInspectionView("film@ortho"), /film/iu);
    assert.throws(() => parseInspectionView("1,1,1:1,1,1"), /coincide|point|view/iu);
    assert.throws(() => parseInspectionView("0,1,4:0,1,0@up=0,0,-1"), /line of sight/iu);
    assert.throws(() => parseInspectionView("front@focus=a@flagged"), /focus|flagged/iu);
  });
});
