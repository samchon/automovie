import type { IAutoMovieRenderSubject } from "@automovie/interface";

import { buildingFixture } from "./buildingFixture";
import { instanceSetFixture } from "./instanceSetFixture";
import { modelsFixture } from "./modelsFixture";
import { renderShadowTargetFixture } from "./renderShadowTargetFixture";
import { sceneFixture } from "./sceneFixture";

/** Build the composed render subject used by resource-budget scenarios. */
export function renderBudgetSubjectFixture(): IAutoMovieRenderSubject {
  return {
    scene: sceneFixture(),
    models: modelsFixture(),
    environments: [buildingFixture()],
    instanceSets: [instanceSetFixture({ id: "windows", count: 12, chunks: 3 })],
    textureResidency: {
      owner: "current",
      residents: [],
      dfgRetained: false,
      pmremRetained: null,
      renderTargets: [renderShadowTargetFixture()],
    },
    textures: [
      {
        format: "rgba8" as const,
        asset: "textures/stone.png",
        width: 512,
        height: 512,
        mipmapped: true,
      },
    ],
  };
}
