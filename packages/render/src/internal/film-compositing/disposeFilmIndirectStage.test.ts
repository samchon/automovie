import type { IAutoMovieIrradianceVolume } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFilmIndirectStage } from "./createFilmIndirectStage";
import { createFilmProbeTexture } from "./createFilmProbeTexture";
import { disposeFilmIndirectStage } from "./disposeFilmIndirectStage";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmIndirectTargets } from "./IFilmIndirectTargets";
import type { IFilmProbeBake } from "./IFilmProbeBake";
import { prepareFilmIndirectTargets } from "./prepareFilmIndirectTargets";

describe("disposeFilmIndirectStage", (): void => {
  test("releases the targets, the probe bake, the three programs and the quad", (): void => {
    const stage: IFilmIndirectStage = createFilmIndirectStage();
    const targets: IFilmIndirectTargets = prepareFilmIndirectTargets(stage, 4, 4);
    const volume: IAutoMovieIrradianceVolume = {
      min: { x: 0, y: 0, z: 0 },
      spacing: 1,
      counts: { x: 1, y: 1, z: 1 },
      probes: [],
    };
    const probes: IFilmProbeBake = {
      request: { min: volume.min, max: volume.min, spacing: volume.spacing, layer: 1, revision: "bake" },
      volume,
      texture: createFilmProbeTexture(volume),
    };
    stage.probes = probes;
    const released: string[] = [];
    targets.visibility.addEventListener("dispose", (): void => void released.push("visibility"));
    probes.texture.addEventListener("dispose", (): void => void released.push("probes"));
    stage.normal.addEventListener("dispose", (): void => void released.push("normal"));
    stage.occlusion.addEventListener("dispose", (): void => void released.push("occlusion"));
    stage.blur.addEventListener("dispose", (): void => void released.push("blur"));
    stage.quad.geometry.addEventListener("dispose", (): void => void released.push("quad"));
    disposeFilmIndirectStage(stage);
    assert.deepEqual(released, ["visibility", "probes", "normal", "occlusion", "blur", "quad"]);
    assert.deepEqual([stage.targets, stage.probes], [null, null]);
  });
});
