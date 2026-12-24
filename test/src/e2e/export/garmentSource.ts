import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportSource,
  IAutoMovieGarmentLayer,
} from "@automovie/interface";

import { garmentRequest } from "./garmentRequest";

/** Two physical triangles share an edge across separate panel charts. */
function layer(
  compiler: AutoMovieCompiler,
  subject: string,
  height: number,
): IAutoMovieGarmentLayer {
  const result = compiler.motion.physics.garment({
    subject,
    item: subject,
    cut: "panels",
    material: "cloth",
    topology: {
      masses: [1, 1, 1, 1],
      particles: [0, 1, 2, 2, 1, 3],
      indices: [0, 1, 2, 3, 4, 5],
      panels: ["a", "a", "a", "b", "b", "b"],
      seams: [],
      rims: [],
      flat: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
        { x: 2, y: 1 },
        { x: 3, y: 0 },
        { x: 3, y: 1 },
      ],
    },
    samples: [
      { time: 0, support: "hanger", positions: square(height) },
      { time: 1, support: "hand", positions: square(height + 1) },
    ],
  });
  if (!result.success) throw new Error(JSON.stringify(result.errors));
  for (const time of [0, 0.5, 1]) {
    const frame = result.value.sample(time);
    if (!frame)
      throw new Error(`Missing garment sample for ${subject} at ${time}`);
    const expectedSupport = time < 1 ? "hanger" : "hand";
    if (frame.support !== expectedSupport)
      throw new Error(`Expected support ${expectedSupport}, got ${frame.support}`);
    const z = height + time;
    const expected = [0, 0, z, 1, 0, z, 0, 1, z, 0, 1, z, 1, 0, z, 1, 1, z];
    if (
      frame.surface.mesh.positions.length !== expected.length ||
      frame.surface.mesh.positions.some((value, index) => value !== expected[index])
    )
      throw new Error(`Unexpected garment mesh positions for ${subject} at ${time}`);
  }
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

function square(z: number): number[] {
  return [0, 0, z, 1, 0, z, 0, 1, z, 1, 1, z];
}

/** Capture the shared chart edge halfway through the translation. */
export const garmentSource: IAutoMovieExportSource = capture();

function capture(): IAutoMovieExportSource {
  const compiler = new AutoMovieCompiler();
  try {
    return AutoMovieExport.garmentSource(
      garmentRequest,
      [layer(compiler, "outer", 0.25), layer(compiler, "inner", 0)],
      0.5,
    );
  } finally {
    compiler.close();
  }
}
