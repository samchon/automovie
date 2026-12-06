import type { IAutoMovieFlameCue } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameFlameSize } from "./sameFlameSize";

type Size = IAutoMovieFlameCue["size"];

const small: Size = { kind: "small", height: 0.1, radius: 0.02 };
const open: Size = { kind: "open", diameter: 1, heatRelease: 50 } as Size;
const ember: Size = { kind: "ember", radius: 0.01 } as Size;

describe("sameFlameSize", (): void => {
  test("matches equal sizes of each kind", (): void => {
    assert.equal(sameFlameSize(small, { ...small }), true);
    assert.equal(sameFlameSize(open, { ...open }), true);
    assert.equal(sameFlameSize(ember, { ...ember }), true);
  });

  test("differs when any measure of the same kind differs", (): void => {
    assert.equal(sameFlameSize(small, { kind: "small", height: 0.2, radius: 0.02 }), false);
    assert.equal(sameFlameSize(small, { kind: "small", height: 0.1, radius: 0.03 }), false);
    assert.equal(sameFlameSize(open, { ...open, diameter: 2 } as Size), false);
    assert.equal(sameFlameSize(open, { ...open, heatRelease: 60 } as Size), false);
    assert.equal(sameFlameSize(ember, { kind: "ember", radius: 0.02 } as Size), false);
  });

  test("differs across kinds", (): void => {
    assert.equal(sameFlameSize(small, ember), false);
    assert.equal(sameFlameSize(open, small), false);
    assert.equal(sameFlameSize(ember, open), false);
  });
});
