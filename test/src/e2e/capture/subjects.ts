import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type {
  AutoMovieRenderDrawSubjects,
  IAutoMovieRenderDrawScene,
} from "@automovie/render";
import { setImmediate } from "node:timers/promises";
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

/** A scene that is placed only some time after a seek, so a reader that does not wait finds no placed frame. */
function fixture(required: boolean): IAutoMovieRenderDrawScene {
  let prepared: boolean = false;
  let placed: number | null = null;
  return {
    scene: new Scene(),
    camera: new PerspectiveCamera(),
    fps: 24, durationSeconds: 1, width: 32, height: 32,
    prepareInspection(mode: "preflight" | "draw"): void {
      prepared = mode === "preflight";
    },
    async seek(t: number): Promise<void> {
      placed = null;
      await setImmediate();
      placed = prepared ? t : null;
    },
    inspectPlaced(
      sample: IAutoMovieRenderDrawScene.IPlacedSample,
    ): IAutoMovieInspectionDiagnostics {
      if (
        placed === null || sample.auditRaster !== undefined || sample.time.filmTime !== placed ||
        sample.time.outputFrame !== Math.round(placed * 24)
      )
        throw new Error("Expected the placed frame without raster inspection");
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
