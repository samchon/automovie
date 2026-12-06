import type { IAutoMovieRenderTextureTarget } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { matchesShadowTextureProfile } from "./matchesShadowTextureProfile";

const PLANNED: IAutoMovieRenderTextureTarget = {
  owner: "shadow-target:planned",
  shadow: { scope: "film", light: "key", role: "map" },
  width: 512,
  height: 256,
  faces: 1,
  formats: ["rgba8"],
  mipmapped: false,
  samples: 0,
  depthBytesPerTexel: 4,
  depthTexture: true,
};

describe("matchesShadowTextureProfile", (): void => {
  test("matches allocation facts and ignores owner, scope and role labels", (): void => {
    const actual: IAutoMovieRenderTextureTarget = {
      ...PLANNED,
      owner: "shadow-target:retained",
      shadow: { scope: "other", light: "fill", role: "blur" },
    };
    assert.equal(matchesShadowTextureProfile(actual, PLANNED), true);
  });

  test("treats an unstated face count as one", (): void => {
    const { faces: _faces, ...rest }: IAutoMovieRenderTextureTarget = PLANNED;
    assert.equal(matchesShadowTextureProfile(rest, PLANNED), true);
    assert.equal(matchesShadowTextureProfile(rest, { ...PLANNED, faces: 6 }), false);
  });

  test("differs in any single allocation fact", (): void => {
    const variants: [string, Partial<IAutoMovieRenderTextureTarget>][] = [
      ["width", { width: 513 }],
      ["height", { height: 255 }],
      ["faces", { faces: 6 }],
      ["samples", { samples: 4 }],
      ["mipmapped", { mipmapped: true }],
      ["depth bytes", { depthBytesPerTexel: 3 }],
      ["depth texture", { depthTexture: false }],
      ["format", { formats: ["rg16f"] }],
      ["format count", { formats: ["rgba8", "rgba8"] }],
    ];
    for (const [label, change] of variants)
      assert.equal(
        matchesShadowTextureProfile({ ...PLANNED, ...change }, PLANNED),
        false,
        label,
      );
  });
});
