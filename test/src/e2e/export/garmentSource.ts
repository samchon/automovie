import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportSource,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
} from "@automovie/interface";

import { garmentRequest } from "./garmentRequest";

/** Two triangles that share an edge across separate panel charts and rise a metre in a second. */
function layer(subject: string, height: number): IAutoMovieGarmentLayer {
  return {
    history: {
      subject,
      item: subject,
      cut: "panels",
      material: "cloth",
      start: 0,
      end: 1,
      sample(time: number): IAutoMovieGarmentHistory.IFrame | null {
        if (!(time >= 0 && time <= 1)) return null;
        const z: number = height + time;
        return {
          time,
          support: time < 1 ? "hanger" : "hand",
          surface: {
            domain: subject,
            step: time,
            bounds: { min: { x: 0, y: 0, z }, max: { x: 1, y: 1, z } },
            mesh: {
              positions: [0, 0, z, 1, 0, z, 0, 1, z, 0, 1, z, 1, 0, z, 1, 1, z],
              normals: Array.from({ length: 6 }, (): number[] => [0, 0, 1]).flat(),
              indices: [0, 1, 2, 3, 4, 5],
              uvs: [0, 0, 1, 0, 0, 1, 2, 1, 3, 0, 3, 1],
              skin: null,
            },
          },
        };
      },
    },
    finish: {
      id: "cloth",
      baseColor: { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: null },
      metallic: 0,
      roughness: 1,
    },
  };
}

/** Capture the shared chart edge halfway through the translation. */
export const garmentSource: IAutoMovieExportSource =
  AutoMovieExport.garmentSource(
    garmentRequest,
    [layer("outer", 0.25), layer("inner", 0)],
    0.5,
  );
