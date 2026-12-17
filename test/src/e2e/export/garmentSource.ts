import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportSource,
  IAutoMovieGarmentLayer,
} from "@automovie/interface";
import { AutoMovieMotionGarmentPose as Pose } from "@automovie/motions";

import { garmentRequest } from "./garmentRequest";

/** Two physical triangles share an edge across separate panel charts. */
function layer(subject: string, height: number): IAutoMovieGarmentLayer {
  const result: Pose.Result = Pose.prepare({
    subject, item: subject, cut: "panels", material: "cloth",
    topology: {
      masses: [1, 1, 1, 1], particles: [0, 1, 2, 2, 1, 3], indices: [0, 1, 2, 3, 4, 5],
      panels: ["a", "a", "a", "b", "b", "b"], seams: [], rims: [],
      flat: [
        { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 },
        { x: 2, y: 1 }, { x: 3, y: 0 }, { x: 3, y: 1 },
      ],
    },
    boundaries: [{ time: 0, support: "hanger" }, { time: 1, support: "hand" }],
    limit: { bytes: 1024, observations: 16 },
    fit({ time }) {
      const z: number = height + time;
      return { success: true, value: { positions: [0, 0, z, 1, 0, z, 0, 1, z, 1, 1, z] } };
    },
    check(_start, _end, a, b) {
      // Both panels translate together by one metre without changing shape.
      for (let i: number = 0; i < a.length; ++i)
        if (b[i]! - a[i]! !== (i % 3 === 2 ? 1 : 0))
          throw new Error("Unexpected panel deformation");
      return { success: true, value: null };
    },
  });
  if (!result.success) throw new Error(JSON.stringify(result.errors));
  return {
    history: result.value,
    finish: {
      id: "cloth",
      baseColor: { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: null },
      metallic: 0,
      roughness: 1,
    },
  };
}

/** Capture the shared chart edge halfway through the translation. */
export const garmentSource: IAutoMovieExportSource = AutoMovieExport.garmentSource(
  garmentRequest,
  [layer("outer", 0.25), layer("inner", 0)],
  0.5,
);
