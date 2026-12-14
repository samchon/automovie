import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { loadHumanCaptureSkin } from "../../../../packages/human/src/capture/loadHumanCaptureSkin";
import { HUMAN_F1_CONSTRUCTION_PARAMS } from "../../../../packages/human/src/internal/native-body/f1/HUMAN_F1_CONSTRUCTION_PARAMS";
import type { IHumanSkinPreparationSpec } from "../../../../packages/human/src/internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { createHumanSkinTubeFace } from "../../../../packages/human/src/internal/test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../../../../packages/human/src/internal/test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../../../../packages/human/src/internal/test/skin-rig/createHumanSkinTubeMesh";

/**
 * Prepare a named synthetic skin through the browser's capture host.
 *
 * The tube is constant test content, so the spec carries arbitrary positive
 * chords and unused construction content; the keyed entry rebuilds exactly
 * the fallback's tube when a production can prepare outside Chromium.
 */
export async function loadHumanSkinTube(revision: string): Promise<[number, number]> {
  let stages: number = 0;
  const spec: IHumanSkinPreparationSpec = {
    revision,
    chord: 1,
    piecesChord: 1,
    construction: HUMAN_F1_CONSTRUCTION_PARAMS,
  };
  const skin: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(spec, {
    entry: "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
    fallback: () => ({
      mesh: createHumanSkinTubeMesh(),
      frames: createHumanSkinTubeFrames(),
      options: {
        ...createHumanSkinTubeFace(),
        revision,
        onStage: (): void => {
          ++stages;
        },
      },
    }),
  });
  return [skin.coordinates.length, stages];
}
