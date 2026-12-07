import type { AutoMovieEngineModelValidation } from "@automovie/engine";
import type { IAutoMovieTextureImageFacts } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { ITextureAssetClosureOverrides } from "./ITextureAssetClosureOverrides";
import { hasViolation } from "../archetypes/hasViolation";
import { namedFacts } from "../archetypes/namedFacts";

/** Assert the existing media and edge-budget cases through supplied image facts; no image bytes are read or decoded here. The test entry owns these callbacks and their original order. */
export function assertTextureAssetImageFacts(
  closure: (
    props: ITextureAssetClosureOverrides,
  ) => ReturnType<typeof AutoMovieEngineModelValidation.validateTextureAssets>,
  facts: (asset: string) => IAutoMovieTextureImageFacts | undefined,
): void {
  TestValidator.equals(
    "supplied media and dimensions govern closure admission",
    namedFacts([
      [
        "unreadable",
        (): boolean =>
          hasViolation(
            closure({ facts: (): undefined => undefined }),
            "type",
            "$input.models[0].materials[0].baseColorTexture",
          ),
      ],
      [
        "hdrAsBaseColor",
        (): boolean =>
          hasViolation(
            closure({
              facts: (
                asset: string,
              ): IAutoMovieTextureImageFacts | undefined =>
                asset === "public/textures/tile-base.png"
                  ? { mediaType: "image/vnd.radiance", width: 8, height: 8 }
                  : facts(asset),
            }),
            "type",
            "$input.models[0].materials[0].baseColorTexture",
          ),
      ],
      [
        "pngEnvironmentAccepted",
        (): boolean =>
          closure({
            facts: (asset: string): IAutoMovieTextureImageFacts | undefined =>
              asset === "public/textures/studio.hdr"
                ? { mediaType: "image/png", width: 64, height: 32 }
                : facts(asset),
          }).success,
      ],
      [
        "zeroEdge",
        (): boolean =>
          hasViolation(
            closure({
              facts: (
                asset: string,
              ): IAutoMovieTextureImageFacts | undefined =>
                asset === "public/textures/tile-base.png"
                  ? { mediaType: "image/png", width: 0, height: 16 }
                  : facts(asset),
            }),
            "range",
            ".baseColorTexture.width",
          ),
      ],
      [
        "overBudget",
        (): boolean =>
          hasViolation(
            closure({
              facts: (
                asset: string,
              ): IAutoMovieTextureImageFacts | undefined =>
                asset === "public/textures/tile-base.png"
                  ? { mediaType: "image/png", width: 8193, height: 16 }
                  : facts(asset),
            }),
            "range",
            ".baseColorTexture.width",
          ),
      ],
      [
        "exactBudgetAccepted",
        (): boolean =>
          closure({
            facts: (asset: string): IAutoMovieTextureImageFacts | undefined =>
              asset === "public/textures/tile-base.png"
                ? { mediaType: "image/png", width: 8192, height: 8192 }
                : facts(asset),
          }).success,
      ],
    ]),
    {
      unreadable: true,
      hdrAsBaseColor: true,
      pngEnvironmentAccepted: true,
      zeroEdge: true,
      overBudget: true,
      exactBudgetAccepted: true,
    },
  );
}
