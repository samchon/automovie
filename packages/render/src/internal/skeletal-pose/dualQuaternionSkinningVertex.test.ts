import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { dualQuaternionSkinningVertex } from "./dualQuaternionSkinningVertex";

const MINIMAL_SKIN_SHADER: string = [
  "#include <skinning_pars_vertex>",
  "#include <skinbase_vertex>",
  "#include <skinnormal_vertex>",
  "#include <skinning_vertex>",
].join("\n");

describe("dualQuaternionSkinningVertex", (): void => {
  test("replaces linear skinning chunks with dual-quaternion equivalents", (): void => {
    const patched: string = dualQuaternionSkinningVertex(MINIMAL_SKIN_SHADER);
    assert.ok(patched.includes("#include <skinning_pars_vertex>"));
    assert.ok(patched.includes("#include <skinbase_vertex>"));
    assert.equal(patched.includes("#include <skinnormal_vertex>"), false);
    assert.equal(patched.includes("#include <skinning_vertex>"), false);
  });

  test("refuses a shader missing any required skinning chunk", (): void => {
    assert.throws(
      (): string => dualQuaternionSkinningVertex("#include <skinbase_vertex>\n#include <skinning_vertex>"),
      /skinning_pars_vertex/u,
    );
    assert.throws(
      (): string => dualQuaternionSkinningVertex("#include <skinning_pars_vertex>\n#include <skinning_vertex>"),
      /skinbase_vertex/u,
    );
    assert.throws(
      (): string => dualQuaternionSkinningVertex("#include <skinning_pars_vertex>\n#include <skinbase_vertex>"),
      /skinning_vertex/u,
    );
  });
});
