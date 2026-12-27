import type * as Geometry from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "../internal/digest.ts";
import { measure } from "../internal/measure.ts";

/** Points of every sketch, and sketches along a digit. */
const POINTS = 24;
const ROWS = 14;

/** Digits on the palm. */
const DIGITS = 4;

/** Millimetres between two digits, and the width at which they pass into the palm. */
const APART = 18;
const ROUND = 6;

/**
 * A flat body with four digits on it and a hollow in its face, lofted, joined and contoured once.
 *
 * Digits that stand close beside each other, wide joins and a cut are what a skin costs most in.
 * `detail` is the edge of the finest cells in millimetres, and halving it asks for four times the
 * vertices.
 */
export const loftJoin: IMotionWorkload<typeof Geometry> = {
  name: "loft-join",
  inputs: [{ detail: ["1.5"] }],
  load: (read: IMotionWorkload.IRead): typeof Geometry => read<typeof Geometry>("@automovie/geometry"),
  async run(
    geometry: typeof Geometry,
    { input, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const tree: Geometry.AutoMovieGeometryLoftAssembly.INode = hand(geometry.AutoMovieGeometryMath, Number(input.detail));
    const { value: { positions, indices, turned }, timing } = measure(() => geometry.AutoMovieGeometryLoftAssembly.mesh(tree));
    report({
      outcome: "measured",
      inputHash: digest(tree),
      outputHash: digest([[...positions], [...indices]]),
      vertices: positions.length / 3,
      triangles: indices.length / 3,
      turned: turned.count,
      mesh: timing,
    });
  },
  required: () => ["outputHash", "vertices", "triangles", "turned", "mesh"],
};

function hand(
  { cos, sin }: Pick<typeof Geometry.AutoMovieGeometryMath, "cos" | "sin">,
  detail: number,
): Geometry.AutoMovieGeometryLoftAssembly.INode {
  /** A round body along y, thinner in depth than in breadth, with domed ends. */
  const body = (
    name: string, [x, y, z]: AutoMovieVector3Tuple, length: number, breadth: number, depth: number, cell: number,
  ): Geometry.AutoMovieGeometryLoftAssembly.INode => ({
    type: "part",
    name,
    sketch: {
      detail: cell,
      rows: Array.from({ length: ROWS }, (_, i): AutoMovieVector3Tuple[] => {
        const turn: number = Math.PI * (i + 1) / (ROWS + 1);
        // The sine alone makes an ellipsoid, and its root a body of nearly even width.
        const wide: number = Math.sqrt(sin(turn));
        return Array.from({ length: POINTS }, (
          _point,
          j,
        ): AutoMovieVector3Tuple => {
          const around: number = 2 * Math.PI * j / POINTS;
          return [x + breadth * wide * cos(around), y + length * (1 - cos(turn)) / 2, z + depth * wide * sin(around)];
        });
      }),
      start: [x, y, z],
      end: [x, y + length, z],
    },
  });
  const middle: number = APART * (DIGITS - 1) / 2;
  return {
    type: "difference",
    radius: 0.5,
    children: [
      {
        type: "union",
        radius: ROUND,
        children: [
          body("palm", [0, 0, 0], 90, 42, 16, 2 * detail),
          ...Array.from({ length: DIGITS }, (_, i) =>
            body(`digit${i}`, [APART * i - middle, 60, 0], 85, 8.4, 8, detail)),
        ],
      },
      body("hollow", [0, 25, 18], 36, 14, 8, detail),
    ],
  };
}
