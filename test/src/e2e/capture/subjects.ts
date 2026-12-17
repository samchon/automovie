import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type {
  AutoMovieRenderDrawSubjects,
  IAutoMovieRenderDrawScene,
} from "@automovie/render";
import { PerspectiveCamera, Scene } from "three";

/** Supply a required, optional or missing collision reader without constructing WebGL. */
export const subjects: AutoMovieRenderDrawSubjects = () => ({
  clean: {
    create: async (): Promise<IAutoMovieRenderDrawScene> => fixture(false),
  },
  blocked: {
    create: async (): Promise<IAutoMovieRenderDrawScene> => fixture(true),
  },
  missing: {
    create: async (): Promise<IAutoMovieRenderDrawScene> => {
      const scene: IAutoMovieRenderDrawScene = fixture(false);
      delete scene.inspectPlaced;
      return scene;
    },
  },
});

function fixture(required: boolean): IAutoMovieRenderDrawScene {
  let prepared: boolean = false;
  let placed: boolean = false;
  return {
    scene: new Scene(),
    camera: new PerspectiveCamera(),
    fps: 24, durationSeconds: 1, width: 32, height: 32,
    prepareInspection(mode: "preflight" | "draw"): void {
      prepared = mode === "preflight";
    },
    async seek(t: number): Promise<void> {
      placed = prepared && t === 0;
    },
    inspectPlaced(
      sample: IAutoMovieRenderDrawScene.IPlacedSample,
    ): IAutoMovieInspectionDiagnostics {
      if (!placed || sample.mode !== "viewer" || sample.time.outputFrame !== 0)
        throw new Error("Expected the first placement without raster inspection");
      return {
        scope: "fixture",
        time: sample.time,
        findings: [],
        coverage: [{
          check: "scene-collision", key: "floor", required,
          success: false, type: "unsupported", reason: "open-surface",
        }],
      };
    },
    dispose(): void {},
  };
}
